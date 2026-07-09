"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    CheckCircle2,
    Clock3,
    Download,
    FileText,
    Pencil,
    Printer,
    Route,
    Send,
    ShieldCheck,
    X,
} from "lucide-react";

import { getAuthUser, getProfile, getStockTransferById, getStockTransferItems, getUser, updateStockTransferStatus } from "@/lib/api";
import type { StockTransfer, StockTransferItem } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

function formatDateTime(value?: string | null) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

function formatDate(value?: string | null) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(date);
}

function statusLabel(status?: StockTransfer["status"]) {
    switch (status) {
        case "pending":
            return "Chờ xử lý";
        case "approved":
            return "Đã duyệt";
        case "completed":
            return "Hoàn tất";
        case "cancelled":
            return "Đã hủy";
        default:
            return "Chờ xử lý";
    }
}

function statusTone(status?: StockTransfer["status"]) {
    switch (status) {
        case "approved":
            return "bg-[#eef4ff] text-[#2563eb] border-[#dbeafe]";
        case "completed":
            return "bg-[#e9fbf4] text-[#059669] border-[#d1fae5]";
        case "cancelled":
            return "bg-[#ffecec] text-[#dc2626] border-[#fecaca]";
        default:
            return "bg-[#fff5e7] text-[#d97706] border-[#fed7aa]";
    }
}

function normalizeComparableBranchId(value?: string | null) {
    if (!value) return "";
    const raw = String(value).trim();
    if (!raw) return "";
    if (!raw.includes("-")) return raw;
    return raw.split("-").pop() ?? raw;
}

export default function TransferDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const { showToast } = useAppToast();
    const [transfer, setTransfer] = useState<StockTransfer | null>(null);
    const [items, setItems] = useState<StockTransferItem[]>([]);
    const [selectedItem, setSelectedItem] = useState<StockTransferItem | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const [transferRes, itemsRes] = await Promise.all([
                    getStockTransferById(id),
                    getStockTransferItems(1, 200, { stockTransferId: id }),
                ]);

                setTransfer(transferRes.data);
                setItems(itemsRes.data);
            } catch (error) {
                console.error("Failed to load transfer detail", error);
                setTransfer(null);
                setItems([]);
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            void loadData();
        }
    }, [id]);

    const totalQuantity = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

    const timeline = useMemo(() => [
        {
            title: "Khởi tạo",
            time: transfer?.createAt,
            done: Boolean(transfer?.createAt),
            icon: Clock3,
        },
        {
            title: "Đã duyệt",
            time: transfer?.approvedAt,
            done: Boolean(transfer?.approvedAt),
            icon: ShieldCheck,
        },
        {
            title: "Hoàn tất",
            time: transfer?.completedAt,
            done: Boolean(transfer?.completedAt),
            icon: CheckCircle2,
        },
    ], [transfer]);

    const attachments = [
        `${transfer?.stockTransferId ?? id}_phieu_chuyen.pdf`,
        `${transfer?.stockTransferId ?? id}_bien_nhan.jpg`,
    ];

    const handleUpdateStatus = async (nextStatus: StockTransfer["status"]) => {
        if (!transfer) return;

        const authUser = getAuthUser();
        const isAdmin = authUser?.role?.toLowerCase() === "admin";
        let userBranchId = normalizeComparableBranchId(authUser?.branchId);
        const fromBranchId = normalizeComparableBranchId(transfer.fromBranch?.branch_id);
        const toBranchId = normalizeComparableBranchId(transfer.toBranch?.branch_id);

        if (!isAdmin && !userBranchId) {
            try {
                const profileRes = await getProfile();
                userBranchId = normalizeComparableBranchId(
                    profileRes.data.branch?.branch_id ?? (profileRes.data as { branch_id?: string }).branch_id
                );
            } catch (error) {
                console.error("Failed to load profile for branch permission check", error);
            }
        }

        if (!isAdmin && !userBranchId && authUser?.id) {
            try {
                const userRes = await getUser(authUser.id);
                userBranchId = normalizeComparableBranchId(
                    userRes.data.branch?.branch_id ??
                    (userRes.data as { branch_id?: string; branchId?: string }).branch_id ??
                    (userRes.data as { branch_id?: string; branchId?: string }).branchId
                );
            } catch (error) {
                console.error("Failed to load user for branch permission check", error);
            }
        }

        if (!isAdmin && !userBranchId && authUser?.branchName) {
            const normalizedBranchName = authUser.branchName.trim().toLowerCase();
            const fromBranchName = transfer.fromBranch?.name?.trim().toLowerCase();
            const toBranchName = transfer.toBranch?.name?.trim().toLowerCase();

            if (normalizedBranchName && normalizedBranchName === fromBranchName) {
                userBranchId = fromBranchId;
            } else if (normalizedBranchName && normalizedBranchName === toBranchName) {
                userBranchId = toBranchId;
            }
        }

        console.log("Updating transfer status", { nextStatus, userBranchId, fromBranchId, toBranchId });
        if (nextStatus === "approved" && !isAdmin) {
            const canApprove = Boolean(userBranchId && fromBranchId && userBranchId === fromBranchId);
            if (!canApprove) {
                showToast(
                    `Chỉ có nhân viên chi nhánh chuyển kho (${transfer.fromBranch?.name ?? "N/A"}) mới được approve.`,
                    "error"
                );
                return;
            }
        }

        if (nextStatus === "completed" && !isAdmin) {
            const canComplete = Boolean(userBranchId && toBranchId && userBranchId === toBranchId);
            if (!canComplete) {
                showToast(
                    `Chỉ có nhân viên chi nhánh nhận (${transfer.toBranch?.name ?? "N/A"}) mới được complete.`,
                    "error"
                );
                return;
            }
        }


        if (nextStatus === "cancelled") {
            const confirmed = window.confirm("Bạn có chắc muốn hủy lệnh chuyển kho này không?");
            if (!confirmed) return;
        }

        try {
            setSaving(true);
            const response = await updateStockTransferStatus(transfer.stockTransferId, nextStatus);
            setTransfer(response.data);
            const successMessage =
                nextStatus === "approved"
                    ? "Đã duyệt phiếu chuyển kho"
                    : nextStatus === "completed"
                        ? "Đã hoàn tất phiếu chuyển kho"
                        : "Đã hủy phiếu chuyển kho";
            showToast(successMessage, "success");
        } catch (error) {
            console.error("Failed to update transfer status", error);
            showToast("Không thể cập nhật trạng thái phiếu chuyển kho", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="py-10 text-center text-ink-soft">Đang tải chi tiết lệnh chuyển kho...</div>;
    }

    if (!transfer) {
        return (
            <section className="space-y-4">
                <div>
                    <p className="text-sm text-ink-soft">Quản lý kho &gt; Lệnh chuyển kho</p>
                    <h1 className="text-4xl font-black text-ink">Không tìm thấy lệnh chuyển kho</h1>
                </div>
                <Link href="/admin/transfers" className="btn-outline inline-flex items-center gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại danh sách
                </Link>
            </section>
        );
    }

    return (
        <section className="space-y-5 pb-8">
            <div className="space-y-1">
                <p className="text-sm text-ink-soft">Quản lý kho &gt; Lệnh chuyển kho &gt; Chi tiết lệnh</p>
                <h1 className="text-4xl font-black leading-tight text-ink">Chi Tiết Lệnh Chuyển Kho</h1>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="text-sm font-semibold text-brand">#{transfer.stockTransferId}</span>
                    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] ${statusTone(transfer.status)}`}>
                        {statusLabel(transfer.status)}
                    </span>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-ink-soft">
                    Tạo lúc {formatDateTime(transfer.createAt)}
                    {/* {transfer.createdBy?.name ? <span className="ml-2">• Người tạo: {transfer.createdBy.name}</span> : null} */}
                </div>
                <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn-outline inline-flex items-center gap-1.5">
                        <Printer className="h-4 w-4" />
                        In phiếu
                    </button>
                    <button type="button" className="btn-primary inline-flex items-center gap-1.5">
                        <Download className="h-4 w-4" />
                        Xuất PDF
                    </button>
                    <Link href={`/admin/transfers/${transfer.stockTransferId}/edit`} className="btn-outline inline-flex items-center gap-1.5">
                        <Pencil className="h-4 w-4" />
                        Chỉnh sửa
                    </Link>
                    {transfer.status === "pending" ? (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleUpdateStatus("approved")}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <ShieldCheck className="h-4 w-4" />
                            {saving ? "Đang duyệt..." : "Approve"}
                        </button>
                    ) : null}
                    {transfer.status === "approved" ? (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleUpdateStatus("cancelled")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#fecaca] bg-[#fff1f2] px-4 py-2 text-sm font-semibold text-[#b91c1c] transition hover:bg-[#ffe4e6] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <X className="h-4 w-4" />
                            {saving ? "Đang hủy..." : "Hủy lệnh"}
                        </button>
                    ) : null}
                    {transfer.status === "approved" ? (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleUpdateStatus("completed")}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            {saving ? "Đang hoàn tất..." : "Complete"}
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
                <div className="space-y-5">
                    <article className="card p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <Route className="h-4 w-4 text-brand" />
                            <h2 className="text-lg font-semibold text-ink">Lộ Trình Vận Chuyển</h2>
                        </div>

                        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr]">
                            <div className="rounded-2xl border-l-4 border-l-brand bg-[#f6f3f2] p-5">
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Xuất phát</p>
                                <h3 className="mt-2 text-xl font-black text-ink">{transfer.fromBranch?.name ?? "Kho nguồn"}</h3>
                                <p className="mt-2 text-sm text-ink-soft">
                                    {transfer.fromBranch?.street}, {transfer.fromBranch?.district}, {transfer.fromBranch?.city}
                                </p>
                                <p className="mt-3 text-sm text-ink">{transfer.fromBranch?.phone ?? "-"}</p>
                            </div>

                            <div className="flex items-center justify-center">
                                <div className="rounded-full bg-brand p-3 text-white shadow-[0_8px_20px_rgba(0,110,37,0.18)]">
                                    <Send className="h-4 w-4" />
                                </div>
                            </div>

                            <div className="rounded-2xl border-l-4 border-l-[#964900] bg-[#f6f3f2] p-5">
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Đến nơi</p>
                                <h3 className="mt-2 text-xl font-black text-ink">{transfer.toBranch?.name ?? "Kho đích"}</h3>
                                <p className="mt-2 text-sm text-ink-soft">
                                    {transfer.toBranch?.street}, {transfer.toBranch?.district}, {transfer.toBranch?.city}
                                </p>
                                <p className="mt-3 text-sm text-ink">{transfer.toBranch?.phone ?? "-"}</p>
                            </div>
                        </div>
                    </article>

                    <article className="card overflow-hidden">
                        <div className="border-b border-line px-5 py-4">
                            <h2 className="text-lg font-semibold text-ink">Danh Mục Sản Phẩm ({items.length})</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full border-collapse text-sm">
                                <thead className="bg-surface-soft text-[11px] uppercase tracking-wide text-ink-soft">
                                    <tr>
                                        <th className="px-5 py-3 text-left">Sản phẩm</th>
                                        {/* <th className="px-5 py-3 text-left">Mã SKU</th> */}
                                        <th className="px-5 py-3 text-left">Lô hàng</th>
                                        <th className="px-5 py-3 text-left">Đơn vị</th>
                                        <th className="px-5 py-3 text-right">Số lượng</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item) => (
                                        <tr
                                            key={item.stockTransferItemId}
                                            className="border-t border-line bg-white hover:bg-surface-soft cursor-pointer"
                                            onClick={() => setSelectedItem(item)}
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-ink">{item.batchProduct.product?.name}</p>
                                                <p className="mt-1 text-xs text-ink-soft">Nhập: {formatDate(item.batchProduct.importDate)}</p>
                                            </td>
                                            {/* <td className="px-5 py-4 text-ink-soft">{item.batchProduct.batchId}</td> */}
                                            <td className="px-5 py-4 text-ink-soft">{item.batchProduct.batchId || "-"}</td>
                                            <td className="px-5 py-4 text-ink-soft">{item.batchProduct.product?.baseUnit || "-"}</td>
                                            <td className="px-5 py-4 text-right font-bold text-ink">{item.quantity.toLocaleString("vi-VN")}</td>
                                        </tr>
                                    ))}
                                    {items.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-5 py-10 text-center text-ink-soft">
                                                Không có sản phẩm trong lệnh chuyển này.
                                            </td>
                                        </tr>
                                    ) : null}
                                </tbody>
                            </table>
                        </div>
                    </article>

                    <article className="card p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-ink">Ghi chú</h2>
                            <FileText className="h-4 w-4 text-ink-soft" />
                        </div>
                        <p className="mt-3 rounded-2xl border border-line bg-[#fafcf9] p-4 text-sm leading-6 text-ink-soft">
                            {transfer.note || "Không có ghi chú cho lệnh chuyển này."}
                        </p>
                    </article>
                </div>

                <div className="space-y-4">
                    <article className="card p-5">
                        <h2 className="text-lg font-semibold text-ink">Trạng Thái Xử Lý</h2>
                        <div className="mt-4 space-y-4">
                            {timeline.map((step, index) => {
                                const StepIcon = step.icon;
                                return (
                                    <div key={step.title} className="flex gap-3">
                                        <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${step.done ? "bg-brand text-white" : "bg-surface-soft text-ink-soft"}`}>
                                            <StepIcon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-ink">{step.title}</p>
                                            <p className="text-xs text-ink-soft">{step.time ? formatDateTime(step.time) : "Chưa cập nhật"}</p>
                                            {index < timeline.length - 1 ? <div className="mt-3 h-6 w-px bg-line" /> : null}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </article>

                    <article className="card p-5">
                        <h2 className="text-lg font-semibold text-ink">Thông Tin Tổng Quan</h2>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                            <div className="rounded-xl bg-[#f8f9f7] px-3 py-2">
                                <p className="text-xs uppercase text-ink-soft">Tổng số lượng</p>
                                <p className="font-bold text-ink">{totalQuantity.toLocaleString("vi-VN")}</p>
                            </div>
                            <div className="rounded-xl bg-[#f8f9f7] px-3 py-2">
                                <p className="text-xs uppercase text-ink-soft">Số item</p>
                                <p className="font-bold text-ink">{items.length}</p>
                            </div>
                            <div className="rounded-xl bg-[#f8f9f7] px-3 py-2">
                                <p className="text-xs uppercase text-ink-soft">Tạo lúc</p>
                                <p className="font-bold text-ink">{formatDateTime(transfer.createAt)}</p>
                            </div>
                            <div className="rounded-xl bg-[#f8f9f7] px-3 py-2">
                                <p className="text-xs uppercase text-ink-soft">Trạng thái</p>
                                <p className="font-bold text-ink">{statusLabel(transfer.status)}</p>
                            </div>
                        </div>
                    </article>

                    {/* <article className="card p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-ink">Tài Liệu Đính Kèm</h2>
                            <Download className="h-4 w-4 text-ink-soft" />
                        </div>
                        <div className="mt-4 space-y-2">
                            {attachments.map((fileName) => (
                                <div key={fileName} className="flex items-center justify-between rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm">
                                    <span className="truncate text-ink">{fileName}</span>
                                    <span className="text-ink-soft">PDF</span>
                                </div>
                            ))}
                        </div>
                    </article> */}
                </div>
            </div>

            <div className="flex justify-between gap-3">
                <Link href="/admin/transfers" className="btn-outline inline-flex items-center gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại danh sách
                </Link>
                {/* <span className="text-xs text-ink-soft">Dữ liệu lấy từ API stock-transfers và stock-transfer-items</span> */}
            </div>

            {selectedItem ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedItem(null)} />
                    <div className="z-60 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-lg">
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-ink">Chi tiết sản phẩm</h3>
                                <p className="mt-1 text-sm text-ink-soft">Lô: {selectedItem.batchProduct.batchId}</p>
                            </div>
                            <button type="button" onClick={() => setSelectedItem(null)} className="-mr-2 -mt-2 rounded-md p-2 text-ink-soft hover:bg-surface-soft">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-xs text-ink-soft">Mã lô</p>
                                <p className="font-semibold text-ink">{selectedItem.batchProduct.batchId}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink-soft">Số lượng lô</p>
                                <p className="font-semibold text-ink">{selectedItem.batchProduct.amount.toLocaleString("vi-VN")}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink-soft">Ngày nhập</p>
                                <p className="font-semibold text-ink">{formatDate(selectedItem.batchProduct.importDate)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink-soft">Ngày sản xuất / HSD</p>
                                <p className="font-semibold text-ink">{selectedItem.batchProduct.manufactureDate} / {selectedItem.batchProduct.expirationDate}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink-soft">Số lượng chuyển</p>
                                <p className="font-semibold text-ink">{selectedItem.quantity.toLocaleString("vi-VN")}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink-soft">Ghi chú</p>
                                <p className="font-semibold text-ink">{selectedItem.note || "-"}</p>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end">
                            <button onClick={() => setSelectedItem(null)} className="btn-outline px-4 py-2">Đóng</button>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}