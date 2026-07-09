"use client";

import { use, useEffect, useState } from "react";
import CustomerSidebar from "@/components/layout/customer-sidebar";
import Pagination from "@/components/ui/pagination";
import ProductCard from "@/components/ui/product-card";
import SectionTitle from "@/components/ui/section-title";
import { getCategories, getFavorites, getProfile, getProducts } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

type CategoryPageProps = {
    params: Promise<{ slug: string }>;
};

export default function CategoryPage({ params }: CategoryPageProps) {
    const { slug } = use(params);

    const [allCategories, setAllCategories] = useState<Category[]>([]);
    const [subCategories, setSubCategories] = useState<Category[]>([]);
    const [displayItems, setDisplayItems] = useState<Product[]>([]);
    const [favoriteMap, setFavoriteMap] = useState<Record<string, string>>({});
    const [activeSubCategory, setActiveSubCategory] = useState<string>("");
    const [currentCategoryId, setCurrentCategoryId] = useState<string>(slug);
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>(slug);
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [starAvg, setStarAvg] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const LIMIT = 12;

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const categoriesResponse = await getCategories();
                const categories = categoriesResponse.data;
                setAllCategories(categories);

                const currentCategory = categories.find((item) => item.category_id === slug);
                const resolvedCategoryId = currentCategory?.category_id ?? slug;
                setCurrentCategoryId(resolvedCategoryId);
                setSelectedCategoryId(resolvedCategoryId);

                const children = categories.filter((item) => item.parent_id === resolvedCategoryId);
                setSubCategories(children);
                setActiveSubCategory("");
            } catch (error) {
                console.error("Failed to fetch category page data:", error);
            }
        };

        setPage(1);
        void fetchCategories();
    }, [slug]);

    useEffect(() => {
        setPage(1);
    }, [selectedCategoryId, minPrice, maxPrice, starAvg]);

    useEffect(() => {
        const fetchProductsByPage = async () => {
            if (!selectedCategoryId) return;

            try {
                setLoading(true);
                const resolvedMinPrice = minPrice.trim() ? Number(minPrice) : undefined;
                const resolvedMaxPrice = maxPrice.trim() ? Number(maxPrice) : undefined;
                const resolvedStarAvg = starAvg.trim() ? Number(starAvg) : undefined;

                const response = await getProducts(
                    page,
                    LIMIT,
                    selectedCategoryId,
                    undefined,
                    undefined,
                    Number.isFinite(resolvedMinPrice) ? resolvedMinPrice : undefined,
                    Number.isFinite(resolvedMaxPrice) ? resolvedMaxPrice : undefined,
                    Number.isFinite(resolvedStarAvg) ? resolvedStarAvg : undefined
                );
                setDisplayItems(response.data);
                setTotalPages(Math.max(1, response.pagination?.pages ?? 1));
            } catch (error) {
                console.error("Failed to fetch products by page:", error);
                setDisplayItems([]);
                setTotalPages(1);
            } finally {
                setLoading(false);
            }
        };

        void fetchProductsByPage();
    }, [selectedCategoryId, page, minPrice, maxPrice, starAvg]);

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

    const categoryTitle = allCategories.find((item) => item.category_id === slug)?.name ?? slug;

    const getSubCategoryImage = (index: number) => {
        return displayItems[index % Math.max(displayItems.length, 1)]?.url_image ?? "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=900&q=80";
    };

    return (
        <section className="flex gap-5">
            <CustomerSidebar />

            <div className="w-full space-y-5">
                <SectionTitle title={`Danh mục ${categoryTitle}`} actionLabel="Lọc nâng cao" />

                {subCategories.length > 0 && (
                    <article className="card rounded-xl p-4">
                        <div className="flex gap-4 overflow-x-auto pb-1">
                            {subCategories.map((item, index) => {
                                const isActive = item.category_id === activeSubCategory;

                                return (
                                    <button
                                        key={item.category_id}
                                        className="shrink-0 text-left"
                                        onClick={() => {
                                            setActiveSubCategory(item.category_id);
                                            setSelectedCategoryId(item.category_id);
                                        }}
                                    >
                                        <div
                                            className={`h-14 w-14 rounded-lg border-2 bg-cover bg-center ${isActive ? "border-brand" : "border-line"}`}
                                            style={{
                                                backgroundImage: `url(${getSubCategoryImage(index)})`,
                                            }}
                                        />
                                        <p className={`mt-2 text-xs font-medium ${isActive ? "text-brand" : "text-ink-soft"}`}>
                                            {item.name}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    </article>
                )}

                <div className="card space-y-3 p-4">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-ink-soft">Bộ lọc sản phẩm</h3>
                        <button
                            type="button"
                            className="text-sm font-semibold text-brand"
                            onClick={() => {
                                setSelectedCategoryId(currentCategoryId);
                                setActiveSubCategory("");
                                setMinPrice("");
                                setMaxPrice("");
                                setStarAvg("");
                            }}
                        >
                            Xóa bộ lọc
                        </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <label className="inline-flex items-center rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
                            <select
                                className="w-full bg-transparent outline-none"
                                value={selectedCategoryId}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    setSelectedCategoryId(value);
                                    setActiveSubCategory(value === currentCategoryId ? "" : value);
                                }}
                            >
                                <option value={currentCategoryId}>{categoryTitle}</option>
                                {subCategories.map((category) => (
                                    <option key={category.category_id} value={category.category_id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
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

                        <label className="inline-flex items-center rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm font-medium text-ink">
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
                        </label>
                    </div>
                </div>

                <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {loading ? (
                        <div className="col-span-4 py-8 text-center text-ink-soft">Loading products...</div>
                    ) : (
                        displayItems.map((product) => (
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

                {totalPages > 1 && (
                    <div className="flex items-center justify-center">
                        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                    </div>
                )}
            </div>
        </section>
    );
}
