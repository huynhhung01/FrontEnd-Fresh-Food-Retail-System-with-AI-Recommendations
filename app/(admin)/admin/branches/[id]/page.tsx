"use client";

import { useEffect, useState } from "react";
import { Box, Circle, Mail, MapPin, Pencil, Phone, ShoppingBag, Store, ToggleRight, UserRound } from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { getBranch, getBranchDashboardSummary, getUsers, updateBranch } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { Branch, BranchDashboardSummary, User } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

export default function BranchDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";

    const [branch, setBranch] = useState<Branch | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [summary, setSummary] = useState<BranchDashboardSummary | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const { showToast } = useAppToast();

    useEffect(() => {
        const loadData = async () => {
            try {
                const [branchRes, summaryRes, usersRes] = await Promise.all([
                    getBranch(id),
                    getBranchDashboardSummary(id),
                    getUsers(1, 200, undefined, undefined, undefined, undefined, id),
                ]);
                setBranch(branchRes.data);
                setSummary(summaryRes);
                setUsers(usersRes.data);
            } catch (error) {
                console.error("Failed to load branch detail", error);
            }
        };

        loadData();
    }, [id]);

    if (!branch) {
        return <div className="py-8 text-center text-ink-soft">Loading branch detail...</div>;
    }

    const nextStatus = !branch.isActive;

    const handleConfirmStatusUpdate = async () => {
        try {
            setUpdatingStatus(true);
            await updateBranch(id, { isActive: nextStatus });
            setBranch((prev) => (prev ? { ...prev, isActive: nextStatus } : prev));
            setIsConfirmModalOpen(false);
            showToast(`Branch đã được ${nextStatus ? "kích hoạt" : "tạm ngưng"}.`, "success");
        } catch (error) {
            console.error("Failed to update branch status", error);
            showToast("Không thể cập nhật trạng thái branch", "error");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const staffCount = users.filter((user) => user.role === "employee" || user.role === "admin").length;
    const branchStaff = users.filter((user) => user.role === "staff" || user.role === "manager" || user.role === "employee");
    const manager = users.find((user) => user.role === "manager" || user.role === "admin") ?? branchStaff[0];
    const topSellingProducts = summary?.topSellingProducts ?? (summary?.topSellingProduct ? [summary.topSellingProduct] : []);
    const branchAddress = [branch.street, branch.ward, branch.district, branch.city].filter(Boolean).join(", ");

    return (
        <section className="space-y-5">
            <div className="space-y-2">
                <p className="text-sm font-semibold text-brand">Branch Management</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-ink-soft">Home &gt; Branches &gt; {branch.name}</p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsConfirmModalOpen(true)}
                            disabled={updatingStatus}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide transition ${branch.isActive
                                ? "border-brand/20 bg-brand-soft text-brand hover:bg-[#dff0dc]"
                                : "border-[#f2d8b3] bg-[#fff4e3] text-[#a56216] hover:bg-[#ffe8c5]"
                                } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                            <Circle className={`h-2.5 w-2.5 ${branch.isActive ? "fill-brand text-brand" : "fill-[#a56216] text-[#a56216]"}`} />
                            {branch.isActive ? "Active Status" : "Inactive Status"}
                            <ToggleRight className="h-4 w-4" />
                        </button>
                        <Link href={`/admin/branches/${id}/edit`} className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2">
                            <Pencil className="h-4 w-4" />
                            Edit Branch
                        </Link>
                    </div>
                </div>
            </div>

            {isConfirmModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl">
                        <h3 className="text-xl font-extrabold text-ink">Xác nhận cập nhật trạng thái</h3>
                        <p className="mt-3 text-sm text-ink-soft">
                            Bạn có chắc muốn <span className="font-semibold text-ink">{nextStatus ? "kích hoạt" : "tạm ngưng"}</span> chi nhánh
                            <span className="font-semibold text-ink"> {branch.name}</span> không?
                        </p>

                        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setIsConfirmModalOpen(false)}
                                disabled={updatingStatus}
                                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:bg-[#f7f8f7] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmStatusUpdate}
                                disabled={updatingStatus}
                                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${nextStatus
                                    ? "bg-brand hover:bg-[#166c29]"
                                    : "bg-[#b46c1f] hover:bg-[#9a5c1a]"
                                    }`}
                            >
                                {updatingStatus ? "Đang cập nhật..." : nextStatus ? "Xác nhận kích hoạt" : "Xác nhận tạm ngưng"}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            <article
                className="relative overflow-hidden rounded-[18px] border border-line p-7 text-white"
                style={{
                    backgroundImage:
                        `linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.6)), url('${branch.urlImage}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                }}
            >
                <span className="badge bg-[#f15f96] text-white">Branch</span>
                <h1 className="mt-3 text-6xl font-extrabold leading-[1.05]">{branch.name}</h1>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-white/90">
                    <MapPin className="h-4 w-4" />
                    {branch.street}, {branch.district}, {branch.city}
                </p>
            </article>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <article className="card p-4">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="rounded-lg bg-brand-soft p-2 text-brand"><UserRound className="h-4 w-4" /></span>
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Total staff</p>
                    <p className="mt-1 text-4xl font-extrabold leading-none">{summary?.totalStaff ?? staffCount}</p>
                </article>
                <article className="card p-4">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="rounded-lg bg-brand-soft p-2 text-brand"><Box className="h-4 w-4" /></span>
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Total products</p>
                    <p className="mt-1 text-4xl font-extrabold leading-none">{summary?.totalProduct ?? 0}</p>
                </article>
                <article className="card p-4">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="rounded-lg bg-[#fff2e7] p-2 text-[#ff8d2a]"><Store className="h-4 w-4" /></span>
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Monthly revenue</p>
                    <p className="mt-1 text-4xl font-extrabold leading-none">{toVnd(summary?.monthlyRevenue ?? 0)}</p>
                </article>
                <article className="card p-4">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="rounded-lg bg-brand-soft p-2 text-brand"><ShoppingBag className="h-4 w-4" /></span>
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Total orders</p>
                    <p className="mt-1 text-4xl font-extrabold leading-none">{summary?.totalOrders ?? 0}</p>
                </article>
            </div>

            <div className="grid gap-4 xl:grid-cols-[0.36fr_1fr]">
                <div className="space-y-4">
                    <article className="card rounded-2xl p-5">
                        <h2 className="text-3xl font-extrabold text-brand">Branch Details</h2>
                        <dl className="mt-3 space-y-3 text-sm">
                            <div>
                                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Branch ID</dt>
                                <dd className="font-semibold">{branch.branch_id}</dd>
                            </div>
                            <hr className="border-line" />
                            <div>
                                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Email</dt>
                                <dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-ink">
                                    <Mail className="h-3.5 w-3.5 text-brand" />
                                    {branch.email ?? "N/A"}
                                </dd>
                            </div>
                            <hr className="border-line" />
                            <div>
                                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Phone</dt>
                                <dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-ink">
                                    <Phone className="h-3.5 w-3.5 text-brand" />
                                    {branch.phone || "N/A"}
                                </dd>
                            </div>
                            <hr className="border-line" />
                            <div>
                                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Address</dt>
                                <dd className="mt-1 inline-flex items-start gap-1.5 font-semibold text-ink">
                                    <MapPin className="mt-0.5 h-3.5 w-3.5 text-brand" />
                                    <span>{branchAddress || "N/A"}</span>
                                </dd>
                            </div>
                            <hr className="border-line" />
                            {/* <div>
                                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Manager</dt>
                                <dd className="mt-1 flex items-start gap-2">
                                    <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f2ff] text-[#2d5b8f]">
                                        <UserRound className="h-4 w-4" />
                                    </span>
                                    <span>
                                        <span className="block font-semibold">{manager?.name ?? "Unassigned"}</span>
                                        <span className="block text-xs text-ink-soft">{manager?.email ?? "N/A"}</span>
                                        <span className="mt-1 inline-flex items-center gap-1 text-brand"><Phone className="h-3.5 w-3.5" />{manager?.phone ?? "N/A"}</span>
                                    </span>
                                </dd>
                            </div> */}
                            <hr className="border-line" />
                            <div>
                                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Operations</dt>
                                <dd className="text-ink-soft">Open: {branch.openTime} - {branch.closeTime}</dd>
                                <dd className="text-ink-soft">Regional logistics and retail center</dd>
                            </div>
                        </dl>
                    </article>

                    <article className="card rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-2xl font-extrabold text-ink">Branch Staff</h2>
                                <p className="mt-1 text-sm text-ink-soft">Employees assigned to this branch</p>
                            </div>
                            <span className="rounded-full bg-[#eef7eb] px-2.5 py-1 text-xs font-semibold text-brand">
                                {branchStaff.length} people
                            </span>
                        </div>

                        {branchStaff.length > 0 ? (
                            <div className="mt-4 space-y-3">
                                {branchStaff.map((user) => (
                                    <div key={user.user_id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm transition hover:border-[#cfe7d4]">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft text-brand">
                                            {user.avatar ? (
                                                <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
                                            ) : (
                                                <UserRound className="h-5 w-5" />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="truncate font-semibold text-ink">{user.name}</p>
                                                <span className="rounded-full bg-[#f6f8f6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-brand">
                                                    {user.role}
                                                </span>
                                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${user.isActive ? "bg-[#eaf5ea] text-brand" : "bg-[#fff1df] text-[#b06b24]"}`}>
                                                    {user.isActive ? "Active" : "Inactive"}
                                                </span>
                                            </div>
                                            <div className="mt-1 space-y-0.5 text-sm text-ink-soft">
                                                <p className="inline-flex items-center gap-1.5">
                                                    <Mail className="h-3.5 w-3.5" />
                                                    {user.email}
                                                </p>
                                                <p className="inline-flex items-center gap-1.5">
                                                    <Phone className="h-3.5 w-3.5" />
                                                    {user.phone}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="mt-4 rounded-2xl border border-dashed border-line bg-[#fbfcfb] px-5 py-8 text-center">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#eef7eb] text-brand">
                                    <UserRound className="h-5 w-5" />
                                </div>
                                <p className="mt-3 text-base font-semibold text-ink">No staff assigned yet</p>
                                <p className="mt-1 text-sm text-ink-soft">This branch currently has no employees linked to it.</p>
                            </div>
                        )}
                    </article>
                </div>

                <div className="space-y-4">
                    <article className="card rounded-2xl p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-4xl font-extrabold">Top Selling Products</h2>
                                <p className="mt-1 text-sm text-ink-soft">Dữ liệu bán chạy theo chi nhánh từ API summary</p>
                            </div>
                            <span className="rounded-full bg-[#eef7eb] px-2.5 py-1 text-xs font-semibold text-brand">
                                {topSellingProducts.length} items
                            </span>
                        </div>
                        {topSellingProducts.length > 0 ? (
                            <div className="space-y-3">
                                {topSellingProducts.map((product, index) => (
                                    <div key={product.productId} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl border border-line bg-white p-3 transition hover:border-[#cfe7d4] hover:shadow-sm">
                                        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-[#f4f8f4]">
                                            <img src={product.urlImage} alt={product.productName} className="h-full w-full object-cover" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                                                    {index + 1}
                                                </span>
                                                <p className="truncate font-semibold text-ink">{product.productName}</p>
                                            </div>
                                            <p className="mt-1 text-xs text-ink-soft">Product ID: {product.productId}</p>
                                            <p className="mt-1 text-sm text-ink-soft">Sold: {product.quantity.toLocaleString("en-US")}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs uppercase tracking-wide text-ink-soft">Revenue</p>
                                            <p className="font-bold text-brand">{toVnd(product.revenue)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-ink-soft">
                                No top selling product data available.
                            </div>
                        )}
                    </article>
                </div>
            </div>
        </section>
    );
}
