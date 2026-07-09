"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CustomerSidebar from "@/components/layout/customer-sidebar";
import AiAssistantPanel from "@/components/ui/ai-assistant-panel";
import FeatureCard from "@/components/ui/feature-card";
import ProductCard from "@/components/ui/product-card";
import SectionTitle from "@/components/ui/section-title";
import { getFavorites, getProfile, getProducts } from "@/lib/api";
import type { Product } from "@/lib/types";

export default function HomePage() {
    const router = useRouter();
    const [products, setProducts] = useState<Product[]>([]);
    const [favoriteMap, setFavoriteMap] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await getProducts(1, 4);
                if (response.success) {
                    setProducts(response.data);
                }
            } catch (error) {
                console.error("Failed to fetch products:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    useEffect(() => {
        const loadFavorites = async () => {
            try {
                const profileRes = await getProfile();
                const favoritesRes = await getFavorites(profileRes.data.user_id, 1, 500);
                setFavoriteMap(
                    Object.fromEntries(
                        favoritesRes.data.map((item) => [item.product_id, item.favorite_id])
                    )
                );
            } catch (error) {
                console.error("Failed to fetch favorite products:", error);
            }
        };

        void loadFavorites();
    }, []);

    const handleFavoriteChanged = (productId: string, favoriteId?: string, isFavorite?: boolean) => {
        setFavoriteMap((current) => {
            const next = { ...current };
            if (isFavorite) {
                if (favoriteId) {
                    next[productId] = favoriteId;
                }
            } else {
                delete next[productId];
            }
            return next;
        });
    };

    return (
        <section className="flex gap-5">
            <CustomerSidebar />

            <div className="w-full space-y-5">
                <article className="overflow-hidden rounded-2xl bg-linear-to-br from-[#103f1f] via-[#2e6839] to-[#7faf45] p-8 text-white">
                    <span className="badge bg-rose-300/80 text-rose-950">Flash Sale</span>
                    <h1 className="mt-3 max-w-lg text-4xl font-extrabold leading-tight">The Freshest Pick, Delivered Daily</h1>
                    <p className="mt-2 max-w-lg text-sm text-white/85">Nông sản và thực phẩm hữu cơ từ trang trại địa phương đến bàn ăn trong 24 giờ.</p>
                    <button
                        type="button"
                        className="mt-5 rounded-xl bg-[#ff9e2a] px-5 py-2.5 text-sm font-bold text-[#3f2204]"
                        onClick={() => router.push("/products")}
                    >
                        Shop The GreenMart
                    </button>
                </article>

                <div className="grid gap-4 md:grid-cols-3">
                    <FeatureCard title="Free Delivery" description="Đơn trên 500.000d" tone="green" />
                    <FeatureCard title="Member Perks" description="Tích điểm mỗi lần mua" tone="peach" />
                    <FeatureCard title="100% Organic" description="Kiểm duyệt chất lượng" tone="pink" />
                </div>

                <section>
                    <SectionTitle title="GreenMart Shop" actionLabel="View all" />
                    <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {loading ? (
                            <div className="col-span-4 py-8 text-center text-ink-soft">Loading products...</div>
                        ) : (
                            products.map((product) => (
                                <ProductCard
                                    key={product.product_id}
                                    product={product}
                                    isFavorite={Boolean(favoriteMap[product.product_id])}
                                    favoriteId={favoriteMap[product.product_id]}
                                    onFavoriteChanged={handleFavoriteChanged}
                                />
                            ))
                        )}
                    </div>
                </section>

                <AiAssistantPanel />
            </div>
        </section>
    );
}
