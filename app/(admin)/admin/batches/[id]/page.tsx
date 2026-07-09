"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    ArrowLeft,
    Dot,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Printer,
} from "lucide-react";

import { getBatches } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { BatchDetail } from "@/lib/types";

export default function BatchDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const [batch, setBatch] = useState<BatchDetail | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await getBatches(1, 200);
                const found = response.data.find((item) => item.batch_id === id) ?? null;
                setBatch(found);
            } catch (error) {
                console.error("Failed to load batch detail", error);
            }
        };

        loadData();
    }, [id]);

    if (!batch) {
        return <div className="py-8 text-center text-ink-soft">Loading batch detail...</div>;
    }

    // const inventoryBase = Math.max(batch.amount + 200, 1);
    const inventoryBase = Math.max(batch.amount, 1);

    const soldStock = Math.max(inventoryBase - (batch.remain || batch.amount), 0);

    // const stockMovements = [
    //     `Distributed ${Math.max(1, Math.floor(batch.amount * 0.2))} units to local branch`,
    //     `Imported batch on ${new Date(batch.import_date).toLocaleDateString("en-GB")}`,
    //     "Quality check passed",
    // ];

    return (
        <section className="space-y-5">
            <div className="space-y-1">
                <p className="text-sm text-ink-soft">Inventory &gt; Batches</p>
                <h1 className="text-5xl font-black leading-tight text-ink">Chi Tiết Lô Hàng #{batch.batch_id}</h1>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf5ea] px-3 py-1 text-xs font-bold text-brand">
                        <Dot className="h-4 w-4" />
                        Đang lưu kho
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe7ef] px-3 py-1 text-xs font-bold text-[#c13473]">
                        <Dot className="h-4 w-4" />
                        Hạn dùng: {new Date(batch.expiration_date).toLocaleDateString("en-GB")}
                    </span>
                </div>
                <div className="flex gap-2">
                    <button className="btn-outline inline-flex items-center gap-1.5">
                        <Printer className="h-4 w-4" />
                        In tem nhan
                    </button>
                    <Link href={`/admin/batches/${batch.batch_id}/edit`} className="btn-primary inline-flex items-center gap-1.5">
                        <Pencil className="h-4 w-4" />
                        Sửa lô hàng
                    </Link>
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
                <div className="space-y-5">
                    <article className="card p-4">
                        <div className="grid gap-4 md:grid-cols-[0.95fr_1.2fr]">
                            <div
                                className="h-52 rounded-xl border border-line bg-cover bg-center"
                                style={{ backgroundImage: `url(${batch.product?.url_image})` }}
                            />
                            <div className="grid gap-3 text-sm sm:grid-cols-2">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Nhà cung cấp</p>
                                    <p className="mt-1 font-semibold text-ink">{batch.supplier?.name}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Ngày nhập</p>
                                    <p className="mt-1 font-semibold text-ink">{new Date(batch.import_date).toLocaleDateString("en-GB")}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Ngày sản xuất</p>
                                    <p className="mt-1 font-semibold text-ink">{new Date(batch.manufacture_date).toLocaleDateString("en-GB")}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Ngày hết hạn</p>
                                    <p className="mt-1 font-semibold text-rose">{new Date(batch.expiration_date).toLocaleDateString("en-GB")}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">SKU</p>
                                    <p className="mt-1 font-semibold text-ink">{batch.product_id}</p>
                                </div>
                                {/* <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Created By</p>
                                    <p className="mt-1 font-semibold text-ink">Admin</p>
                                </div> */}
                            </div>
                        </div>
                    </article>

                    <div className="grid gap-4 md:grid-cols-2">
                        <article className="card p-5">
                            <h2 className="text-2xl font-bold text-ink">Financial Summary</h2>
                            <div className="mt-4 space-y-3 text-sm">
                                <div className="flex items-center justify-between border-b border-line pb-2">
                                    <span className="text-ink-soft">Giá nhập</span>
                                    <span className="text-3xl font-black text-ink">{toVnd(batch.import_price)}</span>
                                </div>
                                <div className="flex items-center justify-between border-b border-line pb-2">
                                    <span className="text-ink-soft">Giá bán</span>
                                    <span className="text-3xl font-black text-brand">{toVnd(batch.sell_price)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-ink-soft">Tỷ suất lợi nhuận</span>
                                    <span className="rounded-full bg-[#daf5dd] px-2 py-1 text-xs font-bold text-brand">+
                                        {Math.round(((batch.sell_price - batch.import_price) / Math.max(batch.import_price, 1)) * 100)}%
                                    </span>
                                </div>
                            </div>
                        </article>

                        <article className="card p-5">
                            <h2 className="text-2xl font-bold text-ink">Tình trạng tồn kho</h2>
                            <div className="mt-3 flex items-end gap-2">
                                <span className="text-5xl font-black text-ink">{batch.remain}</span>
                                <span className="pb-2 text-ink-soft">/ {inventoryBase} units</span>
                            </div>
                            <div className="mt-3 h-2.5 rounded-full bg-[#e6e6e5]">
                                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((batch.remain || batch.amount) / inventoryBase * 100)}%` }} />
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                                <div className="rounded-lg bg-[#f8f9f7] px-3 py-2">
                                    <p className="text-xs uppercase text-ink-soft">Ban đầu</p>
                                    <p className="font-bold text-ink">{inventoryBase}</p>
                                </div>
                                <div className="rounded-lg bg-[#f8f9f7] px-3 py-2">
                                    <p className="text-xs uppercase text-ink-soft">Đã bán</p>
                                    <p className="font-bold text-ink">{soldStock}</p>
                                </div>
                            </div>
                        </article>
                    </div>

                    <article className="card p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-ink">Phân phối & Vị trí</h2>
                            <MapPin className="h-4 w-4 text-ink-soft" />
                        </div>
                        <div className="mt-4 rounded-xl border border-line bg-[#f8f9f7] p-4">
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Tên kho</p>
                            <p className="mt-1 text-2xl font-black text-ink">{batch.branch?.name}</p>
                            <p className="mt-2 text-sm text-ink-soft">{batch.branch?.street}, {batch.branch?.district}, {batch.branch?.city}</p>
                        </div>
                    </article>
                </div>

                <div className="space-y-4">
                    <article className="card p-5">
                        <h2 className="text-2xl font-bold text-ink">Chi tiết nhà cung cấp</h2>
                        <div className="mt-4 rounded-xl bg-[#f8f9f7] p-4 text-sm">
                            <p className="font-semibold text-ink">{batch.supplier?.name}</p>
                            <p className="mt-2 inline-flex items-center gap-2 text-ink-soft"><Mail className="h-4 w-4" />{batch.supplier?.email}</p>
                            <p className="mt-2 inline-flex items-center gap-2 text-ink-soft"><Phone className="h-4 w-4" />{batch.supplier?.phone}</p>
                        </div>
                    </article>

                    {/* <article className="card p-5">
                        <h2 className="text-2xl font-bold text-ink">Stock Movements</h2>
                        <ul className="mt-3 space-y-3 text-sm">
                            {stockMovements.map((movement) => (
                                <li key={movement} className="inline-flex gap-2 text-ink-soft">
                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-brand" />
                                    {movement}
                                </li>
                            ))}
                        </ul>
                    </article> */}
                </div>
            </div>

            <div className="flex justify-end">
                <Link href="/admin/batches" className="btn-outline inline-flex items-center gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại danh sách
                </Link>
            </div>
        </section>
    );
}
