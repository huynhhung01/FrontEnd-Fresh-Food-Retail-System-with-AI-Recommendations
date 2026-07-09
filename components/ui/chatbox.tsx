"use client";

import Link from "next/link";
import { useState } from "react";
import { chatProductAi } from "@/lib/api";

type ChatMessage = {
    id: number;
    sender: "agent" | "user";
    text: string;
};

// Parse suggestion string and render images + product links inline
function SuggestionContent({ text }: { text: string }) {
    // Split text by markdown links [label](url) pattern
    const parts: Array<{
        type: "text" | "image" | "productLink";
        value: string;
    }> = [];

    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
        // Add text before link
        if (match.index > lastIndex) {
            parts.push({
                type: "text",
                value: text.substring(lastIndex, match.index),
            });
        }

        const [, label, url] = match;

        // Process based on label type
        if (label === "urlImage") {
            parts.push({ type: "image", value: url });
        } else if (label === "productId") {
            parts.push({ type: "productLink", value: url });
        }

        lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
        parts.push({
            type: "text",
            value: text.substring(lastIndex),
        });
    }

    return (
        <div className="space-y-2">
            {parts.map((part, idx) => {
                if (part.type === "text") {
                    return (
                        <div key={idx} className="whitespace-pre-wrap">
                            {part.value}
                        </div>
                    );
                }

                if (part.type === "image") {
                    return (
                        <img
                            key={idx}
                            src={part.value}
                            alt="product suggestion"
                            className="my-2 h-20 w-20 rounded-md object-cover"
                        />
                    );
                }

                if (part.type === "productLink") {
                    return (
                        <Link
                            key={idx}
                            href={`/products/${part.value}`}
                            className="inline-block rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#166c29]"
                        >
                            <p className="inline-block rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#166c29]">Xem chi tiết sản phẩm →</p>
                        </Link>
                    );
                }

                return null;
            })}
        </div>
    );
}

const initialMessages: ChatMessage[] = [
    { id: 1, sender: "agent", text: "Xin chào! Mình có thể giúp bạn tìm sản phẩm hoặc hỗ trợ đặt hàng." },
];

export default function Chatbox() {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);

    const handleToggle = () => setOpen((prev) => !prev);

    const handleSend = async () => {
        const trimmed = draft.trim();
        if (!trimmed) return;

        // Append user message locally immediately
        const userMessage: ChatMessage = { id: Date.now(), sender: "user", text: trimmed };
        setMessages((current) => [...current, userMessage]);
        setDraft("");

        // Build history for API: map local messages (including the new user message)
        const currentHistory = [...messages, userMessage].map((m) => ({ role: m.sender === "agent" ? "assistant" : "user", content: m.text }));

        try {
            const resp = await chatProductAi(trimmed, currentHistory as any);
            // The API returns payload with history and suggestion
            const assistantText = resp?.suggestion ?? resp?.textChat ?? (Array.isArray(resp?.history) ? resp.history.slice(-1)[0]?.content : undefined) ?? "Xin lỗi, tôi chưa trả lời được.";

            const assistantMessage: ChatMessage = { id: Date.now() + 1, sender: "agent", text: assistantText };
            setMessages((current) => [...current, assistantMessage]);
        } catch (error) {
            const assistantMessage: ChatMessage = { id: Date.now() + 1, sender: "agent", text: "Lỗi khi kết nối tới chat. Vui lòng thử lại sau." };
            setMessages((current) => [...current, assistantMessage]);
        }
    };

    return (
        <>
            <button
                type="button"
                aria-expanded={open}
                aria-label={open ? "Đóng chatbox" : "Mở chatbox"}
                onClick={handleToggle}
                className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-2xl shadow-black/20 transition hover:scale-105"
            >
                <span className="text-xl font-black">{open ? "×" : "💬"}</span>
            </button>

            {open && (
                <div className="fixed bottom-20 right-6 z-50 w-105 max-w-[92vw] rounded-[28px] border border-[#dfe7e4] bg-white p-5 shadow-2xl shadow-black/15">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold text-ink">Chat hỗ trợ</p>
                            <p className="text-xs text-ink-soft">Mọi thắc mắc đặt hàng, sản phẩm, giao hàng.</p>
                        </div>
                        <button
                            type="button"
                            onClick={handleToggle}
                            className="rounded-full bg-[#f3f7f4] px-3 py-1 text-sm text-ink-soft transition hover:bg-[#dee8df]"
                        >
                            Đóng
                        </button>
                    </div>

                    <div className="mb-3 max-h-96 space-y-3 overflow-y-auto pr-1 text-sm">
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex ${message.sender === "agent" ? "justify-start" : "justify-end"}`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-left leading-6 ${message.sender === "agent"
                                        ? "bg-[#f3f7f4] text-ink"
                                        : "bg-brand text-white"
                                        }`}
                                >
                                    {message.sender === "agent" ? (
                                        <SuggestionContent text={message.text} />
                                    ) : (
                                        message.text
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex gap-3">
                        <input
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            onKeyDown={(event) => event.key === "Enter" && handleSend()}
                            placeholder="Nhập tin nhắn..."
                            className="flex-1 rounded-2xl border border-line bg-[#fafcf9] px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                        />
                        <button
                            type="button"
                            onClick={handleSend}
                            className="rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#166c29]"
                        >
                            Gửi
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}