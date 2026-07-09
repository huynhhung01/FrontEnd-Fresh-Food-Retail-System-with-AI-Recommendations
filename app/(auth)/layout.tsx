import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="relative isolate min-h-screen overflow-hidden bg-[#f2f7f1]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(14,122,53,0.14),transparent_35%),radial-gradient(circle_at_80%_15%,rgba(255,153,64,0.16),transparent_30%),radial-gradient(circle_at_50%_90%,rgba(14,122,53,0.12),transparent_32%)]" />
            <div className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
            <div className="pointer-events-none absolute -right-16 bottom-12 h-64 w-64 rounded-full bg-[#f59e0b]/15 blur-3xl" />

            <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
                {children}
            </main>
        </div>
    );
}
