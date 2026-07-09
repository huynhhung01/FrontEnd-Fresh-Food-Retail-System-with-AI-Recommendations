"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, KeyRound, Mail, Sparkles } from "lucide-react";

import { login } from "@/lib/api";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!email || !password) {
            setErrorMessage("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);
            setErrorMessage(null);

            const result = await login({ email, password });
            const role = result.user.role.toLowerCase();

            if (role.includes("admin") || role.includes("employee") || role.includes("staff")) {
                router.push("/admin");
                return;
            }

            router.push("/");
        } catch (error) {
            console.error("Login failed", error);
            setErrorMessage("Login failed. Please check your credentials and try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="w-full max-w-5xl overflow-hidden rounded-3xl border border-[#d3e5d5] bg-white shadow-[0_30px_80px_-36px_rgba(15,49,26,0.55)]">
            <div className="grid min-h-160 md:grid-cols-[1.05fr_1fr]">
                <aside className="relative hidden overflow-hidden bg-linear-to-br from-[#0e7a35] via-[#0d6930] to-[#084521] p-10 text-white md:flex md:flex-col">
                    <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
                    <div className="absolute -right-8 bottom-10 h-48 w-48 rounded-full bg-[#f5b861]/25 blur-2xl" />

                    <div className="relative z-10 flex items-center gap-3">
                        <div className="overflow-hidden rounded-2xl border border-white/25 bg-white/90 p-1.5">
                            <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={44} height={44} className="h-11 w-11 rounded-xl object-cover" priority />
                        </div>
                        <div>
                            <p className="text-2xl font-extrabold tracking-tight">GreenMart</p>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">Natural Food Platform</p>
                        </div>
                    </div>

                    <div className="relative z-10 mt-auto rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
                        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/90">
                            <Sparkles className="h-3.5 w-3.5" />
                            Smart Supply
                        </p>
                        <h2 className="mt-3 text-3xl font-black leading-tight">Thực phẩm xanh cho cuộc sống khỏe mạnh.</h2>
                        <p className="mt-3 text-sm leading-relaxed text-white/80">Theo dõi đơn hàng, kho và chi nhánh tập trung trong một hệ thống duy nhấtTìm kiếm thực phẩm chất lượng, theo dõi đơn hàng thuận tiện và tận hưởng trải nghiệm mua sắm thông minh mỗi ngày..</p>
                    </div>
                </aside>

                <article className="flex flex-col justify-center px-6 py-8 sm:px-10">
                    <div className="mb-7 text-center md:hidden">
                        <div className="mx-auto mb-3 inline-flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-2">
                            <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={34} height={34} className="h-8 w-8 rounded-lg object-cover" priority />
                            <span className="text-xl font-extrabold text-brand">GreenMart</span>
                        </div>
                    </div>

                    <h1 className="text-4xl font-black tracking-tight text-ink">Welcome Back</h1>
                    <p className="mt-2 text-sm text-ink-soft">Đăng nhập để truy cập GreenMart Portal.</p>

                    <form className="mt-7 space-y-4" onSubmit={onSubmit}>
                        <label className="block">
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Email hoặc Số điện thoại</span>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                <input
                                    className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                    type="text"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                />
                            </div>
                        </label>

                        <label className="block">
                            <span className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-ink-soft">
                                Mật khẩu
                                <Link href="/forgot-password" className="normal-case tracking-normal text-brand hover:underline">
                                    Quên mật khẩu?
                                </Link>
                            </span>
                            <div className="relative">
                                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                <input
                                    className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 pr-10 outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="********"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </label>

                        {errorMessage ? (
                            <p className="rounded-lg border border-[#f3c8d5] bg-[#fff4f7] px-3 py-2 text-sm text-[#8d2450]">{errorMessage}</p>
                        ) : null}

                        <button
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-70"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign In"}
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </form>

                    <div className="mt-6 flex items-center gap-3 text-xs text-ink-soft">
                        <span className="h-px flex-1 bg-line" />
                        Hoặc đăng nhập bằng
                        <span className="h-px flex-1 bg-line" />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                        <button type="button" className="btn-outline bg-[#f7faf7] text-sm font-semibold hover:bg-brand-soft/45">Google</button>
                        <button type="button" className="btn-outline bg-[#f7faf7] text-sm font-semibold hover:bg-brand-soft/45">Facebook</button>
                    </div>

                    <p className="mt-6 text-center text-sm text-ink-soft">
                        New to GreenMart?{" "}
                        <Link href="/register" className="font-semibold text-brand hover:underline">
                            Đăng kí tài khoản
                        </Link>
                    </p>
                </article>
            </div>
        </section>
    );
}
