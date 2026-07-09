"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CircleCheck, CirclePlus, Pencil, Save, Trash2, X } from "lucide-react";

import {
    deleteStockTransferItem,
    getAuthUser,
    getBatches,
    getBranches,
    getProducts,
    getStockTransferDetailById,
    getTransferableBatchProducts,
    updateStockTransferItem,
    updateStockTransferWithItems,
} from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { BatchDetail, Branch, StockTransfer, StockTransferDetail } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

type TransferItem = {
    id: string;
    stockTransferItemId?: string;
    productId: string;
    productName: string;
    sku: string;
    productImageUrl?: string;
    batchCode: string;
    batchId: string;
    available: number;
    quantity: number;
    note: string;
    importDate: string;
    expiryDate: string;
    sellPrice: number;
    isNew?: boolean;
};

type ProductOption = {
    id: string;
    name: string;
    sku: string;
    imageUrl?: string;
};

type DraftBatchOption = {
    batch_id: string;
    amount: number;
    remain?: number | null;
    import_date: string;
    expiration_date: string;
    sell_price: number;
    product?: {
        product_id?: string | number;
        productId?: string | number;
        name?: string;
        url_image?: string;
        urlImage?: string;
        price?: string | number;
        baseUnit?: string;
    } | null;
};

const STATUS_OPTIONS: StockTransfer["status"][] = ["pending", "approved", "completed", "cancelled"];

function formatDate(value: string | null | undefined) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("vi-VN");
}

function formatDateTime(value: string | null | undefined) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString("vi-VN");
}

function getBatchAvailableQuantity(batch: BatchDetail) {
    return Number(batch.remain ?? batch.amount ?? 0);
}

function getBranchIdValue(branch?: Branch | null) {
    return branch?.branch_id ?? (branch as any)?.branchId ?? "";
}

function mapBatchOption(batch: BatchDetail | DraftBatchOption): DraftBatchOption {
    return {
        batch_id: (batch as any).batch_id ?? (batch as any).batchId ?? "",
        amount: Number((batch as any).amount ?? 0),
        remain: (batch as any).remain ?? null,
        import_date: String((batch as any).import_date ?? (batch as any).importDate ?? ""),
        expiration_date: String((batch as any).expiration_date ?? (batch as any).expirationDate ?? ""),
        sell_price: Number((batch as any).sell_price ?? (batch as any).sellPrice ?? 0),
        product: (batch as any).product ?? null,
    };
}

function mapBatchSelectionFromItem(item: TransferItem): DraftBatchOption {
    return {
        batch_id: item.batchId,
        amount: item.available,
        remain: item.available,
        import_date: item.importDate,
        expiration_date: item.expiryDate,
        sell_price: item.sellPrice,
        product: {
            product_id: item.productId,
            name: item.productName,
            url_image: item.productImageUrl,
        },
    };
}

function getBatchProductInfo(batch: BatchDetail) {
    const rawBatch = batch as unknown as {
        batch_id?: string | number;
        batchId?: string | number;
        product_id?: string | number;
        product?: {
            productId?: string | number;
            product_id?: string | number;
            name?: string;
            urlImage?: string;
            url_image?: string;
            price?: string | number;
            baseUnit?: string;
        };
    };

    const product = rawBatch.product;
    const batchId = String(rawBatch.batch_id ?? rawBatch.batchId ?? "");
    const productId = String(product?.productId ?? product?.product_id ?? rawBatch.product_id ?? batchId);
    return {
        productId,
        productName: product?.name ?? `Sản phẩm ${batchId}`,
        sku: productId,
        imageUrl: product?.urlImage ?? product?.url_image,
    };
}

function mapDetailItem(item: StockTransferDetail["stockTransferItems"][number]): TransferItem {
    const rawBatch = item.batchProduct as unknown as {
        batch_id?: string | number;
        batchId?: string | number;
        product_id?: string | number;
        product?: {
            productId?: string | number;
            product_id?: string | number;
            name?: string;
            urlImage?: string;
            url_image?: string;
            price?: string | number;
            baseUnit?: string;
        };
        importDate?: string;
        import_date?: string;
        expirationDate?: string;
        expiration_date?: string;
        sellPrice?: string | number;
        sell_price?: string | number;
        amount?: number;
        remain?: number;
    };

    const product = rawBatch.product;
    const batchId = String(rawBatch.batch_id ?? rawBatch.batchId ?? "");
    const productId = String(product?.productId ?? product?.product_id ?? rawBatch.product_id ?? batchId);

    return {
        id: item.stockTransferItemId,
        stockTransferItemId: item.stockTransferItemId,
        productId,
        productName: product?.name ?? `Sản phẩm ${batchId}`,
        sku: productId,
        productImageUrl: product?.urlImage ?? product?.url_image,
        batchCode: batchId,
        batchId: batchId,
        available: Number(rawBatch.remain ?? rawBatch.amount ?? 0),
        quantity: Number(item.quantity ?? 0),
        note: item.note ?? "",
        importDate: String(rawBatch.importDate ?? rawBatch.import_date ?? ""),
        expiryDate: String(rawBatch.expirationDate ?? rawBatch.expiration_date ?? ""),
        sellPrice: Number(rawBatch.sellPrice ?? rawBatch.sell_price ?? product?.price ?? 0),
    };
}

function statusLabel(status: StockTransfer["status"]) {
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

function statusTone(status: StockTransfer["status"]) {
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

export default function EditTransferPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const { showToast } = useAppToast();
    const id = params?.id ?? "";

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [batches, setBatches] = useState<BatchDetail[]>([]);
    const [transferBatches, setTransferBatches] = useState<BatchDetail[]>([]);
    const [productOptions, setProductOptions] = useState<ProductOption[]>([]);
    const [searchProductQuery, setSearchProductQuery] = useState("");
    const [searchBatchQuery, setSearchBatchQuery] = useState("");

    const [transfer, setTransfer] = useState<StockTransferDetail | null>(null);
    const [fromBranchId, setFromBranchId] = useState<string>("");
    const [toBranchId, setToBranchId] = useState<string>("");
    const [status, setStatus] = useState<StockTransfer["status"]>("pending");
    const [note, setNote] = useState("");
    const [items, setItems] = useState<TransferItem[]>([]);

    const [showItemPopup, setShowItemPopup] = useState(false);
    const [popupWarning, setPopupWarning] = useState("");
    const [draftProductId, setDraftProductId] = useState("");
    const [draftBatchId, setDraftBatchId] = useState("");
    const [draftQuantity, setDraftQuantity] = useState(1);
    const [draftNote, setDraftNote] = useState("");
    const [draftItemId, setDraftItemId] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const [transferRes, branchRes, batchRes] = await Promise.all([
                    getStockTransferDetailById(id),
                    getBranches(1, 100),
                    getBatches(1, 200),
                ]);

                const detail = transferRes.data;
                setTransfer(detail);
                setBranches(branchRes.data);
                setBatches(batchRes.data);
                setFromBranchId(getBranchIdValue(detail.fromBranch));
                setToBranchId(getBranchIdValue(detail.toBranch));
                setStatus(detail.status);
                setNote(detail.note ?? "");
                setItems(detail.stockTransferItems.map(mapDetailItem));
            } catch (error) {
                console.error("Failed to load transfer edit data", error);
                setTransfer(null);
                setBranches([]);
                setBatches([]);
                setItems([]);
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            void loadData();
        }
    }, [id]);

    useEffect(() => {
        if (!fromBranchId || !draftProductId) {
            setTransferBatches([]);
            return;
        }

        const loadTransferBatches = async () => {
            try {
                const response = await getTransferableBatchProducts(fromBranchId, draftProductId);
                setTransferBatches(response.data);
            } catch (error) {
                console.error("Failed to load transferable batches", error);
                setTransferBatches([]);
            }
        };

        void loadTransferBatches();
    }, [fromBranchId, draftProductId]);

    useEffect(() => {
        let mounted = true;
        let timer: NodeJS.Timeout | null = null;

        const query = searchProductQuery.trim();
        if (!query) {
            setProductOptions([]);
            return () => {
                mounted = false;
                if (timer) clearTimeout(timer);
            };
        }

        timer = setTimeout(() => {
            void (async () => {
                try {
                    const response = await getProducts(1, 24, undefined, query, undefined);
                    if (!mounted) return;
                    setProductOptions(
                        response.data.map((product) => ({
                            id: product.product_id,
                            name: product.name,
                            sku: product.product_id,
                            imageUrl: (product as any).url_image || (product as any).image || undefined,
                        }))
                    );
                } catch (error) {
                    if (!mounted) return;
                    setProductOptions([]);
                }
            })();
        }, 300);

        return () => {
            mounted = false;
            if (timer) clearTimeout(timer);
        };
    }, [searchProductQuery]);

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
    const estimatedValue = useMemo(() => items.reduce((sum, item) => sum + item.sellPrice * item.quantity, 0), [items]);

    const currentDraftItem = useMemo(
        () => items.find((item) => item.id === draftItemId) ?? null,
        [items, draftItemId]
    );

    const selectedProduct = useMemo(() => {
        const fromSearch = productOptions.find((item) => item.id === draftProductId) ?? null;
        if (fromSearch) return fromSearch;
        if (currentDraftItem && currentDraftItem.productId === draftProductId) {
            return {
                id: currentDraftItem.productId,
                name: currentDraftItem.productName,
                sku: currentDraftItem.sku,
                imageUrl: currentDraftItem.productImageUrl,
            };
        }
        return null;
    }, [currentDraftItem, draftProductId, productOptions]);

    const selectedProductTransferBatches = useMemo(() => {
        if (!draftProductId || !fromBranchId) return [];
        return transferBatches.filter((batch) => batch.product_id === draftProductId && batch.branch_id === fromBranchId);
    }, [transferBatches, draftProductId, fromBranchId]);

    const selectedBatch = useMemo(() => {
        const fromInventory = selectedProductTransferBatches.find((batch) => batch.batch_id === draftBatchId) ?? selectedProductTransferBatches[0] ?? null;
        if (fromInventory) return mapBatchOption(fromInventory);
        if (currentDraftItem && currentDraftItem.batchId === draftBatchId) {
            return mapBatchSelectionFromItem(currentDraftItem);
        }
        return null;
    }, [currentDraftItem, draftBatchId, selectedProductTransferBatches]);

    const selectedBatchAvailable = useMemo(() => {
        if (!selectedBatch) return 0;
        return Number(selectedBatch.remain ?? selectedBatch.amount ?? 0);
    }, [selectedBatch]);

    const visibleBatchOptions = useMemo(() => {
        const query = searchBatchQuery.trim().toLowerCase();
        if (!query) return selectedProductTransferBatches;
        return selectedProductTransferBatches.filter((batch) => {
            return [batch.batch_id, batch.product?.name, String(batch.amount), String(batch.remain ?? batch.amount ?? 0)]
                .filter(Boolean)
                .some((part) => String(part).toLowerCase().includes(query));
        });
    }, [searchBatchQuery, selectedProductTransferBatches]);

    const canSaveTransfer = Boolean(transfer && fromBranchId && toBranchId && items.length > 0 && !saving);

    const openItemPopup = (item?: TransferItem) => {
        if (!fromBranchId || !toBranchId) {
            setPopupWarning("Vui lòng chọn kho nguồn và kho đích trước khi thêm item chuyển hàng.");
            return;
        }

        if (fromBranchId === toBranchId) {
            setPopupWarning("Kho nguồn và kho đích không được trùng nhau.");
            return;
        }

        setPopupWarning("");
        setSearchProductQuery(item?.productName ?? "");
        setSearchBatchQuery("");
        setDraftItemId(item?.id ?? null);
        setDraftProductId(item?.productId ?? "");
        setDraftBatchId(item?.batchId ?? "");
        setDraftQuantity(item?.quantity ?? 1);
        setDraftNote(item?.note ?? "");
        if (item) {
            setProductOptions([
                {
                    id: item.productId,
                    name: item.productName,
                    sku: item.sku,
                    imageUrl: item.productImageUrl,
                },
            ]);
        }
        setShowItemPopup(true);
    };

    const closeItemPopup = () => {
        setShowItemPopup(false);
        setDraftItemId(null);
        setDraftProductId("");
        setDraftBatchId("");
        setDraftQuantity(1);
        setDraftNote("");
        setProductOptions([]);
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

    const handleAddOrUpdateDraftItem = () => {
        if (!selectedProduct || !selectedBatch) return;

        const nextQuantity = Math.max(1, Math.min(draftQuantity, selectedBatchAvailable));
        const nextItem: TransferItem = {
            id: draftItemId ?? `${selectedBatch.batch_id}-${Date.now()}`,
            stockTransferItemId: draftItemId ?? undefined,
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            sku: selectedProduct.sku,
            productImageUrl: selectedProduct.imageUrl,
            batchCode: selectedBatch.batch_id,
            batchId: selectedBatch.batch_id,
            available: selectedBatchAvailable,
            quantity: nextQuantity,
            note: draftNote.trim(),
            importDate: selectedBatch.import_date,
            expiryDate: selectedBatch.expiration_date,
            sellPrice: Number(selectedBatch.sell_price ?? 0),
            isNew: !draftItemId,
        };

        setItems((prev) => {
            if (draftItemId) {
                return prev.map((item) => (item.id === draftItemId ? nextItem : item));
            }
            return [...prev, nextItem];
        });

        closeItemPopup();
    };

    const handleRemoveItem = async (item: TransferItem) => {
        if (!item.stockTransferItemId) {
            setItems((prev) => prev.filter((current) => current.id !== item.id));
            return;
        }

        try {
            await deleteStockTransferItem(item.stockTransferItemId);
            setItems((prev) => prev.filter((current) => current.id !== item.id));
            showToast("Đã xóa item khỏi phiếu chuyển", "success");
        } catch (error) {
            console.error("Failed to delete transfer item", error);
            showToast("Không thể xóa item chuyển kho", "error");
        }
    };

    const handleSaveTransfer = async () => {
        if (!transfer) return;

        const authUser = getAuthUser();
        const creatorId = authUser?.id ?? (transfer.createdBy as any)?.id ?? (transfer.createdBy as any)?.userId ?? "";
        if (!creatorId) {
            showToast("Không tìm thấy người cập nhật phiếu chuyển kho", "error");
            return;
        }

        if (!fromBranchId || !toBranchId || items.length === 0) {
            showToast("Vui lòng chọn kho và ít nhất 1 sản phẩm", "error");
            return;
        }

        try {
            setSaving(true);
            const response = await updateStockTransferWithItems(transfer.stockTransferId, {
                items: items.map((item) => ({
                    transferItemId: item.stockTransferItemId,
                    productId: item.productId,
                    batchId: item.batchId,
                    quantity: item.quantity,
                    note: item.note,
                })),
                fromBranchId,
                toBranchId,
                createById: String(creatorId),
                status,
                note: note.trim(),
            });

            setTransfer(response.data);
            setFromBranchId(getBranchIdValue(response.data.fromBranch) || fromBranchId);
            setToBranchId(getBranchIdValue(response.data.toBranch) || toBranchId);
            setStatus(response.data.status);
            setNote(response.data.note ?? "");
            setItems(response.data.stockTransferItems.map(mapDetailItem));
            showToast("Đã cập nhật phiếu chuyển kho", "success");
            router.push(`/admin/transfers/${response.data.stockTransferId}`);
        } catch (error) {
            console.error("Failed to update transfer", error);
            showToast("Không thể cập nhật phiếu chuyển kho", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleSaveItem = async (item: TransferItem) => {
        if (!item.stockTransferItemId) return;

        try {
            const response = await updateStockTransferItem(item.stockTransferItemId, {
                quantity: item.quantity,
                note: item.note,
            });

            // Replace the local item with the updated value returned from the server
            setItems((prev) => prev.map((current) => (current.id === item.id ? mapDetailItem(response.data) : current)));
            showToast("Đã cập nhật item chuyển kho", "success");
        } catch (error) {
            console.error("Failed to update transfer item", error);
            showToast("Không thể cập nhật item chuyển kho", "error");
        }
    };

    if (loading) {
        return <div className="py-10 text-center text-ink-soft">Đang tải dữ liệu chỉnh sửa lệnh chuyển kho...</div>;
    }

    if (!transfer) {
        return (
            <section className="space-y-4">
                <div>
                    <p className="text-sm text-ink-soft">Quản lý kho &gt; Chuyển kho</p>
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
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                Quản lý kho &gt; Chuyển kho
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-4xl font-extrabold text-ink">Chỉnh Sửa Lệnh Chuyển Kho</h1>
                    <p className="mt-2 max-w-2xl text-sm text-ink-soft">
                        Chỉnh sửa thông tin, danh sách sản phẩm và trạng thái lệnh chuyển kho đã tồn tại.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Link href={`/admin/transfers/${transfer.stockTransferId}`} className="btn-outline px-4 py-2 text-sm">
                        Hủy bỏ
                    </Link>
                    <button
                        type="button"
                        disabled={!canSaveTransfer}
                        onClick={() => void handleSaveTransfer()}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#f59f0a] px-4 py-2 text-sm font-semibold text-black transition hover:bg-[#f0aa2d] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Save className="h-4 w-4" />
                        {saving ? "Đang lưu..." : "Cập nhật lệnh chuyển kho"}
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
                        <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Trạng thái</label>
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value as StockTransfer["status"])}
                            className="w-full rounded-xl border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                        >
                            {STATUS_OPTIONS.map((itemStatus) => (
                                <option key={itemStatus} value={itemStatus}>
                                    {statusLabel(itemStatus)}
                                </option>
                            ))}
                        </select>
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
                                <dt>Tổng số lượng</dt>
                                <dd>{totalQuantity} đơn vị</dd>
                            </div>
                        </dl>
                        <div className="mt-5 border-t border-white/25 pt-4">
                            <p className="text-xs uppercase tracking-wide text-white/70">Giá trị ước tính</p>
                            <p className="mt-1 text-4xl font-black">{toVnd(estimatedValue)}</p>
                        </div>

                        <div className="mt-4 rounded-xl bg-[#179248] px-3 py-2 text-xs text-white/90">
                            <p className="font-semibold">hệ thống báo đảm</p>
                            <p className="mt-1 text-white/80">Đơn hàng nay được tải lên từ API chi tiết và có thể cập nhật lại ngay.</p>
                        </div>
                    </article>

                    <article className="card p-5 text-sm text-ink-soft">
                        <p className="font-semibold text-ink">Thông tin nhanh</p>
                        <div className="mt-3 space-y-2">
                            <p>Mã phiếu: <span className="font-semibold text-ink">#{transfer.stockTransferId}</span></p>
                            <p>Ngày tạo: <span className="font-semibold text-ink">{formatDateTime(transfer.createAt)}</span></p>
                            <p>Trạng thái hiện tại: <span className={`ml-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${statusTone(status)}`}>{statusLabel(status)}</span></p>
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
                        onClick={() => openItemPopup()}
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
                                <th className="px-4 py-3 text-right">Còn lại</th>
                                <th className="px-4 py-3 text-right">Số lượng chuyển</th>
                                <th className="px-4 py-3 text-left">Ghi chú</th>
                                <th className="px-4 py-3 text-center">Tác vụ</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.id} className="border-t border-line bg-white">
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-ink">{item.productName}</p>
                                        <p className="text-xs text-ink-soft">SKU: {item.sku}</p>
                                        {item.isNew ? <p className="mt-1 text-xs text-[#0f7a35]">Item mới, sẽ lưu cùng phiếu chính</p> : null}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-md bg-surface-soft px-2 py-1 text-xs font-semibold text-ink">
                                            {item.batchCode}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium text-ink">{item.available.toLocaleString("vi-VN")}</td>
                                    <td className="px-4 py-3">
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
                                    </td>
                                    <td className="px-4 py-3">
                                        <input
                                            value={item.note}
                                            onChange={(event) => {
                                                const nextValue = event.target.value;
                                                setItems((prev) =>
                                                    prev.map((current) => (current.id === item.id ? { ...current, note: nextValue } : current))
                                                );
                                            }}
                                            placeholder="Ghi chú..."
                                            className="w-full rounded-lg border border-line bg-[#f8f9f7] px-2 py-1.5 text-sm text-ink outline-none"
                                        />
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-2">
                                            <button
                                                type="button"
                                                className="rounded-md p-1.5 text-ink-soft transition hover:bg-[#f3f5f1] hover:text-brand"
                                                onClick={() => openItemPopup(item)}
                                                aria-label={`Sửa ${item.productName}`}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                className="rounded-md p-1.5 text-ink-soft transition hover:bg-[#f3f5f1] hover:text-rose"
                                                onClick={() => void handleSaveItem(item)}
                                                aria-label={`Lưu ${item.productName}`}
                                                disabled={!item.stockTransferItemId}
                                            >
                                                <Save className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                className="rounded-md p-1.5 text-ink-soft transition hover:bg-[#f3f5f1] hover:text-rose"
                                                onClick={() => void handleRemoveItem(item)}
                                                aria-label={`Xóa ${item.productName}`}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {!items.length && (
                                <tr>
                                    <td className="px-4 py-8 text-center text-ink-soft" colSpan={6}>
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
                    onClick={() => openItemPopup()}
                >
                    <CirclePlus className="h-4 w-4" />
                    Thêm sản phẩm từ danh mục
                </button>

                <p className="mt-4 text-xs text-ink-soft">
                    Lưu ý: Đang điều phối từ <span className="font-semibold text-ink">{sourceBranch?.name ?? "Chọn kho nguồn"}</span> sang{" "}
                    <span className="font-semibold text-ink">{destinationBranch?.name ?? "Chọn kho đích"}</span>.
                </p>
            </article>

            <div className="flex justify-between gap-3">
                <Link href={`/admin/transfers/${transfer.stockTransferId}`} className="btn-outline inline-flex items-center gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại chi tiết
                </Link>
                <button
                    type="button"
                    disabled={!canSaveTransfer}
                    onClick={() => void handleSaveTransfer()}
                    className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Save className="h-4 w-4" />
                    {saving ? "Đang cập nhật..." : "Cập nhật chuyển hàng"}
                </button>
            </div>

            {showItemPopup ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6">
                    <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
                        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">{draftItemId ? "Chỉnh sửa item chuyển hàng" : "Thêm item chuyển hàng"}</p>
                                <h3 className="mt-1 text-2xl font-extrabold text-ink">Chọn sản phẩm và lô hàng</h3>
                                <p className="mt-1 text-sm text-ink-soft">
                                    ập nhật số lượng, ghi chú và lô hàng cho phiếu chuyển.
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
                                    <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Tìm kiếm theo tên sản phẩm</label>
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
                                        {productOptions.map((product) => {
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
                                        {productOptions.length === 0 ? (
                                            <div className="rounded-xl border border-line bg-[#f8f9f7] px-4 py-6 text-center text-sm text-ink-soft sm:col-span-2 xl:col-span-3">
                                                Không tìm thấy sản phẩm nào phù hợp.
                                            </div>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="grid gap-4 md:grid-cols-[1.3fr_0.7fr]">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Tìm kiếm lô hàng</label>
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
                                            visibleBatchOptions.length > 0 ? (
                                                visibleBatchOptions.map((batch) => {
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
                                                                    Số lượng: {batch.amount.toLocaleString("vi-VN")} · Con lai: {getBatchAvailableQuantity(batch).toLocaleString("vi-VN")}
                                                                </p>
                                                            </div>
                                                            <div className={`rounded-full px-2 py-1 text-[11px] font-semibold ${isSelected ? "bg-brand/10 text-brand" : "bg-surface-soft text-ink-soft"}`}>
                                                                {isSelected ? "Đã chọn" : "Chọn lô hàng"}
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
                                        {/* <p className="mt-2 text-2xl font-black text-ink">{(sourceBranch ? items.reduce((sum, item) => sum + item.quantity, 0) : 0).toLocaleString("vi-VN")}</p>
                                         */}
                                        <p className="mt-2 text-2xl font-black text-ink"> {sourceInventory.toLocaleString("vi-VN")}</p>

                                        <p className="mt-1 text-xs text-ink-soft">{sourceBranch?.name ?? "Chua chon kho nguon"}</p>
                                    </div>
                                    <div className="rounded-2xl border border-line bg-[#f8f9f7] p-4">
                                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Tồn kho kho đích</p>
                                        {/* <p className="mt-2 text-2xl font-black text-ink">{destinationBranch ? items.length.toLocaleString("vi-VN") : "0"}</p>
                                         */}
                                        <p className="mt-2 text-2xl font-black text-ink">{destinationInventory.toLocaleString("vi-VN")}</p>


                                        <p className="mt-1 text-xs text-ink-soft">{destinationBranch?.name ?? "Chua chon kho dich"}</p>
                                    </div>
                                </div>
                            </div>

                            <aside className="space-y-4 rounded-2xl bg-[#0f7a35] p-5 text-white">
                                <h4 className="text-lg font-bold">Thông tin item</h4>
                                <div className="space-y-3 text-sm text-white/90">
                                    <div>
                                        <p className="text-white/70">Sản phẩm</p>
                                        <p className="font-semibold">{selectedProduct?.name ?? "Chưa chọn sản phẩm"}</p>
                                    </div>
                                    <div>
                                        <p className="text-white/70">Lô hàng</p>
                                        <p className="font-semibold">{selectedBatch?.batch_id ?? "Chưa chọn lô hàng"}</p>
                                    </div>
                                    <div>
                                        <p className="text-white/70">Số lượng còn lại</p>
                                        <p className="font-semibold">{selectedBatchAvailable.toLocaleString("vi-VN")}</p>
                                    </div>
                                    <div>
                                        <p className="text-white/70">Số lượng chuyển</p>
                                        <p className="font-semibold">{draftQuantity.toLocaleString("vi-VN")}</p>
                                    </div>
                                </div>

                                <div className="space-y-2 border-t border-white/20 pt-4">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-white/70">Ghi chú item</label>
                                    <textarea
                                        value={draftNote}
                                        onChange={(event) => setDraftNote(event.target.value)}
                                        rows={4}
                                        className="w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white outline-none placeholder:text-white/50"
                                        placeholder="Ghi chú cho item..."
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={handleAddOrUpdateDraftItem}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0f7a35] transition hover:bg-white/90"
                                >
                                    <Save className="h-4 w-4" />
                                    {draftItemId ? "Cập nhật item" : "Thêm item vào phiếu"}
                                </button>
                            </aside>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}
