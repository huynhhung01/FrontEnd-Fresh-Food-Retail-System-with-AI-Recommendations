"use client";

import { useEffect, useState } from "react";
import { CircleCheck, ExternalLink, Pencil, ShieldCheck, ToggleLeft, ToggleRight } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { getBatches, getCategories, getInventories, getProduct, getTotalQuantitySold, updateInventoryActive } from "@/lib/api";
import { useAppToast } from "@/components/ui/toast-provider";
import { toVnd } from "@/lib/format";
import type { BatchDetail, Category, Inventory, ProductDetail, TotalQuantitySold } from "@/lib/types";

export default function AdminProductDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";

    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [batches, setBatches] = useState<BatchDetail[]>([]);
    const [inventories, setInventories] = useState<Inventory[]>([]);
    const [quantitySold, setQuantitySold] = useState<TotalQuantitySold[]>([]);
    const [loadingQuantity, setLoadingQuantity] = useState(false);
    const [updatingInventoryId, setUpdatingInventoryId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<"inventory" | "sales">("inventory");
    const { showToast } = useAppToast();

    useEffect(() => {
        const loadData = async () => {
            try {
                const [productRes, categoriesRes, batchesRes, inventoriesRes] = await Promise.all([
                    getProduct(id),
                    getCategories(),
                    getBatches(1, 20, undefined, undefined, undefined, id),
                    getInventories(1, 200, id),
                ]);
                setProduct(productRes.data);
                setCategories(categoriesRes.data);
                setBatches(batchesRes.data);
                setInventories(inventoriesRes.data ?? []);

                // Load total quantity sold
                setLoadingQuantity(true);
                try {
                    const quantityRes = await getTotalQuantitySold(id);
                    setQuantitySold(quantityRes.data || []);
                } catch (error) {
                    console.error("Failed to load quantity sold", error);
                    setQuantitySold([]);
                } finally {
                    setLoadingQuantity(false);
                }
            } catch (error) {
                console.error("Failed to load product detail", error);
            }
        };

        loadData();
    }, [id]);

    if (!product) {
        return <div className="py-8 text-center text-ink-soft">Loading product detail...</div>;
    }

    const categoryName = categories.find((category) => category.category_id === product.category_id)?.name ?? "Unknown";
    const unitName = product.baseUnit ?? product.units?.[0]?.nameConvertUnit ?? "Unit";
    const unitRows = product.units ?? [];
    const displayUnits = unitRows
        .slice()
        .sort((left, right) => right.convertValueBaseUnit - left.convertValueBaseUnit);

    const formatConvertedAmount = (amount: number, convertValueBaseUnit: number) => {
        const converted = amount / convertValueBaseUnit;
        return converted.toLocaleString("en-US", {
            maximumFractionDigits: converted >= 100 ? 0 : 2,
        });
    };

    const totalStock = batches.reduce((sum, batch) => sum + batch.amount, 0);
    const inventoryTotalStock = inventories.reduce((sum, item) => sum + item.quantity, 0);
    const stockForSummary = inventories.length > 0 ? inventoryTotalStock : totalStock;

    const branchInventory = inventories
        .map((inventory) => {
            const amount = inventory.quantity;
            return {
                id: inventory.branch_id,
                inventoryId: inventory.inventory_id,
                name: inventory.branch?.name ?? "Unknown branch",
                amount,
                isActive: inventory.isActive,
                value: Math.min(100, Math.round((amount / Math.max(inventoryTotalStock, 1)) * 100)),
                equivalentLabels: displayUnits
                    .filter((unit) => unit.convertValueBaseUnit > 1)
                    .map((unit) => ({
                        id: unit.unit_id,
                        name: unit.nameConvertUnit,
                        amount: formatConvertedAmount(amount, unit.convertValueBaseUnit),
                    })),
            };
        })
        .sort((left, right) => {
            if (left.isActive !== right.isActive) {
                return left.isActive === "y" ? -1 : 1;
            }
            return right.amount - left.amount;
        });

    const handleToggleInventoryActive = async (inventoryId: string, currentStatus: "y" | "n", branchName: string) => {
        const nextStatus: "y" | "n" = currentStatus === "y" ? "n" : "y";
        const confirmed = window.confirm(
            `Bạn có chắc muốn ${nextStatus === "y" ? "kích hoạt" : "tạm ngưng"} tồn kho của chi nhánh ${branchName} không?`
        );
        if (!confirmed) return;

        try {
            setUpdatingInventoryId(inventoryId);
            const response = await updateInventoryActive(inventoryId, nextStatus);

            setInventories((prev) =>
                prev.map((item) =>
                    item.inventory_id === inventoryId
                        ? { ...item, isActive: response.data.isActive }
                        : item
                )
            );

            showToast(`Đã ${nextStatus === "y" ? "kích hoạt" : "chuyển sang inactive"} inventory của ${branchName}.`, "success");
        } catch (error) {
            console.error("Failed to update inventory active status", error);
            showToast("Không thể cập nhật trạng thái inventory.", "error");
        } finally {
            setUpdatingInventoryId(null);
        }
    };

    return (
        <section className="space-y-5">
            <div className="space-y-1">
                <p className="text-sm text-ink-soft">Danh sách sản phẩm &gt; Chi tiết {id}</p>
            </div>

            <div className="grid gap-5 md:grid-cols-[0.4fr_0.6fr]">
                <div>
                    <div
                        className="h-64 rounded-xl border border-line bg-cover bg-center"
                        style={{ backgroundImage: `url(${product.url_image})` }}
                    />
                </div>
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase">
                        <span className="rounded-full bg-[#ffdce7] px-2.5 py-1 text-[#c13473]">Freshness Badge</span>
                        <span className="rounded-full bg-[#eaf5ea] px-2.5 py-1 text-brand">Danh mục: {categoryName}</span>
                        <span className="inline-flex items-center gap-1 text-brand">
                            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                            {product.status.toUpperCase()}
                        </span>
                    </div>
                    <h1 className="text-5xl font-black leading-[1.03] text-ink">{product.name}</h1>
                    <p className="max-w-xl text-lg leading-relaxed text-ink-soft">{product.description}</p>
                    <div className="flex items-center gap-3">
                        <Link href={`/admin/products/${id}/edit`} className="btn-primary inline-flex items-center gap-1.5">
                            <Pencil className="h-4 w-4" />
                            Chỉnh sửa sản phẩm
                        </Link>
                        {/* <button className="btn-outline">Lưu trữ sản phẩm</button> */}
                    </div>
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[0.95fr_1.9fr]">
                <article className="card p-5">
                    <h2 className="mb-4 text-2xl font-bold text-ink">Thông tin chung</h2>
                    <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-1">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Mã sản phẩm (SKU)</p>
                            <p className="mt-1 text-xl font-bold text-ink">{product.product_id}</p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Giá cơ bản</p>
                            <p className="mt-1 text-xl font-bold text-brand">{toVnd(product.price)}</p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Đơn vị tồn kho</p>
                            <p className="mt-1 text-xl font-bold text-ink">{unitName}</p>
                        </div>
                        {/* <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Tax Category</p>
                            <p className="mt-1 text-xl font-bold text-ink">Zero-Rate</p>
                        </div> */}
                    </div>
                    <div className="mt-5 rounded-lg border border-[#f1e4d9] bg-[#fffaf4] px-3 py-2 text-xs font-semibold text-[#9a6a35]">
                        USDA Organic Certified
                    </div>

                    <div className="mt-5 rounded-xl border border-line bg-[#fafbf8] p-4">
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Đơn vị bán</p>
                                <p className="text-sm text-ink-soft">Đơn vị cơ bản: <span className="font-semibold text-ink">{unitName}</span></p>
                            </div>
                            <span className="rounded-full bg-[#eaf5ea] px-2.5 py-1 text-xs font-semibold text-brand">
                                {unitRows.length} options
                            </span>
                        </div>

                        {unitRows.length > 0 ? (
                            <div className="space-y-2">
                                {unitRows.map((unit) => {
                                    const isBaseUnit = unit.convertValueBaseUnit === 1 || unit.nameConvertUnit === unitName;
                                    return (
                                        <div
                                            key={unit.unit_id}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2.5"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-ink">{unit.nameConvertUnit}</span>
                                                    {isBaseUnit ? (
                                                        <span className="rounded-full bg-[#eaf5ea] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-brand">
                                                            Base
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <p className="mt-0.5 text-xs text-ink-soft">
                                                    1 {unit.nameConvertUnit} = {unit.convertValueBaseUnit} {unitName}
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-sm font-bold text-brand">{toVnd(unit.priceUnit)}</p>
                                                <p className="text-xs text-ink-soft">Giá mỗi đơn vị</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="rounded-lg border border-dashed border-line px-3 py-4 text-sm text-ink-soft">
                                Không có dữ liệu đơn vị cho sản phẩm này.
                            </div>
                        )}
                    </div>
                </article>
                <article className="card p-5">
                    {/* Tab Navigation */}
                    <div className="mb-4 flex items-center justify-between border-b border-line pb-4">
                        <div className="flex gap-1">
                            <button
                                onClick={() => setViewMode("inventory")}
                                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${viewMode === "inventory"
                                    ? "bg-brand text-white"
                                    : "bg-gray-100 text-ink hover:bg-gray-200"
                                    }`}
                            >
                                📦 Tồn kho
                            </button>
                            <button
                                onClick={() => setViewMode("sales")}
                                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${viewMode === "sales"
                                    ? "bg-[#d97706] text-white"
                                    : "bg-gray-100 text-ink hover:bg-gray-200"
                                    }`}
                            >
                                📊 Bán hàng
                            </button>
                        </div>
                        <div className="text-right text-sm text-ink-soft">
                            {viewMode === "inventory" ? (
                                <>
                                    <p>Tổng tồn kho</p>
                                    <p className="font-semibold text-ink">{stockForSummary.toLocaleString("en-US")} {unitName}</p>
                                </>
                            ) : (
                                <>
                                    <p>Tổng đã bán</p>
                                    <p className="font-semibold text-ink">
                                        {loadingQuantity
                                            ? "..."
                                            : quantitySold.reduce((sum, item) => sum + item.total_quantity, 0).toLocaleString("en-US")} {unitName}
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Inventory View */}
                    {viewMode === "inventory" && (
                        <div className="space-y-4">
                            {branchInventory.length > 0 ? (
                                branchInventory.map((branch) => (
                                    <div key={branch.id} className="rounded-lg border border-line bg-white p-4 hover:shadow-sm transition-shadow">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="font-semibold text-ink text-base">{branch.name}</p>
                                                    <span
                                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${branch.isActive === "y"
                                                            ? "border-[#b6e2bf] bg-[#eaf9ee] text-[#1f7a30]"
                                                            : "border-[#f6d3d7] bg-[#fff2f4] text-[#b4233d]"
                                                            }`}
                                                    >
                                                        {branch.isActive === "y" ? "Active" : "Inactive"}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-ink-soft mt-1">{branch.amount.toLocaleString("en-US")} {unitName}</p>
                                            </div>
                                            <div className="text-right whitespace-nowrap">
                                                <p className="text-2xl font-bold text-brand">{branch.value}%</p>
                                                <p className="text-xs text-ink-soft uppercase tracking-wider">Của tổng</p>
                                            </div>
                                        </div>

                                        <div className="mt-3 flex items-center gap-2">
                                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-linear-to-r from-brand to-[#2d8a3a]"
                                                    style={{ width: `${branch.value}%` }}
                                                />
                                            </div>
                                        </div>

                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                disabled={updatingInventoryId === branch.inventoryId}
                                                onClick={() => void handleToggleInventoryActive(branch.inventoryId, branch.isActive, branch.name)}
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${branch.isActive === "y"
                                                    ? "border-[#f6d3d7] bg-[#fff2f4] text-[#b4233d] hover:bg-[#ffe8ec]"
                                                    : "border-[#b6e2bf] bg-[#eaf9ee] text-[#1f7a30] hover:bg-[#dff3e4]"
                                                    }`}
                                            >
                                                {branch.isActive === "y" ? <ToggleLeft className="h-4 w-4" /> : <ToggleRight className="h-4 w-4" />}
                                                {updatingInventoryId === branch.inventoryId
                                                    ? "Đang cập nhật..."
                                                    : branch.isActive === "y"
                                                        ? "Chuyển Inactive"
                                                        : "Chuyển Active"}
                                            </button>
                                            {branch.equivalentLabels.slice(0, 2).map((equivalent) => (
                                                <span
                                                    key={equivalent.id}
                                                    className="px-3 py-1 rounded-full text-xs font-medium bg-[#eef7ef] text-brand border border-[#d4edda]"
                                                >
                                                    ≈ {equivalent.amount} {equivalent.name}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="rounded-lg border border-dashed border-line bg-gray-50 px-4 py-8 text-center text-ink-soft">
                                    <p>Chưa có dữ liệu tồn kho</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Sales View */}
                    {viewMode === "sales" && (
                        <div className="space-y-4">
                            {!loadingQuantity && quantitySold.length > 0 ? (
                                (() => {
                                    const totalSoldAcrossAll = quantitySold.reduce((sum, item) => sum + item.total_quantity, 0);
                                    return quantitySold.map((sale, idx) => {
                                        const branch = branchInventory.find((b) => {
                                            const branchIdNumeric = Number(String(b.id).replace(/[^0-9]/g, ""));
                                            return branchIdNumeric === sale.branch_id;
                                        });
                                        const salesPercentage = totalSoldAcrossAll > 0 ? Math.round((sale.total_quantity / totalSoldAcrossAll) * 100) : 0;

                                        return (
                                            <div key={idx} className="rounded-lg border border-line bg-white p-4 hover:shadow-sm transition-shadow">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1">
                                                        <p className="font-semibold text-ink text-base">{branch?.name || `Chi nhánh ${sale.branch_id}`}</p>
                                                        <p className="text-sm text-ink-soft mt-1">{sale.total_quantity.toLocaleString("en-US")} {unitName} đã bán</p>
                                                    </div>
                                                    <div className="text-right whitespace-nowrap">
                                                        <p className="text-2xl font-bold text-[#d97706]">{salesPercentage}%</p>
                                                        <p className="text-xs text-ink-soft uppercase tracking-wider">Của tổng</p>
                                                    </div>
                                                </div>

                                                <div className="mt-3 flex items-center gap-2">
                                                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-linear-to-r from-[#d97706] to-[#f59e0b]"
                                                            style={{ width: `${salesPercentage}%` }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="mt-3 flex flex-wrap gap-2">
                                                    {displayUnits
                                                        .filter((unit) => unit.convertValueBaseUnit > 1)
                                                        .slice(0, 2)
                                                        .map((unit) => {
                                                            const converted = sale.total_quantity / unit.convertValueBaseUnit;
                                                            const formatted = converted.toLocaleString("en-US", {
                                                                maximumFractionDigits: converted >= 100 ? 0 : 2,
                                                            });
                                                            return (
                                                                <span
                                                                    key={unit.unit_id}
                                                                    className="px-3 py-1 rounded-full text-xs font-medium bg-[#fef3e2] text-[#d97706] border border-[#fbd38d]"
                                                                >
                                                                    ≈ {formatted} {unit.nameConvertUnit}
                                                                </span>
                                                            );
                                                        })}
                                                </div>
                                            </div>
                                        );
                                    });
                                })()
                            ) : loadingQuantity ? (
                                <div className="rounded-lg border border-dashed border-line bg-gray-50 px-4 py-8 text-center text-ink-soft">
                                    <p>Loading sales data...</p>
                                </div>
                            ) : (
                                <div className="rounded-lg border border-dashed border-line bg-gray-50 px-4 py-8 text-center text-ink-soft">
                                    <p>Chưa có dữ liệu bán hàng</p>
                                </div>
                            )}
                        </div>
                    )}
                </article>
            </div>

            <article className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                    <h2 className="text-2xl font-bold text-ink">Lịch sử lô hàng gần đây</h2>
                    <button className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
                        Xem tất cả lô hàng
                        <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                </div>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-line bg-[#f8f9f7] text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                            <th className="px-5 py-3 text-left">Mã lô</th>
                            <th className="px-5 py-3 text-left">Nhà cung cấp</th>
                            <th className="px-5 py-3 text-left">Giá nhập</th>
                            <th className="px-5 py-3 text-left">Số lượng</th>
                            <th className="px-5 py-3 text-left">Ngày sản xuất</th>
                            <th className="px-5 py-3 text-left">Hạn sử dụng</th>
                        </tr>
                    </thead>
                    <tbody>
                        {batches.map((batch) => (
                            <tr key={batch.batch_id} className="border-b border-line last:border-0">
                                <td className="px-5 py-3 font-semibold text-ink">#{batch.batch_id}</td>
                                <td className="px-5 py-3 text-ink">{batch.supplier?.name ?? "Unknown"}</td>
                                <td className="px-5 py-3 text-ink">{toVnd(batch.import_price)}</td>
                                <td className="px-5 py-3 text-ink">{batch.amount} đơn vị</td>
                                <td className="px-5 py-3 text-ink-soft">{new Date(batch.import_date).toLocaleDateString("en-US")}</td>
                                <td className="px-5 py-3 text-ink-soft">{new Date(batch.expiration_date).toLocaleDateString("en-US")}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </article>

            <div className="grid gap-5 lg:grid-cols-[1.8fr_1fr]">
                <article className="card p-5">
                    <h2 className="mb-4 text-2xl font-bold text-ink">Mô tả sản phẩm</h2>
                    <div className="space-y-3 text-[15px] leading-7 text-ink-soft">
                        <p>{product.description}</p>
                        <p>{product.blogProduct ?? "Chưa có mô tả bổ sung cho sản phẩm này."}</p>
                    </div>
                    <div className="mt-5 grid gap-2 sm:grid-cols-2">
                        {["Soil-Grown & Hand-Pulled", "Zero Pesticide Usage", "Cold-Chain Maintained", "100% Recyclable Packaging"].map((item) => (
                            <div key={item} className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-ink">
                                <CircleCheck className="h-4 w-4 text-brand" />
                                {item}
                            </div>
                        ))}
                    </div>
                </article>
                <article className="card p-5">
                    <h2 className="mb-4 text-2xl font-bold text-ink">Hình ảnh sản phẩm</h2>
                    <div className="grid grid-cols-2 gap-3">
                        {product.images.slice(0, 3).map((image) => (
                            <div
                                key={image.image_product_id}
                                className="h-24 rounded-lg border border-line bg-cover bg-center"
                                style={{ backgroundImage: `url(${image.url_image})` }}
                            />
                        ))}
                        <div className="flex h-24 items-center justify-center rounded-lg border-2 border-dashed border-line text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                            Tải lên
                        </div>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#d8ebdc] bg-[#f2fbf4] px-3 py-2 text-xs text-brand">
                        <ShieldCheck className="h-4 w-4" />
                        Verified Organic Source
                    </div>
                </article>
            </div>
        </section>
    );
}
