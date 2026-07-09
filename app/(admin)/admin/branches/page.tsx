"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CirclePlus, Eye, Pencil, Search, ShieldAlert, Store, Trash2, Users } from "lucide-react";

import { getBranches, getBranchDashboardSummary } from "@/lib/api";
import type { Branch } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import Pagination from "@/components/ui/pagination";

export default function BranchesPage() {
    const [branches, setBranches] = useState<Branch[]>([]);
    const [summary, setSummary] = useState({ totalBranch: 0, totalStaff: 0, maintance: 0 });
    const [loading, setLoading] = useState(true);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
    const { showToast } = useAppToast();

    // pagination state
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);

    useEffect(() => {
        const loadSummary = async () => {
            try {
                setSummaryLoading(true);
                const summaryRes = await getBranchDashboardSummary();
                setSummary({
                    totalBranch: summaryRes.totalBranch ?? 0,
                    totalStaff: summaryRes.totalStaff ?? 0,
                    maintance: summaryRes.maintance ?? 0,
                });
            } catch (error) {
                console.error("Failed to load branch summary", error);
                setSummary({ totalBranch: 0, totalStaff: 0, maintance: 0 });
            } finally {
                setSummaryLoading(false);
            }
        };

        loadSummary();
    }, []);

    useEffect(() => {
        const loadBranches = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);
                const branchRes = await getBranches(
                    page,
                    limit,
                    searchQuery || undefined,
                    statusFilter === "all" ? undefined : statusFilter
                );
                setBranches(branchRes.data);
                if (branchRes.pagination) {
                    setTotal(branchRes.pagination.total ?? branchRes.data.length);
                    setPages(branchRes.pagination.pages ?? 1);
                } else {
                    setTotal(branchRes.data.length);
                    setPages(1);
                }
            } catch (error) {
                console.error("Failed to load branches page data", error);
                setBranches([]);
                setErrorMessage("Could not load branches. Please try again.");
                showToast("Could not load branches", "error");
            } finally {
                setLoading(false);
            }
        };

        loadBranches();
    }, [searchQuery, showToast, statusFilter, page, limit]);

    const branchRows = branches.map((branch, index) => {
        return {
            id: branch.branch_id,
            name: branch.name,
            type: "Retail Branch",
            location: `${branch.street}, ${branch.district}, ${branch.city}`,
            openingHours: `${branch.openTime} - ${branch.closeTime}`,
            status: branch.isActive ? "Active" : "Inactive",
        };
    });

    const branchStats = [
        { label: "Tổng chi nhánh", value: summaryLoading ? "..." : summary.totalBranch.toString(), tone: "border-l-brand", icon: Store },
        { label: "Tổng nhân viên", value: summaryLoading ? "..." : summary.totalStaff.toString(), tone: "border-l-[#ef5da8]", icon: Users },
        { label: "Bảo trì", value: summaryLoading ? "..." : summary.maintance.toString(), tone: "border-l-[#ff8d2a]", icon: ShieldAlert },
    ];

    return (
        <section className="space-y-6">
            <div className="space-y-1">
                <p className="text-sm font-semibold text-brand">Quản lý chi nhánh</p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-5xl font-extrabold text-ink">Quản lý chi nhánh</h1>
                        <p className="mt-1 text-sm text-ink-soft">Danh sách các chi nhánh.</p>
                    </div>
                    <p className="text-sm font-bold uppercase tracking-wide text-ink-soft">Tổng quan / <span className="text-brand">Chi nhánh</span></p>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {branchStats.map((stat) => (
                    <article key={stat.label} className={`card border-l-4 p-4 ${stat.tone}`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{stat.label}</p>
                                <p className="mt-2 text-4xl font-extrabold text-ink">{stat.value}</p>
                            </div>
                            <span className="rounded-lg bg-[#f3f7f3] p-1.5 text-brand">
                                <stat.icon className="h-4 w-4" />
                            </span>
                        </div>
                    </article>
                ))}
            </div>

            <div className="card flex flex-wrap items-center gap-2 p-3">
                <label className="flex min-w-72 flex-1 items-center gap-2 rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink-soft">
                    <Search className="h-4 w-4" />
                    <input
                        className="w-full bg-transparent outline-none"
                        placeholder="Search branch ID, name or location..."
                        value={searchQuery}
                        onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }}
                    />
                </label>
                <div className="flex items-center rounded-lg bg-[#f2f4f1] p-1">
                    <button
                        className={`rounded-md px-3 py-1.5 text-sm font-semibold ${statusFilter === "all" ? "bg-white text-brand shadow-sm" : "text-ink-soft"}`}
                        onClick={() => { setStatusFilter("all"); setPage(1); }}
                    >
                        All
                    </button>
                    <button
                        className={`rounded-md px-3 py-1.5 text-sm font-semibold ${statusFilter === "active" ? "bg-white text-brand shadow-sm" : "text-ink-soft"}`}
                        onClick={() => { setStatusFilter("active"); setPage(1); }}
                    >
                        Active
                    </button>
                    <button
                        className={`rounded-md px-3 py-1.5 text-sm font-semibold ${statusFilter === "inactive" ? "bg-white text-brand shadow-sm" : "text-ink-soft"}`}
                        onClick={() => { setStatusFilter("inactive"); setPage(1); }}
                    >
                        Inactive
                    </button>
                </div>
                <Link href="/admin/branches/new" className="btn-primary ml-auto inline-flex items-center gap-2">
                    <CirclePlus className="h-4 w-4" />
                    Thêm mới chi nhánh
                </Link>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <article className="card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="bg-[#f7f8f6] text-xs uppercase tracking-wide text-ink-soft">
                                <th className="px-4 py-3">Mã chi nhánh</th>
                                <th className="px-4 py-3">Tên chi nhánh</th>
                                <th className="px-4 py-3">Vị trí</th>
                                <th className="px-4 py-3">Thời gian mở cửa</th>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-ink-soft">Đang tải chi nhánh...</td>
                                </tr>
                            )}
                            {!loading && branchRows.map((row) => (
                                <tr key={row.id} className="border-t border-line">
                                    <td className="px-4 py-4 font-semibold text-ink-soft">{row.id}</td>
                                    <td className="px-4 py-4">
                                        <p className="font-bold text-ink">{row.name}</p>
                                        <p className="text-xs text-ink-soft">{row.type}</p>
                                    </td>
                                    <td className="max-w-56 px-4 py-4 text-ink-soft">{row.location}</td>
                                    <td className="px-4 py-4 font-semibold text-ink">{row.openingHours}</td>
                                    <td className="px-4 py-4">
                                        <span
                                            className={`badge ${row.status === "Active"
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-600"
                                                }`}
                                        >
                                            {row.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4">
                                        <div className="flex items-center gap-2 text-ink-soft">
                                            <Link href={`/admin/branches/${row.id}`} className="rounded p-1 hover:bg-[#f3f5f1]">
                                                <Eye className="h-4 w-4" />
                                            </Link>
                                            <Link href={`/admin/branches/${row.id}/edit`} className="rounded p-1 hover:bg-[#f3f5f1]">
                                                <Pencil className="h-4 w-4" />
                                            </Link>
                                            <button className="rounded p-1 text-danger hover:bg-rose-50">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {!loading && branchRows.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-ink-soft">Không tìm thấy chi nhánh nào.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-ink-soft">
                    <p>Hiển thị {total === 0 ? 0 : (page - 1) * limit + 1}-{total === 0 ? 0 : Math.min(page * limit, total)} trong tổng số {total} mục</p>
                    <Pagination page={page} totalPages={pages} onPageChange={setPage} />
                </div>
            </article>
        </section>
    );
}
