"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";

import { useAppToast } from "@/components/ui/toast-provider";
import { addToCart, addToFavorites, clearAuthSession, getProfile, updateFavorite } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { Product as ApiProduct } from "@/lib/types";

// Legacy type for backward compatibility
type LegacyProduct = {
    id: string;
    name: string;
    unit: string;
    price: number;
    oldPrice?: number;
    image: string;
    category: string;
    tag?: string;
};

type ProductCardProps = {
    product: ApiProduct | LegacyProduct;
    ctaLabel?: string;
    isFavorite?: boolean;
    favoriteId?: string;
    onFavoriteChanged?: (productId: string, favoriteId?: string, isFavorite?: boolean) => void;
};

export default function ProductCard({ product, ctaLabel = "Mua", isFavorite = false, favoriteId, onFavoriteChanged }: ProductCardProps) {

    const router = useRouter();
    const { showToast } = useAppToast();
    const [addingToCart, setAddingToCart] = useState(false);
    const [favoriting, setFavoriting] = useState(false);

    // Determine if it's a new API product or legacy mock product
    const isApiProduct = "product_id" in product;

    const id = isApiProduct ? (product as ApiProduct).product_id : (product as LegacyProduct).id;
    const name = product.name;
    const price = product.price;
    const image = isApiProduct ? (product as ApiProduct).url_image : (product as LegacyProduct).image;
    const rawUnit = isApiProduct
        ? String((product as ApiProduct).baseUnit ?? (product as ApiProduct).title ?? "")
        : String((product as LegacyProduct).unit ?? "");
    const normalizedName = name.trim().toLowerCase();
    const normalizedUnit = rawUnit.trim().toLowerCase();
    const unit = normalizedUnit && normalizedUnit !== normalizedName ? rawUnit : "";
    const tag = isApiProduct ? undefined : (product as LegacyProduct).tag;
    const oldPrice = isApiProduct ? undefined : (product as LegacyProduct).oldPrice;
    const detailHref = `/products/${id}`;

    const handleCardClick = () => {
        router.push(detailHref);
    };

    const handleCardKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            router.push(detailHref);
        }
    };

    const handleFavorite = async () => {
        if (!isApiProduct) {
            showToast("Sản phẩm này chua ho tro yeu thich.", "info");
            return;
        }

        try {
            setFavoriting(true);
            const profileRes = await getProfile();
            if (isFavorite && favoriteId) {
                await updateFavorite(favoriteId, { productId: id, statusFavourite: 0 });
                onFavoriteChanged?.(id, favoriteId, false);
                showToast("Đã bỏ yêu thích.", "success");
                return;
            }

            const response = await addToFavorites(profileRes.data.user_id, id);
            const createdFavoriteId = String(response.data?.id ?? response.data?.favouriteId ?? response.data?.favorite_id ?? "");
            onFavoriteChanged?.(id, createdFavoriteId || undefined, true);
            showToast("Đã thêm vào yêu thích.", "success");
        } catch (error) {
            console.error("Failed to add product to favorites:", error);
            clearAuthSession();
            showToast("Vui lòng đăng nhập để yêu thích sản phẩm.", "error");
            router.push("/login");
        } finally {
            setFavoriting(false);
        }
    };

    const handleAddToCart = async () => {
        if (addingToCart || !isApiProduct) {
            showToast("Sản phẩm này chưa hỗ trợ mua trực tiếp.", "info");
            return;
        }

        try {
            setAddingToCart(true);
            const profileRes = await getProfile();
            await addToCart(profileRes.data.user_id, id, 1);
            showToast("Đã thêm sản phẩm vào giỏ hàng.", "success");
        } catch (error) {
            console.error("Failed to add product to cart:", error);
            const errorMessage = error instanceof Error ? error.message : "";
            const isAuthError = /API error:\s*(401|403)\b/.test(errorMessage);

            if (isAuthError) {
                clearAuthSession();
                showToast("Vui lòng đăng nhập để mua hàng.", "error");
                router.push("/login");
                return;
            }

            showToast("Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại.", "error");
        } finally {
            setAddingToCart(false);
        }
    };

    return (
        <article
            role="link"
            tabIndex={0}
            aria-label={`Open product details for ${name}`}
            className="group/card card flex h-full cursor-pointer flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
            onClick={handleCardClick}
            onKeyDown={handleCardKeyDown}
        >
            <div
                className="relative h-44 w-full bg-cover bg-center"
                style={{
                    backgroundImage: `url(${image})`,
                }}
            >
                {isApiProduct ? (
                    <button
                        type="button"
                        aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                        className={`absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition-all duration-200 ${isFavorite
                            ? "border-[#15803d] bg-[#15803d] text-white opacity-100"
                            : "border-white/60 bg-black/25 text-white opacity-0 group-hover/card:opacity-100 hover:border-white hover:bg-white hover:text-[#15803d]"
                            }`}
                        onClick={(event) => {
                            event.stopPropagation();
                            void handleFavorite();
                        }}
                        disabled={favoriting}
                    >
                        <Heart className={`h-4 w-4 ${isFavorite ? "fill-white" : "fill-white group-hover/card:fill-[#15803d]"}`} />
                    </button>
                ) : null}
            </div>
            <div className="flex flex-1 flex-col p-3">
                <div className="h-6">
                    {tag ? <span className="badge bg-brand-soft text-brand">{tag}</span> : null}
                </div>
                <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-semibold text-ink">{name}</h3>
                {unit ? <p className="line-clamp-2 min-h-10 text-sm text-ink-soft">{unit}</p> : <div className="min-h-10" />}

                <div className="mt-1 flex min-h-8 items-center gap-2">
                    <strong className="text-xl text-brand">{toVnd(price)}</strong>
                    {oldPrice ? (
                        <span className="text-sm text-ink-soft line-through">{toVnd(oldPrice)}</span>
                    ) : (
                        <span className="invisible text-sm">0</span>
                    )}
                </div>

                <div className="mt-auto flex items-center gap-2 pt-3">
                    <Link href={detailHref} className="btn-outline flex-1 text-center text-sm" onClick={(event) => event.stopPropagation()}>
                        Chi tiết
                    </Link>
                    <button
                        type="button"
                        className="btn-primary flex-1 text-sm disabled:cursor-not-allowed disabled:opacity-70"
                        onClick={(event) => {
                            event.stopPropagation();
                            void handleAddToCart();
                        }}
                        disabled={addingToCart}
                    >
                        {addingToCart ? "Đang thêm..." : ctaLabel}
                    </button>
                </div>
            </div>
        </article>
    );
}
