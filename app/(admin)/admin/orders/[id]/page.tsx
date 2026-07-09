"use client";

import { useEffect, useState } from "react";
import {
    BadgeCheck,
    Clock3,
    Mail,
    MapPin,
    Phone,
    Printer,
} from "lucide-react";
import { useParams } from "next/navigation";

import { getAuthUser, getOrderById, getPaymentsByOrder, getUser, updateOrderFulfillmentStatus, updateOrderStatus, updatePaymentStatus } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { OrderDetail } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import type { AuthUser } from "@/lib/api";

export default function OrderDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const [authUser, setAuthUser] = useState<AuthUser | null>(null);
    const [resolvedBranchId, setResolvedBranchId] = useState("");
    const [resolvedBranchName, setResolvedBranchName] = useState("");
    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
    const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
    const [paymentId, setPaymentId] = useState<string | null>(null);
    const [paymentPaidAt, setPaymentPaidAt] = useState<string | null>(null);
    const [updatingStatus, setUpdatingStatus] = useState<"confirmed" | "cancelled" | "fulfilled" | null>(null);
    const [refundingPayment, setRefundingPayment] = useState(false);
    const [refundPopupOpen, setRefundPopupOpen] = useState(false);
    const [refundProcessed, setRefundProcessed] = useState(false);
    const { showToast } = useAppToast();

    const isPaidPaymentStatus = (status?: string | null) => {
        const normalized = String(status ?? "").toLowerCase();
        return normalized === "completed" || normalized === "confirmed" || normalized === "paid" || normalized === "success";
    };

    const formatPaymentMethod = (value?: string | null) => {
        const normalized = String(value ?? "").trim().toUpperCase();
        if (!normalized) return "N/A";
        if (normalized === "BANKTRANSFER" || normalized === "BANK TRANSFER") return "BANK_TRANSFER";
        if (normalized === "CREDITCARD" || normalized === "CREDIT CARD") return "CREDIT_CARD";
        if (normalized === "EWALLET" || normalized === "E WALLET") return "E_WALLET";
        return normalized;
    };

    const formatPaymentStatus = (value?: string | null) => {
        const normalized = String(value ?? "").trim().toUpperCase();
        return normalized || "PENDING";
    };

    const normalizeBranchToken = (value?: string | null) => {
        const raw = String(value ?? "").trim().toLowerCase();
        if (!raw) return "";
        const token = raw.replace(/^br-/, "").replace(/^branch-/, "");
        const numeric = Number(token);
        if (Number.isFinite(numeric)) {
            return String(numeric);
        }
        return token;
    };

    const normalizeBranchName = (value?: string | null) => {
        return String(value ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase();
    };

    useEffect(() => {
        const sessionUser = getAuthUser();
        setAuthUser(sessionUser);
        setResolvedBranchId(sessionUser?.branchId ?? "");
        setResolvedBranchName(sessionUser?.branchName ?? "");
    }, []);

    useEffect(() => {
        const resolveUserBranch = async () => {
            if (!authUser?.id || authUser.role === "admin") return;
            try {
                const response = await getUser(authUser.id);
                const profile = response.data;
                setResolvedBranchId(profile?.branch?.branch_id ?? authUser.branchId ?? "");
                setResolvedBranchName(profile?.branch?.name ?? authUser.branchName ?? "");
            } catch (error) {
                console.error("Failed to load user branch from profile", error);
            }
        };

        void resolveUserBranch();
    }, [authUser]);

    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await getOrderById(id);
                setOrder(response.data);

                const paymentsRes = await getPaymentsByOrder(response.data.order_id, 1, 50);
                const activePayment = paymentsRes.data[0] ?? null;
                setPaymentId(activePayment?.payment_id ?? null);
                setPaymentMethod(activePayment?.method ?? null);
                setPaymentStatus(activePayment?.status ?? null);
                const paidPayment = paymentsRes.data.find((item) => isPaidPaymentStatus(item.status)) ?? null;
                setPaymentPaidAt(paidPayment?.pay_at ?? paidPayment?.createdAt ?? paidPayment?.created_at ?? null);
            } catch (error) {
                console.error("Failed to load order detail", error);
            }
        };

        if (id) void loadData();
    }, [id]);

    if (!order) {
        return <div className="py-8 text-center text-ink-soft">Loading order detail...</div>;
    }

    const formatDateTime = (value?: string | null) => (value ? new Date(value).toLocaleString("vi-VN") : "Chua cap nhat");
    const formatDeliveryTime = (value?: string | null) => {
        if (!value) return "Not assigned";
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("vi-VN");
    };

    const normalizedOrderStatus = String(order.status ?? "").trim().toLowerCase();
    const shouldShowRefundButton = paymentStatus?.trim().toUpperCase() === "PAID" && !refundProcessed;
    const isReceivedStatus = normalizedOrderStatus === "received";

    const addressLower = String(order.address?.address_line ?? order.address ?? "").toLowerCase();
    const isPickupOrder = addressLower.includes("nhận tại cửa hàng") || addressLower.includes("nhan tai cua hang");

    const fulfillmentAction = (() => {
        if (normalizedOrderStatus === "pending") {
            return { label: "Chấp nhận đơn hàng", nextStatus: "confirmed" as const };
        }
        if (normalizedOrderStatus === "confirmed") {
            if (isPickupOrder) {
                return { label: "Đã nhận", nextStatus: "received" as const };
            }
            return { label: "Đang giao hàng", nextStatus: "shipping" as const };
        }
        if (normalizedOrderStatus === "shipping" || normalizedOrderStatus === "shipped") {
            return { label: "Đã giao hàng", nextStatus: "delivered" as const };
        }
        return null;
    })();

    const refreshOrder = async () => {
        const response = await getOrderById(id);
        setOrder(response.data);

        const paymentsRes = await getPaymentsByOrder(response.data.order_id, 1, 50);
        const activePayment = (paymentId ? paymentsRes.data.find((item) => item.payment_id === paymentId) : null) ?? paymentsRes.data[0] ?? null;
        setPaymentId(activePayment?.payment_id ?? null);
        setPaymentMethod(activePayment?.method ?? null);
        setPaymentStatus(activePayment?.status ?? null);
        const paidPayment = paymentsRes.data.find((item) => isPaidPaymentStatus(item.status)) ?? null;
        setPaymentPaidAt(paidPayment?.pay_at ?? paidPayment?.createdAt ?? paidPayment?.created_at ?? null);
    };

    const ensureCanProcessOrder = () => {
        if (!order) return false;
        if (!authUser) return true;
        if (authUser.role === "admin") return true;

        const userBranchToken = normalizeBranchToken(resolvedBranchId || authUser.branchId);
        const orderBranchId = order.branch?.branch_id ?? order.branch_id;
        const orderBranchToken = normalizeBranchToken(orderBranchId);
        const userBranchNameToken = normalizeBranchName(resolvedBranchName || authUser.branchName);
        const orderBranchNameToken = normalizeBranchName(order.branch?.name);

        const idMatched = Boolean(userBranchToken && orderBranchToken && userBranchToken === orderBranchToken);
        const nameMatched = Boolean(userBranchNameToken && orderBranchNameToken && userBranchNameToken === orderBranchNameToken);

        if (!idMatched && !nameMatched) {
            const userBranchLabel = resolvedBranchName || resolvedBranchId || authUser.branchName || authUser.branchId || "không xác định";
            const orderBranchLabel = order.branch?.name || order.branch?.branch_id || order.branch_id || "không xác định";
            window.alert(`Nhân viên chi nhánh ${userBranchLabel} không được xử lý đơn hàng của chi nhánh ${orderBranchLabel}.`);
            return false;
        }

        return true;
    };

    const handleUpdateOrderStatus = async (status: "confirmed" | "cancelled") => {
        if (!order || updatingStatus) return;
        if (!ensureCanProcessOrder()) return;

        try {
            setUpdatingStatus(status);
            await updateOrderStatus(order.order_id, status);
            await refreshOrder();
        } catch (error) {
            console.error("Failed to update order status", error);
        } finally {
            setUpdatingStatus(null);
        }
    };

    const handleAdvanceFulfillment = async () => {
        if (!order || !fulfillmentAction || updatingStatus) return;
        if (!ensureCanProcessOrder()) return;

        const confirmed = window.confirm(`Xác nhận cập nhật đơn hàng sang trạng thái ${fulfillmentAction.nextStatus.toUpperCase()}?`);
        if (!confirmed) return;

        try {
            setUpdatingStatus("fulfilled");
            await updateOrderFulfillmentStatus(order.order_id, fulfillmentAction.nextStatus);
            await refreshOrder();
        } catch (error) {
            console.error("Failed to update fulfillment status", error);
        } finally {
            setUpdatingStatus(null);
        }
    };

    const handleRefundClick = () => {
        if (!order) return;

        const confirmed = window.confirm("Xác nhận refund cho đơn hàng này?");
        if (!confirmed) return;

        setRefundPopupOpen(true);
    };

    const handleRefundCompleted = async () => {
        if (!order || !paymentId || refundingPayment) return;

        try {
            setRefundingPayment(true);
            await updatePaymentStatus(paymentId, "refunded");
            await refreshOrder();
            setRefundProcessed(true);
            setRefundPopupOpen(false);
            showToast("Đã cập nhật trạng thái hoàn tiền", "success");
        } catch (error) {
            console.error("Failed to refund payment", error);
            showToast("Không thể cập nhật trạng thái hoàn tiền", "error");
        } finally {
            setRefundingPayment(false);
        }
    };

    const timeline = [
        {
            title: "Order Created",
            timestamp: formatDateTime(order.create_at),
            subtext: "",
            status: "done",
        },
        {
            title: "Payment Confirmed",
            timestamp: paymentPaidAt ? formatDateTime(paymentPaidAt) : "Awaiting payment",
            subtext: paymentPaidAt ? "Payment completed" : "Automated System",
            status: paymentPaidAt ? "done" : "pending",
        },
        {
            title: order.status === "cancelled" ? "Order Cancelled" : "Staff Assignment",
            timestamp:
                order.status === "cancelled"
                    ? "Cancelled"
                    : order.status === "confirmed" || order.status === "shipped" || order.status === "delivered"
                        ? "Assigned"
                        : "Awaiting acceptance...",
            subtext: order.status === "cancelled" ? "Order status updated" : "",
            status: order.status === "cancelled" || order.status === "confirmed" || order.status === "shipped" || order.status === "delivered" ? "done" : "pending",
        },
    ];

    const subtotal = order.items.reduce((sum, item) => sum + ((item as any).unit_price ?? item.price) * item.quantity, 0);
    const shippingFee = 0;
    const discount = Math.max(0, subtotal - order.total_price);
    const statusBadgeClassName =
        order.status === "cancelled"
            ? "bg-[#fee2e2] text-[#b91c1c]"
            : order.status === "delivered" || order.status === "confirmed"
                ? "bg-[#dcfce7] text-[#15803d]"
                : order.status === "shipping" || order.status === "shipped"
                    ? "bg-[#dbeafe] text-[#1d4ed8]"
                    : "bg-[#fef3c7] text-[#b45309]";

    const refundQrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(order.user?.NumberBank ?? "")}&bank=${encodeURIComponent(order.user?.NameBank ?? "")}&amount=${encodeURIComponent(String(order.total_price))}&des=${encodeURIComponent(`tra tien don hang ${order.order_id}`)}`;

    return (
        <section className="space-y-6">
            <p className="text-sm text-ink-soft">
                Đơn hàng &gt; <span className="font-semibold text-brand">Chi tiết #{order.order_id}</span>
            </p>

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-extrabold text-ink">Đơn hàng #{order.order_id}</h1>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                        <span className={`rounded-full px-3 py-1 font-semibold ${statusBadgeClassName}`}>
                            {order.status}
                        </span>
                        <span className="text-ink-soft">Đặt vào {new Date(order.create_at).toLocaleString("en-US")}</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button className="btn-outline inline-flex items-center gap-2 px-4 py-2 text-sm">
                        <Printer className="h-4 w-4" />
                        In hóa đơn
                    </button>
                    {!isReceivedStatus ? (
                        <>
                            <button
                                type="button"
                                className="rounded-xl border border-[#ef4444] bg-white px-4 py-2 text-sm font-semibold text-[#dc2626] transition hover:bg-[#fff4f4] disabled:cursor-not-allowed disabled:opacity-70"
                                disabled={updatingStatus !== null || order.status === "cancelled"}
                                onClick={() => void handleUpdateOrderStatus("cancelled")}
                            >
                                {updatingStatus === "cancelled" ? "Đang cập nhật..." : "Hủy đơn hàng"}
                            </button>
                            {shouldShowRefundButton ? (
                                <button
                                    type="button"
                                    className="rounded-xl border border-[#047857] bg-white px-4 py-2 text-sm font-semibold text-[#065f46] transition hover:bg-[#ecfdf5] disabled:cursor-not-allowed disabled:opacity-70"
                                    onClick={handleRefundClick}
                                >
                                    Hoàn tiền
                                </button>
                            ) : null}
                            {fulfillmentAction ? (
                                <button
                                    type="button"
                                    className="btn-primary rounded-xl px-5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-70"
                                    disabled={updatingStatus !== null}
                                    onClick={() => void handleAdvanceFulfillment()}
                                >
                                    {updatingStatus === "fulfilled" ? "Đang cập nhật..." : fulfillmentAction.label}
                                </button>
                            ) : null}
                        </>
                    ) : null}
                </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.9fr_1fr]">
                <div className="space-y-4">
                    <article className="card overflow-hidden">
                        <header className="border-b border-line px-5 py-4">
                            <h2 className="text-2xl font-bold text-ink">Chi tiết đơn hàng</h2>
                        </header>

                        <div className="px-5 py-3">
                            <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.35fr)_minmax(0,0.95fr)_minmax(0,0.8fr)_minmax(0,0.95fr)] gap-4 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-soft">
                                <p className="whitespace-nowrap">Sản phẩm</p>
                                <p className="whitespace-nowrap">Đơn vị</p>
                                <p className="whitespace-nowrap text-right">Đơn giá</p>
                                <p className="whitespace-nowrap text-center">Số lượng</p>
                                <p className="whitespace-nowrap text-right">Tạm tính</p>
                            </div>

                            <div className="mt-3 space-y-3">
                                {order.items.map((item, index) => (
                                    <div
                                        key={item.order_item_id}
                                        className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.35fr)_minmax(0,0.95fr)_minmax(0,0.8fr)_minmax(0,0.95fr)] items-center gap-4 rounded-xl border border-line bg-white px-4 py-3"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            {item.product?.url_image ? (
                                                <img
                                                    src={item.product.url_image}
                                                    alt={item.product?.name ?? "product"}
                                                    className="h-12 w-12 rounded-lg object-cover"
                                                />
                                            ) : (
                                                <div className={`h-12 w-12 rounded-lg ${index % 2 === 0 ? "bg-[#ffefe4]" : "bg-[#ecf8e9]"}`} />
                                            )}

                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-ink">{item.product?.name ?? "Unknown"}</p>
                                                <p className="truncate text-xs text-ink-soft">SKU: {item.product_id}</p>
                                            </div>
                                        </div>
                                        <div className="min-w-0 text-xs leading-relaxed text-ink">
                                            {item.unit_name ? (
                                                <>
                                                    <p className="font-semibold">{item.unit_name}</p>
                                                    {item.unit_convertValueBaseUnit && item.product?.baseUnit && (
                                                        <p className="text-[10px] text-ink-soft">
                                                            ({item.unit_convertValueBaseUnit} {item.product.baseUnit})
                                                        </p>
                                                    )}
                                                </>
                                            ) : (
                                                <p className="text-ink-soft">{item.product?.baseUnit ?? "Unit"}</p>
                                            )}
                                        </div>
                                        <p className="justify-self-end whitespace-nowrap font-semibold text-ink">{toVnd((item as any).unit_price ?? item.price)}</p>
                                        <span className="justify-self-center whitespace-nowrap rounded-md bg-[#f3f4f2] px-2 py-1 text-sm font-semibold text-ink">
                                            x {item.quantity}
                                        </span>
                                        <p className="justify-self-end whitespace-nowrap text-lg font-bold text-ink">{toVnd(((item as any).unit_price ?? item.price) * item.quantity)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </article>

                    <div className="grid gap-4 md:grid-cols-2">
                        <article className="card flex items-center p-5">
                            <div>
                                <p className="flex items-center gap-2 text-lg font-bold text-[#0f766e]">
                                    <BadgeCheck className="h-5 w-5" />
                                    Quality Check Passed
                                </p>
                                <p className="mt-2 text-sm leading-6 text-[#0f766e]">
                                    All items are currently in stock at the handling branch and ready for fulfillment.
                                </p>
                            </div>
                        </article>

                        <article className="card p-5">
                            <div className="space-y-3 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-ink-soft">Tạm tính</span>
                                    <span className="font-semibold text-ink">{toVnd(subtotal)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-ink-soft">Phí vận chuyển</span>
                                    <span className="font-semibold text-ink">{toVnd(shippingFee)}</span>
                                </div>
                                <div className="flex items-center justify-between text-[#e11d48]">
                                    <span>Giảm giá</span>
                                    <span className="font-semibold">-{toVnd(discount)}</span>
                                </div>
                            </div>
                            <div className="mt-4 border-t border-line pt-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-lg font-bold text-ink">Tổng giá</span>
                                    <span className="text-4xl font-extrabold text-brand">{toVnd(order.total_price)}</span>
                                </div>
                            </div>
                        </article>
                    </div>
                </div>

                <aside className="space-y-4">
                    <article className="card p-5">
                        <h2 className="text-sm font-bold uppercase tracking-[0.09em] text-ink-soft">Chi tiết khách hàng</h2>
                        <div className="mt-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4c8a7] font-bold text-[#884b2d]">
                                {(order.user?.name ?? "U")
                                    .split(" ")
                                    .map((part) => part[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                            </div>
                            <div>
                                <p className="font-bold text-ink">{order.user?.name ?? "Unknown"}</p>
                                <p className="text-xs text-ink-soft">Hồ sơ khách hàng</p>
                            </div>
                        </div>

                        <dl className="mt-4 space-y-4 text-sm">
                            <div className="flex gap-3">
                                <Mail className="mt-0.5 h-4 w-4 text-ink-soft" />
                                <div>
                                    <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Email</dt>
                                    <dd className="text-ink">{order.user?.email ?? "unknown@example.com"}</dd>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <Phone className="mt-0.5 h-4 w-4 text-ink-soft" />
                                <div>
                                    <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Số điện thoại</dt>
                                    <dd className="text-ink">{order.user?.phone ?? "N/A"}</dd>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <MapPin className="mt-0.5 h-4 w-4 text-ink-soft" />
                                <div>
                                    <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Địa chỉ giao hàng</dt>
                                    <dd className="text-ink">{order.address?.address_line ?? "N/A"}</dd>
                                </div>
                            </div>
                        </dl>
                    </article>

                    <article className="card p-5">
                        <h2 className="text-sm font-bold uppercase tracking-[0.09em] text-ink-soft">Chi tiết thực hiện</h2>
                        <div className="mt-4 space-y-4">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Khung giờ</p>
                                <p className="mt-1 flex items-start gap-2 font-semibold text-ink">
                                    <Clock3 className="mt-0.5 h-4 w-4 text-brand" />
                                    {formatDeliveryTime(order.deliveryTime)}
                                </p>
                            </div>

                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Ghi chú</p>
                                <p className="mt-1 font-semibold text-ink">{order.note?.trim() ? order.note : "Không có ghi chú"}</p>
                            </div>

                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Phương thức thanh toán</p>
                                    <p className="mt-1 rounded-md bg-[#f8e8d2] px-2 py-1 text-xs font-bold text-[#9a5b21]">
                                        {formatPaymentMethod(paymentMethod)}
                                    </p>
                                </div>
                                <p className="font-semibold text-ink">{formatPaymentStatus(paymentStatus)}</p>
                            </div>

                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Chi nhánh xử lý</p>
                                <p className="mt-1 font-bold text-brand">{order.branch?.name ?? "N/A"}</p>
                            </div>
                        </div>
                    </article>

                    <article className="card p-5">
                        <h2 className="text-sm font-bold uppercase tracking-[0.09em] text-ink-soft">Nhật ký hoạt động</h2>
                        <div className="mt-4 space-y-4">
                            {timeline.map((step) => (
                                <div key={step.title} className="flex gap-3">
                                    <span
                                        className={`mt-1 h-2.5 w-2.5 rounded-full ${step.status === "done" ? "bg-brand" : "bg-line"}`}
                                    />
                                    <div>
                                        <p className="font-semibold text-ink">{step.title}</p>
                                        <p className="text-xs text-ink-soft">{step.timestamp}</p>
                                        {step.subtext ? <p className="text-xs text-ink-soft">{step.subtext}</p> : null}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </article>
                </aside>
            </div>

            {refundPopupOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-2xl font-bold text-ink">Xác nhận hoàn trả</h2>
                                <p className="mt-2 text-sm text-ink-soft">Quét mã chuyển khoản dưới đây để hoàn trả tiền cho đơn hàng.</p>
                            </div>
                            <button
                                type="button"
                                className="rounded-full bg-[#f3f4f6] p-2 text-ink-soft hover:bg-[#e5e7eb]"
                                onClick={() => setRefundPopupOpen(false)}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="mt-6 flex flex-col gap-4">
                            <div className="rounded-3xl border border-line bg-[#fafafa] p-4 text-sm text-ink-soft">
                                <p><span className="font-semibold text-ink">Ngân hàng:</span> {order.user?.NameBank ?? "N/A"}</p>
                                <p><span className="font-semibold text-ink">Tài khoản:</span> {order.user?.AccountName ?? "N/A"}</p>
                                <p><span className="font-semibold text-ink">Số tài khoản:</span> {order.user?.NumberBank ?? "N/A"}</p>
                                <p><span className="font-semibold text-ink">Số tiền:</span> {toVnd(order.total_price)}</p>
                                <p><span className="font-semibold text-ink">Mô tả:</span> trả tiền đơn hàng {order.order_id}</p>
                            </div>

                            <div className="rounded-3xl border border-line bg-white p-4 shadow-sm">
                                <img src={refundQrUrl} alt="QR code thanh toan" className="mx-auto max-h-80 object-contain" />
                            </div>

                            <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                                <button
                                    type="button"
                                    className="btn-primary w-full rounded-xl px-5 py-3 text-sm sm:w-auto"
                                    disabled={refundingPayment}
                                    onClick={handleRefundCompleted}
                                >
                                    {refundingPayment ? "Đang cập nhật..." : "Đã hoàn trả"}
                                </button>
                                <p className="text-sm text-ink-soft">Nhấn nút khi giao dịch hoàn trả đã được thực hiện.</p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}
