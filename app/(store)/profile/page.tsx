"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { Camera, Eye, Heart, LogOut, MapPin, Package, Plus, Search, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";

import {
    clearAuthSession,
    createAddress,
    deleteAddress,
    getAddresses,
    getFavorites,
    getOrders,
    getProfile,
    updateAddress,
    updateStoredAuthUser,
    updateUser,
    updateFavorite,
    updateAccountBank,
} from "@/lib/api";
import {
    findProvinceCodeByName,
    findWardCodeByName,
    getVietnamProvinces,
    getVietnamWardsByProvinceCode,
} from "@/lib/vn-locations";
import { useAppToast } from "@/components/ui/toast-provider";
import Pagination from "@/components/ui/pagination";
import type { Address, FavoriteDetail, OrderDetail, User } from "@/lib/types";

export default function ProfilePage() {
    const router = useRouter();
    const { showToast } = useAppToast();
    const avatarInputRef = useRef<HTMLInputElement | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [draft, setDraft] = useState({
        name: "",
        phone: "",
        email: "",
        birthDay: "",
        gender: "Other" as NonNullable<User["gender"]>,
        avatar: "",
    });
    const [orders, setOrders] = useState<OrderDetail[]>([]);
    const [favorites, setFavorites] = useState<FavoriteDetail[]>([]);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [bankDraft, setBankDraft] = useState({ NameBank: "", AccountName: "", NumberBank: "" });
    const [savingBank, setSavingBank] = useState(false);
    const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
    const [activeSection, setActiveSection] = useState<"profile" | "orders" | "favorites" | "addresses">("profile");
    const [ordersPage, setOrdersPage] = useState(1);
    const [ordersLimit] = useState(10);
    const [ordersTotal, setOrdersTotal] = useState(0);
    const [ordersPages, setOrdersPages] = useState(1);
    const [ordersLoading, setOrdersLoading] = useState(false);

    const [addressModalOpen, setAddressModalOpen] = useState(false);
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [savingAddress, setSavingAddress] = useState(false);
    const [settingDefaultAddress, setSettingDefaultAddress] = useState(false);
    const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
    const [provinces, setProvinces] = useState(() => getVietnamProvinces());
    const [wards, setWards] = useState(() => [] as ReturnType<typeof getVietnamWardsByProvinceCode>);
    const [provinceSearch, setProvinceSearch] = useState("");
    const [wardSearch, setWardSearch] = useState("");
    const [showProvinceSuggestions, setShowProvinceSuggestions] = useState(false);
    const [showWardSuggestions, setShowWardSuggestions] = useState(false);
    const [addressForm, setAddressForm] = useState({
        receiverName: "",
        phone: "",
        cityCode: "",
        city: "",
        wardCode: "",
        ward: "",
        district: "",
        addressLine: "",
    });

    const toDateInputValue = (value?: string) => {
        if (!value) return "";
        const parsedDate = new Date(value);
        if (!Number.isNaN(parsedDate.getTime())) {
            return parsedDate.toISOString().slice(0, 10);
        }

        const [day, month, year] = value.split(/[/-]/).map((part) => part.trim());
        if (day && month && year && year.length === 4) {
            return `${year.padStart(4, "0")}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
        }

        return "";
    };

    useEffect(() => {
        const loadProfileData = async () => {
            try {
                const profileRes = await getProfile();
                const profile = profileRes.data;
                setUser(profile);
                setDraft({
                    name: profile.name ?? "",
                    phone: profile.phone ?? "",
                    email: profile.email ?? "",
                    birthDay: toDateInputValue(profile.birthDay),
                    gender: profile.gender ?? "Other",
                    avatar: profile.avatar ?? "",
                });

                setBankDraft({
                    NameBank: (profile as any).NameBank ?? "",
                    AccountName: (profile as any).AccountName ?? "",
                    NumberBank: (profile as any).NumberBank ?? "",
                });

                const userId = profile.user_id;
                const [favoritesRes, addressesRes] = await Promise.allSettled([
                    getFavorites(userId, 1, 4),
                    getAddresses(userId),
                ]);

                if (favoritesRes.status === "fulfilled") {
                    setFavorites(favoritesRes.value.data);
                }

                if (addressesRes.status === "fulfilled") {
                    const loadedAddresses = addressesRes.value.data;
                    setAddresses(loadedAddresses);
                    const defaultAddress = loadedAddresses.find((item) => item.is_default) ?? loadedAddresses[0];
                    setSelectedAddressId(defaultAddress?.address_id ?? null);
                }
            } catch (error) {
                console.error("Failed to load profile data", error);
                clearAuthSession();
                router.replace("/login");
            } finally {
                setLoading(false);
            }
        };

        void loadProfileData();
    }, [router]);

    useEffect(() => {
        const userId = user?.user_id;
        if (!userId || activeSection !== "orders") {
            return;
        }

        const loadOrdersPage = async () => {
            try {
                setOrdersLoading(true);
                const ordersRes = await getOrders(ordersPage, ordersLimit, userId);
                setOrders(ordersRes.data);
                setOrdersTotal(ordersRes.pagination?.total ?? ordersRes.data.length);
                setOrdersPages(ordersRes.pagination?.pages ?? 1);
            } catch (error) {
                console.error("Failed to load orders page", error);
                showToast("Không thể tải đơn hàng.", "error");
                setOrders([]);
                setOrdersTotal(0);
                setOrdersPages(1);
            } finally {
                setOrdersLoading(false);
            }
        };

        void loadOrdersPage();
    }, [activeSection, ordersLimit, ordersPage, showToast, user?.user_id]);

    const recentOrders = useMemo(
        () =>
            orders.map((order) => ({
                id: order.order_id,
                date: new Date(order.create_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric",
                }),
                total: `${order.total_price.toLocaleString("vi-VN")}d`,
                status: order.status[0].toUpperCase() + order.status.slice(1),
                tone:
                    order.status === "cancelled"
                        ? "bg-[#fee2e2] text-[#b91c1c]"
                        : order.status === "delivered" || order.status === "confirmed"
                            ? "bg-[#dcfce7] text-[#15803d]"
                            : order.status === "shipped"
                                ? "bg-[#dbeafe] text-[#1d4ed8]"
                                : "bg-[#fef3c7] text-[#b45309]",
            })),
        [orders]
    );

    const favoriteProducts = useMemo(
        () =>
            favorites.map((favorite) => ({
                id: favorite.favorite_id,
                favoriteId: favorite.favorite_id,
                productId: favorite.product?.product_id ?? "",
                name: favorite.product?.name ?? "Unknown Product",
                image:
                    favorite.product?.url_image ??
                    "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&q=80",
                unit: "Fresh Product",
                priceLabel: `${(favorite.product?.price ?? 0).toLocaleString("vi-VN")}d`,
            })),
        [favorites]
    );

    const handleToggleFavorite = async (favoriteId: string, productId: string) => {
        if (!favoriteId || !productId) return;

        try {
            await updateFavorite(favoriteId, { productId, statusFavourite: 0 });
            setFavorites((current) => current.filter((item) => item.favorite_id !== favoriteId));
            showToast("Đã bỏ yêu thích.", "success");
        } catch (error) {
            console.error("Failed to update favorite:", error);
            showToast("Không thể cập nhật yêu thích.", "error");
        }
    };

    const handleFavoriteCardClick = (productId: string) => {
        if (!productId) return;
        router.push(`/products/${encodeURIComponent(productId)}`);
    };

    const addressRows = useMemo(
        () =>
            addresses.map((address) => ({
                id: address.address_id,
                receiverName: address.receiver_name || user?.name || "Unknown Receiver",
                phone: address.phone || user?.phone || "No phone",
                line: [address.address_line, address.ward, address.district, address.city].filter(Boolean).join(", "),
                isDefault: address.is_default,
            })),
        [addresses, user?.name, user?.phone]
    );

    const selectedAddress = useMemo(
        () => addresses.find((item) => item.address_id === selectedAddressId) ?? null,
        [addresses, selectedAddressId]
    );

    const filteredProvinces = useMemo(() => {
        const keyword = provinceSearch.trim().toLowerCase();
        if (!keyword) return provinces;
        return provinces.filter((item) => item.name.toLowerCase().includes(keyword));
    }, [provinceSearch, provinces]);

    const filteredWards = useMemo(() => {
        const keyword = wardSearch.trim().toLowerCase();
        if (!keyword) return wards;
        return wards.filter((item) => item.name.toLowerCase().includes(keyword) || item.districtName.toLowerCase().includes(keyword));
    }, [wardSearch, wards]);

    const suggestedProvinces = useMemo(() => {
        const keyword = provinceSearch.trim();
        if (!keyword || !showProvinceSuggestions) return [];
        return filteredProvinces.slice(0, 8);
    }, [filteredProvinces, provinceSearch, showProvinceSuggestions]);

    const suggestedWards = useMemo(() => {
        const keyword = wardSearch.trim();
        if (!keyword || !showWardSuggestions) return [];
        return filteredWards.slice(0, 8);
    }, [filteredWards, showWardSuggestions, wardSearch]);

    const confirmedAddressText = useMemo(
        () => [addressForm.addressLine, addressForm.ward, addressForm.district, addressForm.city, "Viet Nam"].filter(Boolean).join(", "),
        [addressForm.addressLine, addressForm.city, addressForm.district, addressForm.ward]
    );

    const mapEmbedUrl = useMemo(
        () => `https://www.google.com/maps?q=${encodeURIComponent(confirmedAddressText)}&output=embed`,
        [confirmedAddressText]
    );

    const avatarUrl =
        avatarPreviewUrl ||
        draft.avatar ||
        user?.avatar ||
        "https://images.unsplash.com/photo-1584999734482-0361aecad844?w=280&q=80";

    useEffect(() => {
        if (!avatarFile) {
            setAvatarPreviewUrl(null);
            return;
        }

        const previewUrl = URL.createObjectURL(avatarFile);
        setAvatarPreviewUrl(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);
    }, [avatarFile]);

    const loadProvinces = async () => {
        if (provinces.length > 0) return;
        setProvinces(getVietnamProvinces());
    };

    const loadWardsByProvince = async (cityCode: string) => {
        setWards(getVietnamWardsByProvinceCode(Number(cityCode)));
    };

    const reloadAddresses = async (userId: string) => {
        const response = await getAddresses(userId);
        const loaded = response.data;
        setAddresses(loaded);
        const defaultAddress = loaded.find((item) => item.is_default) ?? loaded[0] ?? null;
        setSelectedAddressId((prev) => {
            if (prev && loaded.some((item) => item.address_id === prev)) return prev;
            return defaultAddress?.address_id ?? null;
        });
    };

    const openAddressModal = async () => {
        setEditingAddressId(null);
        setAddressForm({
            receiverName: user?.name ?? "",
            phone: user?.phone ?? "",
            cityCode: "",
            city: "",
            wardCode: "",
            ward: "",
            district: "",
            addressLine: "",
        });
        setProvinceSearch("");
        setWardSearch("");
        setShowProvinceSuggestions(false);
        setShowWardSuggestions(false);
        setWards([]);
        setAddressModalOpen(true);
        await loadProvinces();
    };

    const openEditAddressModal = async (addressId: string) => {
        const target = addresses.find((item) => item.address_id === addressId);
        if (!target) {
            showToast("Không tìm thấy địa chỉ để chỉnh sửa.", "error");
            return;
        }

        const provinceCode = findProvinceCodeByName(target.city ?? "");
        const provinceWards = provinceCode ? getVietnamWardsByProvinceCode(provinceCode) : [];
        const wardCode = provinceCode ? findWardCodeByName(provinceCode, target.ward ?? "") : null;

        setEditingAddressId(addressId);
        setWards(provinceWards);
        setProvinceSearch(target.city ?? "");
        setWardSearch(target.ward ?? "");
        setShowProvinceSuggestions(false);
        setShowWardSuggestions(false);
        setAddressForm({
            receiverName: target.receiver_name ?? user?.name ?? "",
            phone: target.phone ?? user?.phone ?? "",
            cityCode: provinceCode ? String(provinceCode) : "",
            city: target.city ?? "",
            wardCode: wardCode ? String(wardCode) : "",
            ward: target.ward ?? "",
            district: target.district ?? "",
            addressLine: target.address_line ?? "",
        });
        setAddressModalOpen(true);
    };

    const onProvinceChange = async (nextCityCode: string) => {
        const selectedProvince = provinces.find((item) => String(item.code) === nextCityCode);
        setAddressForm((prev) => ({
            ...prev,
            cityCode: nextCityCode,
            city: selectedProvince?.name ?? "",
            wardCode: "",
            ward: "",
            district: "",
        }));
        setWardSearch("");
        setShowWardSuggestions(false);
        if (nextCityCode) {
            await loadWardsByProvince(nextCityCode);
        } else {
            setWards([]);
        }
    };

    const onWardChange = (nextWardCode: string) => {
        const selectedWard = wards.find((item) => String(item.code) === nextWardCode);
        setAddressForm((prev) => ({
            ...prev,
            wardCode: nextWardCode,
            ward: selectedWard?.name ?? "",
            district: selectedWard?.districtName ?? "",
        }));
    };

    const openConfirmAddressModal = () => {
        if (!addressForm.city || !addressForm.ward || !addressForm.addressLine.trim()) {
            showToast("Vui lòng chọn tỉnh/thành, phường/xã và nhập số nhà, tên đường.", "error");
            return;
        }
        if (!addressForm.receiverName.trim() || !addressForm.phone.trim()) {
            showToast("Vui lòng nhập người nhận và số điện thoại.", "error");
            return;
        }
        setAddressModalOpen(false);
        setConfirmModalOpen(true);
    };

    const submitNewAddress = async () => {
        if (!user) return;

        try {
            setSavingAddress(true);
            if (editingAddressId) {
                await updateAddress(editingAddressId, {
                    user_id: user.user_id,
                    receiver_name: addressForm.receiverName.trim(),
                    phone: addressForm.phone.trim(),
                    address_line: addressForm.addressLine.trim(),
                    ward: addressForm.ward,
                    district: addressForm.district,
                    city: addressForm.city,
                });
                await reloadAddresses(user.user_id);
                setSelectedAddressId(editingAddressId);
                showToast("Cập nhật địa chỉ thành công.", "success");
            } else {
                const response = await createAddress({
                    user_id: user.user_id,
                    receiver_name: addressForm.receiverName.trim(),
                    phone: addressForm.phone.trim(),
                    address_line: addressForm.addressLine.trim(),
                    ward: addressForm.ward,
                    district: addressForm.district,
                    city: addressForm.city,
                    is_default: addresses.length === 0,
                });

                await reloadAddresses(user.user_id);
                setSelectedAddressId(response.data.address_id);
                showToast("Thêm địa chỉ thành công.", "success");
            }

            setEditingAddressId(null);
            setAddressModalOpen(false);
            setConfirmModalOpen(false);
        } catch (error) {
            console.error("Failed to save address", error);
            showToast("Không thể lưu địa chỉ. Vui lòng thử lại.", "error");
        } finally {
            setSavingAddress(false);
        }
    };

    const onDeleteAddress = async (addressId: string) => {
        if (!user) return;

        const accepted = window.confirm("Bạn có chắc chắn muốn xóa địa chỉ này?");
        if (!accepted) return;

        try {
            await deleteAddress(addressId);
            await reloadAddresses(user.user_id);
            showToast("Xóa địa chỉ thành công.", "success");
        } catch (error) {
            console.error("Failed to delete address", error);
            showToast("Không thể xóa địa chỉ. Vui lòng thử lại.", "error");
        }
    };

    const onConfirmDefaultAddress = async () => {
        if (!user || !selectedAddressId) {
            showToast("Vui lòng chọn địa chỉ trước.", "info");
            return;
        }

        const target = addresses.find((item) => item.address_id === selectedAddressId);
        if (!target) {
            showToast("Không tìm thấy địa chỉ đã chọn.", "error");
            return;
        }

        if (target.is_default) {
            showToast("Địa chỉ này đã là mặc định.", "info");
            return;
        }

        const accepted = window.confirm("Bạn muốn đặt địa chỉ này làm mặc định?");
        if (!accepted) return;

        try {
            setSettingDefaultAddress(true);
            await updateAddress(target.address_id, {
                user_id: user.user_id,
                receiver_name: target.receiver_name,
                phone: target.phone,
                address_line: target.address_line,
                ward: target.ward,
                district: target.district,
                city: target.city,
                is_default: true,
            });
            await reloadAddresses(user.user_id);
            setSelectedAddressId(target.address_id);
            showToast("Đã cập nhật địa chỉ mặc định.", "success");
        } catch (error) {
            console.error("Failed to set default address", error);
            showToast("Không thể đặt địa chỉ mặc định. Vui lòng thử lại.", "error");
        } finally {
            setSettingDefaultAddress(false);
        }
    };

    const onAvatarClick = () => {
        avatarInputRef.current?.click();
    };

    const onAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setAvatarFile(file);
        showToast("Avatar selected locally. Click Save Changes to upload it.", "info");
    };

    const onSaveChanges = async () => {
        if (!user) return;

        try {
            setSaving(true);
            const response = await updateUser({
                user_id: user.user_id,
                name: draft.name,
                phone: draft.phone,
                email: draft.email,
                birthDay: draft.birthDay,
                gender: draft.gender,
                ...(avatarFile ? { file: avatarFile } : { avatar: draft.avatar }),
                role: user.role,
                isActive: true,
            });

            setUser(response.data);
            setAvatarFile(null);
            setDraft((prev) => ({
                ...prev,
                avatar: response.data.avatar ?? prev.avatar,
            }));
            showToast("Profile updated successfully.", "success");
            updateStoredAuthUser({
                id: response.data.user_id,
                name: response.data.name,
                email: response.data.email,
                role: response.data.role,
                avatar: response.data.avatar ?? draft.avatar,
            });
        } catch (error) {
            console.error("Failed to save profile changes", error);
            showToast("Could not save profile changes.", "error");
        } finally {
            setSaving(false);
        }
    };

    const bankOptions = [
        "BIDV",
        "VCB",
        "CTG",
        "MBB",
        "ACB",
        "TPB",
        "TCB",
        "SCB",
        "AGRI",
        "VPB",
        "OCB",
        "SHB",
    ];

    const onUpdateAccountBank = async () => {
        if (!user) return;
        try {
            setSavingBank(true);
            const res = await updateAccountBank(user.user_id, {
                NameBank: bankDraft.NameBank,
                AccountName: bankDraft.AccountName,
                NumberBank: bankDraft.NumberBank,
            });

            if (res?.success) {
                setUser(res.data);
                updateStoredAuthUser({ id: res.data.user_id, name: res.data.name, avatar: res.data.avatar });
                showToast("Account bank updated successfully.", "success");
            } else {
                showToast(res?.message ?? "Could not update account bank.", "error");
            }
        } catch (error) {
            console.error("Failed to update account bank", error);
            showToast("Failed to update account bank.", "error");
        } finally {
            setSavingBank(false);
        }
    };

    return (
        <section className="grid gap-6 lg:grid-cols-[0.3fr_1fr]">
            <aside className="card h-fit rounded-xl p-4">
                <div className="flex items-center gap-3 border-b border-line pb-4">
                    <span
                        className="h-10 w-10 rounded-full bg-cover bg-center"
                        style={{
                            backgroundImage: `url(${avatarUrl})`,
                        }}
                    />
                    <div>
                        <h2 className="text-lg font-bold text-ink">{user?.name ?? "Alex Verdant"}</h2>
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Gold Member</p>
                    </div>
                </div>

                <nav className="mt-4 space-y-1.5 text-sm">
                    <button
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold ${activeSection === "profile" ? "bg-brand text-white" : "text-ink-soft hover:bg-[#f5f7f3]"}`}
                        onClick={() => setActiveSection("profile")}
                    >
                        <UserRound className="h-4 w-4" />
                        Profile Information
                    </button>
                    <button
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold ${activeSection === "orders" ? "bg-brand text-white" : "text-ink-soft hover:bg-[#f5f7f3]"}`}
                        onClick={() => {
                            setActiveSection("orders");
                            setOrdersPage(1);
                        }}
                    >
                        <Package className="h-4 w-4" />
                        My Orders
                    </button>
                    <button
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold ${activeSection === "favorites" ? "bg-brand text-white" : "text-ink-soft hover:bg-[#f5f7f3]"}`}
                        onClick={() => setActiveSection("favorites")}
                    >
                        <Heart className="h-4 w-4" />
                        Favorite Products
                    </button>
                    <button
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold ${activeSection === "addresses" ? "bg-brand text-white" : "text-ink-soft hover:bg-[#f5f7f3]"}`}
                        onClick={() => setActiveSection("addresses")}
                    >
                        <MapPin className="h-4 w-4" />
                        Delivery Addresses
                    </button>
                </nav>

                <button
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-danger"
                    onClick={() => {
                        clearAuthSession();
                        router.push("/login");
                    }}
                >
                    <LogOut className="h-4 w-4" />
                    Logout
                </button>
            </aside>

            <div className="space-y-5">
                {activeSection === "profile" ? (
                    <article className="card rounded-xl p-6">
                        <h1 className="text-3xl font-extrabold text-ink">Profile Information</h1>

                        <div className="mt-4 flex flex-col items-center justify-center">
                            <div className="relative">
                                <div
                                    className="h-24 w-24 rounded-full border-4 border-[#d8d4b8] bg-cover bg-center"
                                    style={{
                                        backgroundImage: `url(${avatarUrl})`,
                                    }}
                                />
                                <button
                                    aria-label="Change profile picture"
                                    className="absolute -bottom-1 -right-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white"
                                    onClick={onAvatarClick}
                                    type="button"
                                >
                                    <Camera className="h-3.5 w-3.5" />
                                </button>
                                <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={onAvatarChange} />
                            </div>
                            <p className="mt-2 text-sm text-ink-soft">Profile Picture</p>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-2">
                            <label className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Full Name</span>
                                <input className="input" value={draft.name} onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))} />
                            </label>
                            <label className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Phone Number</span>
                                <input className="input" value={draft.phone} onChange={(event) => setDraft((prev) => ({ ...prev, phone: event.target.value }))} />
                            </label>
                            <label className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Email Address</span>
                                <input className="input" value={draft.email} onChange={(event) => setDraft((prev) => ({ ...prev, email: event.target.value }))} />
                            </label>
                            <label className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Birth Date</span>
                                <input className="input" type="date" value={draft.birthDay} onChange={(event) => setDraft((prev) => ({ ...prev, birthDay: event.target.value }))} />
                            </label>
                        </div>

                        <div className="mt-4">
                            <p className="text-sm font-semibold text-ink-soft">Gender</p>
                            <div className="mt-2 flex items-center gap-5 text-sm text-ink-soft">
                                <label className="inline-flex items-center gap-2">
                                    <input type="radio" name="gender" checked={draft.gender === "Male"} onChange={() => setDraft((prev) => ({ ...prev, gender: "Male" }))} className="h-4 w-4 accent-brand" />
                                    Male
                                </label>
                                <label className="inline-flex items-center gap-2">
                                    <input type="radio" name="gender" checked={draft.gender === "Female"} onChange={() => setDraft((prev) => ({ ...prev, gender: "Female" }))} className="h-4 w-4 accent-brand" />
                                    Female
                                </label>
                                <label className="inline-flex items-center gap-2">
                                    <input type="radio" name="gender" checked={draft.gender === "Other"} onChange={() => setDraft((prev) => ({ ...prev, gender: "Other" }))} className="h-4 w-4 accent-brand" />
                                    Other
                                </label>
                            </div>
                        </div>

                        <button className="btn-primary mt-5 px-6" type="button" onClick={onSaveChanges} disabled={saving}>
                            {saving ? "Saving..." : "Save Changes"}
                        </button>

                        <div className="mt-8 border-t border-line pt-6">
                            <h2 className="text-xl font-extrabold text-ink">Bank Account</h2>
                            <p className="mt-1 text-sm text-ink-soft">Provide your bank details for payouts or transfers.</p>

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className="space-y-1.5 text-sm">
                                    <span className="font-semibold text-ink-soft">Bank</span>
                                    <select className="input" value={bankDraft.NameBank} onChange={(e) => setBankDraft((prev) => ({ ...prev, NameBank: e.target.value }))}>
                                        <option value="">Select bank</option>
                                        {bankOptions.map((b) => (
                                            <option key={b} value={b}>{b}</option>
                                        ))}
                                    </select>
                                </label>

                                <label className="space-y-1.5 text-sm">
                                    <span className="font-semibold text-ink-soft">Account Name</span>
                                    <input className="input" value={bankDraft.AccountName} onChange={(e) => setBankDraft((prev) => ({ ...prev, AccountName: e.target.value }))} />
                                </label>

                                <label className="space-y-1.5 text-sm sm:col-span-2">
                                    <span className="font-semibold text-ink-soft">Account Number</span>
                                    <input className="input" value={bankDraft.NumberBank} onChange={(e) => setBankDraft((prev) => ({ ...prev, NumberBank: e.target.value }))} />
                                </label>
                            </div>

                            <div className="mt-4">
                                <button type="button" className="btn-primary" onClick={onUpdateAccountBank} disabled={savingBank}>
                                    {savingBank ? "Updating..." : "Update Account Bank"}
                                </button>
                            </div>
                        </div>
                    </article>
                ) : null}

                {activeSection === "orders" ? (
                    <article className="card rounded-xl p-6">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-3xl font-extrabold text-ink">All Orders</h2>
                            <span className="text-sm font-semibold text-brand">{ordersTotal} orders</span>
                        </div>

                        <div className="overflow-hidden rounded-lg border border-line">
                            <div className="grid grid-cols-[1.2fr_1fr_1fr_1fr_56px] bg-white px-3 py-2 text-xs font-bold text-ink-soft">
                                <span>Order ID</span>
                                <span>Date</span>
                                <span>Total</span>
                                <span>Status</span>
                                <span className="text-right">Action</span>
                            </div>
                            {(loading || ordersLoading ? [] : recentOrders).map((order) => (
                                <div key={order.id} className="grid grid-cols-[1.2fr_1fr_1fr_1fr_56px] items-center border-t border-line bg-[#f7f7f7] px-3 py-2.5 text-sm">
                                    <span className="font-semibold text-ink">#{order.id}</span>
                                    <span className="text-ink-soft">{order.date}</span>
                                    <span className="font-bold text-brand">{order.total}</span>
                                    <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-xs font-bold uppercase ${order.tone}`}>
                                        {order.status}
                                    </span>
                                    <button
                                        type="button"
                                        className="ml-auto text-ink-soft hover:text-ink"
                                        aria-label={`View order ${order.id}`}
                                        onClick={() => router.push(`/orders/${encodeURIComponent(order.id)}`)}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                            {!loading && !ordersLoading && recentOrders.length === 0 ? (
                                <div className="border-t border-line px-3 py-5 text-center text-sm text-ink-soft">
                                    No orders yet.
                                </div>
                            ) : null}
                        </div>
                        {!loading && !ordersLoading && ordersTotal > 0 ? (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft">
                                <span>
                                    Showing {(ordersPage - 1) * ordersLimit + 1}-{Math.min(ordersPage * ordersLimit, ordersTotal)} of {ordersTotal} orders
                                </span>
                                <Pagination page={ordersPage} totalPages={ordersPages} onPageChange={setOrdersPage} />
                            </div>
                        ) : null}
                    </article>
                ) : null}

                {activeSection === "favorites" ? (
                    <article className="card rounded-xl p-6">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-3xl font-extrabold text-ink">Favorite Products</h2>
                            <button className="text-sm font-semibold text-brand">Manage All</button>
                        </div>

                        <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {(loading ? [] : favoriteProducts).map((item) => (
                                <article
                                    key={item.id}
                                    role="link"
                                    tabIndex={0}
                                    className="cursor-pointer rounded-lg border border-line bg-white p-2 transition hover:-translate-y-1 hover:shadow-md"
                                    aria-label={`Open product details for ${item.name}`}
                                    onClick={() => handleFavoriteCardClick(item.productId)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            handleFavoriteCardClick(item.productId);
                                        }
                                    }}
                                >
                                    <div
                                        className="relative h-28 w-full overflow-hidden rounded-md bg-cover bg-center"
                                        style={{ backgroundImage: `url(${item.image})` }}
                                    >
                                        <button
                                            type="button"
                                            className="absolute right-1.5 top-1.5 rounded-full bg-[#0d7c35] p-1 text-white transition hover:bg-[#0f7a3a]"
                                            aria-label={`Toggle favorite ${item.name}`}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                void handleToggleFavorite(item.favoriteId, item.productId);
                                            }}
                                        >
                                            <Heart className="h-3 w-3 fill-current" />
                                        </button>
                                    </div>
                                    <h3 className="mt-2 line-clamp-2 min-h-10 text-sm font-semibold text-ink">{item.name}</h3>
                                    <p className="text-xs text-ink-soft">{item.unit}</p>
                                    <div className="mt-2 flex items-center justify-between">
                                        <p className="text-2xl font-extrabold leading-none text-brand">{item.priceLabel}</p>
                                        <button
                                            type="button"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-brand text-white"
                                            aria-label={`Add ${item.name}`}
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </article>
                            ))}
                            {!loading && favoriteProducts.length === 0 ? (
                                <div className="col-span-full rounded-lg border border-line bg-white p-4 text-center text-sm text-ink-soft">
                                    No favorite products yet.
                                </div>
                            ) : null}
                        </div>
                    </article>
                ) : null}

                {activeSection === "addresses" ? (
                    <article className="card rounded-xl p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-3xl font-extrabold text-ink">Delivery Addresses</h2>
                                <p className="mt-1 text-sm text-ink-soft">Choose the address you want to use for your next order.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink-soft hover:bg-[#f8faf8] disabled:cursor-not-allowed disabled:opacity-50"
                                    onClick={() => void onConfirmDefaultAddress()}
                                    disabled={!selectedAddressId || !selectedAddress || selectedAddress.is_default || settingDefaultAddress}
                                >
                                    {settingDefaultAddress ? "Đang cập nhật..." : "Xác nhận mặc định"}
                                </button>
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-2 text-base font-semibold text-brand"
                                    onClick={() => void openAddressModal()}
                                >
                                    <Plus className="h-4 w-4" />
                                    Thêm thông tin nhận hàng
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {addressRows.map((address) => {
                                const selected = selectedAddressId === address.id;

                                return (
                                    <div
                                        key={address.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => setSelectedAddressId(address.id)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter" || event.key === " ") {
                                                setSelectedAddressId(address.id);
                                            }
                                        }}
                                        className={`rounded-xl border p-4 transition ${selected ? "border-[#22c55e] bg-[#f4fff7] shadow-[0_0_0_1px_rgba(34,197,94,0.2)]" : "border-line bg-white hover:border-[#cde9d7]"}`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3">
                                                <span className={`mt-1 inline-flex h-4 w-4 items-center justify-center rounded-full border ${selected ? "border-[#16a34a]" : "border-[#9ca3af]"}`}>
                                                    {selected ? <span className="h-2 w-2 rounded-full bg-[#16a34a]" /> : null}
                                                </span>
                                                <div>
                                                    <p className="text-[26px] font-semibold text-ink">{address.receiverName}, {address.phone}</p>
                                                    <p className="mt-1 text-xl text-ink-soft">{address.line || "No address details"}</p>
                                                    {address.isDefault ? (
                                                        <span className="mt-2 inline-flex rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold uppercase text-brand">
                                                            Default
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    className="rounded-full bg-[#eef2f1] px-3 py-1 text-sm font-semibold text-ink-soft hover:bg-[#e3e8e6]"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        void openEditAddressModal(address.id);
                                                    }}
                                                >
                                                    Sửa
                                                </button>
                                                <button
                                                    type="button"
                                                    className="rounded-full bg-[#eef2f1] px-3 py-1 text-sm font-semibold text-ink-soft hover:bg-[#ffe4e6] hover:text-danger"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        void onDeleteAddress(address.id);
                                                    }}
                                                >
                                                    Xóa
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}

                            {!loading && addressRows.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-line bg-[#f8f9f7] px-4 py-8 text-center text-sm text-ink-soft">
                                    No delivery address yet.
                                </div>
                            ) : null}
                        </div>
                    </article>
                ) : null}
            </div>

            {addressModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
                    <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-[#f5f7fb] shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[#e1e5ee] bg-white px-4 py-3">
                            <h3 className="text-lg font-extrabold text-ink">Địa chỉ nhận hàng</h3>
                            <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e7ecf6] text-[#64748b]"
                                onClick={() => {
                                    setAddressModalOpen(false);
                                    setEditingAddressId(null);
                                }}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-3 p-4">
                            <p className="rounded-lg bg-[#ecf1f9] p-3 text-sm text-ink-soft">
                                Thông tin vị trí giúp hệ thống giao đúng giờ và tính phí chính xác hơn.
                            </p>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <label className="space-y-1.5 text-sm">
                                    <span className="font-semibold text-ink-soft">Người nhận</span>
                                    <input
                                        className="input"
                                        value={addressForm.receiverName}
                                        onChange={(event) => setAddressForm((prev) => ({ ...prev, receiverName: event.target.value }))}
                                        placeholder="Nhap ten nguoi nhan"
                                    />
                                </label>
                                <label className="space-y-1.5 text-sm">
                                    <span className="font-semibold text-ink-soft">Số điện thoại</span>
                                    <input
                                        className="input"
                                        value={addressForm.phone}
                                        onChange={(event) => setAddressForm((prev) => ({ ...prev, phone: event.target.value }))}
                                        placeholder="Nhap so dien thoai"
                                    />
                                </label>
                            </div>

                            <div className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Tỉnh/Thành phố</span>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                    <input
                                        className="input"
                                        style={{ paddingLeft: "2.5rem" }}
                                        value={provinceSearch}
                                        onChange={(event) => {
                                            setProvinceSearch(event.target.value);
                                            setShowProvinceSuggestions(true);
                                        }}
                                        onFocus={() => setShowProvinceSuggestions(true)}
                                        onBlur={() => {
                                            setTimeout(() => setShowProvinceSuggestions(false), 120);
                                        }}
                                        placeholder="Tìm nhanh tỉnh/thành"
                                    />
                                </div>
                                {suggestedProvinces.length > 0 ? (
                                    <div className="max-h-44 overflow-auto rounded-lg border border-line bg-white">
                                        {suggestedProvinces.map((city) => (
                                            <button
                                                key={city.code}
                                                type="button"
                                                className="flex w-full items-center justify-between border-b border-line px-3 py-2 text-left text-sm text-ink last:border-b-0 hover:bg-[#f5f7f3]"
                                                onClick={() => {
                                                    setProvinceSearch(city.name);
                                                    setShowProvinceSuggestions(false);
                                                    void onProvinceChange(String(city.code));
                                                }}
                                            >
                                                <span>{city.name}</span>
                                                <span className="text-xs text-ink-soft">Chọn</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : showProvinceSuggestions && provinceSearch.trim() && filteredProvinces.length === 0 ? (
                                    <p className="text-xs text-ink-soft">Không tìm thấy tỉnh/thành phố phù hợp.</p>
                                ) : null}
                                <select className="input" value={addressForm.cityCode} onChange={(event) => void onProvinceChange(event.target.value)}>
                                    <option value="">Chọn tỉnh/thành phố</option>
                                    {filteredProvinces.map((city) => (
                                        <option key={city.code} value={city.code}>
                                            {city.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Phường/Xã</span>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                    <input
                                        className="input"
                                        style={{ paddingLeft: "2.5rem" }}
                                        value={wardSearch}
                                        onChange={(event) => {
                                            setWardSearch(event.target.value);
                                            setShowWardSuggestions(true);
                                        }}
                                        onFocus={() => setShowWardSuggestions(true)}
                                        onBlur={() => {
                                            setTimeout(() => setShowWardSuggestions(false), 120);
                                        }}
                                        placeholder="Tìm nhanh phường/xã"
                                        disabled={!addressForm.cityCode}
                                    />
                                </div>
                                {suggestedWards.length > 0 ? (
                                    <div className="max-h-44 overflow-auto rounded-lg border border-line bg-white">
                                        {suggestedWards.map((ward) => (
                                            <button
                                                key={ward.code}
                                                type="button"
                                                className="flex w-full items-center justify-between border-b border-line px-3 py-2 text-left text-sm text-ink last:border-b-0 hover:bg-[#f5f7f3]"
                                                onClick={() => {
                                                    setWardSearch(`${ward.name} ${ward.districtName}`);
                                                    setShowWardSuggestions(false);
                                                    onWardChange(String(ward.code));
                                                }}
                                            >
                                                <span>{ward.name}</span>
                                                <span className="text-xs text-ink-soft">{ward.districtName}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : showWardSuggestions && wardSearch.trim() && addressForm.cityCode && filteredWards.length === 0 ? (
                                    <p className="text-xs text-ink-soft">Không tìm thấy phường/xã phù hợp.</p>
                                ) : null}
                                <select
                                    className="input"
                                    value={addressForm.wardCode}
                                    onChange={(event) => onWardChange(event.target.value)}
                                    disabled={!addressForm.cityCode}
                                >
                                    <option value="">Chọn phường/xã</option>
                                    {filteredWards.map((ward) => (
                                        <option key={ward.code} value={ward.code}>
                                            {ward.name} - {ward.districtName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <label className="space-y-1.5 text-sm">
                                <span className="font-semibold text-ink-soft">Số nhà, tên đường</span>
                                <input
                                    className="input"
                                    value={addressForm.addressLine}
                                    onChange={(event) => setAddressForm((prev) => ({ ...prev, addressLine: event.target.value }))}
                                    placeholder="Ví dụ: 123 Nguyen Van Cu"
                                />
                            </label>

                            <button className="btn-primary w-full justify-center" type="button" onClick={openConfirmAddressModal}>
                                Tiếp tục
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {confirmModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
                    <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-line px-4 py-3">
                            <h3 className="text-lg font-extrabold text-ink">Xác nhận địa chỉ nhận hàng</h3>
                            <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e7ecf6] text-[#64748b]"
                                onClick={() => setConfirmModalOpen(false)}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-4 p-4">
                            <div className="rounded-lg border border-line p-3">
                                <p className="text-sm text-ink-soft">Người nhận</p>
                                <p className="text-base font-bold text-ink">
                                    {addressForm.receiverName} - {addressForm.phone}
                                </p>
                                <p className="mt-1 text-sm text-ink-soft">{confirmedAddressText}</p>
                            </div>

                            <div className="overflow-hidden rounded-lg border border-line">
                                <iframe
                                    title="Address map preview"
                                    src={mapEmbedUrl}
                                    className="h-72 w-full"
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink-soft"
                                    onClick={() => {
                                        setConfirmModalOpen(false);
                                        setAddressModalOpen(true);
                                    }}
                                >
                                    Chỉnh sửa
                                </button>
                                <button className="btn-primary px-5" type="button" onClick={submitNewAddress} disabled={savingAddress}>
                                    {savingAddress ? "Đang lưu..." : editingAddressId ? "Xác nhận cập nhật" : "Xác nhận và lưu"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}
