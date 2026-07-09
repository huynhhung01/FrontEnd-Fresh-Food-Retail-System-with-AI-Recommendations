"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, CircleHelp, Mail, MapPin, Phone, Search, Shield, ShoppingCart, UserRound, X } from "lucide-react";
import { getAuthUser, getProducts, getUser } from "@/lib/api";
import type { AuthUser } from "@/lib/api";
import type { Product, User } from "@/lib/types";

type AppHeaderProps = {
    variant?: "store" | "admin";
};

const storeLinks = [
    { href: "/", label: "Trang chủ" },
    { href: "/products", label: "Sản phẩm" },
    { href: "/profile", label: "Tài khoản" },
];

const adminLinks = [
    { href: "/admin/dashboard", label: "Dashboard" },
    { href: "/admin/branches", label: "Chi nhánh" },
    { href: "/admin/users", label: "Người dùng" },
    { href: "/admin/products", label: "Sản phẩm" },
    { href: "/admin/batches", label: "Lô hàng" },
    { href: "/admin/orders", label: "Đơn hàng" },
    { href: "/admin/transfers", label: "Chuyển kho" },
    { href: "/admin/ai-distribution", label: "AI phân phối" },
];

export default function AppHeader({ variant = "store" }: AppHeaderProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [suggestions, setSuggestions] = useState<Product[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [profileData, setProfileData] = useState<User | null>(null);
    const [authUser, setAuthUser] = useState<AuthUser | null>(null);
    const blurTimeoutRef = useRef<number | null>(null);
    const staffAdminLinks = adminLinks.filter((link) => ["/admin/dashboard", "/admin/batches", "/admin/orders", "/admin/transfers"].includes(link.href));
    const links = variant === "admin" ? (authUser?.role === "admin" ? adminLinks : staffAdminLinks) : storeLinks;

    useEffect(() => {
        setAuthUser(getAuthUser());
    }, []);

    useEffect(() => {
        if (variant === "admin") {
            return;
        }

        const query = searchTerm.trim();
        if (!query) {
            setSuggestions([]);
            return;
        }

        setLoadingSuggestions(true);
        const handle = window.setTimeout(async () => {
            try {
                const response = await getProducts(1, 5, undefined, query);
                setSuggestions(response.data);
            } catch (error) {
                console.error("Failed to load search suggestions:", error);
                setSuggestions([]);
            } finally {
                setLoadingSuggestions(false);
            }
        }, 500);

        return () => {
            window.clearTimeout(handle);
            setLoadingSuggestions(false);
        };
    }, [searchTerm, variant]);

    useEffect(() => {
        if (variant !== "admin" || !authUser || !pathname) return;
        const allowedPaths = authUser.role === "admin" ? adminLinks.map((link) => link.href) : staffAdminLinks.map((link) => link.href);
        const isAuthorized = allowedPaths.some((allowedHref) => pathname === allowedHref || pathname.startsWith(`${allowedHref}/`));
        if (!isAuthorized) {
            window.setTimeout(() => {
                router.push("/admin/dashboard");
            }, 0);
        }
    }, [authUser, pathname, router, variant, staffAdminLinks]);

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmed = searchTerm.trim();
        if (trimmed) {
            router.push(`/products?search=${encodeURIComponent(trimmed)}`);
        } else {
            router.push("/products");
        }
        setShowSuggestions(false);
    };

    const handleSuggestionClick = (productId: string) => {
        if (blurTimeoutRef.current) {
            window.clearTimeout(blurTimeoutRef.current);
        }
        setShowSuggestions(false);
        router.push(`/products/${productId}`);
    };

    const handleInputFocus = () => {
        setShowSuggestions(true);
    };

    const handleInputBlur = () => {
        blurTimeoutRef.current = window.setTimeout(() => setShowSuggestions(false), 150);
    };

    const formatRoleLabel = (role?: string) => {
        if (role === "admin") return "Admin";
        if (role === "manager") return "Manager";
        return "Staff";
    };

    const formatGenderLabel = (gender?: string) => {
        if (!gender) return "Chưa cập nhật";
        const normalized = gender.toLowerCase();
        if (normalized === "male") return "Nam";
        if (normalized === "female") return "Nữ";
        return "Khác";
    };

    const formatDateValue = (date?: string) => {
        if (!date) return "Chưa cập nhật";
        const parsedDate = new Date(date);
        if (Number.isNaN(parsedDate.getTime())) return "Chưa cập nhật";
        return parsedDate.toLocaleDateString("vi-VN");
    };

    const fetchProfile = async () => {
        if (!authUser?.id) return;
        setProfileLoading(true);
        setProfileError(null);
        try {
            const response = await getUser(authUser.id);
            setProfileData(response.data ?? null);
        } catch (error) {
            console.error("Failed to load profile:", error);
            setProfileError("Không thể tải thông tin hồ sơ. Vui lòng thử lại.");
        } finally {
            setProfileLoading(false);
        }
    };

    const openProfilePopup = async () => {
        setIsProfileOpen(true);
        await fetchProfile();
    };

    const closeProfilePopup = () => {
        setIsProfileOpen(false);
    };

    return (
        <header className={variant === "admin" ? "sticky top-0 z-50 border-b border-[#58b97d] bg-linear-to-r from-[#3eae67] via-[#4bbb73] to-[#3eae67] text-white" : "sticky top-0 z-40 border-b border-[#2f9e59] bg-linear-to-r from-[#2ea45a] via-[#39ae63] to-[#2ea45a] text-white shadow-[0_8px_20px_-16px_rgba(5,48,22,0.55)]"}>
            <div className={variant === "admin" ? "container-app flex h-18 items-center justify-between gap-4" : "container-app flex h-17 items-center justify-between gap-4"}>
                <div className="flex items-center gap-3 lg:gap-4">
                    <Link
                        href={variant === "admin" ? "/admin/branches" : "/"}
                        className={variant === "admin" ? "inline-flex items-center gap-2.5 text-white transition hover:opacity-95" : "inline-flex items-center gap-2.5 text-white transition hover:opacity-95"}
                    >
                        {variant === "admin" || variant === "store" ? (
                            <span className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/35 bg-white/20 p-1 shadow-[0_8px_18px_-14px_rgba(0,0,0,0.5)]">
                                <Image
                                    src="/green_leaves_logo.jpg"
                                    alt="GreenMart logo"
                                    width={28}
                                    height={28}
                                    className="h-7 w-7 rounded-full object-cover"
                                    priority
                                />
                            </span>
                        ) : null}
                        <span className={variant === "admin" ? "text-[2rem] font-extrabold leading-none tracking-tight text-white" : "text-[2rem] font-extrabold leading-none tracking-tight text-white"}>GreenMart</span>
                    </Link>

                    {variant === "store" ? (
                        <p className="hidden text-xs font-semibold uppercase tracking-wide text-white/90 lg:block">Đồng hành cùng sức khỏe xanh</p>
                    ) : (
                        <p className="hidden text-xs font-semibold uppercase tracking-wide text-emerald-50/95 lg:block">GreenMart Portal</p>
                    )}
                </div>

                {variant === "admin" ? (
                    <div className="hidden w-full max-w-md items-center rounded-full border border-[#e7efea] bg-[#f5f8f6] px-4 py-2.5 text-sm text-[#4f6558] shadow-[0_8px_18px_-14px_rgba(6,28,13,0.45)] lg:flex">
                        <Search className="mr-2 h-4 w-4 text-[#6d8375]" />
                        <span className="truncate">Search accounts, branch, order...</span>
                    </div>
                ) : (
                    <div className="relative hidden w-full max-w-xl text-sm text-ink md:flex">
                        <form
                            className="flex w-full items-center gap-2 rounded-full border border-white/40 bg-white/92 px-4 py-2 shadow-[0_8px_18px_-14px_rgba(0,0,0,0.45)]"
                            onSubmit={handleSearchSubmit}
                        >
                            <Search className="mr-2 h-4 w-4 text-[#6d8375]" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                                onFocus={handleInputFocus}
                                onBlur={handleInputBlur}
                                placeholder="Tìm kiếm thực phẩm ..."
                                className="w-full bg-transparent text-sm text-[#244132] placeholder:text-[#6d8375] outline-none"
                            />
                        </form>

                        {showSuggestions && searchTerm.trim().length > 0 && (
                            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
                                {loadingSuggestions ? (
                                    <div className="px-4 py-3 text-sm text-ink-soft">Đang tìm...</div>
                                ) : suggestions.length > 0 ? (
                                    suggestions.map((product) => (
                                        <button
                                            key={product.product_id}
                                            type="button"
                                            onMouseDown={() => handleSuggestionClick(product.product_id)}
                                            className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left text-sm transition hover:bg-brand/5"
                                        >
                                            <img
                                                src={product.url_image ?? "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=80&q=80"}
                                                alt={product.name}
                                                className="h-10 w-10 rounded-xl object-cover"
                                            />
                                            <span className="text-sm font-medium text-ink">{product.name}</span>
                                        </button>
                                    ))
                                ) : (
                                    <div className="px-4 py-3 text-sm text-ink-soft">Không có kết quả.</div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {variant !== "admin" ? (
                    <nav className="hidden items-center justify-center gap-1.5 lg:flex">
                        {links.map((link) => {
                            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition ${isActive
                                        ? "border border-white/55 bg-white/24 text-white"
                                        : "text-white/90 hover:bg-white/16 hover:text-white"
                                        }`}
                                >
                                    {link.label}
                                </Link>
                            );
                        })}
                    </nav>
                ) : null}

                {variant === "admin" ? (
                    <div className="flex items-center gap-2 lg:gap-3">
                        <button className="rounded-full border border-transparent p-2 text-white/85 transition hover:border-white/30 hover:bg-white/20 hover:text-white">
                            <Bell className="h-4 w-4" />
                        </button>
                        <button className="rounded-full border border-transparent p-2 text-white/85 transition hover:border-white/30 hover:bg-white/20 hover:text-white">
                            <CircleHelp className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={openProfilePopup}
                            className="hidden items-center gap-3 rounded-full border border-[#d9ebe0] bg-[#f1f7f3] px-3 py-1.5 text-sm text-[#244132] shadow-[0_12px_24px_-18px_rgba(3,28,12,0.58)] transition hover:border-[#c9dfd1] hover:bg-[#f7fbf8] lg:flex"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#8bc3a3] bg-[#d3f0dc] text-[#1b6d3d]">
                                {authUser ? (authUser.name || authUser.email)
                                    .split(" ")
                                    .map((part) => part[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase() : <UserRound className="h-4 w-4" />}
                            </div>
                            <div className="min-w-0 space-y-0.5 pr-1 text-left">
                                <p className="truncate text-sm font-semibold text-[#1d3528]">{authUser?.name || authUser?.email || "Admin"}</p>
                                <p className="truncate text-xs font-medium text-[#3e6b52]">
                                    {authUser?.role === "admin"
                                        ? "Admin"
                                        : authUser?.branchName
                                            ? `${authUser?.role === "manager" ? "Manager" : "Staff"} · ${authUser.branchName}`
                                            : authUser?.role === "manager"
                                                ? "Manager"
                                                : "Staff"}
                                </p>
                            </div>
                        </button>
                    </div>
                ) : (
                    <Link
                        href="/cart"
                        className="inline-flex items-center gap-2 rounded-full border border-white/55 bg-white/10 px-3 py-1.5 text-sm font-bold text-white transition hover:bg-white/24"
                    >
                        <ShoppingCart className="h-4 w-4" />
                        Giỏ hàng
                    </Link>
                )}
            </div>

            {isProfileOpen && (
                <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
                    <button
                        type="button"
                        aria-label="Đóng popup hồ sơ"
                        onClick={closeProfilePopup}
                        className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
                    />

                    <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-line bg-white shadow-2xl">
                        <div className="relative overflow-hidden border-b border-line bg-linear-to-r from-brand/15 via-[#f4f8f3] to-[#fefaf0] px-6 pb-5 pt-6">
                            <button
                                type="button"
                                onClick={closeProfilePopup}
                                className="absolute right-4 top-4 rounded-full p-2 text-ink-soft transition hover:bg-white/80 hover:text-ink"
                            >
                                <X className="h-4 w-4" />
                            </button>
                            <div className="flex items-center gap-4">
                                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-brand/25 bg-brand-soft text-lg font-bold text-brand">
                                    {profileData?.avatar ? (
                                        <img src={profileData.avatar} alt={profileData.name} className="h-full w-full object-cover" />
                                    ) : (
                                        (profileData?.name || authUser?.name || authUser?.email || "AD")
                                            .split(" ")
                                            .map((part) => part[0])
                                            .join("")
                                            .slice(0, 2)
                                            .toUpperCase()
                                    )}
                                </div>
                                <div>
                                    <p className="text-lg font-extrabold text-ink">{profileData?.name || authUser?.name || "Thông tin người dùng"}</p>
                                    <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        <Shield className="h-3.5 w-3.5" />
                                        {formatRoleLabel(profileData?.role || authUser?.role)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="max-h-[70vh] overflow-y-auto p-6">
                            <div className="mb-4 flex justify-end">
                                <button
                                    type="button"
                                    onClick={fetchProfile}
                                    disabled={profileLoading}
                                    className="rounded-full border border-brand/25 bg-brand/10 px-4 py-1.5 text-sm font-semibold text-brand transition hover:bg-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {profileLoading ? "Đang làm mới..." : "Làm mới hồ sơ"}
                                </button>
                            </div>
                            {profileLoading ? (
                                <div className="space-y-3">
                                    <div className="h-4 w-1/3 animate-pulse rounded bg-[#edf2eb]" />
                                    <div className="h-14 animate-pulse rounded-2xl bg-[#edf2eb]" />
                                    <div className="h-14 animate-pulse rounded-2xl bg-[#edf2eb]" />
                                    <div className="h-14 animate-pulse rounded-2xl bg-[#edf2eb]" />
                                </div>
                            ) : profileError ? (
                                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{profileError}</div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4">
                                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Họ và tên</p>
                                        <p className="font-semibold text-ink">{profileData?.name || "Chưa cập nhật"}</p>
                                    </div>
                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4">
                                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Vai trò</p>
                                        <p className="font-semibold text-ink">{formatRoleLabel(profileData?.role)}</p>
                                    </div>

                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4">
                                        <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            <Mail className="h-3.5 w-3.5" /> Email
                                        </p>
                                        <p className="break-all font-semibold text-ink">{profileData?.email || "Chưa cập nhật"}</p>
                                    </div>
                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4">
                                        <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            <Phone className="h-3.5 w-3.5" /> Số điện thoại
                                        </p>
                                        <p className="font-semibold text-ink">{profileData?.phone || "Chưa cập nhật"}</p>
                                    </div>

                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4 md:col-span-2">
                                        <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            <MapPin className="h-3.5 w-3.5" /> Địa chỉ
                                        </p>
                                        <p className="font-semibold text-ink">{profileData?.address || "Chưa cập nhật"}</p>
                                    </div>

                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4">
                                        <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            <CalendarDays className="h-3.5 w-3.5" /> Ngày sinh
                                        </p>
                                        <p className="font-semibold text-ink">{formatDateValue(profileData?.birthDay)}</p>
                                    </div>
                                    <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4">
                                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Giới tính</p>
                                        <p className="font-semibold text-ink">{formatGenderLabel(profileData?.gender)}</p>
                                    </div>

                                    {profileData?.role !== "admin" && (
                                        <div className="rounded-2xl border border-line bg-[#fbfcfb] p-4 md:col-span-2">
                                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Chi nhánh</p>
                                            <p className="font-semibold text-ink">{profileData?.branch?.name || "Chưa cập nhật"}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
