"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { CirclePlus, Eye, Pencil, Search, Trash2, ChevronDown, TrendingUp, Layers3, Star } from "lucide-react";
import Link from "next/link";

import { deleteProduct, getCategories, getProductDashboardSummary, getProducts, getUnits } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { Category, Product, ProductDashboardSummary, Unit } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";
import Pagination from "@/components/ui/pagination";

export default function AdminProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [units, setUnits] = useState<Unit[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
    const [summary, setSummary] = useState<ProductDashboardSummary>({
        productCount: 0,
        categoryCount: 0,
        averageStarAvg: 0,
    });
    const { showToast } = useAppToast();

    // pagination state
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);

    useEffect(() => {
        const loadLookupData = async () => {
            try {
                const [categoriesRes, unitsRes] = await Promise.all([getCategories(), getUnits()]);
                setCategories(categoriesRes.data);
                setUnits(unitsRes.data);
            } catch (error) {
                console.error("Failed to load product lookup data", error);
            }
        };

        loadLookupData();
    }, []);

    const loadProducts = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMessage(null);
            const productsRes = await getProducts(
                page,
                limit,
                categoryFilter || undefined,
                searchQuery || undefined,
                statusFilter || undefined
            );
            setProducts(productsRes.data);
            if (productsRes.pagination) {
                setTotal(productsRes.pagination.total ?? productsRes.data.length);
                setPages(productsRes.pagination.pages ?? 1);
            } else {
                setTotal(productsRes.data.length);
                setPages(1);
            }
        } catch (error) {
            console.error("Failed to load products page data", error);
            setProducts([]);
            setErrorMessage("Could not load products. Please try again.");
            showToast("Could not load products", "error");
        } finally {
            setLoading(false);
        }
    }, [categoryFilter, limit, page, searchQuery, showToast, statusFilter]);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    const loadSummary = useCallback(async () => {
        try {
            const dashboardSummary = await getProductDashboardSummary();
            setSummary({
                productCount: Number(dashboardSummary.productCount ?? 0),
                categoryCount: Number(dashboardSummary.categoryCount ?? 0),
                averageStarAvg: Number(dashboardSummary.averageStarAvg ?? 0),
            });
        } catch (error) {
            console.error("Failed to load product dashboard summary", error);
        }
    }, []);

    useEffect(() => {
        void loadSummary();
    }, [loadSummary]);

    const handleDeleteProduct = async (productId: string) => {
        const confirmed = window.confirm("Bạn có chắc muốn xóa sản phẩm này không?");
        if (!confirmed) return;

        try {
            setDeletingProductId(productId);
            await deleteProduct(productId);
            showToast("Xóa sản phẩm thành công", "success");

            if (products.length === 1 && page > 1) {
                setPage((prev) => Math.max(1, prev - 1));
                void loadSummary();
                return;
            }

            await loadProducts();
            await loadSummary();
        } catch (error) {
            console.error("Failed to delete product", error);
            showToast("Không thể xóa sản phẩm", "error");
        } finally {
            setDeletingProductId(null);
        }
    };

    const categoryById = useMemo(
        () => new Map(categories.map((category) => [category.category_id, category.name])),
        [categories]
    );
    const unitById = useMemo(() => new Map(units.map((unit) => [unit.unit_id, unit.name])), [units]);

    const averageStarDisplay = summary.averageStarAvg.toFixed(2);

    return (
        <section className="space-y-4">
            <AdminPageHeader
                eyebrow="Sản phẩm"
                title="Danh Sách Các Sản phẩm "
                description="Quản lý và theo dõi sản phẩm của cửa hàng."
                action={
                    <Link
                        href="/admin/products/new"
                        className="btn-primary flex items-center gap-1.5"
                    >
                        <CirclePlus className="h-4 w-4" />
                        Thêm mới sản phẩm
                    </Link>
                }
            />


            <div className="grid gap-4 md:grid-cols-3">
                <div className="card border border-[#dbe8d8] p-5">
                    <div className="flex items-center justify-between text-mint">
                        <TrendingUp className="h-4 w-4" />
                        <span className="text-xs font-semibold">{summary.productCount} items</span>
                    </div>
                    <p className="mt-5 text-sm text-ink-soft">Tổng số sản phẩm</p>
                    <p className="mt-1 text-3xl font-black text-ink">{summary.productCount}</p>
                </div>
                <div className="card border border-[#f1dec8] p-5">
                    <div className="flex items-center justify-between text-[#b06b24]">
                        <Layers3 className="h-4 w-4" />
                        <span className="text-xs font-semibold">{summary.categoryCount} categories</span>
                    </div>
                    <p className="mt-5 text-sm text-ink-soft">Tổng số danh mục sản phẩm</p>
                    <p className="mt-1 text-3xl font-black text-ink">{summary.categoryCount}</p>
                </div>
                <div className="card border border-[#efcad6] bg-[#fff7fa] p-5">
                    <div className="flex items-center justify-between text-rose">
                        <Star className="h-4 w-4" />
                    </div>
                    <p className="mt-5 text-sm text-ink-soft">Trung bình đánh giá sản phẩm</p>
                    <p className="mt-1 text-3xl font-black text-ink">{averageStarDisplay}</p>
                </div>
            </div>

            <div className="card p-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-1 flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2">
                        <Search className="h-4 w-4 text-ink-soft" />
                        <input
                            className="w-44 bg-transparent text-sm outline-none"
                            placeholder="Search products..."
                            value={searchQuery}
                            onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }}
                        />
                    </div>
                    <span className="px-2 text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                        Filter:
                    </span>
                    <label className="inline-flex items-center gap-2 rounded-lg border border-line bg-[#f7f7f6] px-3 py-2 text-sm font-medium text-ink">
                        <select
                            className="bg-transparent outline-none"
                            value={categoryFilter}
                            onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}
                        >
                            <option value="">Tất cả danh mục </option>
                            {categories.map((category) => (
                                <option key={category.category_id} value={category.category_id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>
                    <label className="inline-flex items-center gap-2 rounded-lg border border-line bg-[#f7f7f6] px-3 py-2 text-sm font-medium text-ink">
                        <select
                            className="bg-transparent outline-none"
                            value={statusFilter}
                            onChange={(event) => { setStatusFilter(event.target.value as "" | "active" | "inactive"); setPage(1); }}
                        >
                            <option value="">Tất cả trạng thái</option>
                            <option value="active">Hoạt động</option>
                            <option value="inactive">Không hoạt động</option>
                        </select>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </label>
                    <button
                        className="ml-auto text-sm font-semibold text-brand"
                        onClick={() => {
                            setSearchQuery("");
                            setCategoryFilter("");
                            setStatusFilter("");
                            setPage(1);
                        }}
                    >
                        Reset Filters
                    </button>
                </div>
            </div>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <div className="card overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-line bg-[#f8f9f7]">
                            <th className="px-4 py-3 text-left font-semibold text-ink">Mã sản phẩm</th>
                            <th className="px-4 py-3 text-left font-semibold text-ink">Tên sản phẩm</th>
                            <th className="px-4 py-3 text-left font-semibold text-ink">Danh mục</th>
                            <th className="px-4 py-3 text-left font-semibold text-ink">Đơn vị</th>
                            <th className="px-4 py-3 text-left font-semibold text-ink">Giá</th>
                            <th className="px-4 py-3 text-left font-semibold text-ink">Trạng thái</th>
                            <th className="px-4 py-3 text-center font-semibold text-ink">Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">Loading products...</td>
                            </tr>
                        )}
                        {!loading && products.map((product) => {
                            const isActive = product.status === "active";
                            return (
                                <tr
                                    key={product.product_id}
                                    className="border-b border-line transition-colors hover:bg-[#f8f9f7]"
                                >
                                    <td className="px-4 py-3 font-mono text-xs text-ink-soft">#{product.product_id}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="h-10 w-10 rounded-md bg-cover bg-center"
                                                style={{ backgroundImage: `url(${product.url_image})` }}
                                            />
                                            <p className="font-semibold leading-tight text-ink">{product.name}</p>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-full bg-[#eceeec] px-2.5 py-1 text-xs font-semibold text-ink-soft">
                                            {categoryById.get(product.category_id) ?? "Uncategorized"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-ink">{product.baseUnit ?? "-"}</td>
                                    <td className="px-4 py-3 font-bold text-ink">{toVnd(product.price)}</td>
                                    <td className="px-4 py-3">
                                        <div className={`inline-flex items-center gap-2 text-xs font-bold ${isActive ? "text-brand" : "text-ink-soft"}`}>
                                            <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-brand" : "bg-ink-soft"}`} />
                                            {isActive ? "IN STOCK" : "INACTIVE"}
                                        </div>
                                    </td>
                                    <td className="flex justify-center gap-2 px-4 py-3">
                                        <Link
                                            href={`/admin/products/${product.product_id}`}
                                            className="rounded-lg p-1.5 transition-colors hover:bg-brand hover:bg-opacity-10"
                                        >
                                            <Eye className="h-4 w-4 text-ink-soft hover:text-brand" />
                                        </Link>
                                        <Link
                                            href={`/admin/products/${product.product_id}/edit`}
                                            className="rounded-lg p-1.5 transition-colors hover:bg-brand hover:bg-opacity-10"
                                        >
                                            <Pencil className="h-4 w-4 text-ink-soft hover:text-brand" />
                                        </Link>
                                        <button
                                            type="button"
                                            className="rounded-lg p-1.5 transition-colors hover:bg-rose hover:bg-opacity-10 disabled:cursor-not-allowed disabled:opacity-60"
                                            onClick={() => void handleDeleteProduct(product.product_id)}
                                            disabled={deletingProductId === product.product_id}
                                            aria-label={`Delete product ${product.name}`}
                                        >
                                            <Trash2 className="h-4 w-4 text-ink-soft hover:text-rose" />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {!loading && products.length === 0 && (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">No products found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#f8f9f7] px-4 py-3 text-xs text-ink-soft">
                    <span>Showing {total === 0 ? 0 : (page - 1) * limit + 1}-{total === 0 ? 0 : Math.min(page * limit, total)} of {total} products</span>
                    <Pagination page={page} totalPages={pages} onPageChange={setPage} />
                </div>
            </div>
        </section>
    );
}
