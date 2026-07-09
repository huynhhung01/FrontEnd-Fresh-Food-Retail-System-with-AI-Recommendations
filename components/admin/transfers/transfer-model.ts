// Transfer types and constants
export type TransferStatus = "pending" | "approved" | "shipping" | "completed" | "cancelled";

export interface TransferRow {
    key: string;
    transferId: string;
    createdDate: string;
    sourceWarehouse: string;
    destinationWarehouse: string;
    quantity: number;
    creator: {
        name: string;
        avatar?: string;
    };
    status: TransferStatus;
    createdAt: Date;
    transferOrderId: string;
}

export const STATUS_LABEL: Record<TransferStatus, string> = {
    pending: "Chờ xử lý",
    approved: "Đã duyệt",
    shipping: "Đang giao",
    completed: "Hoàn thành",
    cancelled: "Đã hủy",
};

export const STATUS_COLOR: Record<TransferStatus, string> = {
    pending: "#FAAD14",
    approved: "#1890FF",
    shipping: "#0EA5E9",
    completed: "#52C41A",
    cancelled: "#FF4D4F",
};
