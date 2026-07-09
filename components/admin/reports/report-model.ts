export type PaymentMethod = "cash" | "vnpay" | "bank_transfer";
export type ReportStatus = "paid" | "processing" | "cancelled";

export type TransactionRow = {
    key: string;
    transactionId: string;
    orderId: string;
    customerName: string;
    customerEmail: string;
    branchId: string;
    branchName: string;
    amount: number;
    cogs: number;
    paymentMethod: PaymentMethod;
    status: ReportStatus;
    createdAt: string;
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
    cash: "Tien mat",
    vnpay: "VNPay",
    bank_transfer: "Chuyen khoan",
};

export const STATUS_LABEL: Record<ReportStatus, string> = {
    paid: "Da thanh toan",
    processing: "Dang xu ly",
    cancelled: "Da huy",
};

export const STATUS_COLOR: Record<ReportStatus, string> = {
    paid: "green",
    processing: "gold",
    cancelled: "red",
};
