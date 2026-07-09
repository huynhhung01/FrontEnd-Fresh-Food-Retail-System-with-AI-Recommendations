"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MailCheck } from "lucide-react";
import { useRouter } from "next/navigation";

import { requestPasswordReset } from "@/lib/api";

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!email) {
            setErrorMessage("Please enter your email.");
            return;
        }

        try {
            setLoading(true);
            setErrorMessage(null);
            await requestPasswordReset(email);
            router.push(`/verify-otp?mode=reset&email=${encodeURIComponent(email)}`);
        } catch (error) {
            console.error("Request password reset failed", error);
            setErrorMessage("Could not send OTP. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="w-full max-w-3xl overflow-hidden rounded-3xl border border-[#d8e7d9] bg-white shadow-[0_28px_60px_-36px_rgba(20,60,35,0.5)]">
            <div className="grid md:grid-cols-[0.95fr_1.25fr]">
                <aside className="hidden bg-linear-to-br from-[#0f7f37] via-[#0d6930] to-[#0a4f24] p-8 text-white md:flex md:flex-col">
                    <div className="inline-flex items-center gap-3 self-start rounded-2xl border border-white/20 bg-white/10 px-3 py-2 backdrop-blur-sm">
                        <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" priority />
                        <div>
                            <p className="text-xl font-extrabold">GreenMart</p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/80">Account Security</p>
                        </div>
                    </div>
                    <div className="mt-auto rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
                        <p className="text-sm leading-relaxed text-white/90">Hệ thống sẽ gửi mã OTP về email để xác minh bạn là chủ tài khoản trước khi đổi mật khẩu.</p>
                    </div>
                </aside>

                <article className="px-7 py-8 sm:px-10 sm:py-10">
                    <div className="mb-6 text-center md:hidden">
                        <div className="mx-auto inline-flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-2">
                            <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={34} height={34} className="h-8 w-8 rounded-lg object-cover" priority />
                            <span className="text-xl font-extrabold text-brand">GreenMart</span>
                        </div>
                    </div>

                    <h1 className="text-3xl font-black tracking-tight text-ink">Lấy mã OTP</h1>
                    <p className="mt-2 text-sm text-ink-soft">Nhập email tài khoản để nhận mã xác thực khôi phục mật khẩu.</p>

                    <form className="mt-6 space-y-4" onSubmit={onSubmit}>
                        <label className="block">
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Email</span>
                            <div className="relative">
                                <MailCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                <input
                                    className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                />
                            </div>
                        </label>

                        {errorMessage ? (
                            <p className="rounded-lg border border-[#f3c8d5] bg-[#fff4f7] px-3 py-2 text-sm text-[#8d2450]">{errorMessage}</p>
                        ) : null}

                        <button
                            type="submit"
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-70"
                            disabled={loading}
                        >
                            {loading ? "Sending..." : "Gửi OTP"}
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </form>

                    <div className="mt-5 text-center text-sm">
                        <Link href="/login" className="font-semibold text-brand hover:underline">
                            Quay lại đăng nhập
                        </Link>
                    </div>
                </article>
            </div>
        </section>
    );
}
