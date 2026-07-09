"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, ImagePlus, Info, MapPin, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";

import { createBranch } from "@/lib/api";
import { useAppToast } from "@/components/ui/toast-provider";
import { getVietnamProvinces, getVietnamWardsByProvinceCode } from "@/lib/vn-locations";

function normalizeImageName(fileName: string) {
    const dotIndex = fileName.lastIndexOf(".");
    const rawName = dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
    const extension = dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : "jpg";

    const compact = rawName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]/g, "")
        .toLowerCase();

    const safeName = compact || "branchimage";
    return `${safeName}.${extension}`;
}

export default function NewBranchPage() {
    const router = useRouter();
    const { showToast } = useAppToast();

    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [provinces] = useState(() => getVietnamProvinces());
    const [wards, setWards] = useState(() => [] as ReturnType<typeof getVietnamWardsByProvinceCode>);
    const [citySearch, setCitySearch] = useState("");
    const [wardSearch, setWardSearch] = useState("");
    const [showCitySuggestions, setShowCitySuggestions] = useState(false);
    const [showWardSuggestions, setShowWardSuggestions] = useState(false);
    const [selectedProvinceCode, setSelectedProvinceCode] = useState<string>("");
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
        isActive: true,
    });

    const filteredProvinces = useMemo(() => {
        const keyword = citySearch.trim().toLowerCase();
        if (!keyword) return provinces;
        return provinces.filter((item) => item.name.toLowerCase().includes(keyword));
    }, [citySearch, provinces]);

    const filteredWards = useMemo(() => {
        const keyword = wardSearch.trim().toLowerCase();
        if (!keyword) return wards;
        return wards.filter((item) => item.name.toLowerCase().includes(keyword) || item.districtName.toLowerCase().includes(keyword));
    }, [wardSearch, wards]);

    const mapQuery = useMemo(
        () => [formData.street, formData.ward, formData.district, formData.city, "Viet Nam"].filter(Boolean).join(", "),
        [formData.city, formData.district, formData.street, formData.ward]
    );

    const mapEmbedUrl = useMemo(
        () => `https://www.google.com/maps?q=${encodeURIComponent(mapQuery || "Viet Nam")}&output=embed`,
        [mapQuery]
    );

    useEffect(() => {
        if (selectedFile) {
            const objectUrl = URL.createObjectURL(selectedFile);
            setPreviewImageUrl(objectUrl);
            return () => URL.revokeObjectURL(objectUrl);
        }

        setPreviewImageUrl("");
    }, [selectedFile]);

    const onSelectCity = (cityCode: string, cityName: string) => {
        setSelectedProvinceCode(cityCode);
        setCitySearch(cityName);
        setShowCitySuggestions(false);
        setWards(getVietnamWardsByProvinceCode(Number(cityCode)));
        setWardSearch("");
        setFormData((prev) => ({ ...prev, city: cityName, ward: "", district: "" }));
    };

    const onSelectWard = (wardName: string, districtName: string) => {
        setWardSearch(`${wardName}${districtName ? ` - ${districtName}` : ""}`);
        setShowWardSuggestions(false);
        setFormData((prev) => ({ ...prev, ward: wardName, district: districtName || prev.district }));
    };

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
            const normalizedImageName = selectedFile ? normalizeImageName(selectedFile.name) : "";
            const response = await createBranch({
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

            showToast("Branch created successfully", "success");
            router.push(`/admin/branches/${response.data.branch_id}`);
        } catch (error) {
            console.error("Failed to create branch", error);
            setErrorMessage("Could not create branch. Please try again.");
            showToast("Could not create branch", "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
                <p className="text-sm font-semibold text-brand">Quản lý chi nhánh</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Chi nhánh &gt; Thêm chi nhánh mới</p>
                <h1 className="mt-1 text-5xl font-extrabold">Tạo chi nhánh mới</h1>
                <p className="mt-1 text-sm text-ink-soft">Đăng ký một cửa hàng vật lý mới trong mạng lưới GreenMart.</p>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <article className="card p-5">
                <h2 className="flex items-center gap-2 text-2xl font-bold">
                    <span className="rounded-full bg-brand-soft p-1 text-brand">
                        <Info className="h-4 w-4" />
                    </span>
                    Thông tin chung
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
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Số Điện thoại</span>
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
                    Thông tin vị trí
                </h2>
                <div className="mt-4 space-y-4">
                    <label className="space-y-1.5">
                        <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">Thành phố</span>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                            <input
                                className="input bg-[#f8f9f7] pl-9"
                                style={{ paddingLeft: "2.4rem" }}
                                value={citySearch}
                                placeholder="ợi ý: Đà Nẵng, Hồ Chí Minh, Hà Nội..."
                                onChange={(event) => {
                                    setCitySearch(event.target.value);
                                    setShowCitySuggestions(true);
                                }}
                                onFocus={() => setShowCitySuggestions(true)}
                                onBlur={() => {
                                    setTimeout(() => setShowCitySuggestions(false), 120);
                                }}
                            />
                        </div>
                        {showCitySuggestions && citySearch.trim() ? (
                            <div className="max-h-40 overflow-y-auto rounded-lg border border-line bg-white">
                                {filteredProvinces.slice(0, 8).map((city) => (
                                    <button
                                        key={city.code}
                                        type="button"
                                        className="block w-full border-b border-line px-3 py-2 text-left text-sm hover:bg-[#f5f7f3] last:border-b-0"
                                        onClick={() => onSelectCity(String(city.code), city.name)}
                                    >
                                        {city.name}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </label>

                    <label className="space-y-1.5">
                        <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">Phường / Xã</span>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                            <input
                                className="input bg-[#f8f9f7] pl-9"
                                style={{ paddingLeft: "2.4rem" }}
                                value={wardSearch}
                                placeholder="Chọn thành phố trước để gợi ý phường/xã"
                                disabled={!selectedProvinceCode}
                                onChange={(event) => {
                                    setWardSearch(event.target.value);
                                    setShowWardSuggestions(true);
                                }}
                                onFocus={() => setShowWardSuggestions(true)}
                                onBlur={() => {
                                    setTimeout(() => setShowWardSuggestions(false), 120);
                                }}
                            />
                        </div>
                        {showWardSuggestions && wardSearch.trim() && selectedProvinceCode ? (
                            <div className="max-h-40 overflow-y-auto rounded-lg border border-line bg-white">
                                {filteredWards.slice(0, 8).map((ward) => (
                                    <button
                                        key={ward.code}
                                        type="button"
                                        className="block w-full border-b border-line px-3 py-2 text-left text-sm hover:bg-[#f5f7f3] last:border-b-0"
                                        onClick={() => onSelectWard(ward.name, ward.districtName)}
                                    >
                                        {ward.name}
                                        <span className="ml-1 text-xs text-ink-soft">({ward.districtName})</span>
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </label>

                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Quận / Huyện</span>
                        <input className="input bg-[#f8f9f7]" value={formData.district} onChange={(event) => setFormData((prev) => ({ ...prev, district: event.target.value }))} />
                    </label>

                    <label>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Đường</span>
                        <input className="input bg-[#f8f9f7]" value={formData.street} onChange={(event) => setFormData((prev) => ({ ...prev, street: event.target.value }))} />
                    </label>

                    <div className="overflow-hidden rounded-xl border border-line bg-[#f8faf8]">
                        <iframe
                            title="Branch location map"
                            src={mapEmbedUrl}
                            className="h-44 w-full"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </div>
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
                        Mặt tiền cửa hàng
                    </h2>
                    <div className="mt-4 space-y-3">
                        <input
                            id="branch-image-file"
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
                                        <label htmlFor="branch-image-file" className="cursor-pointer rounded-md border border-line px-2 py-1 font-semibold text-ink-soft hover:bg-[#f8f9f7]">
                                            Đổi ảnh
                                        </label>
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 font-semibold text-danger hover:bg-[#fff4f7]"
                                            onClick={() => {
                                                setSelectedFile(null);
                                            }}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <label
                                htmlFor="branch-image-file"
                                className="flex h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-[#fbfcfb] text-center"
                            >
                                <span className="rounded-full bg-[#f1f5f3] p-3 text-brand">
                                    <ImagePlus className="h-5 w-5" />
                                </span>
                                <p className="mt-2 text-sm font-semibold text-ink">Tải lên hình ảnh cửa hàng</p>
                                <p className="mt-1 text-xs text-ink-soft">JPG, PNG hoặc WEBP. Kích thước tối đa 5MB.</p>
                            </label>
                        )}

                        <div className="mt-4 rounded-lg bg-[#fff3f7] px-3 py-2 text-sm text-[#b63967]">
                            Tip: A well-lit photo helps customers identify the branch quickly.
                        </div>
                    </div>
                </article>
            </div>

            <div className="flex justify-end gap-2">
                <button type="button" className="btn-outline" onClick={() => router.push("/admin/branches")}>Cancel</button>
                <button type="submit" className="btn-primary inline-flex items-center gap-2" disabled={saving}>
                    <ImagePlus className="h-4 w-4" />
                    {saving ? "Saving..." : "Save & Add Branch"}
                </button>
            </div>
        </form>
    );
}
