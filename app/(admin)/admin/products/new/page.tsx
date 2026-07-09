"use client";

import { useEffect, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { DollarSign, ImagePlus, Info, Leaf, Plus, Save, Workflow, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createCategory, createProduct, createProductImages, createUnit, getCategories } from "@/lib/api";
import type { Category } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

type UnitDraft = {
    nameConvertUnit: string;
    priceUnit: string;
    convertValueBaseUnit: string;
};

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

export default function NewProductPage() {
    const router = useRouter();
    const { showToast } = useAppToast();

    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [categoryName, setCategoryName] = useState("");
    const [categoryParentMode, setCategoryParentMode] = useState<"none" | "existing" | "new">("none");
    const [categoryParentId, setCategoryParentId] = useState("");
    const [categoryParentName, setCategoryParentName] = useState("");
    const [unitModalOpen, setUnitModalOpen] = useState(false);
    const [unitDrafts, setUnitDrafts] = useState<UnitDraft[]>([]);
    const [unitNameConvertUnit, setUnitNameConvertUnit] = useState("");
    const [unitPriceUnit, setUnitPriceUnit] = useState("");
    const [unitConvertValueBaseUnit, setUnitConvertValueBaseUnit] = useState("");
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [previewImageUrls, setPreviewImageUrls] = useState<string[]>([]);
    const [imageUrlNames, setImageUrlNames] = useState<string[]>([]);

    const [formData, setFormData] = useState({
        name: "",
        category_id: "",
        baseUnit: "",
        description: "",
        blogProduct: "",
        price: "",
        status: "active" as "active" | "inactive",
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const categoriesRes = await getCategories();
                setCategories(categoriesRes.data);
                setFormData((prev) => ({
                    ...prev,
                    category_id: categoriesRes.data[0]?.category_id ?? "",
                }));
            } catch (error) {
                console.error("Failed to load product form data", error);
                setErrorMessage("Could not load product form data.");
                showToast("Could not load form data", "error");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [showToast]);

    useEffect(() => {
        if (selectedFiles.length === 0) {
            setPreviewImageUrls([]);
            setImageUrlNames([]);
            return;
        }

        const objectUrls = selectedFiles.map((file) => URL.createObjectURL(file));
        setPreviewImageUrls(objectUrls);
        setImageUrlNames(selectedFiles.map((file) => normalizeImageName(file.name)));

        return () => objectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
    }, [selectedFiles]);

    const removeSelectedFile = (indexToRemove: number) => {
        setSelectedFiles((currentFiles) => currentFiles.filter((_, index) => index !== indexToRemove));
    };

    const handleCreateCategory = async () => {
        const nextCategoryName = categoryName.trim();
        if (!nextCategoryName) {
            showToast("Please enter a category name", "error");
            return;
        }

        const selectedParentId = categoryParentMode === "existing" ? categoryParentId.trim() : undefined;
        const nextParentName = categoryParentMode === "new" ? categoryParentName.trim() : "";

        if (categoryParentMode === "existing" && !selectedParentId) {
            showToast("Please choose a parent category", "error");
            return;
        }

        if (categoryParentMode === "new" && !nextParentName) {
            showToast("Please enter a parent category name", "error");
            return;
        }

        try {
            setCreatingCategory(true);
            let parentCategoryId = selectedParentId;

            if (categoryParentMode === "new") {
                const parentResponse = await createCategory({ name: nextParentName });
                setCategories((prev) => [...prev, parentResponse.data]);
                parentCategoryId = parentResponse.data.category_id;
            }

            const response = await createCategory({
                name: nextCategoryName,
                ...(parentCategoryId ? { parent_id: parentCategoryId } : {}),
            });

            setCategories((prev) => [...prev, response.data]);
            setFormData((prev) => ({ ...prev, category_id: response.data.category_id }));
            setCategoryName("");
            setCategoryParentMode("none");
            setCategoryParentId("");
            setCategoryParentName("");
            setCategoryModalOpen(false);
            showToast("Category created successfully", "success");
        } catch (error) {
            console.error("Failed to create category", error);
            showToast("Could not create category", "error");
        } finally {
            setCreatingCategory(false);
        }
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
            {
                nameConvertUnit: nextUnitName,
                priceUnit: String(nextUnitPrice),
                convertValueBaseUnit: String(nextUnitConvertValue),
            },
        ]);
        setUnitNameConvertUnit("");
        setUnitPriceUnit("");
        setUnitConvertValueBaseUnit("");
        setUnitModalOpen(false);
        showToast("Unit added to queue", "success");
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!formData.name || !formData.category_id || !formData.baseUnit || !formData.description) {
            setErrorMessage("Please fill in all required fields.");
            showToast("Please fill in all required fields", "error");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);
            const firstNormalizedImageName = imageUrlNames[0] ?? "productimage.jpg";
            const temporaryImageUrl = selectedFiles.length > 0
                ? `https://temp.local/${encodeURIComponent(firstNormalizedImageName)}`
                : undefined;

            const response = await createProduct({
                name: formData.name,
                category_id: formData.category_id,
                baseUnit: formData.baseUnit.trim(),
                description: formData.description,
                url_image: temporaryImageUrl,
                title: formData.name,
                blogProduct: formData.blogProduct,
                price: Number(formData.price) || 0,
                status: formData.status,
            });

            const createdProductId = String(
                (response as any)?.data?.product_id ?? (response as any)?.data?.productId ?? ""
            ).trim();

            if (!createdProductId) {
                throw new Error("Create product did not return productId.");
            }

            await createUnit({
                nameConvertUnit: formData.baseUnit.trim(),
                priceUnit: Number(formData.price) || 0,
                convertValueBaseUnit: 1,
                productId: createdProductId,
            });

            for (const unitDraft of unitDrafts) {
                await createUnit({
                    nameConvertUnit: unitDraft.nameConvertUnit,
                    priceUnit: Number(unitDraft.priceUnit) || 0,
                    convertValueBaseUnit: Number(unitDraft.convertValueBaseUnit) || 1,
                    productId: createdProductId,
                });
            }

            if (selectedFiles.length > 0) {
                await createProductImages({
                    product_id: createdProductId,
                    files: selectedFiles,
                    description: formData.name || "Product image",
                });
            }

            showToast("Product created successfully", "success");
            router.push(`/admin/products/${createdProductId}`);
        } catch (error) {
            console.error("Failed to create product", error);
            setErrorMessage("Could not create product. Please try again.");
            showToast("Could not create product", "error");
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
                eyebrow="Thêm sản phẩm"
                title="Thêm mới sản phẩm"
                description="Tạo mới sản phẩm và thông tin sản phẩm ."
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
                            placeholder="e.g. Organic heirloom Tomatoes"
                            value={formData.name}
                            onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                        />
                    </label>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="block text-sm font-semibold text-ink">Danh mục</span>
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-semibold text-brand hover:bg-[#f5f7f3]"
                                    onClick={() => setCategoryModalOpen(true)}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Thêm danh mục
                                </button>
                            </div>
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
                    </div>
                    <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Đơn vị cơ bản</span>
                            <input
                                className="input bg-[#f7f7f6]"
                                placeholder="e.g. chai, hộp, kg"
                                value={formData.baseUnit}
                                onChange={(event) => setFormData((prev) => ({ ...prev, baseUnit: event.target.value }))}
                            />
                            <p className="mt-1 text-xs text-ink-soft">Đây là đơn vị nhỏ nhất cho sản phẩm. Nó sẽ được tạo tự động như đơn vị đầu tiên.</p>
                        </label>
                        <button
                            type="button"
                            className="inline-flex h-fit items-center gap-1 rounded-md border border-line px-3 py-2 text-xs font-semibold text-brand hover:bg-[#f5f7f3]"
                            onClick={() => setUnitModalOpen(true)}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Thêm đơn vị
                        </button>
                    </div>
                    <div className="rounded-xl border border-line bg-[#fbfcfb] p-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold text-ink">Đơn vị thêm</p>
                                <p className="text-xs text-ink-soft">Những đơn vị này sẽ được tạo sau khi sản phẩm được lưu.</p>
                            </div>
                            <span className="rounded-full bg-[#eef7eb] px-2.5 py-1 text-xs font-semibold text-brand">
                                {unitDrafts.length} Đơn vị
                            </span>
                        </div>
                        <div className="mt-3 space-y-2">
                            {unitDrafts.length > 0 ? (
                                unitDrafts.map((unitDraft, index) => (
                                    <div key={`${unitDraft.nameConvertUnit}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-ink">{unitDraft.nameConvertUnit}</p>
                                            <p className="text-xs text-ink-soft">
                                                {unitDraft.priceUnit} VND · x{unitDraft.convertValueBaseUnit} đơn vị cơ bản
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            className="rounded-md border border-line px-2 py-1 text-xs font-semibold text-danger hover:bg-[#fff4f7]"
                                            onClick={() => setUnitDrafts((current) => current.filter((_, draftIndex) => draftIndex !== index))}
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <p className="rounded-lg border border-dashed border-line px-3 py-3 text-xs text-ink-soft">
                                    Chưa có đơn vị bổ sung nào. Đơn vị cơ bản sẽ vẫn được tạo tự động.
                                </p>
                            )}
                        </div>
                    </div>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Mô tả sản phẩm</span>
                        <textarea
                            className="input min-h-24 resize-y bg-[#f7f7f6]"
                            placeholder="Mô tả nguồn gốc, phương pháp thu hoạch và hương vị..."
                            value={formData.description}
                            onChange={(event) => setFormData((prev) => ({ ...prev, description: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Blog sản phẩm</span>
                        <textarea
                            className="input min-h-28 resize-y bg-[#f7f7f6]"
                            placeholder="Nhập nội dung blog, câu chuyện sản phẩm hoặc nội dung giới thiệu chi tiết..."
                            value={formData.blogProduct}
                            onChange={(event) => setFormData((prev) => ({ ...prev, blogProduct: event.target.value }))}
                        />
                    </label>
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
                                placeholder="0"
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
                            id="product-image-files"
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

                        <label htmlFor="product-image-files" className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-line bg-[#fbfcfb] px-4 py-3 transition hover:bg-[#f7faf7]">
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

                        <div className="rounded-lg bg-[#fff4f7] px-3 py-2 text-xs text-rose">
                            Các tệp đã chọn sẽ được tải lên API hình ảnh sau khi sản phẩm được tạo.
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
                                            <button
                                                type="button"
                                                className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white/90 text-danger opacity-100 shadow-sm transition hover:bg-white"
                                                onClick={() => removeSelectedFile(index)}
                                                aria-label={`Remove image ${index + 1}`}
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-3 text-sm font-semibold text-ink">Xem trước trực tiếp</p>
                                <p className="text-xs text-ink-soft">
                                    {selectedFiles.length > 0 ? `${selectedFiles.length} hình ảnh đã chọn` : "Tải lên tệp để xem trước"}
                                </p>
                                {selectedFiles.length > 4 ? <p className="mt-1 text-[11px] text-ink-soft">Chỉ hiển thị 4 hình ảnh đầu tiên.</p> : null}
                            </>
                        ) : (
                            <>
                                <ImagePlus className="mx-auto h-7 w-7 text-ink-soft" />
                                <p className="mt-3 text-sm font-semibold text-ink">Chưa có hình ảnh nào được chọn</p>
                                <p className="text-xs text-ink-soft">Tải lên tệp hoặc dán URL hình ảnh.</p>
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
                                <h3 className="text-lg font-bold text-ink">Tạo đơn vị mới</h3>
                                <p className="text-sm text-ink-soft">Đơn vị sẽ được tạo sau khi sản phẩm được lưu.</p>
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
                                        placeholder="0"
                                        value={unitPriceUnit}
                                        onChange={(event) => setUnitPriceUnit(event.target.value)}
                                    />
                                </label>
                                <label>
                                    <span className="mb-1.5 block text-sm font-semibold text-ink">quy đổi sang đơn vị cơ bản</span>
                                    <input
                                        className="input bg-[#f7f7f6]"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        placeholder="1"
                                        value={unitConvertValueBaseUnit}
                                        onChange={(event) => setUnitConvertValueBaseUnit(event.target.value)}
                                    />
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" className="btn-outline" onClick={() => setUnitModalOpen(false)}>
                                    Hủy
                                </button>
                                <button type="button" className="btn-primary inline-flex items-center gap-1.5" onClick={handleQueueUnit}>
                                    <Save className="h-4 w-4" />
                                    Thêm vào hàng đợi
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {categoryModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
                    <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-bold text-ink">Tạo danh mục mới</h3>
                                <p className="text-sm text-ink-soft">Thêm một danh mục sản phẩm mới.</p>
                            </div>
                            <button
                                type="button"
                                className="rounded-full border border-line p-2 text-ink-soft hover:bg-[#f7f7f6]"
                                onClick={() => setCategoryModalOpen(false)}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3">
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Tên danh mục</span>
                                <input
                                    className="input bg-[#f7f7f6]"
                                    placeholder="ví dụ: Rau tươi"
                                    value={categoryName}
                                    onChange={(event) => setCategoryName(event.target.value)}
                                />
                            </label>

                            <div className="space-y-2 rounded-xl border border-line bg-[#fbfcfb] p-3">
                                <span className="block text-sm font-semibold text-ink">Danh mục cha</span>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${categoryParentMode === "none" ? "border-brand bg-[#eef7eb] text-brand" : "border-line text-ink-soft hover:bg-[#f7f7f6]"}`}
                                        onClick={() => setCategoryParentMode("none")}
                                    >
                                        Không có danh mục cha
                                    </button>
                                    <button
                                        type="button"
                                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${categoryParentMode === "existing" ? "border-brand bg-[#eef7eb] text-brand" : "border-line text-ink-soft hover:bg-[#f7f7f6]"}`}
                                        onClick={() => setCategoryParentMode("existing")}
                                    >
                                        Chọn danh mục có sẵn
                                    </button>
                                    <button
                                        type="button"
                                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${categoryParentMode === "new" ? "border-brand bg-[#eef7eb] text-brand" : "border-line text-ink-soft hover:bg-[#f7f7f6]"}`}
                                        onClick={() => setCategoryParentMode("new")}
                                    >
                                        Tạo danh mục cha
                                    </button>
                                </div>

                                {categoryParentMode === "existing" ? (
                                    <select
                                        className="input bg-white"
                                        value={categoryParentId}
                                        onChange={(event) => setCategoryParentId(event.target.value)}
                                    >
                                        <option value="">Chọn danh mục cha</option>
                                        {categories.map((category) => (
                                            <option key={category.category_id} value={category.category_id}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                ) : null}

                                {categoryParentMode === "new" ? (
                                    <input
                                        className="input bg-white"
                                        placeholder="e.g. Vegetables"
                                        value={categoryParentName}
                                        onChange={(event) => setCategoryParentName(event.target.value)}
                                    />
                                ) : null}
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" className="btn-outline" onClick={() => setCategoryModalOpen(false)}>
                                    Hủy
                                </button>
                                <button type="button" className="btn-primary inline-flex items-center gap-1.5" onClick={handleCreateCategory} disabled={creatingCategory}>
                                    <Save className="h-4 w-4" />
                                    {creatingCategory ? "Đang tạo..." : "Tạo danh mục"}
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
                        {saving ? "Saving..." : "Save Product"}
                    </button>
                </div>
            </div>
        </form>
    );
}
