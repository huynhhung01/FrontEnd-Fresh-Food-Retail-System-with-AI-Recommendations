import Link from "next/link";

type AiAssistantPanelProps = {
    compact?: boolean;
};

export default function AiAssistantPanel({ compact = false }: AiAssistantPanelProps) {
    return (
        <article className="card bg-[linear-gradient(135deg,#e7f6eb,#f8fff9)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-brand">AI gợi ý</p>
            <h3 className={`mt-1 font-extrabold text-ink ${compact ? "text-lg" : "text-xl"}`}>Hôm nay bạn nên mua gì?</h3>
            <p className="mt-1 text-sm text-ink-soft">Được AI gợi ý theo các sản phẩm của cửa hàng.</p>

            <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-white px-3 py-1 text-ink">Combo bữa tối 4 người</span>
                <span className="rounded-full bg-white px-3 py-1 text-ink">Cá hồi tươi ngon</span>
                <span className="rounded-full bg-white px-3 py-1 text-ink">Rau hữu cơ từ Đà Lạt</span>
            </div>

            <div className="mt-4 flex gap-2">
                <button className="btn-primary">Nhận gợi ý</button>
                <Link href="/products" className="btn-outline">
                    Xem sản phẩm
                </Link>
            </div>
        </article>
    );
}
