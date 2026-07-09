"use client";

import { useEffect, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { DollarSign, ImagePlus, Info, Leaf, Plus, Save, Workflow, X } from "lucide-react";
import { toVnd } from "@/lib/format";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { createProductImages, createUnit, getCategories, getProduct, getProductImages, getUnits, updateProduct, updateProductImage, updateUnit, deleteUnit } from "@/lib/api";
import type { Category, Unit } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

function normalizeImageName(fileName: string) {
    const dotIndex = fileName.lastIndexOf(".");
    const rawName = dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
    const extension = dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : "jpg";

    const compact = rawName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]/g, "")
        .toLowerCase();

    return `${compact || "productimage"}.${extension}`;
}

type ExistingImageState = {
    imageId: string;
    url: string;
    replacementFile?: File;
    replacementPreviewUrl?: string;
};

export default function EditProductPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const router = useRouter();
    const { showToast } = useAppToast();

    const [categories, setCategories] = useState<Category[]>([]);
    const [units, setUnits] = useState<Unit[]>([]);
    const [productUnits, setProductUnits] = useState<Unit[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savingUnitId, setSavingUnitId] = useState<string | null>(null);
    const [creatingUnit, setCreatingUnit] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [unitModalOpen, setUnitModalOpen] = useState(false);
    type UnitDraft = { nameConvertUnit: string; priceUnit: string; convertValueBaseUnit: string };
    const [unitDrafts, setUnitDrafts] = useState<UnitDraft[]>([]);
    const [unitNameConvertUnit, setUnitNameConvertUnit] = useState("");
    const [unitPriceUnit, setUnitPriceUnit] = useState("");
    const [unitConvertValueBaseUnit, setUnitConvertValueBaseUnit] = useState("");
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [existingImages, setExistingImages] = useState<ExistingImageState[]>([]);
    const [selectedPreviewImageUrls, setSelectedPreviewImageUrls] = useState<string[]>([]);
    const [imageUrlNames, setImageUrlNames] = useState<string[]>([]);

    const [formData, setFormData] = useState({
        name: "",
        category_id: "",
        unit_id: "",
        description: "",
        blogProduct: "",
        price: "",
        status: "active" as "active" | "inactive",
        url_image: "",
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);
                const [categoriesRes, unitsRes, productRes] = await Promise.all([
                    getCategories(),
                    getUnits(),
                    getProduct(id),
                ]);
                const imagesRes = await getProductImages(id).catch(() => ({ success: true, data: [] as any[] }));

                setCategories(categoriesRes.data);
                setUnits(unitsRes.data);
                setProductUnits(productRes.data.units ?? []);
                const fetchedExistingImages: ExistingImageState[] = (imagesRes.data ?? [])
                    .map((image: any) => ({
                        imageId: String(image?.image_product_id ?? "").trim(),
                        url: String(image?.url_image ?? "").trim(),
                    }))
                    .filter((image) => image.url);

                setExistingImages(
                    fetchedExistingImages.length > 0
                        ? fetchedExistingImages
                        : (productRes.data.url_image
                            ? [{ imageId: "", url: productRes.data.url_image }]
                            : [])
                );
                setFormData({
                    name: productRes.data.name,
                    category_id: productRes.data.category_id,
                    unit_id: productRes.data.units?.[0]?.unit_id ?? "",
                    description: productRes.data.description,
                    blogProduct: productRes.data.blogProduct ?? "",
                    price: String(productRes.data.price),
                    status: productRes.data.status,
                    url_image: productRes.data.url_image,
                });
            } catch (error) {
                console.error("Failed to load product data", error);
                setErrorMessage("Could not load product data.");
                showToast("Could not load product", "error");
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            loadData();
        }
    }, [id, showToast]);

    const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
    const [unitEdit, setUnitEdit] = useState({ nameConvertUnit: "", priceUnit: "", convertValueBaseUnit: "" });

    const handleStartEdit = (unit: Unit) => {
        setEditingUnitId(unit.unit_id);
        setUnitEdit({ nameConvertUnit: unit.nameConvertUnit, priceUnit: String(unit.priceUnit), convertValueBaseUnit: String(unit.convertValueBaseUnit) });
    };

    const handleCancelEdit = () => {
        setEditingUnitId(null);
        setUnitEdit({ nameConvertUnit: "", priceUnit: "", convertValueBaseUnit: "" });
    };

    const handleSaveUnit = async (unitId: string) => {
        try {
            setSavingUnitId(unitId);
            const payload = {
                nameConvertUnit: unitEdit.nameConvertUnit.trim(),
                priceUnit: Number(unitEdit.priceUnit) || 0,
                convertValueBaseUnit: Number(unitEdit.convertValueBaseUnit) || 1,
            };
            const res = await updateUnit(unitId, payload);
            const updated = res.data;
            setProductUnits((prev) => prev.map((u) => (u.unit_id === updated.unit_id ? updated : u)));
            // also update units master list if present
            setUnits((prev) => prev.map((u) => (u.unit_id === updated.unit_id ? updated : u)));
            showToast("Unit updated", "success");
            handleCancelEdit();
        } catch (error) {
            console.error("Failed to update unit", error);
            showToast("Could not update unit", "error");
        } finally {
            setSavingUnitId(null);
        }
    };

    const handleDeleteUnit = async (unitId: string) => {
        const ok = window.confirm("Are you sure you want to delete this unit? This cannot be undone.");
        if (!ok) return;
        try {
            setSavingUnitId(unitId);
            await deleteUnit(unitId);
            setProductUnits((prev) => prev.filter((u) => u.unit_id !== unitId));
            setUnits((prev) => prev.filter((u) => u.unit_id !== unitId));
            showToast("Unit deleted", "success");
        } catch (error) {
            console.error("Failed to delete unit", error);
            showToast("Could not delete unit", "error");
        } finally {
            setSavingUnitId(null);
        }
    };

    useEffect(() => {
        if (selectedFiles.length === 0) {
            setSelectedPreviewImageUrls([]);
            setImageUrlNames([]);
            return;
        }

        const objectUrls = selectedFiles.map((file) => URL.createObjectURL(file));
        setSelectedPreviewImageUrls(objectUrls);
        setImageUrlNames(selectedFiles.map((file) => normalizeImageName(file.name)));

        return () => objectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
    }, [selectedFiles]);

    const existingPreviewImageUrls = existingImages.map((image) => image.replacementPreviewUrl ?? image.url);
    const previewImageUrls = [...existingPreviewImageUrls, ...selectedPreviewImageUrls];

    const removeSelectedFile = (indexToRemove: number) => {
        setSelectedFiles((currentFiles) => currentFiles.filter((_, index) => index !== indexToRemove));
    };

    const replaceExistingImage = (indexToReplace: number, file: File) => {
        const previewUrl = URL.createObjectURL(file);
        setExistingImages((currentImages) => currentImages.map((image, index) => {
            if (index !== indexToReplace) return image;
            if (image.replacementPreviewUrl?.startsWith("blob:")) {
                URL.revokeObjectURL(image.replacementPreviewUrl);
            }
            return { ...image, replacementFile: file, replacementPreviewUrl: previewUrl };
        }));
    };

    const handleQueueUnit = async () => {
        const nextUnitName = unitNameConvertUnit.trim();
        const nextUnitPrice = Number(unitPriceUnit);
        const nextUnitConvertValue = Number(unitConvertValueBaseUnit);

        if (!nextUnitName) {
            showToast("Please enter a unit name", "error");
            return;
        }

        if (!Number.isFinite(nextUnitPrice) || nextUnitPrice < 0) {
            showToast("Please enter a valid unit price", "error");
            return;
        }

        if (!Number.isFinite(nextUnitConvertValue) || nextUnitConvertValue <= 0) {
            showToast("Please enter a valid conversion value", "error");
            return;
        }

        setUnitDrafts((prev) => [
            ...prev,
            { nameConvertUnit: nextUnitName, priceUnit: String(nextUnitPrice), convertValueBaseUnit: String(nextUnitConvertValue) },
        ]);
        setUnitNameConvertUnit("");
        setUnitPriceUnit("");
        setUnitConvertValueBaseUnit("");
        setUnitModalOpen(false);
        showToast("Unit added to queue", "success");
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!formData.name || !formData.category_id || !formData.unit_id || !formData.description) {
            setErrorMessage("Please fill in all required fields.");
            showToast("Please fill in all required fields", "error");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);
            const existingImageUpdates = existingImages
                .filter((image) => image.imageId && image.replacementFile)
                .map(async (image) => {
                    const response = await updateProductImage(image.imageId, {
                        product_id: id,
                        file: image.replacementFile,
                        description: formData.name || "Product image",
                    });

                    const updatedUrl = String(
                        (response as any)?.data?.imageURL ??
                        (response as any)?.data?.imageUrl ??
                        (response as any)?.data?.urlImage ??
                        (response as any)?.data?.url_image ??
                        image.url
                    ).trim();

                    return {
                        imageId: image.imageId,
                        imageUrl: updatedUrl,
                    };
                });

            const existingImageUpdateResults = await Promise.all(existingImageUpdates);
            const updatedExistingImageUrlById = new Map(existingImageUpdateResults.map((item) => [item.imageId, item.imageUrl]));

            let createdImageResults: Array<{ imageUrl: string }> = [];
            if (selectedFiles.length > 0) {
                const response = await createProductImages({
                    product_id: id,
                    files: selectedFiles,
                    description: formData.name || "Product image",
                });

                createdImageResults = response.data
                    .map((item) => ({ imageUrl: String(item?.imageUrl ?? "").trim() }))
                    .filter((item) => Boolean(item.imageUrl));
            }

            const resolvedExistingImageUrls = existingImages
                .map((image) => updatedExistingImageUrlById.get(image.imageId) ?? image.url)
                .filter(Boolean);
            const createdImageUrls = createdImageResults.map((item) => item.imageUrl).filter(Boolean);
            const finalImageUrls = [...resolvedExistingImageUrls, ...createdImageUrls];

            await updateProduct(id, {
                name: formData.name,
                category_id: formData.category_id,
                unit_id: formData.unit_id,
                description: formData.description,
                blogProduct: formData.blogProduct,
                url_image: finalImageUrls[0] ?? existingPreviewImageUrls[0] ?? formData.url_image,
                price: Number(formData.price) || 0,
                status: formData.status,
            });

            for (const unitDraft of unitDrafts) {
                await createUnit({
                    nameConvertUnit: unitDraft.nameConvertUnit,
                    priceUnit: Number(unitDraft.priceUnit) || 0,
                    convertValueBaseUnit: Number(unitDraft.convertValueBaseUnit) || 1,
                    productId: id,
                });
            }

            showToast("Product updated successfully", "success");
            router.push(`/admin/products/${id}`);
        } catch (error) {
            console.error("Failed to update product", error);
            setErrorMessage("Could not update product. Please try again.");
            showToast("Could not update product", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="py-8 text-center text-ink-soft">Loading product form...</div>;
    }

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <AdminPageHeader
                eyebrow="Cập nhập sản phẩm"
                title={`Chỉnh sửa sản phẩm ${id}`}
                description="Cập nhật sản phẩm và thông tin sản phẩm ."
            />

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <article className="card p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint bg-opacity-10">
                        <Info className="h-4 w-4 text-brand" />
                    </div>
                    <h2 className="font-semibold text-ink">Thông tin chung</h2>
                </div>
                <div className="space-y-4">
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Tên sản phẩm</span>
                        <input
                            className="input"
                            value={formData.name}
                            onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                        />
                    </label>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Danh mục</span>
                            <select
                                className="input bg-[#f7f7f6]"
                                value={formData.category_id}
                                onChange={(event) => setFormData((prev) => ({ ...prev, category_id: event.target.value }))}
                            >
                                {categories.map((category) => (
                                    <option key={category.category_id} value={category.category_id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="block text-sm font-semibold text-ink">Đơn vị</span>
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-semibold text-brand hover:bg-[#f5f7f3]"
                                    onClick={() => setUnitModalOpen(true)}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Thêm đơn vị
                                </button>
                            </div>
                            <select
                                className="input bg-[#f7f7f6]"
                                value={formData.unit_id}
                                onChange={(event) => setFormData((prev) => ({ ...prev, unit_id: event.target.value }))}
                            >
                                {units.map((unit) => (
                                    <option key={unit.unit_id} value={unit.unit_id}>
                                        {unit.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Mô tả sản phẩm</span>
                        <textarea
                            className="input min-h-24 resize-y bg-[#f7f7f6]"
                            value={formData.description}
                            onChange={(event) => setFormData((prev) => ({ ...prev, description: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Blog sản phẩm</span>
                        <textarea
                            className="input min-h-28 resize-y bg-[#f7f7f6]"
                            value={formData.blogProduct}
                            onChange={(event) => setFormData((prev) => ({ ...prev, blogProduct: event.target.value }))}
                            placeholder="Nhập nội dung blog, câu chuyện sản phẩm hoặc nội dung giới thiệu chi tiết..."
                        />
                    </label>
                </div>
            </article>


            <article className="card p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef6ff]">
                        <Info className="h-4 w-4 text-brand" />
                    </div>
                    <h2 className="font-semibold text-ink">Đơn vị sản phẩm</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                    <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="block text-sm font-semibold text-ink">Đơn vị</span>
                            <button type="button" className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-semibold text-brand hover:bg-[#f5f7f3]" onClick={() => setUnitModalOpen(true)}>
                                <Plus className="h-3.5 w-3.5" />
                                Thêm đơn vị
                            </button>
                        </div>
                        <select className="input bg-[#f7f7f6]" value={formData.unit_id} onChange={(event) => setFormData((prev) => ({ ...prev, unit_id: event.target.value }))}>
                            {units.map((unit) => (
                                <option key={unit.unit_id} value={unit.unit_id}>{unit.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <div className="rounded-xl border border-line bg-[#fbfcfb] p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-ink">Đơn vị mới</p>
                                    <p className="text-xs text-ink-soft">Những đơn vị này sẽ được tạo khi bạn lưu thay đổi.</p>
                                </div>
                                <span className="rounded-full bg-[#eef7eb] px-2.5 py-1 text-xs font-semibold text-brand">{unitDrafts.length} queued</span>
                            </div>
                            <div className="mt-3 space-y-2">
                                {unitDrafts.length > 0 ? (
                                    unitDrafts.map((unitDraft, index) => (
                                        <div key={`${unitDraft.nameConvertUnit}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-ink">{unitDraft.nameConvertUnit}</p>
                                                <p className="text-xs text-ink-soft">{unitDraft.priceUnit} VND · x{unitDraft.convertValueBaseUnit} đơn vị cơ bản</p>
                                            </div>
                                            <button type="button" className="rounded-md border border-line px-2 py-1 text-xs font-semibold text-danger hover:bg-[#fff4f7]" onClick={() => setUnitDrafts((current) => current.filter((_, draftIndex) => draftIndex !== index))}>Xóa</button>
                                        </div>
                                    ))
                                ) : (
                                    <p className="rounded-lg border border-dashed border-line px-3 py-3 text-xs text-ink-soft">Chưa có đơn vị mới nào được xếp hàng.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="mt-4 space-y-2">
                    {productUnits.length > 0 ? (
                        <div className="space-y-2">
                            {productUnits.map((unit) => (
                                <div key={unit.unit_id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2">
                                    <div className="min-w-0">
                                        {editingUnitId === unit.unit_id ? (
                                            <div className="grid gap-2 md:grid-cols-3">
                                                <input className="input" value={unitEdit.nameConvertUnit} onChange={(e) => setUnitEdit((p) => ({ ...p, nameConvertUnit: e.target.value }))} />
                                                <input className="input" type="number" value={unitEdit.priceUnit} onChange={(e) => setUnitEdit((p) => ({ ...p, priceUnit: e.target.value }))} />
                                                <input className="input" type="number" value={unitEdit.convertValueBaseUnit} onChange={(e) => setUnitEdit((p) => ({ ...p, convertValueBaseUnit: e.target.value }))} />
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-ink">{unit.nameConvertUnit}</span>
                                                </div>
                                                <p className="mt-0.5 text-xs text-ink-soft">1 {unit.nameConvertUnit} = {unit.convertValueBaseUnit} {formData.name || "đơn vị cơ bản"}</p>
                                            </>
                                        )}
                                    </div>

                                    <div className="text-right flex items-center gap-2">
                                        <div className="text-sm font-bold text-brand">{toVnd(unit.priceUnit)}</div>
                                        {editingUnitId === unit.unit_id ? (
                                            <>
                                                <button type="button" className="btn-outline" onClick={handleCancelEdit}>Hủy</button>
                                                <button type="button" className="btn-primary" onClick={() => handleSaveUnit(unit.unit_id)} disabled={savingUnitId === unit.unit_id}>{savingUnitId === unit.unit_id ? "Đang lưu..." : "Lưu"}</button>
                                            </>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <button type="button" className="btn-outline" onClick={() => handleStartEdit(unit)}>Chỉnh sửa</button>
                                                <button type="button" className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-semibold text-danger hover:bg-[#fff4f7]" onClick={() => handleDeleteUnit(unit.unit_id)} disabled={savingUnitId === unit.unit_id}>{savingUnitId === unit.unit_id ? "Đang xóa..." : "Xóa"}</button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>
            </article>

            <div className="grid gap-4 lg:grid-cols-2">
                <article className="card p-5">
                    <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand bg-opacity-10">
                            <DollarSign className="h-4 w-4 text-brand" />
                        </div>
                        <h2 className="font-semibold text-ink">Giá & Trạng thái</h2>
                    </div>
                    <div className="space-y-4">
                        <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Giá cơ bản (VND)</span>
                            <input
                                className="input"
                                type="number"
                                min="0"
                                value={formData.price}
                                onChange={(event) => setFormData((prev) => ({ ...prev, price: event.target.value }))}
                            />
                        </label>
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Trạng thái</span>
                            <select
                                className="input bg-[#f7f7f6]"
                                value={formData.status}
                                onChange={(event) =>
                                    setFormData((prev) => ({ ...prev, status: event.target.value as "active" | "inactive" }))
                                }
                            >
                                <option value="active">Hoạt động</option>
                                <option value="inactive">Không hoạt động</option>
                            </select>
                        </label>
                    </div>
                </article>

                <article className="card p-5">
                    <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand bg-opacity-10">
                            <Workflow className="h-4 w-4 text-brand" />
                        </div>
                        <h2 className="font-semibold text-ink">Media</h2>
                    </div>
                    <div className="space-y-3">
                        <input
                            id="edit-product-image-files"
                            className="hidden"
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(event) => {
                                const files = Array.from(event.target.files ?? []);
                                if (files.length === 0) return;
                                setSelectedFiles((currentFiles) => [...currentFiles, ...files]);
                                event.target.value = "";
                            }}
                        />

                        <label htmlFor="edit-product-image-files" className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-line bg-[#fbfcfb] px-4 py-3 transition hover:bg-[#f7faf7]">
                            <div>
                                <p className="text-sm font-semibold text-ink">Tải lên hình ảnh sản phẩm</p>
                                <p className="mt-0.5 text-xs text-ink-soft">JPG, PNG hoặc WEBP. Bạn có thể chọn nhiều tệp.</p>
                            </div>
                            <ImagePlus className="h-5 w-5 text-brand" />
                        </label>

                        {selectedFiles.length > 0 ? (
                            <div className="space-y-2 rounded-lg border border-line bg-white p-3 text-xs text-ink-soft">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="font-semibold text-ink">Hình ảnh đã chọn: {selectedFiles.length}</span>
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 font-semibold text-danger hover:bg-[#fff4f7]"
                                        onClick={() => setSelectedFiles([])}
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        Xóa tất cả
                                    </button>
                                </div>
                                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                                    {selectedFiles.map((file, index) => (
                                        <div key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-3 rounded-md bg-[#f8f9f7] px-3 py-2">
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-ink">{imageUrlNames[index] ?? normalizeImageName(file.name)}</p>
                                                <p className="truncate text-[11px] text-ink-soft">{file.name}</p>
                                            </div>
                                            <button
                                                type="button"
                                                className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 font-semibold text-danger hover:bg-[#fff4f7]"
                                                onClick={() => removeSelectedFile(index)}
                                            >
                                                <X className="h-3.5 w-3.5" />
                                                Xóa
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {previewImageUrls.length > 0 ? (
                            <div className="space-y-2 rounded-lg border border-line bg-white p-3 text-xs text-ink-soft">
                                <div className="font-semibold text-ink">Danh sách URL hình ảnh ({previewImageUrls.length})</div>
                                <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                                    {previewImageUrls.map((imageUrl, index) => {
                                        const isExisting = index < existingImages.length;
                                        const selectedIndex = index - existingImages.length;
                                        return (
                                            <div key={`${imageUrl}-${index}`} className="flex items-center justify-between gap-2 rounded-md bg-[#f8f9f7] px-3 py-2">
                                                <span className="truncate">{imageUrl}</span>
                                                {isExisting ? (
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            id={`replace-existing-image-${index}`}
                                                            className="hidden"
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(event) => {
                                                                const file = event.target.files?.[0];
                                                                if (!file) return;
                                                                replaceExistingImage(index, file);
                                                                event.target.value = "";
                                                            }}
                                                        />
                                                        <label htmlFor={`replace-existing-image-${index}`} className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-line px-2 py-1 font-semibold text-brand hover:bg-[#f5f7f3]">
                                                            Đổi ảnh
                                                        </label>
                                                        {existingImages[index]?.replacementFile ? (
                                                            <span className="rounded-full bg-[#fff1f4] px-2 py-0.5 text-[10px] font-semibold text-[#b33f6c]">Pending</span>
                                                        ) : (
                                                            <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-brand">Existing</span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 font-semibold text-danger hover:bg-[#fff4f7]"
                                                        onClick={() => removeSelectedFile(selectedIndex)}
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                        Xóa
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <div className="rounded-lg bg-[#fff4f7] px-3 py-2 text-xs text-rose">
                            Hình ảnh mới sẽ được thêm vào sản phẩm này khi bạn lưu thay đổi.
                        </div>
                    </div>
                </article>
            </div>

            <article className="card p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand bg-opacity-10">
                        <ImagePlus className="h-4 w-4 text-brand" />
                    </div>
                    <h2 className="font-semibold text-ink">Xem trước hình ảnh sản phẩm</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-[1fr_180px]">
                    <div className="rounded-lg border-2 border-dashed border-line bg-[#fcfcfb] p-7 text-center">
                        {previewImageUrls.length > 0 ? (
                            <>
                                <div className="grid grid-cols-2 gap-2">
                                    {previewImageUrls.slice(0, 4).map((imageUrl, index) => (
                                        <div key={`${imageUrl}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-white">
                                            <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${imageUrl})` }} />
                                            {index >= existingImages.length ? (
                                                <button
                                                    type="button"
                                                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white/90 text-danger opacity-100 shadow-sm transition hover:bg-white"
                                                    onClick={() => removeSelectedFile(index - existingImages.length)}
                                                    aria-label={`Remove image ${index + 1}`}
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            ) : (
                                                <label htmlFor={`replace-existing-image-${index}`} className="absolute right-2 top-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-line bg-white/90 text-brand opacity-100 shadow-sm transition hover:bg-white" aria-label={`Replace image ${index + 1}`}>
                                                    <ImagePlus className="h-4 w-4" />
                                                </label>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-3 text-sm font-semibold text-ink">Xem trước trực tiếp</p>
                                <p className="text-xs text-ink-soft">
                                    {previewImageUrls.length} hình ảnh từ sản phẩm + tải lên mới
                                </p>
                                {previewImageUrls.length > 4 ? <p className="mt-1 text-[11px] text-ink-soft">Hiển thị 4 bản xem trước đầu tiên.</p> : null}
                            </>
                        ) : (
                            <>
                                <ImagePlus className="mx-auto h-7 w-7 text-ink-soft" />
                                <p className="mt-3 text-sm font-semibold text-ink">Chưa chọn hình ảnh</p>
                                <p className="text-xs text-ink-soft">Tải lên tệp để xem trước.</p>
                            </>
                        )}
                    </div>
                    <div
                        className="h-37 rounded-xl border border-line bg-cover bg-center"
                        style={{
                            backgroundImage: `url(${previewImageUrls[0] || "https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=350&h=350&fit=crop"})`,
                        }}
                    />
                </div>
            </article>


            {unitModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
                    <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-bold text-ink">Create new unit</h3>
                                <p className="text-sm text-ink-soft">Add a unit without leaving the product form.</p>
                            </div>
                            <button
                                type="button"
                                className="rounded-full border border-line p-2 text-ink-soft hover:bg-[#f7f7f6]"
                                onClick={() => setUnitModalOpen(false)}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3">
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Tên đơn vị</span>
                                <input
                                    className="input bg-[#f7f7f6]"
                                    placeholder="ví dụ: hộp, kg, chai"
                                    value={unitNameConvertUnit}
                                    onChange={(event) => setUnitNameConvertUnit(event.target.value)}
                                />
                            </label>

                            <div className="grid gap-3 md:grid-cols-2">
                                <label>
                                    <span className="mb-1.5 block text-sm font-semibold text-ink">Giá theo đơn vị</span>
                                    <input
                                        className="input bg-[#f7f7f6]"
                                        type="number"
                                        min="0"
                                        value={unitPriceUnit}
                                        onChange={(event) => setUnitPriceUnit(event.target.value)}
                                    />
                                </label>
                                <label>
                                    <span className="mb-1.5 block text-sm font-semibold text-ink">Quy đổi sang đơn vị cơ bản</span>
                                    <input
                                        className="input bg-[#f7f7f6]"
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        value={unitConvertValueBaseUnit}
                                        onChange={(event) => setUnitConvertValueBaseUnit(event.target.value)}
                                    />
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" className="btn-outline" onClick={() => setUnitModalOpen(false)}>
                                    Hủy
                                </button>
                                <button type="button" className="btn-primary inline-flex items-center gap-1.5" onClick={handleQueueUnit} disabled={creatingUnit}>
                                    <Save className="h-4 w-4" />
                                    {creatingUnit ? "Đang thêm..." : "Thêm vào hàng đợi"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            <div className="flex items-center justify-between border-t border-line pt-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#ffe7ef] px-3 py-1 text-[11px] font-semibold uppercase text-rose">
                    <Leaf className="h-3.5 w-3.5" />
                    Verified Organic
                </div>
                <div className="flex justify-end gap-3">
                    <Link href="/admin/products" className="btn-outline">Cancel</Link>
                    <button type="submit" className="btn-primary inline-flex items-center gap-1.5" disabled={saving}>
                        <Save className="h-4 w-4" />
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </div>
        </form>
    );
}
