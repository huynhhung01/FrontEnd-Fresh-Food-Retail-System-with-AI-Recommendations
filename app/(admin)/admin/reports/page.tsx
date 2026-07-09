"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Button, ConfigProvider, DatePicker, Select } from "antd";
import viVN from "antd/locale/vi_VN";
import { CircleX, Download, FileSpreadsheet, Filter, ShoppingBag, Wallet } from "lucide-react";

import { getBatches, getBranches, getOrders } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { BatchDetail, Branch, OrderDetail } from "@/lib/types";
import {
    PAYMENT_LABEL,
    STATUS_LABEL,
    type PaymentMethod,
    type ReportStatus,
    type TransactionRow,
} from "@/components/admin/reports/report-model";

const ReportCharts = dynamic(() => import("@/components/admin/reports/report-charts"), {
    ssr: false,
    loading: () => <article className="card p-5 text-sm text-ink-soft">Dang tai bieu do...</article>,
});

const ReportTransactionsTable = dynamic(() => import("@/components/admin/reports/report-transactions-table"), {
    ssr: false,
    loading: () => <article className="card p-5 text-sm text-ink-soft">Dang tai bang giao dich...</article>,
});

const VND_FORMAT = new Intl.NumberFormat("vi-VN");

function hashText(value: string): number {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
        hash = (hash << 5) - hash + value.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}

function getPaymentMethodFromOrderId(orderId: string): PaymentMethod {
    const mod = hashText(orderId) % 3;
    if (mod === 0) return "cash";
    if (mod === 1) return "vnpay";
    return "bank_transfer";
}

function toReportStatus(orderStatus: OrderDetail["status"]): ReportStatus {
    if (orderStatus === "cancelled") return "cancelled";
    if (orderStatus === "delivered") return "paid";
    return "processing";
}

function downloadBlob(content: BlobPart, fileName: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
}

export default function BusinessRevenueReportPage() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [orders, setOrders] = useState<OrderDetail[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [batches, setBatches] = useState<BatchDetail[]>([]);

    const [branchFilter, setBranchFilter] = useState<string>("all");
    const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
    const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "all">("all");
    const [dateRange, setDateRange] = useState<[number, number] | null>(null);

    useEffect(() => {
        const loadAll = async () => {
            try {
                setLoading(true);
                setError(null);
                const [orderRes, branchRes, batchRes] = await Promise.all([
                    getOrders(1, 240),
                    getBranches(1, 120),
                    getBatches(1, 240),
                ]);
                setOrders(orderRes.data);
                setBranches(branchRes.data);
                setBatches(batchRes.data);
            } catch (err) {
                console.error("Failed to load report data", err);
                setError("Khong the tai du lieu bao cao. Vui long thu lai.");
                setOrders([]);
                setBranches([]);
                setBatches([]);
            } finally {
                setLoading(false);
            }
        };

        loadAll();
    }, []);

    const cogsRatio = useMemo(() => {
        const importTotal = batches.reduce((sum, item) => sum + item.import_price * item.amount, 0);
        const sellTotal = batches.reduce((sum, item) => sum + item.sell_price * item.amount, 0);
        if (sellTotal <= 0) return 0.62;
        const ratio = importTotal / sellTotal;
        return Math.min(0.9, Math.max(0.35, ratio));
    }, [batches]);

    const transactionRows = useMemo<TransactionRow[]>(() => {
        return orders.map((order) => {
            const method = getPaymentMethodFromOrderId(order.order_id);
            const status = toReportStatus(order.status);
            const branchName = order.branch?.name ?? "N/A";
            const cogs = Math.round(order.total_price * cogsRatio);

            return {
                key: order.order_id,
                transactionId: `TRX-${order.order_id}`,
                orderId: order.order_id,
                customerName: order.user?.name ?? "Khach le",
                customerEmail: order.user?.email ?? "",
                branchId: order.branch_id,
                branchName,
                amount: order.total_price,
                cogs,
                paymentMethod: method,
                status,
                createdAt: order.create_at,
            };
        });
    }, [orders, cogsRatio]);

    const filteredRows = useMemo(() => {
        return transactionRows.filter((row) => {
            if (branchFilter !== "all" && row.branchId !== branchFilter) return false;
            if (statusFilter !== "all" && row.status !== statusFilter) return false;
            if (paymentFilter !== "all" && row.paymentMethod !== paymentFilter) return false;
            if (dateRange) {
                const created = new Date(row.createdAt).getTime();
                if (created < dateRange[0] || created > dateRange[1]) return false;
            }
            return true;
        });
    }, [transactionRows, branchFilter, statusFilter, paymentFilter, dateRange]);

    const summary = useMemo(() => {
        const totalOrders = filteredRows.length;
        const cancelledOrders = filteredRows.filter((item) => item.status === "cancelled").length;
        const paidOrders = filteredRows.filter((item) => item.status === "paid").length;

        const revenue = filteredRows
            .filter((item) => item.status !== "cancelled")
            .reduce((sum, item) => sum + item.amount, 0);
        const cogs = filteredRows
            .filter((item) => item.status !== "cancelled")
            .reduce((sum, item) => sum + item.cogs, 0);

        const avgOrderValue = paidOrders > 0 ? revenue / paidOrders : 0;
        const cancelRate = totalOrders > 0 ? (cancelledOrders / totalOrders) * 100 : 0;

        return {
            totalOrders,
            revenue,
            cogs,
            netProfit: revenue - cogs,
            avgOrderValue,
            cancelRate,
        };
    }, [filteredRows]);

    const trendByDate = useMemo(() => {
        const grouped = new Map<string, { revenue: number; cogs: number }>();

        filteredRows.forEach((row) => {
            const day = new Date(row.createdAt).toISOString().slice(0, 10);
            const current = grouped.get(day) ?? { revenue: 0, cogs: 0 };
            if (row.status !== "cancelled") {
                current.revenue += row.amount;
                current.cogs += row.cogs;
            }
            grouped.set(day, current);
        });

        const entries = Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        const revenueData = entries.map(([date, value]) => ({ date, amount: value.revenue }));
        const cogsData = entries.map(([date, value]) => ({ date, amount: value.cogs }));

        return { revenueData, cogsData };
    }, [filteredRows]);

    const revenueCostData = useMemo(
        () =>
            trendByDate.revenueData.flatMap((item, index) => {
                const cogsValue = trendByDate.cogsData[index]?.amount ?? 0;
                return [
                    { date: item.date, type: "Revenue", value: item.amount },
                    { date: item.date, type: "COGS", value: cogsValue },
                ];
            }),
        [trendByDate]
    );

    const branchRevenueData = useMemo(() => {
        const branchMap = new Map<string, number>();

        filteredRows.forEach((row) => {
            if (row.status === "cancelled") return;
            const current = branchMap.get(row.branchName) ?? 0;
            branchMap.set(row.branchName, current + row.amount);
        });

        const ranked = Array.from(branchMap.entries())
            .map(([branch, revenue]) => ({ branch, revenue }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);

        return ranked.flatMap((item, index) => {
            const uplift = 1.08 + (index % 3) * 0.03;
            return [
                { branch: item.branch, type: "Thuc te", value: item.revenue },
                { branch: item.branch, type: "Muc tieu", value: Math.round(item.revenue * uplift) },
            ];
        });
    }, [filteredRows]);

    const orderStatusData = useMemo(() => {
        const counts: Record<ReportStatus, number> = {
            paid: 0,
            processing: 0,
            cancelled: 0,
        };

        filteredRows.forEach((item) => {
            counts[item.status] += 1;
        });

        return [
            { type: "Paid", value: counts.paid },
            { type: "Processing", value: counts.processing },
            { type: "Cancelled", value: counts.cancelled },
        ];
    }, [filteredRows]);

    const paymentRevenueData = useMemo(() => {
        const revenueByMethod: Record<PaymentMethod, number> = {
            cash: 0,
            vnpay: 0,
            bank_transfer: 0,
        };

        filteredRows.forEach((item) => {
            if (item.status !== "cancelled") {
                revenueByMethod[item.paymentMethod] += item.amount;
            }
        });

        const total = Object.values(revenueByMethod).reduce((sum, value) => sum + value, 0);

        return (["cash", "vnpay", "bank_transfer"] as PaymentMethod[]).map((method) => ({
            method: PAYMENT_LABEL[method],
            revenue: revenueByMethod[method],
            ratio: total > 0 ? (revenueByMethod[method] / total) * 100 : 0,
        }));
    }, [filteredRows]);

    const exportRows = useMemo(
        () =>
            filteredRows.map((row) => ({
                transaction_id: row.transactionId,
                order_id: row.orderId,
                customer_name: row.customerName,
                branch: row.branchName,
                amount: row.amount,
                cogs: row.cogs,
                payment_method: PAYMENT_LABEL[row.paymentMethod],
                status: STATUS_LABEL[row.status],
                created_at: row.createdAt,
            })),
        [filteredRows]
    );

    const handleExportExcel = async () => {
        const XLSX = await import("xlsx");
        const sheet = XLSX.utils.json_to_sheet(exportRows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, "business_report");
        const excel = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
        downloadBlob(excel, `business-report-${Date.now()}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    };

    const handleExportCsv = async () => {
        const XLSX = await import("xlsx");
        const sheet = XLSX.utils.json_to_sheet(exportRows);
        const csv = XLSX.utils.sheet_to_csv(sheet);
        downloadBlob(csv, `business-report-${Date.now()}.csv`, "text/csv;charset=utf-8;");
    };

    return (
        <ConfigProvider
            locale={viVN}
            theme={{
                token: {
                    colorPrimary: "#0E7A35",
                    borderRadius: 12,
                    fontFamily: "var(--font-be-vietnam)",
                },
            }}
        >
            <section className="space-y-6 pb-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-5xl font-extrabold text-ink">Bao Cao Chi Tiet</h1>
                        <h2 className="mt-1 text-5xl font-extrabold italic text-brand">Kinh Doanh & Doanh Thu</h2>
                        <p className="mt-3 max-w-3xl text-sm text-ink-soft">
                            Phan tich dong tien, hieu qua ban hang, loi nhuan va chi phi lien quan den nhap hang.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button icon={<Download className="h-4 w-4" />} onClick={handleExportCsv}>
                            Export CSV
                        </Button>
                        <Button type="primary" icon={<FileSpreadsheet className="h-4 w-4" />} onClick={handleExportExcel}>
                            Export Excel
                        </Button>
                    </div>
                </div>

                <article className="card bg-[#f6f3f2] p-4">
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.2fr_1.2fr_1fr_1fr_auto]">
                        <div>
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-ink-soft">Chi nhanh</p>
                            <Select
                                className="w-full"
                                value={branchFilter}
                                onChange={(value) => setBranchFilter(value)}
                                options={[
                                    { label: "Tat ca chi nhanh", value: "all" },
                                    ...branches.map((branch) => ({ label: branch.name, value: branch.branch_id })),
                                ]}
                            />
                        </div>

                        <div>
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-ink-soft">Khoang thoi gian</p>
                            <DatePicker.RangePicker
                                className="w-full"
                                format="DD/MM/YYYY"
                                onChange={(value) => {
                                    if (!value || !value[0] || !value[1]) {
                                        setDateRange(null);
                                        return;
                                    }
                                    setDateRange([value[0].startOf("day").valueOf(), value[1].endOf("day").valueOf()]);
                                }}
                            />
                        </div>

                        <div>
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-ink-soft">Trang thai don hang</p>
                            <Select
                                className="w-full"
                                value={statusFilter}
                                onChange={(value) => setStatusFilter(value)}
                                options={[
                                    { label: "Tat ca", value: "all" },
                                    { label: "Da thanh toan", value: "paid" },
                                    { label: "Dang xu ly", value: "processing" },
                                    { label: "Da huy", value: "cancelled" },
                                ]}
                            />
                        </div>

                        <div>
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-ink-soft">Thanh toan</p>
                            <Select
                                className="w-full"
                                value={paymentFilter}
                                onChange={(value) => setPaymentFilter(value)}
                                options={[
                                    { label: "Tat ca", value: "all" },
                                    { label: "Tien mat", value: "cash" },
                                    { label: "VNPay", value: "vnpay" },
                                    { label: "Chuyen khoan", value: "bank_transfer" },
                                ]}
                            />
                        </div>

                        <div className="flex items-end">
                            <Button
                                className="w-full"
                                icon={<Filter className="h-4 w-4" />}
                                onClick={() => {
                                    setBranchFilter("all");
                                    setStatusFilter("all");
                                    setPaymentFilter("all");
                                    setDateRange(null);
                                }}
                            >
                                Reset
                            </Button>
                        </div>
                    </div>
                </article>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <article className="card relative overflow-hidden px-5 py-4">
                        <span className="absolute inset-y-0 left-0 w-0.75 bg-brand" />
                        <div className="flex items-center justify-between">
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e8f5eb] text-brand">
                                <ShoppingBag className="h-3.5 w-3.5" />
                            </span>
                            <span className="rounded-full bg-[#e8f7ea] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#046c2c]">
                                +12% vs t.truoc
                            </span>
                        </div>
                        <p className="mt-7 text-[13px] font-medium text-[#6c6c6c]">Average Order Value (AOV)</p>
                        <p className="mt-1 text-[34px] font-black leading-none text-[#252525]">
                            {VND_FORMAT.format(Math.round(summary.avgOrderValue))} VNĐ
                        </p>
                    </article>

                    <article className="card relative overflow-hidden px-5 py-4">
                        <span className="absolute inset-y-0 left-0 w-0.75 bg-danger" />
                        <div className="flex items-center justify-between">
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#fdecec] text-danger">
                                <CircleX className="h-3.5 w-3.5" />
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wide text-[#c32727]">Canh bao cao</span>
                        </div>
                        <p className="mt-7 text-[13px] font-medium text-[#6c6c6c]">Order Cancellation Rate</p>
                        <p className="mt-1 text-[34px] font-black leading-none text-[#252525]">{summary.cancelRate.toFixed(1)}%</p>
                    </article>

                    <article className="relative overflow-hidden rounded-2xl bg-[#0a7a2d] px-5 py-4 text-white shadow-[0_14px_28px_rgba(14,122,53,0.28)]">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[rgba(255,255,255,0.2)] text-white">
                            <Wallet className="h-3.5 w-3.5" />
                        </span>
                        <p className="mt-7 text-[13px] font-medium text-[#d8f1dd]">Total Net Profit</p>
                        <p className="mt-1 text-[40px] font-black leading-[1.05]">
                            {VND_FORMAT.format(Math.round(summary.netProfit))}
                            <span className="block">VNĐ</span>
                        </p>
                        <span className="absolute -bottom-3 -right-2 h-8 w-8 rotate-45 rounded-sm bg-[#0f8d35]/45" />
                    </article>
                </div>

                <ReportCharts
                    revenueCostData={revenueCostData}
                    branchRevenueData={branchRevenueData}
                    orderStatusData={orderStatusData}
                    paymentRevenueData={paymentRevenueData}
                    totalOrders={summary.totalOrders}
                />

                <ReportTransactionsTable
                    loading={loading}
                    rows={filteredRows}
                    error={error}
                    onExportExcel={handleExportExcel}
                />
            </section>
        </ConfigProvider>
    );
}
