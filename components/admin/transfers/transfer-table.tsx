"use client";

import Link from "next/link";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { STATUS_LABEL, type TransferRow, type TransferStatus } from "./transfer-model";

interface TransferTableProps {
    data: TransferRow[];
    loading?: boolean;
    deletingTransferId?: string | null;
    onDeleteTransfer?: (transferId: string) => void | Promise<void>;
}

export default function TransferTable({ data, loading = false, deletingTransferId = null, onDeleteTransfer }: TransferTableProps) {
    const statusTone: Record<TransferStatus, string> = {
        pending: "bg-[#fff5e7] text-[#d97706]",
        approved: "bg-[#eef4ff] text-[#2563eb]",
        shipping: "bg-[#ecfeff] text-[#0891b2]",
        completed: "bg-[#e9fbf4] text-[#059669]",
        cancelled: "bg-[#ffecec] text-[#dc2626]",
    };

    return (
        <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                    <tr className="border-b border-line bg-[#f7f8f6] text-xs uppercase tracking-wide text-ink-soft">
                        <th className="px-4 py-3">Lệnh</th>
                        <th className="px-4 py-3">Ngày tạo</th>
                        <th className="px-4 py-3">Nguồn & Địa điểm</th>
                        <th className="px-4 py-3">Số lượng</th>
                        <th className="px-4 py-3">Người tạo</th>
                        <th className="px-4 py-3">Trạng thái</th>
                        <th className="px-4 py-3 text-center">Tác vụ</th>
                    </tr>
                </thead>
                <tbody>
                    {loading && (
                        <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">Đang tải lệnh điều phối...</td>
                        </tr>
                    )}

                    {!loading && data.map((transfer) => {
                        const initials = transfer.creator.name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();

                        return (
                            <tr key={transfer.key} className="border-t border-line transition-colors hover:bg-[#f8f9f7]">
                                <td className="px-4 py-4 font-mono text-xs font-semibold text-brand">#{transfer.transferId}</td>
                                <td className="px-4 py-4 text-ink-soft">{transfer.createdDate}</td>
                                <td className="px-4 py-4">
                                    <div className="flex items-center gap-2 text-ink">
                                        <span>{transfer.sourceWarehouse}</span>
                                        <span className="text-ink-soft">-&gt;</span>
                                        <span>{transfer.destinationWarehouse}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-4 font-semibold text-ink">{transfer.quantity.toLocaleString("vi-VN")}</td>
                                <td className="px-4 py-4">
                                    <div className="flex items-center gap-2">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">
                                            {initials}
                                        </span>
                                        <span className="font-medium text-ink">{transfer.creator.name}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-4">
                                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone[transfer.status] ?? "bg-[#f3f4f6] text-[#6b7280]"}`}>
                                        {STATUS_LABEL[transfer.status]}
                                    </span>
                                </td>
                                <td className="px-4 py-4 text-center">
                                    <div className="mx-auto grid w-21 grid-cols-3 items-center justify-items-center gap-2">
                                        <Link href={`/admin/transfers/${transfer.transferOrderId}`} className="inline-flex rounded p-1 text-ink-soft transition hover:bg-[#f3f5f1] hover:text-ink" aria-label={`View transfer ${transfer.transferId}`}>
                                            <Eye className="h-4 w-4" />
                                        </Link>
                                        <Link href={`/admin/transfers/${transfer.transferOrderId}/edit`} className="inline-flex rounded p-1 text-ink-soft transition hover:bg-[#f3f5f1] hover:text-brand" aria-label={`Edit transfer ${transfer.transferId}`}>
                                            <Pencil className="h-4 w-4" />
                                        </Link>
                                        {transfer.status === "pending" ? (
                                            <button
                                                type="button"
                                                className="inline-flex rounded p-1 text-ink-soft transition hover:bg-[#fff1f4] hover:text-rose disabled:cursor-not-allowed disabled:opacity-50"
                                                aria-label={`Delete transfer ${transfer.transferId}`}
                                                onClick={() => void onDeleteTransfer?.(transfer.transferOrderId)}
                                                disabled={deletingTransferId === transfer.transferOrderId}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        ) : (
                                            <span className="inline-flex p-1 opacity-0" aria-hidden="true">
                                                <Trash2 className="h-4 w-4" />
                                            </span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}

                    {!loading && data.length === 0 && (
                        <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">Không có lệnh điều phối phù hợp.</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-line bg-[#f8f9f7] px-4 py-3 text-xs text-ink-soft">
                <span>Showing 1-{data.length} of {data.length} transfers</span>
                <div className="flex items-center gap-2">
                    <button className="h-7 w-7 rounded-md border border-line bg-brand text-white" type="button">1</button>
                </div>
            </div>
        </div>
    );
}
