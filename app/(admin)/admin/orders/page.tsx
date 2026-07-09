"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Calendar,
    ChevronDown,
    Eye,
    FileDown,
    Filter,
    Plus,
    Search,
} from "lucide-react";
import Link from "next/link";

import { getBranches, getOrderDashboardSummary, getOrders } from "@/lib/api";
import { toShortDate, toVnd } from "@/lib/format";
import type { Branch, OrderDetail } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import Pagination from "@/components/ui/pagination";

export default function OrdersPage() {
    const [orders, setOrders] = useState<OrderDetail[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [summary, setSummary] = useState({
        totalOrders: 0,
        todayRevenue: 0,
        totalPending: 0,
        totalShipping: 0,
        totalDelivered: 0,
    });
    const [loading, setLoading] = useState(true);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState("");
    const [branchFilter, setBranchFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const { showToast } = useAppToast();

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
                console.error("Failed to load branch list for orders", error);
            }
        };

        loadBranches();
    }, []);

    useEffect(() => {
        const loadSummary = async () => {
            try {
                setSummaryLoading(true);
                const response = await getOrderDashboardSummary(branchFilter || undefined);
                setSummary({
                    totalOrders: response.totalOrders ?? 0,
                    todayRevenue: response.todayRevenue ?? 0,
                    totalPending: response.totalPending ?? 0,
                    totalShipping: response.totalShipping ?? 0,
                    totalDelivered: response.totalDelivered ?? 0,
                });
            } catch (error) {
                console.error("Failed to load order summary", error);
                setSummary({
                    totalOrders: 0,
                    todayRevenue: 0,
                    totalPending: 0,
                    totalShipping: 0,
                    totalDelivered: 0,
                });
            } finally {
                setSummaryLoading(false);
            }
        };

        loadSummary();
    }, [branchFilter]);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);
                const response = await getOrders(
                    page,
                    limit,
                    undefined,
                    statusFilter || undefined,
                    branchFilter || undefined,
                    searchQuery || undefined
                );
                setOrders(response.data);
                if (response.pagination) {
                    setTotal(response.pagination.total ?? response.data.length);
                    setPages(response.pagination.pages ?? 1);
                } else {
                    setTotal(response.data.length);
                    setPages(1);
                }
            } catch (error) {
                console.error("Failed to load orders page data", error);
                setOrders([]);
                setErrorMessage("Could not load orders. Please try again.");
                showToast("Could not load orders", "error");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [branchFilter, searchQuery, showToast, statusFilter, page, limit]);

    const orderStats = [
        {
            label: "Chờ xác nhận",
            value: summaryLoading ? "..." : summary.totalPending.toString(),
            note: summaryLoading ? "Loading" : `${summary.totalPending} pending`,
            accent: "bg-[#f59e0b]",
            noteStyle: "bg-[#fff5e7] text-[#d97706]",
        },
        {
            label: "Đã hoàn thành",
            value: summaryLoading ? "..." : summary.totalDelivered.toString(),
            note: summaryLoading ? "Loading" : "Đã nhận và vận chuyển",
            accent: "bg-[#3b82f6]",
            noteStyle: "bg-[#eef4ff] text-[#2563eb]",
        },
        {
            label: "Đang vận chuyển",
            value: summaryLoading ? "..." : summary.totalShipping.toString(),
            note: summaryLoading ? "Loading" : "Active deliveries",
            accent: "bg-[#0ea5e9]",
            noteStyle: "bg-[#e0f2fe] text-[#0284c7]",
        },
        {
            label: "Doanh thu hôm nay",
            value: summaryLoading ? "..." : toVnd(summary.todayRevenue),
            note: summaryLoading ? "Loading" : "Live",
            accent: "bg-[#10b981]",
            noteStyle: "bg-[#e9fbf4] text-[#059669]",
        },
        {
            label: "Tổng số đơn hàng",
            value: summaryLoading ? "..." : summary.totalOrders.toString(),
            note: summaryLoading ? "Loading" : "YTD",
            accent: "bg-[#d6d8d5]",
            noteStyle: "bg-[#f3f4f6] text-[#6b7280]",
        },
    ];

    const rows = useMemo(
        () =>
            orders.map((order) => {
                const statusMap: Record<string, { label: string; style: string }> = {
                    delivered: { label: "Completed", style: "bg-[#e9fbf4] text-[#059669]" },
                    confirmed: { label: "Preparing", style: "bg-[#fff5e7] text-[#d97706]" },
                    shipped: { label: "Shipping", style: "bg-[#eef4ff] text-[#2563eb]" },
                    pending: { label: "Pending", style: "bg-[#f3f4f6] text-[#6b7280]" },
                    cancelled: { label: "Canceled", style: "bg-[#ffecec] text-[#dc2626]" },
                };
                const statusDisplay = statusMap[order.status] ?? { label: order.status, style: "bg-[#f3f4f6] text-[#6b7280]" };
                const customerName = order.user?.name ?? "Unknown customer";
                const avatar = customerName
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                return {
                    id: order.order_id,
                    customer: customerName,
                    email: order.user?.email ?? "unknown@example.com",
                    avatar,
                    date: toShortDate(order.create_at),
                    time: new Date(order.create_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
                    branch: order.branch?.name ?? "Unknown branch",
                    total: toVnd(order.total_price),
                    status: statusDisplay.label,
                    statusStyle: statusDisplay.style,
                };
            }),
        [orders]
    );

    return (
        <section className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-extrabold text-ink">Quản lý đơn hàng</h1>
                    <p className="mt-1 text-sm text-ink-soft">
                        Danh sách các đơn hàng.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button className="btn-outline inline-flex items-center gap-2 px-4 py-2 text-sm">
                        <FileDown className="h-4 w-4" />
                        Export CSV
                    </button>
                    {/* <button className="btn-primary inline-flex items-center gap-2 px-5 py-2 text-sm">
                        <Plus className="h-4 w-4" />
                        New Order
                    </button> */}
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                {orderStats.map((stat) => (
                    <article
                        key={stat.label}
                        className="card relative overflow-hidden px-4 py-4"
                    >
                        <span
                            aria-hidden="true"
                            className={`absolute inset-y-0 left-0 w-0.75 ${stat.accent}`}
                        />
                        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-ink-soft">
                            {stat.label}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                            <p className="text-3xl font-extrabold text-ink">{stat.value}</p>
                            <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${stat.noteStyle}`}>
                                {stat.note}
                            </span>
                        </div>
                    </article>
                ))}
            </div>

            <div className="card p-4">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.2fr_auto]">
                    <div className="rounded-xl bg-[#f3f4f2] px-3 py-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-soft">Trạng thái đơn hàng</p>
                        <label className="mt-1 flex w-full items-center justify-between text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={statusFilter}
                                onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
                            >
                                <option value="">Tất cả trạng thái</option>
                                <option value="pending">Đang chờ</option>
                                <option value="confirmed">Đang chuẩn bị</option>
                                <option value="shipped">Đang vận chuyển</option>
                                <option value="delivered">Hoàn thành</option>
                                <option value="cancelled">Đã hủy</option>
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>
                    </div>

                    <div className="rounded-xl bg-[#f3f4f2] px-3 py-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-soft">Chi nhánh</p>
                        <label className="mt-1 flex w-full items-center justify-between text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={branchFilter}
                                onChange={(event) => { setBranchFilter(event.target.value); setPage(1); }}
                            >
                                <option value="">Tất cả chi nhánh</option>
                                {branches.map((branch) => (
                                    <option key={branch.branch_id} value={branch.branch_id}>
                                        {branch.name}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>
                    </div>

                    <div className="rounded-xl bg-[#f3f4f2] px-3 py-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-soft">Date Range</p>
                        <button className="mt-1 flex w-full items-center gap-2 text-sm font-medium text-ink">
                            <Calendar className="h-4 w-4 text-ink-soft" />
                            Current Month
                        </button>
                    </div>

                    <button
                        aria-label="Filter options"
                        className="h-11 w-11 self-end rounded-xl bg-[#e9fbf4] text-brand transition hover:bg-[#d8f6eb]"
                    >
                        <Filter className="mx-auto h-4 w-4" />
                    </button>
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#f3f4f2] px-3 py-2.5">
                    <Search className="h-4 w-4 text-ink-soft" />
                    <input
                        className="w-full bg-transparent text-sm outline-none"
                        placeholder="Search by Order ID or Customer..."
                        value={searchQuery}
                        onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }}
                    />
                </div>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <div className="card overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-line bg-[#f4f5f2] text-[11px] font-bold uppercase tracking-[0.09em] text-ink-soft">
                            <th className="px-5 py-3 text-left">Mã đơn hàng</th>
                            <th className="px-5 py-3 text-left">Khách hàng</th>
                            <th className="px-5 py-3 text-left">Ngày</th>
                            <th className="px-5 py-3 text-left">Chi nhánh</th>
                            <th className="px-5 py-3 text-left">Tổng</th>
                            <th className="px-5 py-3 text-left">Trạng thái</th>
                            <th className="px-5 py-3 text-center">Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={7} className="px-5 py-8 text-center text-ink-soft">Đang tải đơn hàng...</td>
                            </tr>
                        )}
                        {!loading && rows.map((order) => (
                            <tr
                                key={order.id}
                                className="border-b border-line text-[15px] transition-colors hover:bg-[#fafaf8]"
                            >
                                <td className="px-5 py-4 font-mono text-sm font-bold text-brand">
                                    #{order.id}
                                </td>
                                <td className="px-5 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ececec] text-[11px] font-bold text-ink-soft">
                                            {order.avatar}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-ink">{order.customer}</p>
                                            <p className="text-xs text-ink-soft">{order.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-5 py-4">
                                    <p className="font-medium text-ink">{order.date}</p>
                                    <p className="text-xs text-ink-soft">{order.time}</p>
                                </td>
                                <td className="px-5 py-4 text-ink">{order.branch}</td>
                                <td className="px-5 py-4 text-lg font-bold text-[#25313a]">{order.total}</td>
                                <td className="px-5 py-4">
                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${order.statusStyle}`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-5 py-4 text-center">
                                    <Link
                                        href={`/admin/orders/${order.id}`}
                                        className="inline-flex rounded-lg p-1.5 text-ink-soft transition hover:bg-[#edf0ec] hover:text-ink"
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </td>
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr>
                                <td colSpan={7} className="px-5 py-8 text-center text-ink-soft">Không tìm thấy đơn hàng nào.</td>
                            </tr>
                        )}
                    </tbody>
                </table>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#fafbf8] px-5 py-3 text-sm text-ink-soft">
                    <p>Hiển thị {total === 0 ? 0 : (page - 1) * limit + 1} đến {total === 0 ? 0 : Math.min(page * limit, total)} trong tổng số {total} đơn hàng</p>
                    <Pagination page={page} totalPages={pages} onPageChange={setPage} />
                </div>
            </div>
        </section>
    );
}
