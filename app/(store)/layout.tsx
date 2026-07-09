import type { ReactNode } from "react";

import AppFooter from "@/components/layout/app-footer";
import AppHeader from "@/components/layout/app-header";
import Chatbox from "@/components/ui/chatbox";

export default function StoreLayout({ children }: { children: ReactNode }) {
    return (
        <div className="app-shell">
            <AppHeader variant="store" />
            <main className="container-app flex-1 py-6">{children}</main>
            <AppFooter variant="store" />
            <Chatbox />
        </div>
    );
}
