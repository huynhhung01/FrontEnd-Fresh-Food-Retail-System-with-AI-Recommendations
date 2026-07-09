"use client";

import { useMemo } from "react";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Tag } from "antd";
import { FileSpreadsheet } from "lucide-react";

import { toVnd } from "@/lib/format";
import {
    PAYMENT_LABEL,
    STATUS_COLOR,
    STATUS_LABEL,
    type TransactionRow,
} from "@/components/admin/reports/report-model";

type Props = {
    loading: boolean;
    rows: TransactionRow[];
    error: string | null;
    onExportExcel: () => void;
};

export default function ReportTransactionsTable({ loading, rows, error, onExportExcel }: Props) {
    const columns = useMemo<ProColumns<TransactionRow>[]>(
        () => [
            {
                title: "Ma GD",
                dataIndex: "transactionId",
                width: 140,
                render: (_, row) => <span className="font-semibold text-brand">#{row.transactionId}</span>,
            },
            {
                title: "Khach hang",
                dataIndex: "customerName",
                width: 190,
                render: (_, row) => (
                    <div>
                        <p className="font-semibold text-ink">{row.customerName}</p>
                        <p className="text-xs text-ink-soft">{row.customerEmail || "No email"}</p>
                    </div>
                ),
            },
            {
                title: "Chi nhanh",
                dataIndex: "branchName",
                width: 170,
            },
            {
                title: "Tong tien",
                dataIndex: "amount",
                align: "right",
                width: 130,
                render: (_, row) => <span className="font-semibold">{toVnd(row.amount)}</span>,
            },
            {
                title: "Thanh toan",
                dataIndex: "paymentMethod",
                width: 120,
                render: (_, row) => <Tag>{PAYMENT_LABEL[row.paymentMethod]}</Tag>,
            },
            {
                title: "Trang thai",
                dataIndex: "status",
                width: 130,
                render: (_, row) => <Tag color={STATUS_COLOR[row.status]}>{STATUS_LABEL[row.status]}</Tag>,
            },
            {
                title: "Ngay / gio",
                dataIndex: "createdAt",
                width: 170,
                render: (_, row) => (
                    <div>
                        <p>{new Date(row.createdAt).toLocaleDateString("vi-VN")}</p>
                        <p className="text-xs text-ink-soft">{new Date(row.createdAt).toLocaleTimeString("vi-VN")}</p>
                    </div>
                ),
            },
        ],
        []
    );

    return (
        <article className="card p-5">
            <h3 className="mb-3 text-2xl font-extrabold text-ink">Chi Tiet Giao Dich</h3>
            {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

            <ProTable<TransactionRow>
                rowKey="key"
                loading={loading}
                columns={columns}
                dataSource={rows}
                search={false}
                options={false}
                pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showTotal: (total, range) => `${range[0]}-${range[1]} / ${total} ban ghi`,
                    locale: {
                        items_per_page: "/ trang",
                        jump_to: "Den",
                        jump_to_confirm: "OK",
                        page: "Trang",
                    },
                }}
                scroll={{ x: 980 }}
                cardBordered={false}
                toolBarRender={() => [
                    <Button key="excel" icon={<FileSpreadsheet className="h-4 w-4" />} onClick={onExportExcel}>
                        Export Excel
                    </Button>,
                ]}
            />
        </article>
    );
}
