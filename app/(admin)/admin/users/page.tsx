"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { Activity, ChevronDown, CirclePlus, Eye, Pencil, Power, Search, ShieldCheck, Trash2, UserCheck, UserPlus, Users } from "lucide-react";

import { getUserDashboardSummary, getUsers, updateUser } from "@/lib/api";
import { toShortDate } from "@/lib/format";
import type { User } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import Pagination from "@/components/ui/pagination";

export default function UsersPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [userSummary, setUserSummary] = useState<{
        totalUsers: number;
        totalActive: number;
        totalInactive: number;
        totalCustomers: number;
        totalEmployee: number;
    }>({
        totalUsers: 0,
        totalActive: 0,
        totalInactive: 0,
        totalCustomers: 0,
        totalEmployee: 0,
    });
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [roleFilter, setRoleFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [genderFilter, setGenderFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const { showToast } = useAppToast();

    // pagination state
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);
                const response = await getUsers(
                    page,
                    limit,
                    roleFilter || undefined,
                    (statusFilter as "active" | "inactive" | "") || undefined,
                    (genderFilter as "Male" | "Female" | "Other" | "") || undefined,
                    searchQuery || undefined
                );
                setUsers(response.data);
                if (response.pagination) {
                    setTotal(response.pagination.total ?? response.data.length);
                    setPages(response.pagination.pages ?? 1);
                } else {
                    setTotal(response.data.length);
                    setPages(1);
                }
            } catch (error) {
                console.error("Failed to load users page data", error);
                setUsers([]);
                setErrorMessage("Could not load users. Please try again.");
                showToast("Could not load users", "error");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [genderFilter, roleFilter, searchQuery, showToast, statusFilter, page, limit]);

    useEffect(() => {
        const loadSummary = async () => {
            try {
                setSummaryLoading(true);
                const summary = await getUserDashboardSummary();
                setUserSummary({
                    totalUsers: summary.totalUsers ?? 0,
                    totalActive: summary.totalActive ?? 0,
                    totalInactive: summary.totalInactive ?? 0,
                    totalCustomers: summary.totalCustomers ?? 0,
                    totalEmployee: summary.totalEmployee ?? 0,
                });
            } catch (error) {
                console.error("Failed to load user dashboard summary", error);
                setUserSummary({
                    totalUsers: 0,
                    totalActive: 0,
                    totalInactive: 0,
                    totalCustomers: 0,
                    totalEmployee: 0,
                });
            } finally {
                setSummaryLoading(false);
            }
        };

        loadSummary();
    }, []);

    const handleToggleUserActive = async (userId: string, isActive: boolean) => {
        const confirmed = window.confirm(`Xác nhận ${isActive ? "khóa" : "kích hoạt"} tài khoản này?`);
        if (!confirmed) return;

        try {
            setUpdatingUserId(userId);
            await updateUser({ user_id: userId, isActive: !isActive });
            setUsers((prevUsers) =>
                prevUsers.map((user) =>
                    user.user_id === userId ? { ...user, isActive: !isActive } : user
                )
            );
            showToast(`Đã ${isActive ? "khóa" : "kích hoạt"} tài khoản.`, "success");
        } catch (error) {
            console.error("Failed to update user active status", error);
            showToast("Không thể cập nhật trạng thái tài khoản", "error");
        } finally {
            setUpdatingUserId(null);
        }
    };

    const rows = useMemo(
        () =>
            users.map((user) => {
                const roleMap: Record<string, { label: string; tone: string }> = {
                    admin: { label: "System Admin", tone: "text-brand bg-[#eaf5ea]" },
                    manager: { label: "Manager", tone: "text-ink-soft bg-[#d1d5db]" },
                    staff: { label: "Staff", tone: "text-ink-soft bg-[#f2f2f1]" },
                    employee: { label: "Staff", tone: "text-ink-soft bg-[#f2f2f1]" },
                    customer: { label: "Customer", tone: "text-[#c13473] bg-[#ffe8f1]" },
                };
                const roleDisplay = roleMap[user.role] ?? { label: user.role, tone: "text-ink-soft bg-[#f2f2f1]" };
                const initials = user.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                return {
                    id: user.user_id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: roleDisplay.label,
                    roleTone: roleDisplay.tone,
                    status: user.isActive ? "Active" : "Inactive",
                    statusTone: user.isActive ? "text-brand" : "text-ink-soft",
                    joinedAt: toShortDate(user.created_at),
                    initials,
                };
            }),
        [users]
    );

    return (
        <section className="space-y-5">
            <AdminPageHeader
                eyebrow="Quản lý người dùng"
                title="Quản lý tài khoản người dùng"
                description="Danh sách tài khoản người dùng"
                action={
                    <Link href="/admin/users/new" className="btn-primary inline-flex items-center gap-1.5">
                        <CirclePlus className="h-4 w-4" />
                        Thêm người dùng mới
                    </Link>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[
                    {
                        label: "Tổng số người dùng",
                        value: summaryLoading ? "..." : userSummary.totalUsers.toString(),
                        icon: Users,
                        tone: "border-l-brand",
                    },
                    {
                        label: "Hoạt động",
                        value: summaryLoading ? "..." : userSummary.totalActive.toString(),
                        icon: ShieldCheck,
                        tone: "border-l-[#22c55e]",
                    },
                    {
                        label: "Không hoạt động",
                        value: summaryLoading ? "..." : userSummary.totalInactive.toString(),
                        icon: Activity,
                        tone: "border-l-[#fb7185]",
                    },
                    {
                        label: "Khách hàng",
                        value: summaryLoading ? "..." : userSummary.totalCustomers.toString(),
                        icon: UserCheck,
                        tone: "border-l-[#3b82f6]",
                    },
                    {
                        label: "Nhân viên",
                        value: summaryLoading ? "..." : userSummary.totalEmployee.toString(),
                        icon: UserPlus,
                        tone: "border-l-[#8b5cf6]",
                    },
                ].map((stat) => (
                    <article key={stat.label} className={`card border-l-4 p-4 ${stat.tone}`}>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">{stat.label}</p>
                                <p className="mt-2 text-4xl font-extrabold text-ink">{stat.value}</p>
                            </div>
                            <span className="rounded-xl bg-[#f4f5ff] p-3 text-brand">
                                <stat.icon className="h-5 w-5" />
                            </span>
                        </div>
                    </article>
                ))}
            </div>

            <div className="card p-3">
                <div className="grid gap-2 lg:grid-cols-[1fr_1fr_1fr_1.8fr]">
                    <label className="space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Vai trò</span>
                        <label className="inline-flex w-full items-center justify-between rounded-lg border border-line bg-[#f7f7f6] px-3 py-2 text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={roleFilter}
                                onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}
                            >
                                <option value="">Tất cả vai trò</option>
                                <option value="admin">Quản trị hệ thống</option>
                                <option value="employee">Nhân viên</option>
                                <option value="customer">Khách hàng</option>
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>
                    </label>
                    <label className="space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Trạng thái</span>
                        <label className="inline-flex w-full items-center justify-between rounded-lg border border-line bg-[#f7f7f6] px-3 py-2 text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={statusFilter}
                                onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
                            >
                                <option value="">Tất cả trạng thái</option>
                                <option value="active">Hoạt động</option>
                                <option value="inactive">Không hoạt động</option>
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>
                    </label>
                    <label className="space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Giới tính</span>
                        <label className="inline-flex w-full items-center justify-between rounded-lg border border-line bg-[#f7f7f6] px-3 py-2 text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={genderFilter}
                                onChange={(event) => { setGenderFilter(event.target.value); setPage(1); }}
                            >
                                <option value="">Tất cả giới tính</option>
                                <option value="Male">Nam</option>
                                <option value="Female">Nữ</option>
                                <option value="Other">Khác</option>
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>
                    </label>
                    <label className="space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Tìm kiếm nhanh</span>
                        <div className="flex items-center gap-2 rounded-lg border border-line bg-[#f7f7f6] px-3 py-2">
                            <Search className="h-4 w-4 text-ink-soft" />
                            <input
                                className="w-full bg-transparent text-sm outline-none"
                                placeholder="Tìm kiếm theo Tên, Email, hoặc ID..."
                                value={searchQuery}
                                onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }}
                            />
                        </div>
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
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">ID Người Dùng</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Tên & Tài Khoản</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Liên Hệ</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Vai Trò</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Trạng Thái</th>
                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Ngày Tham Gia</th>
                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Hành Động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">Đang tải người dùng...</td>
                            </tr>
                        )}
                        {!loading && rows.map((user) => (
                            <tr
                                key={user.id}
                                className="border-b border-line transition-colors hover:bg-[#f8f9f7]"
                            >
                                <td className="px-4 py-3 font-mono text-xs text-ink-soft">#{user.id}</td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eceeec] text-xs font-bold text-ink-soft">
                                            {user.initials}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-ink">{user.name}</p>
                                            <p className="text-sm text-ink-soft">{user.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-ink">{user.phone}</td>
                                <td className="px-4 py-3">
                                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${user.roleTone}`}>
                                        {user.role}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div className={`inline-flex items-center gap-2 text-xs font-bold ${user.statusTone}`}>
                                        <span className={`h-1.5 w-1.5 rounded-full ${user.status === "Active" ? "bg-brand" : "bg-ink-soft"}`} />
                                        {user.status}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-ink-soft">{user.joinedAt}</td>
                                <td className="flex justify-center gap-2 px-4 py-3">
                                    <Link
                                        href={`/admin/users/${user.id}`}
                                        className="rounded-lg p-1.5 transition-colors hover:bg-brand hover:bg-opacity-10"
                                    >
                                        <Eye className="h-4 w-4 text-ink-soft hover:text-brand" />
                                    </Link>
                                    <button
                                        type="button"
                                        className="rounded-lg p-1.5 transition-colors hover:bg-brand hover:bg-opacity-10"
                                        onClick={() => void handleToggleUserActive(user.id, user.status === "Active")}
                                        disabled={updatingUserId === user.id}
                                        title={user.status === "Active" ? "Vô hiệu hóa tài khoản" : "Kích hoạt tài khoản"}
                                    >
                                        <Power className={`h-4 w-4 ${user.status === "Active" ? "text-rose hover:text-rose-700" : "text-brand hover:text-brand-dark"}`} />
                                    </button>

                                    {/* <Link
                                        href={`/admin/users/${user.id}/edit`}
                                        className="rounded-lg p-1.5 transition-colors hover:bg-brand hover:bg-opacity-10"
                                    >
                                        <Pencil className="h-4 w-4 text-ink-soft hover:text-brand" />
                                    </Link> */}

                                    {user.role !== "Customer" ? (
                                        <Link
                                            href={`/admin/users/${user.id}/edit`}
                                            className="rounded-lg p-1.5 transition-colors hover:bg-brand hover:bg-opacity-10"
                                        >
                                            <Pencil className="h-4 w-4 text-ink-soft hover:text-brand" />
                                        </Link>
                                    ) : (
                                        <div className="p-1.5">
                                            <div className="h-4 w-4" />
                                        </div>
                                    )}

                                    <button className="rounded-lg p-1.5 transition-colors hover:bg-rose hover:bg-opacity-10">
                                        {/* <Trash2 className="h-4 w-4 text-ink-soft hover:text-rose" /> */}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">Không tìm thấy người dùng nào.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                <div className="flex items-center justify-between border-t border-line bg-[#f8f9f7] px-4 py-3 text-xs text-ink-soft">
                    <span>Hiển thị {total === 0 ? 0 : (page - 1) * limit + 1}-{total === 0 ? 0 : Math.min(page * limit, total)} of {total} users</span>
                    <Pagination page={page} totalPages={pages} onPageChange={setPage} />
                </div>
            </div>
        </section>
    );
}
