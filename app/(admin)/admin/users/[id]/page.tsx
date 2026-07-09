"use client";

import { useEffect, useMemo, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { ChevronRight, Mail, Phone, ArrowLeft, CircleCheck, Lock, Pencil, Power, MapPin, BadgeInfo } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { getAddresses, getOrders, getUser, updateUser } from "@/lib/api";
import { toShortDate, toVnd } from "@/lib/format";
import type { Address, OrderDetail, User } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

export default function UserDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";

    const [userData, setUserData] = useState<User | null>(null);
    const [orders, setOrders] = useState<OrderDetail[]>([]);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [updatingActive, setUpdatingActive] = useState(false);
    const { showToast } = useAppToast();

    useEffect(() => {
        const loadData = async () => {
            try {
                const userRes = await getUser(id);
                const user = userRes.data;
                setUserData(user);

                if (user.role === "customer") {
                    const [ordersRes, addressesRes] = await Promise.all([
                        getOrders(1, 5, user.user_id),
                        getAddresses(user.user_id),
                    ]);
                    setOrders(ordersRes.data);
                    setAddresses(addressesRes.data);
                } else {
                    setOrders([]);
                    setAddresses([]);
                }
            } catch (error) {
                console.error("Failed to load user detail", error);
            }
        };

        loadData();
    }, [id]);

    const refreshUserData = async () => {
        try {
            const userRes = await getUser(id);
            setUserData(userRes.data);
        } catch (error) {
            console.error("Failed to refresh user detail", error);
        }
    };

    const handleToggleActiveStatus = async () => {
        if (!userData) return;
        const confirmMessage = userData.isActive
            ? "Xác nhận khóa tài khoản này?"
            : "Xác nhận kích hoạt tài khoản này?";
        if (!window.confirm(confirmMessage)) return;

        try {
            setUpdatingActive(true);
            await updateUser({ user_id: userData.user_id, isActive: !userData.isActive });
            showToast(`Tài khoản đã được ${userData.isActive ? "khóa" : "kích hoạt"}.`, "success");
            await refreshUserData();
        } catch (error) {
            console.error("Failed to update user active status", error);
            showToast("Không thể cập nhật trạng thái tài khoản", "error");
        } finally {
            setUpdatingActive(false);
        }
    };

    const orderHistory = useMemo(
        () =>
            orders.slice(0, 3).map((order) => ({
                rawId: order.order_id,
                id: `#${order.order_id}`,
                date: toShortDate(order.create_at),
                amount: toVnd(order.total_price),
                status: order.status === "delivered" ? "Completed" : order.status,
            })),
        [orders]
    );

    const primaryAddress = useMemo(() => addresses.find((address) => address.is_default) ?? addresses[0] ?? null, [addresses]);

    if (!userData) {
        return <div className="py-8 text-center text-ink-soft">Loading user detail...</div>;
    }

    const recentActivity = [
        {
            title: "Placed a new order from mobile app",
            description: "Today",
            color: "bg-mint",
        },
        {
            title: "Updated profile information",
            description: "Yesterday",
            color: "bg-[#d7d7d6]",
        },
        {
            title: "Account created and email verified",
            description: toShortDate(userData.created_at),
            color: "bg-[#d7d7d6]",
        },
    ];

    const roleLabel = userData.role === "admin"
        ? "System Admin"
        : userData.role === "manager"
            ? "Manager"
            : userData.role === "staff" || userData.role === "employee"
                ? "Staff"
                : "Customer";
    const isCustomerAccount = userData.role === "customer";
    const isStaffAccount = !isCustomerAccount;

    return (
        <section className="space-y-5">
            <div className="flex items-center justify-between">
                <AdminPageHeader
                    eyebrow="Users > User Details"
                    title="User Management"
                    description=""
                />
                <Link href="/admin/users" className="btn-outline inline-flex items-center gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại
                </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-[0.95fr_1.8fr]">
                <div className="space-y-4">
                    <article className="card p-5">
                        <div className="relative">
                            <span className="absolute right-0 top-0 rounded-full bg-[#eaf5ea] px-2 py-1 text-[10px] font-bold text-brand">
                                {userData.isActive ? "ACTIVE" : "INACTIVE"}
                            </span>
                            <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft text-2xl font-black text-brand">
                                {userData.avatar ? (
                                    <img src={userData.avatar} alt={userData.name} className="h-full w-full object-cover" />
                                ) : (
                                    userData.name
                                        .split(" ")
                                        .map((part) => part[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase()
                                )}
                            </div>
                            <h2 className="mt-4 text-center text-4xl font-black text-ink">{userData.name}</h2>
                            <p className="text-center text-ink-soft">{roleLabel}</p>
                            <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
                                <p className="inline-flex items-center gap-2 text-ink-soft"><Mail className="h-4 w-4 text-brand" />{userData.email}</p>
                                <p className="inline-flex items-center gap-2 text-ink-soft"><Phone className="h-4 w-4 text-brand" />{userData.phone}</p>
                            </div>
                        </div>
                    </article>

                    {isStaffAccount ? (
                        <article className="card p-5">
                            <h3 className="mb-3 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                                <BadgeInfo className="h-4 w-4 text-brand" />
                                Hồ sơ nhân viên
                            </h3>
                            <div className="space-y-3 text-sm">
                                <div className="rounded-xl border border-line bg-[#fafafa] px-4 py-3">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Vai trò</p>
                                    <p className="mt-1 font-semibold text-ink">{roleLabel}</p>
                                </div>
                                {userData.branch ? (
                                    <div className="rounded-xl border border-line bg-[#fafafa] px-4 py-3">
                                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Chi nhánh làm việc</p>
                                        <p className="mt-1 font-semibold text-ink">{userData.branch.name}</p>
                                    </div>
                                ) : null}
                                <div className="rounded-xl border border-line bg-[#fafafa] px-4 py-3">
                                    <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                                        <MapPin className="h-3.5 w-3.5" />
                                        Địa chỉ chi nhánh
                                    </p>
                                    <p className="mt-1 font-semibold text-ink">{userData.branch ? `${userData.branch.street}, ${userData.branch.district}, ${userData.branch.city}` : "N/A"}</p>
                                </div>
                            </div>
                        </article>
                    ) : null}

                    <article className="card p-5">
                        <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Account Controls</h3>
                        <div className="space-y-2">
                            <Link href={`/admin/users/${id}/edit`} className="btn-primary inline-flex w-full items-center justify-center gap-1.5">
                                <Pencil className="h-4 w-4" />
                                Chỉnh sửa hồ sơ
                            </Link>
                            <button className="btn-outline inline-flex w-full items-center justify-center gap-1.5">
                                <Lock className="h-4 w-4" />
                                Đặt lại mật khẩu
                            </button>
                            <button
                                type="button"
                                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg ${userData.isActive ? "bg-rose  hover:bg-rose-600" : "bg-brand text-white hover:bg-brand-dark"} px-4 py-2 font-semibold`}
                                onClick={handleToggleActiveStatus}
                                disabled={updatingActive}
                            >
                                <Power className="h-4 w-4" />
                                {updatingActive
                                    ? userData.isActive
                                        ? "Đang khóa..."
                                        : "Đang kích hoạt..."
                                    : userData.isActive
                                        ? "Vô hiệu hóa tài khoản"
                                        : "Kích hoạt tài khoản"}
                            </button>
                        </div>
                    </article>
                </div>

                <div className="space-y-4">
                    <article className="card p-5">
                        <h2 className="mb-4 inline-flex items-center gap-2 text-3xl font-black text-ink">
                            <span className="h-6 w-1 rounded-full bg-brand" />
                            Thông tin người dùng
                        </h2>
                        <div className={`grid gap-0 overflow-hidden rounded-xl border border-line ${isStaffAccount ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
                            {[
                                { label: "Giới tính", value: userData.gender ?? "N/A" },
                                { label: "Ngày sinh", value: userData.birthDay ? new Date(userData.birthDay).toISOString().split("T")[0] : "N/A" },
                                { label: "Ngày tham gia", value: userData.created_at ? new Date(userData.created_at).toISOString().split("T")[0] : "N/A" },
                                !isStaffAccount ? { label: "Lần đăng nhập cuối", value: "Gần đây" } : null,
                            ].filter(Boolean).map((item) => (
                                <div key={item!.label} className="border-b border-r border-line px-4 py-3 md:border-b-0 last:border-r-0">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">{item!.label}</p>
                                    <p className="mt-1 font-semibold text-ink">{item!.value}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-3 rounded-xl border border-line bg-[#fbfcfb] px-4 py-3">
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Địa chỉ</p>
                                {isCustomerAccount && addresses.length > 0 ? (
                                    <span className="rounded-full bg-[#eaf5ea] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-brand">
                                        {addresses.length} đã lưu
                                    </span>
                                ) : null}
                            </div>

                            {primaryAddress ? (
                                <div className="mt-2 space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        <p className="font-semibold text-ink">{primaryAddress.receiver_name}</p>
                                        {primaryAddress.is_default ? (
                                            <span className="rounded-full bg-[#eaf5ea] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-brand">
                                                Mặc định
                                            </span>
                                        ) : null}
                                    </div>
                                    <p className="text-sm text-ink-soft">{primaryAddress.phone}</p>
                                    <p className="text-sm leading-relaxed text-ink">
                                        {[primaryAddress.address_line, primaryAddress.ward, primaryAddress.district, primaryAddress.city]
                                            .filter(Boolean)
                                            .join(", ")}
                                    </p>
                                    {isCustomerAccount && addresses.length > 1 ? (
                                        <p className="pt-1 text-xs text-ink-soft">+ {addresses.length - 1} địa chỉ khác{addresses.length > 2 ? "s" : ""} đã lưu</p>
                                    ) : null}
                                </div>
                            ) : (
                                <div className="mt-2 rounded-lg border border-dashed border-line bg-white px-3 py-4 text-sm text-ink-soft">
                                    Chưa có địa chỉ nào được lưu.
                                </div>
                            )}
                        </div>
                    </article>

                    {isCustomerAccount ? (
                        <article className="card p-5">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="inline-flex items-center gap-2 text-3xl font-black text-ink">
                                    <span className="h-6 w-1 rounded-full bg-brand" />
                                    Lịch sử đơn hàng gần đây
                                </h2>
                                <button className="text-sm font-semibold text-brand">Xem tất cả đơn hàng</button>
                            </div>
                            <div className="overflow-hidden rounded-xl border border-line">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-line bg-[#f8f9f7] text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                                            <th className="px-4 py-3 text-left">Mã đơn hàng</th>
                                            <th className="px-4 py-3 text-left">Ngày</th>
                                            <th className="px-4 py-3 text-left">Tổng giá</th>
                                            <th className="px-4 py-3 text-left">Trạng thái</th>
                                            <th className="px-4 py-3 text-right" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orderHistory.map((order) => (
                                            <tr key={order.id} className="border-b border-line last:border-0 hover:bg-[#fafafa]">
                                                <td className="px-4 py-3 font-semibold text-brand">
                                                    <Link href={`/admin/orders/${order.rawId}`} className="inline-flex items-center gap-1 hover:underline">
                                                        {order.id}
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3 text-ink-soft">{order.date}</td>
                                                <td className="px-4 py-3 font-semibold text-ink">{order.amount}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${order.status === "Completed" ? "bg-[#eaf5ea] text-brand" : "bg-[#fff1df] text-[#b06b24]"}`}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right text-ink-soft">
                                                    <Link href={`/admin/orders/${order.rawId}`} className="inline-flex rounded-full p-1 hover:bg-[#eef7ef]" aria-label={`View order ${order.id}`}>
                                                        <ChevronRight className="ml-auto h-4 w-4" />
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </article>
                    ) : null}

                    <article className="card p-5">
                        <h2 className="mb-4 inline-flex items-center gap-2 text-3xl font-black text-ink">
                            <span className="h-6 w-1 rounded-full bg-brand" />
                            Hoạt động gần đây
                        </h2>
                        {/* <div className="space-y-3">
                            {recentActivity.map((activity) => (
                                <div key={activity.title} className="flex gap-3">
                                    <div className="relative flex w-5 justify-center">
                                        <span className={`mt-2 h-2.5 w-2.5 rounded-full ${activity.color}`} />
                                    </div>
                                    <div className="flex-1 rounded-xl border border-line bg-[#fafafa] px-4 py-3">
                                        <p className="font-semibold text-ink">{activity.title}</p>
                                        <p className="mt-1 text-xs text-[#8ea2c1]">{activity.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#d8ebdc] bg-[#f2fbf4] px-3 py-2 text-xs text-brand">
                            <CircleCheck className="h-4 w-4" />
                            Account activity monitored
                        </div> */}
                    </article>
                </div>
            </div>
        </section>
    );
}
