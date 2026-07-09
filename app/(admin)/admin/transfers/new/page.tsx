"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CirclePlus, PackagePlus, X } from "lucide-react";

import { createStockTransferWithItems, getAuthUser, getBatches, getBranches, getOrders, getTransferableBatchProducts, getProducts } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { BatchDetail, Branch, OrderDetail } from "@/lib/types";

type TransferItem = {
    id: string;
    productId: string;
    productName: string;
    sku: string;
    batchCode: string;
    batchId: string;
    available: number;
    quantity: number;
    note: string;
    importDate: string;
    expiryDate: string;
    sellPrice: number;
};

type ProductOption = {
    id: string;
    name: string;
    sku: string;
    imageUrl?: string;
};

function formatDate(value: string) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("vi-VN");
}

function getBatchAvailableQuantity(batch: BatchDetail) {
    return Number(batch.remain ?? batch.amount ?? 0);
}

export default function NewTransferOrderPage() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [batches, setBatches] = useState<BatchDetail[]>([]);
    const [transferBatches, setTransferBatches] = useState<BatchDetail[]>([]);
    const [orders, setOrders] = useState<OrderDetail[]>([]);

    const [fromBranchId, setFromBranchId] = useState<string>("");
    const [toBranchId, setToBranchId] = useState<string>("");
    const [note, setNote] = useState("");
    const [items, setItems] = useState<TransferItem[]>([]);

    const [showItemPopup, setShowItemPopup] = useState(false);
    const [popupWarning, setPopupWarning] = useState("");
    const [searchProductQuery, setSearchProductQuery] = useState("");
    const [searchBatchQuery, setSearchBatchQuery] = useState("");
    const [draftProductId, setDraftProductId] = useState("");
    const [draftBatchId, setDraftBatchId] = useState("");
    const [draftQuantity, setDraftQuantity] = useState(1);
    const [draftNote, setDraftNote] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const [branchRes, batchRes] = await Promise.all([
                    getBranches(1, 100),
                    getBatches(1, 200),
                ]);

                setBranches(branchRes.data);
                setBatches(batchRes.data);

                const initialFrom = branchRes.data[0]?.branch_id ?? "";
                const initialTo = branchRes.data[1]?.branch_id ?? branchRes.data[2]?.branch_id ?? "";
                setFromBranchId(initialFrom);
                setToBranchId(initialTo !== initialFrom ? initialTo : branchRes.data[2]?.branch_id ?? "");
            } catch (error) {
                console.error("Failed to load transfer creation data", error);
                setBranches([]);
                setBatches([]);
                setItems([]);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    useEffect(() => {
        const loadOrders = async () => {
            if (!fromBranchId) {
                setOrders([]);
                return;
            }

            try {
                const response = await getOrders(1, 500, undefined, undefined, fromBranchId);
                setOrders(response.data);
            } catch (error) {
                console.error("Failed to load transfer order inventory data", error);
                setOrders([]);
            }
        };

        void loadOrders();
    }, [fromBranchId]);

    useEffect(() => {
        const loadTransferBatches = async () => {
            if (!fromBranchId || !draftProductId) {
                setTransferBatches([]);
                return;
            }

            try {
                const response = await getTransferableBatchProducts(fromBranchId, draftProductId);
                setTransferBatches(response.data);
            } catch (error) {
                console.error("Failed to load transferable batch products", error);
                setTransferBatches([]);
            }
        };

        void loadTransferBatches();
    }, [fromBranchId, draftProductId]);

    const [productOptions, setProductOptions] = useState<ProductOption[]>([]);

    useEffect(() => {
        let mounted = true;
        let t: NodeJS.Timeout | null = null;

        // Only call the products filter when user types a name
        const query = searchProductQuery.trim();
        if (!query) {
            setProductOptions([]);
            return () => {
                mounted = false;
                if (t) clearTimeout(t);
            };
        }

        // debounce search
        t = setTimeout(() => {
            void (async () => {
                try {
                    const res = await getProducts(1, 24, undefined, query, undefined);
                    if (!mounted) return;
                    setProductOptions(res.data.map((p) => ({ id: p.product_id, name: p.name, sku: p.product_id, imageUrl: (p as any).url_image || (p as any).image || undefined })));
                } catch (e) {
                    if (!mounted) return;
                    setProductOptions([]);
                }
            })();
        }, 300);

        return () => {
            mounted = false;
            if (t) clearTimeout(t);
        };
    }, [searchProductQuery]);

    const visibleProductOptions = useMemo(() => productOptions, [productOptions]);

    const selectedProductTransferBatches = useMemo(() => {
        if (!draftProductId || !fromBranchId) return [];
        return transferBatches.filter((batch) => batch.product_id === draftProductId && batch.branch_id === fromBranchId);
    }, [transferBatches, draftProductId, fromBranchId]);

    const selectedBatch = useMemo(
        () => selectedProductTransferBatches.find((batch) => batch.batch_id === draftBatchId) ?? selectedProductTransferBatches[0] ?? null,
        [draftBatchId, selectedProductTransferBatches]
    );

    const selectedBatchAvailable = useMemo(() => {
        if (!selectedBatch) return 0;
        return getBatchAvailableQuantity(selectedBatch);
    }, [selectedBatch]);

    const selectedBatchRemainingAfterTransfer = useMemo(() => {
        return Math.max(0, selectedBatchAvailable - draftQuantity);
    }, [draftQuantity, selectedBatchAvailable]);

    const visibleBatchOptions = useMemo(() => {
        const query = searchBatchQuery.trim().toLowerCase();
        if (!query) return selectedProductTransferBatches;
        return selectedProductTransferBatches.filter((batch) => {
            return [batch.batch_id, batch.product?.name, String(batch.amount)]
                .filter(Boolean)
                .some((part) => String(part).toLowerCase().includes(query));
        });
    }, [searchBatchQuery, selectedProductTransferBatches]);

    const visibleBatchStats = useMemo(() => {
        return visibleBatchOptions.map((batch) => ({ batch }));
    }, [visibleBatchOptions]);

    const selectedProduct = useMemo(
        () => productOptions.find((item) => item.id === draftProductId) ?? null,
        [draftProductId, productOptions]
    );



    const sourceBranch = useMemo(
        () => branches.find((branch) => branch.branch_id === fromBranchId) ?? null,
        [branches, fromBranchId]
    );

    const destinationBranch = useMemo(
        () => branches.find((branch) => branch.branch_id === toBranchId) ?? null,
        [branches, toBranchId]
    );

    const sourceInventory = useMemo(() => {
        if (!draftProductId || !fromBranchId) return 0;
        return batches
            .filter((batch) => batch.product_id === draftProductId && batch.branch_id === fromBranchId)
            .reduce((sum, batch) => sum + batch.amount, 0);
    }, [batches, draftProductId, fromBranchId]);

    const destinationInventory = useMemo(() => {
        if (!draftProductId || !toBranchId) return 0;
        return batches
            .filter((batch) => batch.product_id === draftProductId && batch.branch_id === toBranchId)
            .reduce((sum, batch) => sum + batch.amount, 0);
    }, [batches, draftProductId, toBranchId]);

    const totalQuantity = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

    const estimatedValue = useMemo(
        () => items.reduce((sum, item) => sum + item.sellPrice * item.quantity, 0),
        [items]
    );

    const canSubmit = Boolean(fromBranchId && toBranchId && items.length > 0 && fromBranchId !== toBranchId);

    const handleSubmit = async () => {
        if (!fromBranchId || !toBranchId || items.length === 0 || fromBranchId === toBranchId) {
            setPopupWarning("Vui lòng chọn kho nguồn, kho đích và thêm ít nhất 1 sản phẩm.");
            return;
        }

        const authUser = getAuthUser();
        if (!authUser?.id) {
            setPopupWarning("Không tìm thấy người tạo lệnh chuyển kho.");
            return;
        }

        try {
            setSaving(true);
            setPopupWarning("");

            await createStockTransferWithItems({
                items: items.map((item) => ({
                    productId: item.productId,
                    batchId: item.batchId,
                    quantity: item.quantity,
                    note: item.note,
                })),
                fromBranchId,
                toBranchId,
                createById: authUser.id,
                status: "pending",
                note: note.trim(),
            });

            router.push("/admin/transfers");
        } catch (error) {
            console.error("Failed to create stock transfer", error);
            setPopupWarning("Không thể tạo lệnh chuyển kho. Vui lòng thử lại.");
        } finally {
            setSaving(false);
        }
    };

    const openItemPopup = () => {
        if (!fromBranchId || !toBranchId) {
            setPopupWarning("Vui lòng chọn kho nguồn và kho đích trước khi thêm item chuyển hàng.");
            return;
        }

        if (fromBranchId === toBranchId) {
            setPopupWarning("Kho nguồn và kho đích không được trùng nhau.");
            return;
        }

        setPopupWarning("");
        setSearchProductQuery("");
        setSearchBatchQuery("");

        const firstProduct = productOptions[0] ?? null;
        const firstBatch = firstProduct
            ? transferBatches.find((batch) => batch.product_id === firstProduct.id && batch.branch_id === fromBranchId)
            ?? transferBatches.find((batch) => batch.product_id === firstProduct.id)
            ?? null
            : null;

        setDraftProductId(firstProduct?.id ?? "");
        setDraftBatchId(firstBatch?.batch_id ?? "");
        setDraftQuantity(Math.max(1, Math.min(10, firstBatch ? getBatchAvailableQuantity(firstBatch) : 1)));
        setDraftNote("");
        setShowItemPopup(true);
    };

    const closeItemPopup = () => {
        setShowItemPopup(false);
        setDraftProductId("");
        setDraftBatchId("");
        setDraftQuantity(1);
        setDraftNote("");
        setSearchProductQuery("");
        setSearchBatchQuery("");
    };

    const handleDraftProductChange = (productId: string) => {
        setDraftProductId(productId);
        setSearchBatchQuery("");

        const nextBatch = transferBatches.find((batch) => batch.product_id === productId && batch.branch_id === fromBranchId)
            ?? transferBatches.find((batch) => batch.product_id === productId)
            ?? null;

        setDraftBatchId(nextBatch?.batch_id ?? "");
        setDraftQuantity(Math.max(1, Math.min(10, nextBatch ? getBatchAvailableQuantity(nextBatch) : 1)));
    };

    const handleDraftBatchChange = (batchId: string) => {
        setDraftBatchId(batchId);
        const batch = transferBatches.find((item) => item.batch_id === batchId);
        if (batch) {
            setDraftQuantity(Math.max(1, Math.min(getBatchAvailableQuantity(batch), draftQuantity || 1)));
        }
    };

    const addDraftItem = () => {
        if (!selectedProduct || !selectedBatch) return;

        const nextQuantity = Math.max(1, Math.min(draftQuantity, selectedBatchAvailable));
        setItems((prev) => [
            ...prev,
            {
                id: `${selectedBatch.batch_id}-${Date.now()}`,
                productId: selectedProduct.id,
                productName: selectedProduct.name,
                sku: selectedProduct.sku,
                batchCode: selectedBatch.batch_id,
                batchId: selectedBatch.batch_id,
                available: selectedBatchAvailable,
                quantity: nextQuantity,
                note: draftNote.trim(),
                importDate: selectedBatch.import_date,
                expiryDate: selectedBatch.expiration_date,
                sellPrice: selectedBatch.sell_price,
            },
        ]);

        closeItemPopup();
    };

    const removeItem = (itemId: string) => {
        setItems((prev) => prev.filter((item) => item.id !== itemId));
    };

    return (
        <section className="space-y-5 pb-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                Quan ly kho &gt; Chuyen kho
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-4xl font-extrabold text-ink">Tạo Lệnh Chuyển Kho Mới</h1>
                    <p className="mt-2 max-w-2xl text-sm text-ink-soft">
                        Khởi tạo quy trình luân chuyển hàng hóa giữa các chi nhánh trong hệ thống Organic Fresh.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className="btn-outline px-4 py-2 text-sm"
                        onClick={() => router.push("/admin/transfers")}
                    >
                        Huy bo
                    </button>
                    <button
                        type="button"
                        disabled={!canSubmit || saving}
                        onClick={handleSubmit}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#f59f0a] px-4 py-2 text-sm font-semibold text-black transition hover:bg-[#f0aa2d] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <PackagePlus className="h-4 w-4" />
                        {saving ? "Đang lưu..." : "Thêm mới lệnh chuyển kho"}
                    </button>
                </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
                <article className="card p-5">
                    <div className="mb-5 flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#dff6e6] text-[#127c39]">
                            <CircleCheck className="h-3.5 w-3.5" />
                        </span>
                        <h2 className="text-lg font-semibold text-ink">Thông tin chung</h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Kho nguồn</label>
                            <select
                                value={fromBranchId}
                                onChange={(event) => {
                                    setFromBranchId(event.target.value);
                                    setPopupWarning("");
                                }}
                                className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                                disabled={loading}
                            >
                                <option value="">Chọn kho nguồn</option>
                                {branches.map((branch) => (
                                    <option key={branch.branch_id} value={branch.branch_id}>
                                        {branch.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Kho đích</label>
                            <select
                                value={toBranchId}
                                onChange={(event) => {
                                    setToBranchId(event.target.value);
                                    setPopupWarning("");
                                }}
                                className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                                disabled={loading}
                            >
                                <option value="">Chọn kho nhận hàng</option>
                                {branches.map((branch) => (
                                    <option key={branch.branch_id} value={branch.branch_id}>
                                        {branch.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="mt-4 space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Ghi chú vận chuyển</label>
                        <textarea
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder="Nhập hướng dẫn vận chuyển hoặc lưu ý về lô hàng..."
                            rows={3}
                            className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                        />
                    </div>
                </article>

                <div className="space-y-4">
                    <article className="overflow-hidden rounded-2xl bg-[#0f7a35] p-5 text-white shadow-sm">
                        <h3 className="text-xl font-bold">Tóm tắt đơn hàng</h3>
                        <dl className="mt-4 space-y-2 text-sm text-white/85">
                            <div className="flex items-center justify-between">
                                <dt>Tổng số mặt hàng</dt>
                                <dd>{items.length} loại</dd>
                            </div>
                            <div className="flex items-center justify-between">
                                <dt>ổng số lượng</dt>
                                <dd>{totalQuantity} đơn vị</dd>
                            </div>
                        </dl>
                        <div className="mt-5 border-t border-white/25 pt-4">
                            <p className="text-xs uppercase tracking-wide text-white/70">Giá trị ước tính</p>
                            <p className="mt-1 text-4xl font-black">{toVnd(estimatedValue)}</p>
                        </div>

                        <div className="mt-4 rounded-xl bg-[#179248] px-3 py-2 text-xs text-white/90">
                            <p className="font-semibold">Hệ thống báo đảm</p>
                            <p className="mt-1 text-white/80">Đơn hàng này sẽ được ưu tiên xử lý trong 24h đầu tiên.</p>
                        </div>
                    </article>


                </div>
            </div>

            <article className="card p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#ffe7ef] text-[#c83a73]">
                            <CirclePlus className="h-3.5 w-3.5" />
                        </span>
                        <h2 className="text-lg font-semibold text-ink">Danh sách sản phẩm</h2>
                    </div>

                    <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-full bg-surface-soft px-4 py-2 text-sm text-ink"
                        onClick={openItemPopup}
                    >
                        <CirclePlus className="h-4 w-4" />
                        Thêm sản phẩm...
                    </button>
                </div>

                {popupWarning ? (
                    <div className="mb-4 rounded-xl border border-[#f1c3cc] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">
                        {popupWarning}
                    </div>
                ) : null}

                <div className="overflow-hidden rounded-xl border border-line">
                    <table className="w-full border-collapse text-sm">
                        <thead className="bg-surface-soft text-[11px] uppercase tracking-wide text-ink-soft">
                            <tr>
                                <th className="px-4 py-3 text-left">Sản phẩm</th>
                                <th className="px-4 py-3 text-left">Lô hàng</th>
                                <th className="px-4 py-3 text-right">Tỉ lệ hiện tại</th>
                                <th className="px-4 py-3 text-right">Số lượng chuyển</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.id} className="border-t border-line bg-white">
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-ink">{item.productName}</p>
                                        <p className="text-xs text-ink-soft">SKU: {item.sku}</p>
                                        {item.note ? <p className="mt-1 text-xs text-[#0f7a35]">Ghi chú: {item.note}</p> : null}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-md bg-surface-soft px-2 py-1 text-xs font-semibold text-ink">
                                            {item.batchCode}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium text-ink">{item.available.toLocaleString("vi-VN")} </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-3">
                                            <div className="w-23">
                                                <input
                                                    value={item.quantity}
                                                    type="number"
                                                    min={1}
                                                    max={item.available}
                                                    onChange={(event) => {
                                                        const next = Number(event.target.value || 0);
                                                        setItems((prev) =>
                                                            prev.map((current) =>
                                                                current.id === item.id
                                                                    ? {
                                                                        ...current,
                                                                        quantity: Number.isNaN(next)
                                                                            ? current.quantity
                                                                            : Math.max(1, Math.min(current.available, next)),
                                                                    }
                                                                    : current
                                                            )
                                                        );
                                                    }}
                                                    className="w-full rounded-lg border border-line bg-[#f8f9f7] px-2 py-1.5 text-right text-sm text-ink outline-none"
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                className="rounded-md p-1 text-ink-soft transition hover:bg-[#f3f5f1] hover:text-rose"
                                                onClick={() => removeItem(item.id)}
                                                aria-label={`Xoa ${item.productName}`}
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {!items.length && (
                                <tr>
                                    <td className="px-4 py-8 text-center text-ink-soft" colSpan={4}>
                                        Chưa có sản phẩm để chuyển kho.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#0f7a35]"
                    onClick={openItemPopup}
                >
                    <CirclePlus className="h-4 w-4" />
                    Thêm sản phẩm từ danh mục
                </button>

                <p className="mt-4 text-xs text-ink-soft">
                    Lưu ý: Đang điều phối từ <span className="font-semibold text-ink">{sourceBranch?.name ?? "Chọn kho nguồn"}</span> sang{" "}
                    <span className="font-semibold text-ink">{destinationBranch?.name ?? "Chọn kho đích"}</span>.
                </p>
            </article>

            {showItemPopup ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6">
                    <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
                        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">Thêm item chuyển hàng</p>
                                <h3 className="mt-1 text-2xl font-extrabold text-ink">Chọn sản phẩm và lô hàng</h3>
                                <p className="mt-1 text-sm text-ink-soft">
                                    Chỉ hiển thị khi đã chọn đủ 2 chi nhánh trong phiếu chuyển kho.
                                </p>
                            </div>
                            <button type="button" className="rounded-full p-2 text-ink-soft transition hover:bg-surface-soft hover:text-ink" onClick={closeItemPopup}>
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {(!fromBranchId || !toBranchId) ? (
                            <div className="mt-4 rounded-xl border border-[#f1c3cc] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">
                                Vui lòng chọn kho nguồn và kho đích trước khi thêm item chuyển hàng.
                            </div>
                        ) : null}

                        <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.9fr]">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Tìm kiếm sản phẩm</label>
                                    <input
                                        type="text"
                                        value={searchProductQuery}
                                        onChange={(event) => setSearchProductQuery(event.target.value)}
                                        placeholder="Nhập tên sản phẩm để tìm kiếm..."
                                        className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                                    />
                                </div>

                                <div>
                                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Chọn sản phẩm</p>
                                    <div className="grid max-h-64 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">
                                        {visibleProductOptions.map((product) => {
                                            const isSelected = draftProductId === product.id;
                                            const preview = batches.find((batch) => batch.product_id === product.id && batch.branch_id === fromBranchId)
                                                ?? batches.find((batch) => batch.product_id === product.id)
                                                ?? null;

                                            return (
                                                <button
                                                    key={product.id}
                                                    type="button"
                                                    onClick={() => handleDraftProductChange(product.id)}
                                                    className={`overflow-hidden rounded-2xl border text-left transition ${isSelected ? "border-brand bg-brand/5 shadow-sm" : "border-line hover:border-brand/50 hover:bg-[#fafcf9]"}`}
                                                >
                                                    <div className="h-28 bg-[#f3f7f3]">
                                                        <img
                                                            src={preview?.product?.url_image ?? product.imageUrl ?? "https://images.unsplash.com/photo-1447175008436-054170c2e979?w=600&q=80"}
                                                            alt={product.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    </div>
                                                    <div className="space-y-1 p-3">
                                                        <p className="line-clamp-2 text-sm font-semibold text-ink">{product.name}</p>
                                                        <p className="text-xs text-ink-soft">SKU: {product.sku}</p>
                                                        <div className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${isSelected ? "bg-brand/10 text-brand" : "bg-surface-soft text-ink-soft"}`}>
                                                            {isSelected ? "Da chon" : "Chon san pham"}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                        {visibleProductOptions.length === 0 ? (
                                            <div className="rounded-xl border border-line bg-[#f8f9f7] px-4 py-6 text-center text-sm text-ink-soft sm:col-span-2 xl:col-span-3">
                                                Không tìm thấy sản phẩm nào phù hợp.
                                            </div>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="grid gap-4 md:grid-cols-[1.3fr_0.7fr]">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Tìm kiếm lo hàng</label>
                                        <input
                                            type="text"
                                            value={searchBatchQuery}
                                            onChange={(event) => setSearchBatchQuery(event.target.value)}
                                            placeholder="Nhập mã lô hàng..."
                                            className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                                            disabled={!draftProductId}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Số lượng chuyển</label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={selectedBatchAvailable ?? selectedBatch?.amount ?? 1}
                                            value={draftQuantity}
                                            onChange={(event) => setDraftQuantity(Number(event.target.value || 1))}
                                            className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                                            disabled={!selectedBatch}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Chọn lô hàng</p>
                                    <div className="max-h-60 overflow-y-auto rounded-2xl border border-line bg-white">
                                        {draftProductId ? (
                                            visibleBatchStats.length > 0 ? (
                                                visibleBatchStats.map(({ batch }) => {
                                                    const isSelected = draftBatchId === batch.batch_id;
                                                    return (
                                                        <button
                                                            key={batch.batch_id}
                                                            type="button"
                                                            onClick={() => handleDraftBatchChange(batch.batch_id)}
                                                            className={`flex w-full items-start justify-between gap-3 border-b border-line px-4 py-3 text-left transition last:border-b-0 ${isSelected ? "bg-brand/5" : "hover:bg-[#fafcf9]"}`}
                                                        >
                                                            <div>
                                                                <p className="font-semibold text-ink">{batch.batch_id}</p>
                                                                <p className="mt-1 text-xs text-ink-soft">
                                                                    Số lượng: {batch.amount.toLocaleString("vi-VN")}  · Còn lại: {getBatchAvailableQuantity(batch).toLocaleString("vi-VN")}
                                                                </p>
                                                            </div>
                                                            <div className={`rounded-full px-2 py-1 text-[11px] font-semibold ${isSelected ? "bg-brand/10 text-brand" : "bg-surface-soft text-ink-soft"}`}>
                                                                {isSelected ? "Đã chọn" : "Chọn"}
                                                            </div>
                                                        </button>
                                                    );
                                                })
                                            ) : (
                                                <div className="px-4 py-6 text-center text-sm text-ink-soft">
                                                    Không có lô hàng phù hợp.
                                                </div>
                                            )
                                        ) : (
                                            <div className="px-4 py-6 text-center text-sm text-ink-soft">
                                                Hãy chọn sản phẩm trước.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-2xl border border-line bg-[#f8f9f7] p-4">
                                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Tồn kho kho nguồn</p>
                                        <p className="mt-2 text-2xl font-black text-ink">{sourceInventory.toLocaleString("vi-VN")}</p>
                                        <p className="mt-1 text-xs text-ink-soft">{sourceBranch?.name ?? "Chưa chọn kho nguồn"}</p>
                                    </div>
                                    <div className="rounded-2xl border border-line bg-[#f8f9f7] p-4">
                                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Tồn kho kho đích</p>
                                        <p className="mt-2 text-2xl font-black text-ink">{destinationInventory.toLocaleString("vi-VN")}</p>
                                        <p className="mt-1 text-xs text-ink-soft">{destinationBranch?.name ?? "Chưa chọn kho đích"}</p>
                                    </div>
                                </div>

                                {selectedBatch ? (
                                    <div className="overflow-hidden rounded-2xl border border-line">
                                        <div className="border-b border-line bg-surface-soft px-4 py-3">
                                            <p className="text-sm font-semibold text-ink">Thông tin lô hàng đã chọn</p>
                                        </div>
                                        <div className="grid gap-3 px-4 py-4 text-sm sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Số lượng</p>
                                                <p className="mt-1 font-medium text-ink">{selectedBatch.amount.toLocaleString("vi-VN")} </p>
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Còn lại</p>
                                                <p className="mt-1 font-medium text-ink">{selectedBatchAvailable.toLocaleString("vi-VN")} </p>
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Ngày nhập</p>
                                                <p className="mt-1 font-medium text-ink">{formatDate(selectedBatch.import_date)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Ngày hết hạn</p>
                                                <p className="mt-1 font-medium text-ink">{formatDate(selectedBatch.expiration_date)}</p>
                                            </div>
                                        </div>
                                    </div>
                                ) : null}

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Note</label>
                                    <input
                                        type="text"
                                        value={draftNote}
                                        onChange={(event) => setDraftNote(event.target.value)}
                                        placeholder="Nhap ghi chu cho item..."
                                        className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                                    />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="rounded-3xl bg-[#0f7a35] p-5 text-white">
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">Xác nhận item</p>
                                    <h4 className="mt-2 text-2xl font-black">{selectedProduct?.name ?? "Chưa chọn sản phẩm"}</h4>
                                    <p className="mt-1 text-sm text-white/80">{selectedBatch ? `Lô ${selectedBatch.batch_id}` : "Chọn lô hàng để tiếp tục"}</p>
                                    <div className="mt-4 space-y-2 text-sm text-white/85">
                                        <div className="flex items-center justify-between"><span>Số lượng</span><span>{draftQuantity.toLocaleString("vi-VN")} </span></div>
                                        <div className="flex items-center justify-between"><span>Còn lại</span><span>{selectedBatchRemainingAfterTransfer.toLocaleString("vi-VN")} </span></div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addDraftItem}
                                        disabled={!selectedProduct || !selectedBatch || draftQuantity < 1}
                                        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#0f7a35] transition hover:bg-[#f0fff4] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <CirclePlus className="h-4 w-4" />
                                        Xác nhận và thêm vào phiếu
                                    </button>
                                </div>

                                <div className="rounded-3xl border border-line bg-[#fafcf9] p-4 text-sm text-ink-soft">
                                    <p className="leading-6">Số lượng đã bán được tính từ FIFO.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}
