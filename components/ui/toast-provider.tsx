"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

type ToastItem = {
    id: number;
    type: ToastType;
    message: string;
};

type ToastContextValue = {
    showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function getToastStyles(type: ToastType) {
    if (type === "success") {
        return {
            icon: CircleCheck,
            tone: "border-[#d6ecdb] bg-[#f2fbf4] text-[#0f7a38]",
        };
    }
    if (type === "error") {
        return {
            icon: CircleAlert,
            tone: "border-[#f3c8d5] bg-[#fff4f7] text-[#b63967]",
        };
    }
    return {
        icon: Info,
        tone: "border-line bg-white text-ink",
    };
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    // Suppress Ant Design v5 React 19 compatibility warning
    useEffect(() => {
        const originalWarn = console.warn;
        console.warn = (...args) => {
            if (
                typeof args[0] === "string" &&
                args[0].includes("antd") &&
                args[0].includes("React")
            ) {
                return;
            }
            originalWarn(...args);
        };
        return () => {
            console.warn = originalWarn;
        };
    }, []);

    const showToast = useCallback((message: string, type: ToastType = "info") => {
        const id = Date.now() + Math.floor(Math.random() * 1000);
        setToasts((prev) => [...prev, { id, message, type }]);

        window.setTimeout(() => {
            setToasts((prev) => prev.filter((toast) => toast.id !== id));
        }, 3200);
    }, []);

    const value = useMemo(() => ({ showToast }), [showToast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
                {toasts.map((toast) => {
                    const { icon: Icon, tone } = getToastStyles(toast.type);
                    return (
                        <div
                            key={toast.id}
                            className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2 shadow-sm ${tone}`}
                            role="status"
                            aria-live="polite"
                        >
                            <Icon className="mt-0.5 h-4 w-4" />
                            <p className="flex-1 text-sm font-medium">{toast.message}</p>
                            <button
                                type="button"
                                aria-label="Dismiss notification"
                                className="rounded p-1 hover:bg-black/5"
                                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useAppToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useAppToast must be used within ToastProvider");
    }
    return context;
}
