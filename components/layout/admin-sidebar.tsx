"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Building2, Brain, CircleHelp, LayoutDashboard, LogOut, Package, ReceiptText, ShoppingCart, Truck, Users } from "lucide-react";

import { clearAuthSession, getAuthUser } from "@/lib/api";
import type { AuthUser } from "@/lib/api";

const adminMenus = [
    { href: "/admin/dashboard", label: "Dashboard tổng quan", icon: LayoutDashboard },
    { href: "/admin/branches", label: "Quản lý branch", icon: Building2 },
    { href: "/admin/users", label: "Quản lý người dùng", icon: Users },
    { href: "/admin/products", label: "Quản lý sản phẩm", icon: Package },
    { href: "/admin/batches", label: "Quản lý lô hàng", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Quản lý đơn hàng", icon: ShoppingCart },
    { href: "/admin/transfers", label: "Quản lý chuyển hàng", icon: Truck },
    // { href: "/admin/reports", label: "Báo cáo doanh thu", icon: ReceiptText },
    { href: "/admin/ai-distribution", label: "AI phân phối & tiêu thụ", icon: Brain },
];

export default function AdminSidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const [authUser, setAuthUser] = useState<AuthUser | null>(null);

    useEffect(() => {
        setAuthUser(getAuthUser());
    }, []);

    const staffMenus = adminMenus.filter((menu) => ["/admin/dashboard", "/admin/batches", "/admin/orders", "/admin/transfers"].includes(menu.href));
    const menus = authUser?.role === "admin" ? adminMenus : staffMenus;

    return (
        <aside className="sticky top-24 hidden h-fit w-72 shrink-0 rounded-2xl border border-[#d2e5d6] bg-linear-to-b from-[#f6fcf7] via-[#edf8ef] to-[#e4f3e7] p-4 shadow-[0_16px_36px_-24px_rgba(10,58,30,0.32)] lg:block">
            <div className="rounded-xl border border-[#3ca566]/25 bg-linear-to-r from-[#2f9f59] to-[#3aad65] px-3 py-3 text-white shadow-[0_10px_20px_-14px_rgba(8,46,23,0.52)]">
                <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/35 bg-white/20 p-1 shadow-[0_8px_18px_-14px_rgba(0,0,0,0.5)]">
                        <Image
                            src="/green_leaves_logo.jpg"
                            alt="GreenMart logo"
                            width={28}
                            height={28}
                            className="h-7 w-7 rounded-full object-cover"
                        />
                    </span>
                    <div>
                        <p className="text-3xl font-extrabold tracking-tight text-white">GreenMart</p>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-100/90">GreenMart Portal</p>
                    </div>
                </div>
            </div>

            <ul className="mt-4 space-y-1.5 text-sm text-[#3d5a49]">
                {menus.map((menu) => {
                    const isActive = pathname === menu.href || pathname.startsWith(`${menu.href}/`);

                    return (
                        <li key={menu.href}>
                            <Link
                                href={menu.href}
                                className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 transition ${isActive ? "bg-linear-to-r from-[#2a9b56] to-[#28914f] font-bold text-white [text-shadow:0_1px_0_rgba(10,52,26,0.28)] shadow-[0_8px_20px_-14px_rgba(11,66,34,0.62)]" : "hover:bg-white/78 hover:text-[#1c7f43]"}`}
                            >
                                <span className={`inline-flex h-7 w-7 items-center justify-center rounded-md border ${isActive ? "border-white/70 bg-white/32 text-[#f8fffa]" : "border-[#cfe1d3] bg-white/85 text-[#4f6a59] group-hover:border-[#2a9b56]/35 group-hover:text-[#228948]"}`}>
                                    <menu.icon className="h-4 w-4" />
                                </span>
                                <p className={isActive ? "font-bold text-white" : "text-inherit"}>{menu.label}</p>
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <div className="mt-5 border-t border-[#cfe1d2] pt-4 text-sm text-[#4f6a59]">
                <p className="flex items-center gap-2 rounded-lg px-2.5 py-2.5 hover:bg-white/65 hover:text-[#0f7a38]">
                    <CircleHelp className="h-4 w-4" />
                    Support
                </p>
                <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 text-left hover:bg-[#d7efdc] hover:text-[#0e6f33]"
                    onClick={() => {
                        clearAuthSession();
                        router.push("/login");
                    }}
                >
                    <LogOut className="h-4 w-4" />
                    Logout
                </button>
            </div>
        </aside>
    );
}
