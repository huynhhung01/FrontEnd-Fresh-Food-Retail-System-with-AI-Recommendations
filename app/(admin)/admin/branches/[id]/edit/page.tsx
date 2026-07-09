"use client";

import { useEffect, useState } from "react";
import { Clock3, ImagePlus, Info, MapPin, Save } from "lucide-react";
import { X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { getBranch, updateBranch } from "@/lib/api";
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

    return `${compact || "branchimage"}.${extension}`;
}
export default function EditBranchPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const router = useRouter();
    const { showToast } = useAppToast();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewImageUrl, setPreviewImageUrl] = useState("");
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: "",
        street: "",
        ward: "",
        district: "",
        city: "",
        openTime: "08:00",
        closeTime: "21:00",
        urlImage: "",
        isActive: true,
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);
                const response = await getBranch(id);
                const branch = response.data;

                setFormData({
                    name: branch.name,
                    phone: branch.phone,
                    email: branch.email ?? "",
                    street: branch.street,
                    ward: branch.ward,
                    district: branch.district,
                    city: branch.city,
                    openTime: branch.openTime,
                    closeTime: branch.closeTime,
                    urlImage: branch.urlImage,
                    isActive: branch.isActive,
                });
                setSelectedFile(null);
            } catch (error) {
                console.error("Failed to load branch", error);
                setErrorMessage("Could not load branch data.");
                showToast("Could not load branch", "error");
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            loadData();
        }
    }, [id, showToast]);

    useEffect(() => {
        if (!selectedFile) {
            setPreviewImageUrl(formData.urlImage.trim());
            return;
        }

        const objectUrl = URL.createObjectURL(selectedFile);
        setPreviewImageUrl(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [selectedFile, formData.urlImage]);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!formData.name || !formData.phone || !formData.street || !formData.district || !formData.city) {
            setErrorMessage("Please fill in required branch fields.");
            showToast("Please fill in required fields", "error");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);
            const normalizedImageName = selectedFile ? normalizeImageName(selectedFile.name) : formData.urlImage.trim();
            await updateBranch(id, {
                name: formData.name,
                phone: formData.phone,
                email: formData.email,
                street: formData.street,
                ward: formData.ward,
                district: formData.district,
                city: formData.city,
                openTime: formData.openTime,
                closeTime: formData.closeTime,
                urlImage: normalizedImageName,
                file: selectedFile ?? undefined,
                isActive: formData.isActive,
            });

            showToast("Branch updated successfully", "success");
            router.push(`/admin/branches/${id}`);
        } catch (error) {
            console.error("Failed to update branch", error);
            setErrorMessage("Could not update branch. Please try again.");
            showToast("Could not update branch", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="py-8 text-center text-ink-soft">Loading branch form...</div>;
    }

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
                <p className="text-sm font-semibold text-brand">Quản lý chi nhánh</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Chi nhánh &gt; Chỉnh sửa chi nhánh</p>
                <h1 className="mt-1 text-5xl font-extrabold text-ink">Chỉnh sửa chi nhánh {id}</h1>
                <p className="mt-1 text-sm text-ink-soft">Cập nhật thông tin chi nhánh và chi tiết hoạt động.</p>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <article className="card p-5">
                <h2 className="flex items-center gap-2 text-2xl font-bold">
                    <span className="rounded-full bg-brand-soft p-1 text-brand">
                        <Info className="h-4 w-4" />
                    </span>
                    Thông tin cơ bản
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Tên chi nhánh</span>
                        <input className="input bg-[#f8f9f7]" value={formData.name} onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))} />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Trạng thái</span>
                        <select className="input bg-[#f8f9f7]" value={formData.isActive ? "active" : "inactive"} onChange={(event) => setFormData((prev) => ({ ...prev, isActive: event.target.value === "active" }))}>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </label>
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Số điện thoại</span>
                        <input className="input bg-[#f8f9f7]" value={formData.phone} onChange={(event) => setFormData((prev) => ({ ...prev, phone: event.target.value }))} />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Email</span>
                        <input className="input bg-[#f8f9f7]" type="email" value={formData.email} onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))} />
                    </label>
                </div>
            </article>

            <article className="card p-5">
                <h2 className="flex items-center gap-2 text-2xl font-bold">
                    <span className="rounded-full bg-brand-soft p-1 text-brand">
                        <MapPin className="h-4 w-4" />
                    </span>
                    Địa chỉ chi nhánh
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <label className="md:col-span-2">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Địa chỉ đường</span>
                        <input className="input bg-[#f8f9f7]" value={formData.street} onChange={(event) => setFormData((prev) => ({ ...prev, street: event.target.value }))} />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Phường</span>
                        <input className="input bg-[#f8f9f7]" value={formData.ward} onChange={(event) => setFormData((prev) => ({ ...prev, ward: event.target.value }))} />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Quận</span>
                        <input className="input bg-[#f8f9f7]" value={formData.district} onChange={(event) => setFormData((prev) => ({ ...prev, district: event.target.value }))} />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Thành phố</span>
                        <input className="input bg-[#f8f9f7]" value={formData.city} onChange={(event) => setFormData((prev) => ({ ...prev, city: event.target.value }))} />
                    </label>
                </div>
            </article>

            <div className="grid gap-4 lg:grid-cols-[0.5fr_1fr]">
                <article className="card p-5">
                    <h2 className="flex items-center gap-2 text-2xl font-bold">
                        <span className="rounded-full bg-brand-soft p-1 text-brand">
                            <Clock3 className="h-4 w-4" />
                        </span>
                        Giờ mở cửa
                    </h2>
                    <div className="mt-4 space-y-4">
                        <label>
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Giờ mở cửa</span>
                            <input className="input bg-[#f8f9f7]" value={formData.openTime} onChange={(event) => setFormData((prev) => ({ ...prev, openTime: event.target.value }))} />
                        </label>
                        <label>
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Giờ đóng cửa</span>
                            <input className="input bg-[#f8f9f7]" value={formData.closeTime} onChange={(event) => setFormData((prev) => ({ ...prev, closeTime: event.target.value }))} />
                        </label>
                    </div>
                </article>

                <article className="card p-5">
                    <h2 className="flex items-center gap-2 text-2xl font-bold">
                        <span className="rounded-full bg-brand-soft p-1 text-brand">
                            <ImagePlus className="h-4 w-4" />
                        </span>
                        Store Front
                    </h2>
                    <div className="mt-4 space-y-3">
                        <input
                            id="edit-branch-image-file"
                            className="hidden"
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                                const file = event.target.files?.[0] ?? null;
                                setSelectedFile(file);
                            }}
                        />

                        {previewImageUrl ? (
                            <div className="overflow-hidden rounded-xl border border-line">
                                <div
                                    className="h-52 w-full bg-cover bg-center"
                                    style={{ backgroundImage: `url(${previewImageUrl})` }}
                                />
                                <div className="flex items-center justify-between bg-white px-3 py-2 text-xs">
                                    <span className="text-ink-soft">Xem trước hình ảnh</span>
                                    <div className="flex gap-2">
                                        <label htmlFor="edit-branch-image-file" className="cursor-pointer rounded-md border border-line px-2 py-1 font-semibold text-ink-soft hover:bg-[#f8f9f7]">
                                            Đổi ảnh
                                        </label>
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 font-semibold text-danger hover:bg-[#fff4f7]"
                                            onClick={() => {
                                                setSelectedFile(null);
                                                setFormData((prev) => ({ ...prev, urlImage: "" }));
                                            }}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <label htmlFor="edit-branch-image-file" className="flex h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-[#fbfcfb] text-center">
                                <span className="rounded-full bg-[#f1f5f3] p-3 text-brand">
                                    <ImagePlus className="h-5 w-5" />
                                </span>
                                <p className="mt-2 text-sm font-semibold text-ink">Tải lên hình ảnh cửa hàng</p>
                                <p className="mt-1 text-xs text-ink-soft">JPG, PNG hoặc WEBP. Kích thước tối đa 5MB.</p>
                            </label>
                        )}

                        <div className="rounded-lg bg-[#fff3f7] px-3 py-2 text-sm text-[#b63967]">
                            Tip: A well-lit photo helps customers identify the branch quickly.
                        </div>
                    </div>
                </article>
            </div>

            <div className="flex justify-end gap-2">
                <Link href={`/admin/branches/${id}`} className="btn-outline">Cancel</Link>
                <button type="submit" className="btn-primary inline-flex items-center gap-2" disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </form>
    );
}
