import Link from "next/link";

type AppFooterProps = {
    variant?: "store" | "admin";
};

export default function AppFooter({ variant = "store" }: AppFooterProps) {
    return (
        <footer className="mt-12 border-t border-line bg-[#eceeea]">
            <div className="container-app py-10">
                <div className="grid gap-8 md:grid-cols-4">
                    <div>
                        <h3 className="text-lg font-bold text-brand">GreenMart</h3>
                        <p className="mt-2 max-w-xs text-sm text-ink-soft">
                            {variant === "admin"
                                ? "Hệ thống quản trị vận hành chuỗi cửa hàng thực phẩm sạch và quản lý nhân sự theo chi nhánh."
                                : "Từ nông trại đến bếp của bạn. Trải nghiệm thực phẩm sạch nhất trong thành phố."}
                        </p>
                    </div>

                    <div>
                        <h4 className="text-sm font-bold uppercase tracking-wide text-ink">Quick Links</h4>
                        <div className="mt-3 flex flex-col gap-2 text-sm text-ink-soft">
                            <Link href="/">Trang chủ</Link>
                            <Link href="/products">Danh mục sản phẩm</Link>
                            <Link href="/profile">Tài khoản</Link>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-sm font-bold uppercase tracking-wide text-ink">Support</h4>
                        <div className="mt-3 flex flex-col gap-2 text-sm text-ink-soft">
                            <span>Terms of service</span>
                            <span>Privacy policy</span>
                            <span>Help center</span>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-sm font-bold uppercase tracking-wide text-ink">Join Our GreenMart</h4>
                        <div className="mt-3 flex items-center gap-2">
                            <input className="input bg-white" placeholder="Email" />
                            <button className="btn-primary px-3">Go</button>
                        </div>
                    </div>
                </div>
                <p className="mt-8 border-t border-line pt-4 text-xs text-ink-soft">© 2026 GreenMart. All rights reserved.</p>
            </div>
        </footer>
    );
}
