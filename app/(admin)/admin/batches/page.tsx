"use client";

import { useEffect, useMemo, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import {
    Ban,
    Boxes,
    ChevronDown,
    CirclePlus,
    Eye,
    Filter,
    PackageCheck,
    Pencil,
    Search,
    Trash2,
    TriangleAlert,
} from "lucide-react";
import Link from "next/link";

import { deleteBatch, getAuthUser, getBatchDashboardSummary, getBatches, getBranches, getUser } from "@/lib/api";
import type { AuthUser } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { BatchDashboardSummary, BatchDetail, Branch } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import Pagination from "@/components/ui/pagination";

export default function BatchesPage() {
    const [authUser, setAuthUser] = useState<AuthUser | null>(null);
    const [resolvedBranchId, setResolvedBranchId] = useState("");
    const [batches, setBatches] = useState<BatchDetail[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [summary, setSummary] = useState<BatchDashboardSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [branchFilter, setBranchFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [importDateFilter, setImportDateFilter] = useState("");
    const [manufactureDateFilter, setManufactureDateFilter] = useState("");
    const [expirationDateFilter, setExpirationDateFilter] = useState("");
    const { showToast } = useAppToast();

    // pagination state
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);

    const normalizeBranchToken = (value?: string | null) => {
        const raw = String(value ?? "").trim().toLowerCase();
        if (!raw) return "";
        const token = raw.replace(/^br-/, "").replace(/^branch-/, "");
        const numeric = Number(token);
        if (Number.isFinite(numeric)) return String(numeric);
        return token;
    };

    const refreshBatches = async () => {
        try {
            setLoading(true);
            setErrorMessage(null);
            const response = await getBatches(
                page,
                limit,
                branchFilter || undefined,
                statusFilter || undefined,
                searchQuery || undefined,
                undefined,
                importDateFilter || undefined,
                manufactureDateFilter || undefined,
                expirationDateFilter || undefined
            );
            setBatches(response.data);
            if (response.pagination) {
                setTotal(response.pagination.total ?? response.data.length);
                setPages(response.pagination.pages ?? 1);
            } else {
                setTotal(response.data.length);
                setPages(1);
            }
        } catch (error) {
            console.error("Failed to load batches page data", error);
            setBatches([]);
            setErrorMessage("Could not load batches. Please try again.");
            showToast("Could not load batches", "error");
        } finally {
            setLoading(false);
        }
    };

    const canEditBatch = (batchBranchId?: string) => {
        if (!authUser) return true;
        if (authUser.role === "admin" || authUser.role === "manager") return true;
        if (authUser.role !== "staff" && authUser.role !== "employee") return true;

        const userBranchToken = normalizeBranchToken(resolvedBranchId || authUser.branchId);
        const batchBranchToken = normalizeBranchToken(batchBranchId);
        if (!userBranchToken || !batchBranchToken) return false;
        return userBranchToken === batchBranchToken;
    };

    useEffect(() => {
        const sessionUser = getAuthUser();
        setAuthUser(sessionUser);
        setResolvedBranchId(sessionUser?.branchId ?? "");
    }, []);

    useEffect(() => {
        const resolveBranch = async () => {
            if (!authUser?.id || authUser.role === "admin" || authUser.role === "manager" || resolvedBranchId) return;
            try {
                const response = await getUser(authUser.id);
                setResolvedBranchId(response.data?.branch?.branch_id ?? authUser.branchId ?? "");
            } catch (error) {
                console.error("Failed to resolve staff branch for batch permissions", error);
            }
        };

        void resolveBranch();
    }, [authUser, resolvedBranchId]);

    useEffect(() => {
        const loadBranches = async () => {
            try {
                const response = await getBranches(1, 200);
                setBranches(response.data);
            } catch (error) {
                console.error("Failed to load branch filters", error);
            }
        };

        loadBranches();
    }, []);

    useEffect(() => {
        const loadSummary = async () => {
            try {
                setSummaryLoading(true);
                const response = await getBatchDashboardSummary(branchFilter || undefined);
                setSummary(response);
            } catch (error) {
                console.error("Failed to load batch summary", error);
                setSummary(null);
            } finally {
                setSummaryLoading(false);
            }
        };

        loadSummary();
    }, [branchFilter]);

    useEffect(() => {
        void refreshBatches();
    }, [branchFilter, searchQuery, importDateFilter, manufactureDateFilter, expirationDateFilter, showToast, statusFilter, page, limit]);

    const batchStats = [
        {
            icon: Boxes,
            label: "Tổng lô hàng",
            value: summaryLoading ? "..." : (summary?.totalBatches ?? 0).toLocaleString("en-US"),
            tone: "text-ink",
            borderColor: "border-brand",
        },
        {
            icon: PackageCheck,
            label: "Đang lưu kho",
            value: summaryLoading ? "..." : (summary?.inWarehouseQuantity ?? 0).toLocaleString("en-US"),
            tone: "text-mint",
            borderColor: "border-mint",
        },
        {
            icon: TriangleAlert,
            label: "Sắp hết hạn",
            value: summaryLoading ? "..." : (summary?.expiringCount ?? 0).toLocaleString("en-US"),
            tone: "text-[#b06b24]",
            borderColor: "border-amber",
        },
        {
            icon: Ban,
            label: "Hết hạn",
            value: summaryLoading ? "..." : (summary?.expiredCount ?? 0).toLocaleString("en-US"),
            tone: "text-rose",
            borderColor: "border-rose",
        },
    ];

    const rows = useMemo(
        () =>
            batches.map((batch) => {
                const now = new Date();
                const expiryDate = new Date(batch.expiration_date);
                const diffDays = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                const expiryLabel = diffDays < 0
                    ? "Expired"
                    : diffDays <= 3
                        ? `${diffDays} days left`
                        : expiryDate.toLocaleDateString("en-GB");

                return {
                    id: batch.batch_id,
                    product: batch.product?.name ?? "Unknown product",
                    supplier: batch.supplier?.name ?? "Unknown supplier",
                    importPrice: toVnd(batch.import_price),
                    sellingPrice: toVnd(batch.sell_price),
                    stock: batch.amount,
                    remain: batch.remain || 0,
                    stockBase: Math.max(batch.amount, 1) + 200,
                    expiry: expiryLabel,
                    expiryTone: diffDays <= 3 ? "bg-[#fff1df] text-[#b06b24]" : undefined,
                    branch: batch.branch?.name ?? "Unknown branch",
                    branchId: batch.branch?.branch_id ?? batch.branch_id,
                    image: batch.product?.url_image ?? "https://images.unsplash.com/photo-1447175008436-054170c2e979?w=120&h=120&fit=crop",
                    routeId: batch.batch_id,
                };
            }),
        [batches]
    );

    const handleDeleteBatch = async (batchId: string, batchBranchId?: string) => {
        if (!canEditBatch(batchBranchId)) {
            const userBranchLabel = resolvedBranchId || authUser?.branchId || "không xác định";
            const batchBranchLabel = branches.find((branch) => branch.branch_id === batchBranchId)?.name || batchBranchId || "không xác định";
            const message = `Nhân viên chi nhánh ${userBranchLabel} không được xóa lô hàng của chi nhánh ${batchBranchLabel}.`;
            showToast(message, "error");
            window.alert(message);
            return;
        }

        const confirmed = window.confirm("Bạn có chắc muốn xóa lô hàng này không?");
        if (!confirmed) return;

        try {
            setLoading(true);
            await deleteBatch(batchId);
            showToast("Xóa lô hàng thành công", "success");
            await refreshBatches();
        } catch (error) {
            console.error("Failed to delete batch", error);
            showToast("Không thể xóa lô hàng", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="space-y-5">
            <AdminPageHeader
                eyebrow="Inventory"
                title="Quản Lý Lô Hàng"
                description="Theo dõi và quản lý các lô hàng nhập kho của toàn hệ thống."
                action={
                    <Link
                        href="/admin/batches/new"
                        className="btn-primary flex items-center gap-1.5"
                    >
                        <CirclePlus className="h-4 w-4" />
                        Nhập lô hàng mới
                    </Link>
                }
            />


            {/* <div className="flex justify-end">
                <Link href="/admin/batches/new" className="btn-primary inline-flex items-center gap-1.5">
                    <CirclePlus className="h-4 w-4" />
                    Nhap Lo Hang Moi
                </Link>
            </div> */}

            <div className="grid gap-4 md:grid-cols-4">
                {batchStats.map((stat, idx) => {
                    const Icon = stat.icon;
                    return (
                        <div key={idx} className={`card border-l-4 ${stat.borderColor} p-4`}>
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium uppercase tracking-widest text-ink-soft">
                                        {stat.label}
                                    </p>
                                    <p className={`mt-2 text-4xl font-black ${stat.tone}`}>{stat.value}</p>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <Icon className={`h-6 w-6 ${stat.tone}`} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="card p-3">
                <div className="grid gap-2 md:grid-cols-[1.5fr_0.4fr_0.4fr_auto]">
                    <div className="flex items-center gap-2 rounded-lg border border-line bg-[#f8f9f7] px-3 py-2">
                        <Search className="h-4 w-4 text-ink-soft" />
                        <input
                            className="w-full bg-transparent text-sm outline-none"
                            placeholder="Tim theo ID lo hang hoac ten san pham..."
                            value={searchQuery}
                            onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }}
                        />
                    </div>
                    <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                        <select
                            className="bg-transparent outline-none"
                            value={branchFilter}
                            onChange={(event) => { setBranchFilter(event.target.value); setPage(1); }}
                        >
                            <option value="">Chi nhánh</option>
                            {branches.map((branch) => (
                                <option key={branch.branch_id} value={branch.branch_id}>
                                    {branch.name}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>
                    <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                        <select
                            className="bg-transparent outline-none"
                            value={statusFilter}
                            onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
                        >
                            <option value="">Trạng thái</option>
                            <option value="in_stock">Còn hàng</option>
                            <option value="out_of_stock">Hết hàng</option>
                            <option value="expiring">Sắp hết hạn</option>
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>
                    <button
                        className="inline-flex items-center justify-center rounded-lg border border-line bg-white px-3 text-ink-soft"
                        onClick={() => {
                            setSearchQuery("");
                            setBranchFilter("");
                            setStatusFilter("");
                            setImportDateFilter("");
                            setManufactureDateFilter("");
                            setExpirationDateFilter("");
                        }}
                    >
                        <Filter className="h-4 w-4" />
                    </button>
                </div>
                <div className="mt-3 grid gap-2 md:grid-cols-3">
                    <label className="rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink">
                        <span className="block text-xs font-semibold uppercase tracking-widest text-ink-soft">Import Date</span>
                        <input
                            type="date"
                            className="mt-2 w-full bg-transparent text-sm outline-none"
                            value={importDateFilter}
                            onChange={(event) => {
                                setImportDateFilter(event.target.value);
                                setPage(1);
                            }}
                        />
                    </label>
                    <label className="rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink">
                        <span className="block text-xs font-semibold uppercase tracking-widest text-ink-soft">Manufacture Date</span>
                        <input
                            type="date"
                            className="mt-2 w-full bg-transparent text-sm outline-none"
                            value={manufactureDateFilter}
                            onChange={(event) => {
                                setManufactureDateFilter(event.target.value);
                                setPage(1);
                            }}
                        />
                    </label>
                    <label className="rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink">
                        <span className="block text-xs font-semibold uppercase tracking-widest text-ink-soft">Expiration Date</span>
                        <input
                            type="date"
                            className="mt-2 w-full bg-transparent text-sm outline-none"
                            value={expirationDateFilter}
                            onChange={(event) => {
                                setExpirationDateFilter(event.target.value);
                                setPage(1);
                            }}
                        />
                    </label>
                </div>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <div className="card overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-line bg-[#f8f9f7]">
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Batch ID</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Sản phẩm</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Nhà cung cấp</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Giá nhập / bán</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Tồn kho</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Hạn sử dụng</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Chi nhánh</th>
                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={8} className="px-4 py-8 text-center text-ink-soft">Loading batches...</td>
                            </tr>
                        )}
                        {!loading && rows.map((batch) => (
                            <tr key={batch.routeId} className="border-b border-line transition-colors hover:bg-[#f8f9f7]">
                                <td className="px-4 py-3 font-mono text-xs font-semibold text-brand">#{batch.id}</td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-md bg-cover bg-center" style={{ backgroundImage: `url(${batch.image})` }} />
                                        <p className="font-semibold leading-tight text-ink">{batch.product}</p>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-ink">{batch.supplier}</td>
                                <td className="px-4 py-3">
                                    <p className="font-semibold text-ink">{batch.importPrice}</p>
                                    <p className="text-xs font-semibold text-brand">{batch.sellingPrice}</p>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="w-22.5 space-y-1">
                                        <div className="h-1.5 rounded-full bg-[#e8e8e7]">
                                            <div
                                                className="h-full rounded-full bg-brand"
                                                style={{ width: `${Math.round((batch.remain / batch.stock) * 100)}%` }}
                                            />
                                        </div>
                                        <p className="text-xs font-semibold text-ink">{batch.remain} units</p>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${batch.expiryTone ?? "bg-[#f2f2f1] text-ink-soft"}`}>
                                        {batch.expiry}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-ink-soft">{batch.branch}</td>
                                <td className="px-4 py-3">
                                    <div className="grid grid-cols-3 items-center justify-items-center gap-2 justify-self-center">
                                        <Link href={`/admin/batches/${batch.routeId}`} className="rounded-lg p-1.5 hover:bg-brand/10">
                                            <Eye className="h-4 w-4 text-ink-soft hover:text-brand" />
                                        </Link>
                                        {canEditBatch(batch.branchId) ? (
                                            <Link href={`/admin/batches/${batch.routeId}/edit`} className="rounded-lg p-1.5 hover:bg-brand/10">
                                                <Pencil className="h-4 w-4 text-ink-soft hover:text-brand" />
                                            </Link>
                                        ) : (
                                            <span className="invisible rounded-lg p-1.5">
                                                <Pencil className="h-4 w-4" />
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            className="rounded-lg p-1.5 hover:bg-rose/10"
                                            onClick={() => void handleDeleteBatch(batch.routeId, batch.branchId)}
                                        >
                                            <Trash2 className="h-4 w-4 text-ink-soft hover:text-rose" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr>
                                <td colSpan={8} className="px-4 py-8 text-center text-ink-soft">No batches found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#f8f9f7] px-4 py-3 text-xs text-ink-soft">
                    <span>Hiển thị {total === 0 ? 0 : (page - 1) * limit + 1}-{total === 0 ? 0 : Math.min(page * limit, total)} trong số {total} lô hàng</span>
                    <Pagination page={page} totalPages={pages} onPageChange={setPage} />
                </div>
            </div>
        </section>
    );
}
