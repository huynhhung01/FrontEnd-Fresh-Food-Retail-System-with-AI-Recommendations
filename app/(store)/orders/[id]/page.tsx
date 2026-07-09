"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useAppToast } from "@/components/ui/toast-provider";
import { createPaymentTransaction, getOrderById, getPaymentsByOrder, updateOrderStatus } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { OrderDetail, Payment } from "@/lib/types";

type OrderDetailPageProps = {
    params: Promise<{ id: string }>;
};

export default function StoreOrderDetailPage({ params }: OrderDetailPageProps) {
    const { id } = use(params);
    const router = useRouter();
    const { showToast } = useAppToast();

    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [cancellingOrder, setCancellingOrder] = useState(false);
    const [submittingPayment, setSubmittingPayment] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentStatus, setPaymentStatus] = useState("Chua tao giao dich");
    const [paymentStatusCode, setPaymentStatusCode] = useState("INIT");
    const [qrCodeUrl, setQrCodeUrl] = useState("");
    const [transactionAmount, setTransactionAmount] = useState(0);
    const [hasCompletedPayment, setHasCompletedPayment] = useState(false);
    const [latestPayment, setLatestPayment] = useState<Payment | null>(null);
    const paymentSseRef = useRef<EventSource | null>(null);

    const backendBaseUrl = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "").replace(/\/$/, "");
    const isPaidPaymentStatus = (status?: string | null) => {
        const normalized = String(status ?? "").toLowerCase();
        return normalized === "completed" || normalized === "confirmed" || normalized === "paid" || normalized === "success";
    };

    const fetchOrderDetail = useCallback(async (showLoadingState = true) => {
        try {
            if (showLoadingState) {
                setLoading(true);
            }
            const response = await getOrderById(id);
            setOrder(response.data);

            const paymentsRes = await getPaymentsByOrder(response.data.order_id, 1, 50);
            const sortedPayments = [...paymentsRes.data].sort((a, b) => {
                const aTime = new Date(a.pay_at ?? a.created_at ?? a.createdAt ?? 0).getTime();
                const bTime = new Date(b.pay_at ?? b.created_at ?? b.createdAt ?? 0).getTime();
                return bTime - aTime;
            });
            setLatestPayment(sortedPayments[0] ?? null);

            const hasCompleted = paymentsRes.data.some((item) => isPaidPaymentStatus(item.status));
            setHasCompletedPayment(hasCompleted);
            if (hasCompleted) {
                setPaymentStatusCode("COMPLETED");
                setPaymentStatus("Trạng thái: COMPLETED");
            }
        } catch (error) {
            console.error("Failed to fetch order detail:", error);
            if (showLoadingState) {
                setOrder(null);
            }
        } finally {
            if (showLoadingState) {
                setLoading(false);
            }
        }
    }, [id]);

    useEffect(() => {
        void fetchOrderDetail(true);
    }, [fetchOrderDetail]);

    useEffect(() => {
        return () => {
            paymentSseRef.current?.close();
            paymentSseRef.current = null;
        };
    }, []);

    const shippingFee = 0;
    const subtotal = useMemo(() => {
        if (!order) return 0;
        return order.items.reduce((sum, item) => {
            const price = (item as any).unit_price ?? item.price;
            return sum + price * item.quantity;
        }, 0);
    }, [order]);
    const total = subtotal + shippingFee;

    const closePaymentStream = () => {
        paymentSseRef.current?.close();
        paymentSseRef.current = null;
    };

    const handleTransferPayment = async () => {
        if (!order || submittingPayment || isPaymentCompleted) return;

        try {
            setSubmittingPayment(true);
            closePaymentStream();

            const paymentsRes = await getPaymentsByOrder(order.order_id, 1, 50);
            const pendingPayment = paymentsRes.data.find((item) => item.status === "pending") ?? null;

            const paymentId = pendingPayment?.payment_id;
            const amount = pendingPayment?.amount ?? total;

            if (!paymentId) {
                throw new Error("Không tìm thấy payment pending của đơn hàng.");
            }

            const transactionRes = await createPaymentTransaction({
                paymentId,
                userId: order.user_id,
            });

            const paymentTransactionId = transactionRes.data.payment_id_transaction;
            const transactionContent = transactionRes.data.transaction_content;
            const qrAmount = transactionRes.data.amount > 0 ? transactionRes.data.amount : amount;

            const qrUrl = `https://qr.sepay.vn/img?acc=96247RRYSF&bank=BIDV&amount=${qrAmount}&des=${encodeURIComponent(transactionContent)}`;
            setQrCodeUrl(qrUrl);
            setTransactionAmount(qrAmount);
            setPaymentStatus(`Trạng thái: ${transactionRes.data.status}`);
            setPaymentStatusCode(String(transactionRes.data.status || "PENDING").toUpperCase());
            setIsPaymentModalOpen(true);

            if (backendBaseUrl && paymentTransactionId) {
                const eventSource = new EventSource(`${backendBaseUrl}/transactions/stream/${paymentTransactionId}`);
                paymentSseRef.current = eventSource;

                eventSource.onmessage = (event) => {
                    try {
                        const payload = JSON.parse(event.data) as { status?: string };
                        const statusText = String(payload.status || "PENDING").toUpperCase();
                        setPaymentStatus(`Trạng thái: ${statusText}`);
                        setPaymentStatusCode(statusText);

                        if (statusText === "SUCCESS" || statusText === "COMPLETED") {
                            setHasCompletedPayment(true);
                            showToast("Thanh toán thành công.", "success");
                            void fetchOrderDetail(false);
                            eventSource.close();
                            paymentSseRef.current = null;
                        }

                        if (statusText === "EXPIRED" || statusText === "FAILED" || statusText === "CANCELLED") {
                            showToast("Giao dịch đã hết hạn hoặc thất bại.", "error");
                            eventSource.close();
                            paymentSseRef.current = null;
                        }
                    } catch {
                        setPaymentStatus("Không đọc được trạng thái thanh toán");
                        setPaymentStatusCode("ERROR");
                    }
                };

                eventSource.onerror = () => {
                    setPaymentStatus("Lỗi kết nối theo dõi thanh toán");
                    setPaymentStatusCode("ERROR");
                };
            }
        } catch (error) {
            console.error("Failed to initiate transfer payment:", error);
            showToast("Không thể tạo giao dịch thanh toán.", "error");
            setPaymentStatusCode("ERROR");
        } finally {
            setSubmittingPayment(false);
        }
    };

    const handleCancelOrder = async () => {
        if (!order) return;
        if (order.status !== "pending") {
            showToast("Chỉ đơn hàng đang chờ xác nhận mới có thể hủy.", "error");
            return;
        }

        const confirmed = window.confirm("Bạn có chắc muốn hủy đơn hàng này không?");
        if (!confirmed) return;

        try {
            setCancellingOrder(true);
            await updateOrderStatus(order.order_id, "cancelled");
            showToast("Hủy đơn hàng thành công.", "success");
            await fetchOrderDetail(false);
        } catch (error) {
            console.error("Failed to cancel order:", error);
            showToast("Không thể hủy đơn hàng. Vui lòng thử lại.", "error");
        } finally {
            setCancellingOrder(false);
        }
    };

    const paymentStatusClassName =
        paymentStatusCode === "SUCCESS" || paymentStatusCode === "COMPLETED"
            ? "text-[#16a34a]"
            : paymentStatusCode === "PENDING" || paymentStatusCode === "PROCESSING"
                ? "text-[#2563eb]"
                : paymentStatusCode === "EXPIRED" || paymentStatusCode === "FAILED" || paymentStatusCode === "CANCELLED" || paymentStatusCode === "ERROR"
                    ? "text-[#dc2626]"
                    : "text-ink";
    const isPaymentCompleted = hasCompletedPayment || paymentStatusCode === "SUCCESS" || paymentStatusCode === "COMPLETED";

    const paymentMethodLabel = useMemo(() => {
        const method = latestPayment?.method;
        if (!method) return "Chưa cập nhật";
        if (method === "bank_transfer") return "Chuyển khoản ngân hàng (QR)";
        if (method === "cod") return "Thanh toán khi nhận hàng (COD)";
        if (method === "cash") return "Tiền mặt";
        if (method === "credit_card") return "Thẻ tín dụng/ghi nợ";
        if (method === "e_wallet") return "Ví điện tử";
        return method;
    }, [latestPayment?.method]);

    const paymentStatusLabel = useMemo(() => {
        const status = latestPayment?.status;
        if (!status) return "Chưa có giao dịch";
        if (status === "pending") return "Đang chờ thanh toán";
        if (status === "completed" || status === "confirmed" || status === "paid" || status === "success") return "Đã thanh toán";
        if (status === "failed") return "Thanh toán thất bại";
        if (status === "refunded") return "Đã hoàn tiền";
        return status;
    }, [latestPayment?.status]);

    const paymentStatusTone = useMemo(() => {
        const status = latestPayment?.status;
        if (!status) return "text-ink-soft";
        if (status === "pending") return "text-[#1d4ed8]";
        if (status === "completed" || status === "confirmed" || status === "paid" || status === "success") return "text-[#15803d]";
        if (status === "failed") return "text-[#dc2626]";
        if (status === "refunded") return "text-[#7c3aed]";
        return "text-ink-soft";
    }, [latestPayment?.status]);

    if (loading) {
        return <div className="py-10 text-center text-ink-soft">Đang tải chi tiết đơn hàng...</div>;
    }

    if (!order) {
        return (
            <div className="py-10 text-center">
                <p className="text-ink-soft">Không tìm thấy đơn hàng.</p>
                <button type="button" className="btn-primary mt-4" onClick={() => router.push("/profile")}>Về profile</button>
            </div>
        );
    }

    const orderCode = id.startsWith("ORD-") ? id.replace("ORD-", "") : id;
    const addressLine = [order.address.address_line, order.address.ward, order.address.district, order.address.city].filter(Boolean).join(", ");
    const formatDeliveryTime = (value?: string | null) => {
        if (!value) return "Sơm nhat";
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("vi-VN");
    };

    return (
        <section className="mx-auto max-w-4xl space-y-4 py-4">
            <div className="card flex items-center gap-3 rounded-xl p-3">
                <button
                    type="button"
                    aria-label="Back"
                    className="rounded-lg border border-line p-2"
                    onClick={() => router.back()}
                >
                    <ArrowLeft className="h-4 w-4" />
                </button>
                <h1 className="text-lg font-extrabold text-ink">Đơn hàng #{orderCode}</h1>
            </div>

            <article className="card rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-lg font-semibold text-ink">{order.address.receiver_name || order.user.name}, {order.address.phone || order.user.phone}</p>
                        <p className="mt-1 text-sm text-ink-soft">{addressLine || "Chưa có địa chỉ"}</p>
                    </div>
                    <p className="text-sm text-ink-soft">Đặt lúc: {new Date(order.create_at).toLocaleString("vi-VN")}</p>
                </div>
            </article>

            <article className="card rounded-xl p-4">
                <div className="mb-3 flex items-center justify-between">
                    <p className="font-semibold text-ink">Giao lúc: {formatDeliveryTime(order.deliveryTime)}</p>
                    <p className="font-semibold text-ink">{order.status === "pending" ? "Chờ xác nhận" : order.status}</p>
                </div>

                <div className="mb-3 rounded-lg bg-[#f8f7f3] px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">Ghi chú</p>
                    <p className="mt-1 text-sm font-medium text-ink">{order.note?.trim() ? order.note : "Không có ghi chú"}</p>
                </div>

                <div className="space-y-3">
                    {order.items.map((item) => (
                        <div key={item.order_item_id} className="flex items-start gap-3 border-b border-line pb-3 last:border-b-0 last:pb-0">
                            <div className="h-20 w-20 shrink-0 rounded-lg bg-cover bg-center" style={{ backgroundImage: `url(${item.product.url_image})` }} />
                            <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-sm font-semibold text-ink">{item.product.name}</p>
                                <p className="mt-1 text-sm text-ink-soft">
                                    SL: {item.quantity}
                                    {item.unit_name && ` ${item.unit_name}`}
                                    {item.unit_convertValueBaseUnit && item.product.baseUnit && ` (${item.unit_convertValueBaseUnit} ${item.product.baseUnit})`}
                                </p>
                            </div>
                            <p className="text-base font-bold text-ink">{toVnd(item.price * item.quantity)}</p>
                        </div>
                    ))}
                </div>
            </article>

            <article className="card rounded-xl p-4">
                <h2 className="text-xl font-bold text-ink">Thông tin thanh toán</h2>
                <dl className="mt-3 space-y-2 text-base">
                    <div className="flex items-center justify-between">
                        <dt className="text-ink-soft">Tiền hàng</dt>
                        <dd className="font-semibold text-ink">{toVnd(subtotal)}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                        <dt className="text-ink-soft">Phí giao hàng</dt>
                        <dd className="font-semibold text-ink">{toVnd(shippingFee)}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                        <dt className="text-ink-soft">Phương thức thanh toán</dt>
                        <dd className="font-semibold text-ink">{paymentMethodLabel}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                        <dt className="text-ink-soft">Trạng thái thanh toán</dt>
                        <dd className={`font-semibold ${paymentStatusTone}`}>{paymentStatusLabel}</dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-2">
                        <dt className="text-xl font-bold text-ink">Tổng đơn</dt>
                        <dd className="text-xl font-extrabold text-brand">{toVnd(total)}</dd>
                    </div>
                </dl>
            </article>

            <div className="grid gap-3 sm:grid-cols-3">
                <button type="button" className="rounded-xl border border-line px-5 py-3 font-semibold text-ink">Liên hệ</button>
                <button
                    type="button"
                    className="rounded-xl border border-line px-5 py-3 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={cancellingOrder || order.status !== "pending"}
                    onClick={() => void handleCancelOrder()}
                >
                    {cancellingOrder ? "Đang hủy..." : "Hủy đơn"}
                </button>
                <button
                    type="button"
                    className="btn-primary px-5 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-70"
                    disabled={submittingPayment || isPaymentCompleted}
                    onClick={() => void handleTransferPayment()}
                >
                    {isPaymentCompleted ? "Đã thanh toán" : submittingPayment ? "Đang tạo giao dịch..." : "Thanh toán"}
                </button>
            </div>

            {isPaymentModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-ink">Thanh toán chuyển khoản</h3>
                            <button
                                type="button"
                                className="text-sm font-semibold text-ink-soft transition hover:text-ink"
                                onClick={() => {
                                    closePaymentStream();
                                    setIsPaymentModalOpen(false);
                                }}
                            >
                                Đóng
                            </button>
                        </div>

                        <p className="mt-3 text-sm text-ink-soft">Số tiền cần thanh toán:</p>
                        <p className="text-xl font-bold text-brand">{toVnd(transactionAmount)}</p>

                        <div className="mt-4 rounded-lg border border-line p-3 text-center">
                            {qrCodeUrl ? (
                                <img src={qrCodeUrl} alt="QR thanh toan" className="mx-auto h-64 w-64" />
                            ) : (
                                <p className="text-sm text-ink-soft">Đang tạo mã QR...</p>
                            )}
                        </div>

                        <p className="mt-4 text-sm font-semibold text-ink">
                            Trạng thái: <span className={paymentStatusClassName}>{paymentStatusCode}</span>
                        </p>
                        <p className="mt-1 text-xs text-ink-soft">Vui lòng giữ màn hình mở đến khi hệ thống xác nhận thanh toán.</p>
                    </div>
                </div>
            )}
        </section>
    );
}
