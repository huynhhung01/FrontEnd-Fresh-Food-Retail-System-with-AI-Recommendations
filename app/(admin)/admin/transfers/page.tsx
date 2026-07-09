"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, CirclePlus, Download, Filter, Search } from "lucide-react";

import { deleteStockTransfer, getBranches, getStockTransferItems, getStockTransfers } from "@/lib/api";
import type { Branch, StockTransfer, StockTransferItem } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import type { TransferRow, TransferStatus } from "@/components/admin/transfers/transfer-model";
import Pagination from "@/components/ui/pagination";

const TransferTable = dynamic(
    () => import("@/components/admin/transfers/transfer-table"),
    {
        ssr: false,
        loading: () => (
            <article className="card p-5 text-sm text-ink-soft">
                Đang tải danh sách chuyển hàng...
            </article>
        ),
    }
);

function mapStockTransfersToRows(transfers: StockTransfer[], items: StockTransferItem[]): TransferRow[] {
    const quantityByTransferId = new Map<string, number>();

    items.forEach((item) => {
        const transferId = item.stockTransfer?.stockTransferId;
        if (!transferId) return;
        quantityByTransferId.set(transferId, (quantityByTransferId.get(transferId) ?? 0) + item.quantity);
    });

    return transfers.map((transfer) => {
        const createdAt = new Date(transfer.createAt || new Date().toISOString());

        return {
            key: transfer.stockTransferId,
            transferId: transfer.stockTransferId,
            createdDate: createdAt.toLocaleDateString("vi-VN"),
            sourceWarehouse: transfer.fromBranch?.name || "Kho nguon",
            destinationWarehouse: transfer.toBranch?.name || "Kho dich",
            quantity: quantityByTransferId.get(transfer.stockTransferId) ?? 0,
            creator: {
                name: transfer.createdBy?.name || "Nguoi tao",
                avatar: transfer.createdBy?.avatar,
            },
            status: transfer.status as TransferStatus,
            createdAt,
            transferOrderId: transfer.stockTransferId,
        };
    });
}

export default function TransfersManagementPage() {
    const router = useRouter();
    const { showToast } = useAppToast();
    const [loading, setLoading] = useState(true);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [allTransfers, setAllTransfers] = useState<TransferRow[]>([]);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [deletingTransferId, setDeletingTransferId] = useState<string | null>(null);

    const [searchQuery, setSearchQuery] = useState("");

    const [sourceFilter, setSourceFilter] = useState<string>("");
    const [destinationFilter, setDestinationFilter] = useState<string>("");
    const [statusFilter, setStatusFilter] = useState<TransferStatus | "">("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    // pagination state
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);

    useEffect(() => {
        const loadBranches = async () => {
            try {
                const response = await getBranches(1, 200);
                setBranches(response.data);
            } catch (error) {
                console.error("Failed to load branches for transfer filters", error);
            }
        };

        void loadBranches();
    }, []);

    const stockTransferIdFilter = (() => {
        const trimmed = searchQuery.trim();
        if (!trimmed) return "";
        const match = trimmed.match(/^st[-_]?([0-9]+)$/i);
        if (match) return match[1];
        if (/^[0-9]+$/.test(trimmed)) return trimmed;
        return "";
    })();

    const loadTransfers = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMessage(null);

            const transferRes = await getStockTransfers(page, limit, {
                ...(stockTransferIdFilter ? { stockTransferId: stockTransferIdFilter } : {}),
                ...(sourceFilter ? { fromBranchId: sourceFilter } : {}),
                ...(destinationFilter ? { toBranchId: destinationFilter } : {}),
                ...(statusFilter ? { status: statusFilter } : {}),
            });

            const itemResponses = await Promise.all(
                transferRes.data.map((transfer) =>
                    getStockTransferItems(1, 200, { stockTransferId: transfer.stockTransferId }).catch(() => ({ data: [] as StockTransferItem[] }))
                )
            );

            const allItems = itemResponses.flatMap((response) => response.data ?? []);

            setAllTransfers(mapStockTransfersToRows(transferRes.data, allItems));
            if (transferRes.pagination) {
                setTotal(transferRes.pagination.total ?? transferRes.data.length);
                setPages(transferRes.pagination.pages ?? 1);
            } else {
                setTotal(transferRes.data.length);
                setPages(1);
            }
        } catch (err) {
            console.error("Failed to load transfers", err);
            setAllTransfers([]);
            setErrorMessage("Could not load stock transfers. Please try again.");
            showToast("Could not load stock transfers", "error");
        } finally {
            setLoading(false);
        }
    }, [destinationFilter, limit, page, showToast, sourceFilter, statusFilter, stockTransferIdFilter]);

    useEffect(() => {
        void loadTransfers();
    }, [loadTransfers]);

    const handleDeleteTransfer = async (transferId: string) => {
        const transfer = allTransfers.find((item) => item.transferOrderId === transferId);
        if (transfer?.status !== "pending") {
            showToast("Chỉ có thể xóa lệnh chuyển hàng ở trạng thái chờ xử lý", "error");
            return;
        }

        const confirmed = window.confirm("Bạn có chắc muốn xóa lệnh chuyển hàng này không?");
        if (!confirmed) return;

        try {
            setDeletingTransferId(transferId);
            await deleteStockTransfer(transferId);
            showToast("Xóa lệnh chuyển hàng thành công", "success");

            if (allTransfers.length === 1 && page > 1) {
                setPage((prev) => Math.max(1, prev - 1));
                return;
            }

            await loadTransfers();
        } catch (error) {
            console.error("Failed to delete stock transfer", error);
            showToast("Không thể xóa lệnh chuyển hàng", "error");
        } finally {
            setDeletingTransferId(null);
        }
    };

    const filteredTransfers = useMemo(() => {
        return allTransfers.filter((transfer) => {
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                const matched =
                    transfer.transferId.toLowerCase().includes(q) ||
                    transfer.sourceWarehouse.toLowerCase().includes(q) ||
                    transfer.destinationWarehouse.toLowerCase().includes(q) ||
                    transfer.creator.name.toLowerCase().includes(q);
                if (!matched) return false;
            }

            const created = transfer.createdAt.getTime();

            if (fromDate) {
                const from = new Date(fromDate).setHours(0, 0, 0, 0);
                if (created < from) return false;
            }

            if (toDate) {
                const to = new Date(toDate).setHours(23, 59, 59, 999);
                if (created > to) return false;
            }


            return true;
        });
    }, [allTransfers, sourceFilter, destinationFilter, statusFilter, searchQuery, fromDate, toDate]);

    const totalTransfers = filteredTransfers.length;
    const lastMonthDate = new Date();
    lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
    const lastMonthTransfers = allTransfers.filter(
        (t) => t.createdAt < lastMonthDate
    ).length;

    const growthPercent = lastMonthTransfers
        ? Math.round(
            ((totalTransfers - lastMonthTransfers) / lastMonthTransfers) * 100
        )
        : 0;

    const sourceOptions = useMemo(() => branches, [branches]);
    const destinationOptions = useMemo(() => branches, [branches]);

    const handleResetFilters = () => {
        setSourceFilter("");
        setDestinationFilter("");
        setStatusFilter("");
        setSearchQuery("");
        setFromDate("");
        setToDate("");
        setPage(1);
    };

    const handleExportExcel = async () => {
        try {
            const XLSX = await import("xlsx");
            const data = filteredTransfers.map((t, idx) => ({
                "STT": idx + 1,
                "Lệnh điều phối": t.transferId,
                "Ngày tạo": t.createdDate,
                "Kho xuất": t.sourceWarehouse,
                "Kho nhập": t.destinationWarehouse,
                "Số lượng": t.quantity,
                "Người tạo": t.creator.name,
                "Trạng thái": t.status,
            }));
            const sheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, sheet, "transfers");
            const excel = XLSX.write(workbook, {
                bookType: "xlsx",
                type: "array",
            });
            const blob = new Blob([excel], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `transfers-${new Date().toISOString().split("T")[0]}.xlsx`;
            anchor.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Failed to export", err);
        }
    };

    return (
        <section className="space-y-5">
            {/* Header and Stats */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-ink">Quản lý chuyển hàng</h1>
                    <p className="text-sm text-ink-soft mt-1">
                        Theo dõi và quản lý các lệnh chuyển hàng giữa các kho
                    </p>
                </div>
                <button className="btn-primary inline-flex items-center gap-1.5" onClick={() => router.push("/admin/transfers/new")}>
                    <CirclePlus className="h-4 w-4" />
                    Tạo mới
                </button>
            </div>

            {/* Filters and Stats */}
            <div className="card p-3">
                <div className="grid gap-2 lg:grid-cols-[1fr_1fr_0.8fr_0.8fr_0.8fr_auto]">
                    <div className="flex items-center gap-2 rounded-lg border border-line bg-[#f8f9f7] px-3 py-2">
                        <Search className="h-4 w-4 text-ink-soft" />
                        <input
                            className="w-full bg-transparent text-sm outline-none"
                            placeholder="Tim theo ma lenh, kho, nguoi tao..."
                            value={searchQuery}
                            onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }}
                        />
                    </div>

                    <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                        <select className="w-full bg-transparent outline-none" value={sourceFilter} onChange={(event) => { setSourceFilter(event.target.value); setPage(1); }}>
                            <option value="">Kho xuất</option>
                            {sourceOptions.map((branch) => (
                                <option key={branch.branch_id} value={branch.branch_id}>{branch.name}</option>
                            ))}
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>

                    <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                        <select className="w-full bg-transparent outline-none" value={destinationFilter} onChange={(event) => { setDestinationFilter(event.target.value); setPage(1); }}>
                            <option value="">Kho nhập</option>
                            {destinationOptions.map((branch) => (
                                <option key={branch.branch_id} value={branch.branch_id}>{branch.name}</option>
                            ))}
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>

                    <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                        <select className="w-full bg-transparent outline-none" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as TransferStatus | ""); setPage(1); }}>
                            <option value="">Trạng thái</option>
                            <option value="pending">Cho xử lý</option>
                            <option value="approved">Đã duyệt</option>
                            <option value="shipping">Đang giao</option>
                            <option value="completed">Hoàn thành</option>
                            <option value="cancelled">Đã hủy</option>
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>

                    <div className="grid grid-cols-2 gap-1">
                        <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="rounded-lg border border-line bg-[#f8f9f7] px-2 py-2 text-sm text-ink outline-none" />
                        <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="rounded-lg border border-line bg-[#f8f9f7] px-2 py-2 text-sm text-ink outline-none" />
                    </div>

                    <button className="inline-flex items-center justify-center rounded-lg border border-line bg-white px-3 text-ink-soft" type="button" onClick={handleResetFilters}>
                        <Filter className="h-4 w-4" />
                    </button>
                </div>

                {/* Stats Card */}
                <div className="mt-4 bg-linear-to-r from-brand to-brand/80 rounded-lg p-6 text-white">
                    <span className="inline-block px-3 py-1 bg-white/20 rounded text-xs font-medium mb-2">
                        Thống kê
                    </span>
                    <h3 className="text-2xl font-bold mb-2">Tổng luân chuyển</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-bold">{totalTransfers}</span>
                        <span className="text-sm font-medium opacity-90">lệnh</span>
                    </div>
                    <p className="text-sm opacity-75 mt-2">
                        +{growthPercent}% so với tháng trước
                    </p>
                </div>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            {/* Table Section */}
            <div className="card">
                <div className="p-6 border-b border-surface-soft flex items-center justify-between">
                    <h2 className="text-xl font-bold text-ink">Danh sách lệnh điều phối</h2>
                    <div className="flex items-center gap-2">
                        <button className="btn-outline inline-flex items-center gap-2 px-4 py-2 text-sm" onClick={handleExportExcel}>
                            <Download className="h-4 w-4" />
                            Xuất
                        </button>
                        <button className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm" onClick={() => router.push("/admin/transfers/new")}>
                            <CirclePlus className="h-4 w-4" />
                            Tạo mới
                        </button>
                    </div>
                </div>

                <div className="p-6">
                    <TransferTable
                        data={filteredTransfers}
                        loading={loading}
                        deletingTransferId={deletingTransferId}
                        onDeleteTransfer={handleDeleteTransfer}
                    />
                </div>
                <div className="p-4 flex items-center justify-between text-sm text-ink">
                    <span>Hiển thị {total === 0 ? 0 : (page - 1) * limit + 1}-{total === 0 ? 0 : Math.min(page * limit, total)} trong số {total} lệnh</span>
                    <Pagination page={page} totalPages={pages} onPageChange={setPage} />
                </div>
            </div>
        </section>
    );
}
