"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { CheckCircle2, CreditCard, Landmark } from "lucide-react";

import { createPaymentTransaction, getOrderById, getPaymentsByOrder } from "@/lib/api";
import { toVnd } from "@/lib/format";

export default function OrderSuccessPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get("orderId") ?? "";

    const [submittingPayment, setSubmittingPayment] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentStatusCode, setPaymentStatusCode] = useState("INIT");
    const [qrCodeUrl, setQrCodeUrl] = useState("");
    const [transactionAmount, setTransactionAmount] = useState(0);
    const [canPay, setCanPay] = useState(Boolean(orderId));
    const [hasCompletedPayment, setHasCompletedPayment] = useState(false);
    const paymentSseRef = useRef<EventSource | null>(null);

    const backendBaseUrl = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "").replace(/\/$/, "");
    const isPaymentCompleted = hasCompletedPayment || paymentStatusCode === "SUCCESS" || paymentStatusCode === "COMPLETED";

    const paymentStatusClassName =
        paymentStatusCode === "SUCCESS" || paymentStatusCode === "COMPLETED"
            ? "text-[#16a34a]"
            : paymentStatusCode === "PENDING" || paymentStatusCode === "PROCESSING"
                ? "text-[#2563eb]"
                : paymentStatusCode === "EXPIRED" || paymentStatusCode === "FAILED" || paymentStatusCode === "CANCELLED" || paymentStatusCode === "ERROR"
                    ? "text-[#dc2626]"
                    : "text-ink";

    const closePaymentStream = () => {
        paymentSseRef.current?.close();
        paymentSseRef.current = null;
    };

    useEffect(() => {
        return () => {
            closePaymentStream();
        };
    }, []);

    useEffect(() => {
        if (!orderId) return;

        let mounted = true;

        const hydratePaymentState = async () => {
            try {
                const orderRes = await getOrderById(orderId);
                const order = orderRes.data;
                const paymentsRes = await getPaymentsByOrder(order.order_id, 1, 50);
                const hasCompleted = paymentsRes.data.some((item) => item.status === "completed");

                if (!mounted) return;
                setHasCompletedPayment(hasCompleted);
                setCanPay(!hasCompleted);
                if (hasCompleted) {
                    setPaymentStatusCode("COMPLETED");
                }
            } catch {
                if (!mounted) return;
                setCanPay(Boolean(orderId));
            }
        };

        void hydratePaymentState();

        return () => {
            mounted = false;
        };
    }, [orderId]);

    const redirectToOrderDetail = () => {
        if (!orderId) return;
        closePaymentStream();
        router.push(`/orders/${encodeURIComponent(orderId)}`);
    };

    const handleTransferPayment = async () => {
        if (!orderId || submittingPayment || isPaymentCompleted) return;

        try {
            setSubmittingPayment(true);
            closePaymentStream();

            const orderRes = await getOrderById(orderId);
            const order = orderRes.data;
            const orderTotal = order.total_price || order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

            const paymentsRes = await getPaymentsByOrder(order.order_id, 1, 50);
            const pendingPayment = paymentsRes.data.find((item) => item.status === "pending");

            const paymentId = pendingPayment?.payment_id;
            const amount = pendingPayment?.amount ?? orderTotal;

            if (!paymentId) {
                throw new Error("Không tìm thấy payment pending của đơn hàng.");
            }

            console.log("paymentId:", paymentId, "userId:", order.user_id);
            const transactionRes = await createPaymentTransaction({
                paymentId,
                userId: order.user_id,
            });



            console.log("[order-success] Transaction response full data:", transactionRes.data);

            const paymentTransactionId = transactionRes.data.payment_id_transaction;
            const transactionContent = transactionRes.data.transaction_content;
            const qrAmount = transactionRes.data.amount > 0 ? transactionRes.data.amount : amount;

            console.log("[order-success] Extracted values:", {
                paymentTransactionId,
                transactionContent,
                qrAmount,
                originalAmount: amount,
            });

            const qrUrl = `https://qr.sepay.vn/img?acc=96247RRYSF&bank=BIDV&amount=${qrAmount}&des=${encodeURIComponent(transactionContent)}`;
            setQrCodeUrl(qrUrl);
            setTransactionAmount(qrAmount);

            const initialStatus = String(transactionRes.data.status || "PENDING").toUpperCase();
            setPaymentStatusCode(initialStatus);
            setIsPaymentModalOpen(true);

            if (initialStatus === "SUCCESS" || initialStatus === "COMPLETED") {
                setHasCompletedPayment(true);
                setCanPay(false);
                setTimeout(() => {
                    redirectToOrderDetail();
                }, 800);
                return;
            }

            if (backendBaseUrl && paymentTransactionId) {
                const eventSource = new EventSource(`${backendBaseUrl}/transactions/stream/${paymentTransactionId}`);
                paymentSseRef.current = eventSource;

                eventSource.onmessage = (event) => {
                    try {
                        const payload = JSON.parse(event.data) as { status?: string };
                        const statusText = String(payload.status || "PENDING").toUpperCase();
                        setPaymentStatusCode(statusText);

                        if (statusText === "SUCCESS" || statusText === "COMPLETED") {
                            setHasCompletedPayment(true);
                            setCanPay(false);
                            eventSource.close();
                            paymentSseRef.current = null;
                            setTimeout(() => {
                                redirectToOrderDetail();
                            }, 800);
                        }

                        if (statusText === "EXPIRED" || statusText === "FAILED" || statusText === "CANCELLED") {
                            eventSource.close();
                            paymentSseRef.current = null;
                        }
                    } catch {
                        setPaymentStatusCode("ERROR");
                    }
                };

                eventSource.onerror = () => {
                    setPaymentStatusCode("ERROR");
                };
            }
        } catch (error) {
            console.error("Failed to initiate transfer payment from success page:", error);
            setPaymentStatusCode("ERROR");
            setCanPay(false);
            setTimeout(() => {
                setCanPay(true);
            }, 1200);
        } finally {
            setSubmittingPayment(false);
        }
    };

    return (
        <section className="mx-auto max-w-3xl space-y-4 py-6">
            <article className="card rounded-xl p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#059669]" />
                <h1 className="mt-3 text-3xl font-extrabold text-[#059669]">ĐẠT HÀNG THÀNH CÔNG</h1>
                <p className="mt-2 text-sm text-ink-soft">Bạn có thể thanh toán trước hoặc trả tiền khi nhận hàng.</p>
                {orderId ? <p className="mt-2 text-sm font-semibold text-ink">Mã đơn hàng: {orderId}</p> : null}
            </article>

            <article className="card rounded-xl p-4">
                <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
                    <p className="flex items-center gap-2 text-base font-semibold text-ink">
                        <Landmark className="h-4 w-4 text-ink-soft" />
                        Chuyển khoản
                    </p>
                    <span className="rounded-full bg-[#d9f7df] px-2 py-0.5 text-xs font-semibold text-[#0f7a38]">x2 điểm VIP</span>
                </div>
                <div className="rounded-lg border border-line bg-[#f8faf8] p-4 text-center text-sm text-ink-soft">
                    QR thanh toán sẽ được tạo ngay tại đây, theo dõi realtime trạng thái giao dịch.
                </div>
                <button
                    type="button"
                    className="btn-primary mt-3 w-full py-3 text-base font-bold disabled:cursor-not-allowed disabled:opacity-70"
                    onClick={() => void handleTransferPayment()}
                    disabled={!canPay || submittingPayment || isPaymentCompleted || !orderId}
                >
                    {isPaymentCompleted ? "Đã thanh toán" : submittingPayment ? "Đang tạo giao dịch..." : "Thanh toán ngay"}
                </button>
            </article>

            <article className="card rounded-xl p-4">
                {orderId ? (
                    <Link href={`/orders/${encodeURIComponent(orderId)}`} className="btn-primary flex w-full justify-center py-3 text-base font-bold">
                        Xem chi tiết đơn hàng
                    </Link>
                ) : (
                    <span className="btn-primary flex w-full cursor-not-allowed justify-center py-3 text-base font-bold opacity-60">
                        Xem chi tiết đơn hàng
                    </span>
                )}
                <Link href="/" className="mt-3 block w-full rounded-xl border border-line px-4 py-3 text-center text-sm font-semibold text-ink">
                    Về trang chủ
                </Link>
            </article>

            <article className="card rounded-xl p-4">
                <button type="button" className="flex w-full items-center justify-between text-left">
                    <span className="flex items-center gap-2 text-sm text-ink-soft">
                        <CreditCard className="h-4 w-4" />
                        Thanh toán khi nhận hàng
                    </span>
                    <span className="text-sm font-semibold text-ink">Tiền mặt</span>
                </button>
            </article>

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
