"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import CustomerSidebar from "@/components/layout/customer-sidebar";
import AiAssistantPanel from "@/components/ui/ai-assistant-panel";
import ProductCard from "@/components/ui/product-card";
import SectionTitle from "@/components/ui/section-title";
import { getCategories, getFavorites, getProfile, getProducts } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

export default function ProductListPage() {
    const searchParams = useSearchParams();
    const searchQuery = searchParams.get("search") ?? "";
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [favoriteMap, setFavoriteMap] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [categoryFilter, setCategoryFilter] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [starAvg, setStarAvg] = useState("");
    const LIMIT = 12;

    useEffect(() => {
        setPage(1);
    }, [searchQuery, categoryFilter, minPrice, maxPrice, starAvg]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await getCategories();
                setCategories(response.data);
            } catch (error) {
                console.error("Failed to fetch categories:", error);
            }
        };

        void fetchCategories();
    }, []);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);
                const resolvedMinPrice = minPrice.trim() ? Number(minPrice) : undefined;
                const resolvedMaxPrice = maxPrice.trim() ? Number(maxPrice) : undefined;
                const resolvedStarAvg = starAvg.trim() ? Number(starAvg) : undefined;

                const response = await getProducts(
                    page,
                    LIMIT,
                    categoryFilter || undefined,
                    searchQuery,
                    undefined,
                    Number.isFinite(resolvedMinPrice) ? resolvedMinPrice : undefined,
                    Number.isFinite(resolvedMaxPrice) ? resolvedMaxPrice : undefined,
                    Number.isFinite(resolvedStarAvg) ? resolvedStarAvg : undefined
                );
                setProducts(response.data);
                setTotalPages(response.pagination.pages);
            } catch (error) {
                console.error("Failed to fetch products:", error);
            } finally {
                setLoading(false);
            }
        };

        void fetchProducts();
    }, [page, searchQuery, categoryFilter, minPrice, maxPrice, starAvg]);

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
                <SectionTitle title="Danh mục sản phẩm" />

                <article className="rounded-2xl bg-brand p-6 text-white">
                    <h2 className="text-3xl font-extrabold">Pork Combo Giá Tiết Kiệm</h2>
                    <p className="mt-2 text-white/80">Giá ưu đãi theo từng loại danh mục và giao nhanh 2h.</p>
                </article>

                <div className="card space-y-3 p-4">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-ink-soft">Bộ lọc sản phẩm</h3>
                        <button
                            type="button"
                            className="text-sm font-semibold text-brand"
                            onClick={() => {
                                setCategoryFilter("");
                                setMinPrice("");
                                setMaxPrice("");
                                setStarAvg("");
                            }}
                        >
                            Xóa bộ lọc
                        </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={categoryFilter}
                                onChange={(event) => setCategoryFilter(event.target.value)}
                            >
                                <option value="">Tất cả danh mục</option>
                                {categories.map((category) => (
                                    <option key={category.category_id} value={category.category_id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>

                        <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="Giá tối thiểu"
                            className="rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                            value={minPrice}
                            onChange={(event) => setMinPrice(event.target.value)}
                        />

                        <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="Giá tối đa"
                            className="rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink outline-none"
                            value={maxPrice}
                            onChange={(event) => setMaxPrice(event.target.value)}
                        />

                        <label className="inline-flex items-center justify-between rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={starAvg}
                                onChange={(event) => setStarAvg(event.target.value)}
                            >
                                <option value="">Tất cả đánh giá</option>
                                <option value="5">Từ 5 sao</option>
                                <option value="4">Từ 4 sao</option>
                                <option value="3">Từ 3 sao</option>
                                <option value="2">Từ 2 sao</option>
                                <option value="1">Từ 1 sao</option>
                                <option value="0">Từ 0 sao</option>
                            </select>
                            <ChevronDown className="h-4 w-4 text-ink-soft" />
                        </label>
                    </div>
                </div>

                <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {loading ? (
                        <div className="col-span-4 py-8 text-center text-ink-soft">Loading products...</div>
                    ) : (
                        products.map((product) => (
                            <ProductCard
                                key={product.product_id}
                                product={product}
                                ctaLabel="Mua"
                                isFavorite={Boolean(favoriteMap[product.product_id])}
                                favoriteId={favoriteMap[product.product_id]}
                                onFavoriteChanged={handleFavoriteChanged}
                            />
                        ))
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2">
                        <button
                            onClick={() => setPage(Math.max(1, page - 1))}
                            disabled={page === 1}
                            className="btn-outline px-4 py-2 text-sm disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <span className="text-ink-soft">
                            Page {page} of {totalPages}
                        </span>
                        <button
                            onClick={() => setPage(Math.min(totalPages, page + 1))}
                            disabled={page === totalPages}
                            className="btn-outline px-4 py-2 text-sm disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                )}

                <AiAssistantPanel compact />
            </div>
        </section>
    );
}
