"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";

import { registerCustomer, requestVerifyOtp } from "@/lib/api";

export default function RegisterPage() {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: "",
        password: "",
        confirmPassword: "",
        birthDay: "",
        gender: "Male" as "Male" | "Female" | "Other",
    });

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!formData.name || !formData.phone || !formData.email || !formData.password || !formData.confirmPassword) {
            setErrorMessage("Please complete all required fields.");
            return;
        }

        if (formData.password.length < 8) {
            setErrorMessage("Password must be at least 8 characters.");
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setErrorMessage("Password confirmation does not match.");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);

            await registerCustomer({
                fullName: formData.name,
                email: formData.email,
                passWord: formData.password,
                phoneNumber: formData.phone,
                address: "",
                birthDay: formData.birthDay || undefined,
                gender: formData.gender.toLowerCase(),
            });

            await requestVerifyOtp(formData.email);

            router.push(`/verify-otp?mode=register&email=${encodeURIComponent(formData.email)}`);
        } catch (error) {
            console.error("Failed to create customer account", error);
            setErrorMessage("Could not create account. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="w-full max-w-5xl overflow-hidden rounded-3xl border border-[#d3e5d5] bg-white shadow-[0_30px_80px_-36px_rgba(15,49,26,0.55)]">
            <div className="grid md:grid-cols-[1fr_1.08fr]">
                <article className="relative hidden overflow-hidden bg-linear-to-br from-[#0c5f2b] via-[#0e7a35] to-[#1d9a4e] p-10 text-white md:flex md:flex-col">
                    <div className="absolute -left-10 top-8 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
                    <div className="absolute bottom-6 right-6 h-52 w-52 rounded-full bg-[#ffd08b]/25 blur-2xl" />

                    <div className="relative z-10 inline-flex items-center gap-3 self-start rounded-2xl border border-white/20 bg-white/10 px-3 py-2 backdrop-blur-sm">
                        <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={42} height={42} className="h-10 w-10 rounded-lg object-cover" priority />
                        <div>
                            <p className="text-2xl font-extrabold">GreenMart</p>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/80">Join the ecosystem</p>
                        </div>
                    </div>

                    <div className="relative z-10 mt-auto space-y-3 rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-sm">
                        <h2 className="text-3xl font-black leading-tight">Tạo tài khoản để bắt đầu mua sắm xanh cùng GreenMart.</h2>
                        <p className="text-sm leading-relaxed text-white/85">Đăng ký nhanh để nhận ưu đãi thành viên, theo dõi đơn hàng và quản lý thông tin giao hàng dễ dàng.</p>
                    </div>
                </article>

                <article className="px-6 py-8 sm:px-10 sm:py-10">
                    <div className="mb-6 text-center md:hidden">
                        <div className="mx-auto inline-flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-2">
                            <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={34} height={34} className="h-8 w-8 rounded-lg object-cover" priority />
                            <span className="text-xl font-extrabold text-brand">GreenMart</span>
                        </div>
                    </div>

                    <h1 className="text-3xl font-black tracking-tight text-ink">Create Account</h1>
                    <p className="mt-1 text-sm text-ink-soft">Điền thông tin để tạo tài khoản GreenMart.</p>

                    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                        <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-[#355241]">Tên tài khoản</span>
                            <input
                                className="input bg-[#f7fcf7]"
                                placeholder="Nguyen Van A"
                                value={formData.name}
                                onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                            />
                        </label>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#355241]">Số điện thoại</span>
                                <input
                                    className="input bg-[#f7fcf7]"
                                    placeholder="090xxxxxxx"
                                    value={formData.phone}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, phone: event.target.value }))}
                                />
                            </label>

                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#355241]">Địa chỉ Email</span>
                                <input
                                    type="email"
                                    className="input bg-[#f7fcf7]"
                                    placeholder="hello@example.com"
                                    value={formData.email}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
                                />
                            </label>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#355241]">Mật khẩu</span>
                                <input
                                    type="password"
                                    className="input bg-[#f7fcf7]"
                                    placeholder="Ít nhất 8 ký tự"
                                    value={formData.password}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
                                />
                            </label>

                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#355241]">Xác nhận mật khẩu</span>
                                <input
                                    type="password"
                                    className="input bg-[#f7fcf7]"
                                    placeholder="Nhập lại mật khẩu"
                                    value={formData.confirmPassword}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, confirmPassword: event.target.value }))}
                                />
                            </label>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-[#355241]">Ngày sinh</span>
                                <div className="relative">
                                    <input
                                        type="date"
                                        className="input bg-[#f7fcf7] pr-10"
                                        value={formData.birthDay}
                                        onChange={(event) => setFormData((prev) => ({ ...prev, birthDay: event.target.value }))}
                                    />
                                    <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                </div>
                            </label>

                            <fieldset className="rounded-xl border border-line bg-[#f8fbf8] px-4 py-3">
                                <legend className="px-1 text-sm font-semibold text-[#355241]">Giới tính</legend>
                                <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-ink">
                                    {(["Male", "Female", "Other"] as const).map((gender) => (
                                        <label key={gender} className="inline-flex items-center gap-2">
                                            <input
                                                type="radio"
                                                name="gender"
                                                className="h-4 w-4 accent-brand"
                                                checked={formData.gender === gender}
                                                onChange={() => setFormData((prev) => ({ ...prev, gender }))}
                                            />
                                            <span>{gender === "Male" ? "Nam" : gender === "Female" ? "Nữ" : "Khác"}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        </div>

                        {errorMessage ? (
                            <p className="rounded-lg border border-[#f3c8d5] bg-[#fff4f7] px-3 py-2 text-sm text-[#8d2450]">{errorMessage}</p>
                        ) : null}

                        <button
                            type="submit"
                            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-70"
                            disabled={saving}
                        >
                            <span>{saving ? "Đang tạo..." : "Tạo tài khoản"}</span>
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </form>

                    <p className="mt-5 text-center text-sm text-[#3e4a3c]">
                        Đã có tài khoản?{" "}
                        <Link href="/login" className="font-semibold text-brand hover:underline">
                            Đăng nhập
                        </Link>
                    </p>
                </article>
            </div>
        </section>
    );
}
