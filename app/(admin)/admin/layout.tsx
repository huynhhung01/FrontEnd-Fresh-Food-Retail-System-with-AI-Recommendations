import type { ReactNode } from "react";

import AdminSidebar from "@/components/layout/admin-sidebar";
import AppFooter from "@/components/layout/app-footer";
import AppHeader from "@/components/layout/app-header";

export default function AdminLayout({ children }: { children: ReactNode }) {
    return (
        <div className="app-shell bg-linear-to-b from-[#f8fbf8] via-surface to-surface">
            <AppHeader variant="admin" />
            <main className="flex flex-1 gap-5 px-4 py-5 sm:px-6 sm:py-6">
                <AdminSidebar />
                <div className="w-full">{children}</div>
            </main>
            <AppFooter variant="admin" />
        </div>
    );
}
