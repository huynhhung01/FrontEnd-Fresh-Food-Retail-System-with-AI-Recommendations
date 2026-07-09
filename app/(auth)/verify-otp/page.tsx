"use client";

import { FormEvent, Suspense, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, KeyRound, MailCheck, ShieldCheck } from "lucide-react";

import { requestPasswordReset, requestVerifyOtp, resetPassword, verifyRegisterOtp } from "@/lib/api";

function VerifyOtpPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const mode = searchParams.get("mode") === "reset" ? "reset" : "register";
    const initialEmail = searchParams.get("email") || "";
    const initialOtp = searchParams.get("otp") || "";

    const [email, setEmail] = useState(initialEmail);
    const [otp, setOtp] = useState(initialOtp);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const title = useMemo(() => {
        if (mode === "reset") return "Nhập mã OTP";
        return "Verify your account";
    }, [mode]);

    const description = useMemo(() => {
        if (mode === "reset") {
            return "Nhập mã xác thực 6 số và mật khẩu mới để khôi phục tài khoản.";
        }
        return "Nhập mã OTP đã gửi đến email để kích hoạt tài khoản mới.";
    }, [mode]);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!email || !otp) {
            setErrorMessage("Please enter both email and OTP.");
            return;
        }

        if (mode === "reset") {
            if (!newPassword || !confirmPassword) {
                setErrorMessage("Please enter your new password and confirmation.");
                return;
            }
            if (newPassword.length < 8) {
                setErrorMessage("New password must be at least 8 characters.");
                return;
            }
            if (newPassword !== confirmPassword) {
                setErrorMessage("Password confirmation does not match.");
                return;
            }
        }

        try {
            setLoading(true);
            setErrorMessage(null);

            if (mode === "reset") {
                await resetPassword(email, otp, newPassword);
                router.push("/login");
                return;
            }

            await verifyRegisterOtp(email, otp);
            router.push("/login");
        } catch (error) {
            console.error("Verify OTP failed", error);
            setErrorMessage("OTP verification failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const onResend = async () => {
        if (!email) {
            setErrorMessage("Please enter your email first.");
            return;
        }

        try {
            setResending(true);
            setErrorMessage(null);
            if (mode === "reset") {
                await requestPasswordReset(email);
            } else {
                await requestVerifyOtp(email);
            }
        } catch (error) {
            console.error("Resend OTP failed", error);
            setErrorMessage("Could not resend OTP. Please try again.");
        } finally {
            setResending(false);
        }
    };

    return (
        <section className="w-full max-w-3xl overflow-hidden rounded-3xl border border-[#d8e7d9] bg-white shadow-[0_28px_60px_-36px_rgba(20,60,35,0.5)]">
            <div className="grid md:grid-cols-[0.9fr_1.3fr]">
                <aside className="hidden bg-linear-to-br from-[#0f7f37] via-[#0d6930] to-[#0a4f24] p-8 text-white md:flex md:flex-col">
                    <div className="inline-flex items-center gap-3 self-start rounded-2xl border border-white/20 bg-white/10 px-3 py-2 backdrop-blur-sm">
                        <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" priority />
                        <div>
                            <p className="text-xl font-extrabold">GreenMart</p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/80">OTP Verification</p>
                        </div>
                    </div>
                    <div className="mt-auto rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
                        <p className="text-sm leading-relaxed text-white/90">Mã xác thực có hiệu lực trong thời gian ngắn. Vui lòng kiểm tra email và nhập đúng mã OTP để tiếp tục.</p>
                    </div>
                </aside>

                <article className="px-7 py-8 sm:px-10 sm:py-10">
                    <div className="mb-6 text-center md:hidden">
                        <div className="mx-auto inline-flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-2">
                            <Image src="/green_leaves_logo.jpg" alt="GreenMart Logo" width={34} height={34} className="h-8 w-8 rounded-lg object-cover" priority />
                            <span className="text-xl font-extrabold text-brand">GreenMart</span>
                        </div>
                    </div>

                    <h1 className="text-3xl font-black tracking-tight text-ink">{title}</h1>
                    <p className="mt-2 text-sm text-ink-soft">{description}</p>

                    <form className="mt-6 space-y-4" onSubmit={onSubmit}>
                        <label className="block">
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Email</span>
                            <div className="relative">
                                <MailCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                <input
                                    className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="you@example.com"
                                />
                            </div>
                        </label>

                        <label className="block">
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Mã OTP</span>
                            <div className="relative">
                                <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                <input
                                    className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 text-center text-lg font-bold tracking-[0.35em] outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                    maxLength={6}
                                    inputMode="numeric"
                                    value={otp}
                                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                                    placeholder="000000"
                                />
                            </div>
                        </label>

                        {mode === "reset" ? (
                            <>
                                <label className="block">
                                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Mật khẩu mới</span>
                                    <div className="relative">
                                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                        <input
                                            className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 pr-10 outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                            type={showNewPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(event) => setNewPassword(event.target.value)}
                                            placeholder="Ít nhất 8 ký tự"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword((prev) => !prev)}
                                            aria-label={showNewPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink"
                                        >
                                            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </label>

                                <label className="block">
                                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">Xác nhận mật khẩu mới</span>
                                    <div className="relative">
                                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                                        <input
                                            className="w-full rounded-[10px] border border-line bg-[#f8fcf8] px-3 py-[0.68rem] pl-10 pr-10 outline-none transition focus:border-brand focus:shadow-[0_0_0_3px_rgba(14,122,53,0.14)]"
                                            type={showConfirmPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(event) => setConfirmPassword(event.target.value)}
                                            placeholder="Nhập lại mật khẩu mới"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                                            aria-label={showConfirmPassword ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink"
                                        >
                                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </label>
                            </>
                        ) : null}

                        {errorMessage ? (
                            <p className="rounded-lg border border-[#f3c8d5] bg-[#fff4f7] px-3 py-2 text-sm text-[#8d2450]">{errorMessage}</p>
                        ) : null}

                        <button
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-70"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Đang xác nhận..." : "Xác nhận OTP và mật khẩu mới"}
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </form>

                    <div className="mt-5 flex items-center justify-between text-sm">
                        <button type="button" onClick={onResend} className="font-semibold text-brand hover:underline disabled:opacity-60" disabled={resending}>
                            {resending ? "Đang gửi..." : "Gửi lại mã"}
                        </button>
                        <Link href="/login" className="font-semibold text-ink-soft hover:text-ink">
                            Quay lại đăng nhập
                        </Link>
                    </div>
                </article>
            </div>
        </section>
    );
}

export default function VerifyOtpPage() {
    return (
        <Suspense fallback={<section className="w-full max-w-md rounded-2xl border border-line bg-white p-7">Loading...</section>}>
            <VerifyOtpPageContent />
        </Suspense>
    );
}
