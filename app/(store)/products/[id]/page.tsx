"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/ui/product-card";
import SectionTitle from "@/components/ui/section-title";
import { useAppToast } from "@/components/ui/toast-provider";
import { addToCart, clearAuthSession, createComment, getComments, getFavorites, getProduct, getProducts, getProfile } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { Product, ProductDetail } from "@/lib/types";
import { Star, Minus, Plus, ChevronLeft, ChevronRight } from "lucide-react";

type ProductDetailPageProps = {
    params: Promise<{ id: string }>;
};

type ReviewView = {
    comment_id: string;
    comment: string;
    star: number;
    create_at: string;
    user?: {
        name?: string;
    };
};

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
    const { id } = use(params);
    const router = useRouter();
    const { showToast } = useAppToast();

    const [quantity, setQuantity] = useState(1);
    const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
    const [favoriteMap, setFavoriteMap] = useState<Record<string, string>>({});
    const [reviews, setReviews] = useState<ReviewView[]>([]);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [addingToCart, setAddingToCart] = useState(false);
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [submittingReview, setSubmittingReview] = useState(false);
    const [inlineComment, setInlineComment] = useState("");
    const [submittingInlineComment, setSubmittingInlineComment] = useState(false);
    const [showInlineCommentButton, setShowInlineCommentButton] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [productResponse, relatedResponse, commentsResponse] = await Promise.all([
                    getProduct(id),
                    getProducts(1, 6),
                    getComments(1, 5, id),
                ]);

                setProduct(productResponse.data);
                setRelatedProducts(
                    relatedResponse.data.filter((item) => item.product_id !== id).slice(0, 4)
                );
                setReviews(commentsResponse.data);
            } catch (error) {
                console.error("Failed to fetch product detail:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [id]);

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

    const handleSubmitReview = async () => {
        if (!reviewComment.trim()) {
            showToast("Vui lòng nhập nội dung đánh giá.", "error");
            return;
        }

        try {
            setSubmittingReview(true);
            const profileRes = await getProfile();
            await createComment({
                productId: id,
                userId: profileRes.data.user_id,
                rating: reviewRating,
                comment: reviewComment.trim(),
            });

            const commentsResponse = await getComments(1, 5, id);
            setReviews(commentsResponse.data);
            setIsReviewModalOpen(false);
            setReviewComment("");
            setReviewRating(5);
            showToast("Đánh giá đã được gửi.", "success");
        } catch (error) {
            console.error("Failed to create review:", error);
            clearAuthSession();
            showToast("Vui lòng đăng nhập để gửi đánh giá.", "error");
            router.push("/login");
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleSubmitInlineComment = async () => {
        if (!inlineComment.trim()) {
            showToast("Vui lòng nhập bình luận.", "error");
            return;
        }

        try {
            setSubmittingInlineComment(true);
            const profileRes = await getProfile();
            await createComment({
                productId: id,
                userId: profileRes.data.user_id,
                rating: 5,
                comment: inlineComment.trim(),
            });

            const commentsResponse = await getComments(1, 5, id);
            setReviews(commentsResponse.data);
            setInlineComment("");
            setShowInlineCommentButton(false);
            showToast("Bình luận đã được gửi.", "success");
        } catch (error) {
            console.error("Failed to create inline comment:", error);
            clearAuthSession();
            showToast("Vui lòng đăng nhập để bình luận.", "error");
            router.push("/login");
        } finally {
            setSubmittingInlineComment(false);
        }
    };

    if (loading) {
        return <div className="py-10 text-center text-ink-soft">Loading product...</div>;
    }

    if (!product) {
        return <div className="py-10 text-center text-ink-soft">Product not found.</div>;
    }

    const galleryImages = product.images.length
        ? product.images.map((item) => item.url_image)
        : [product.url_image];
    const mainImage = galleryImages[selectedImageIndex] ?? product.url_image;

    const unitOptions = [
        // { unit_id: "base", nameConvertUnit: product.baseUnit ?? "Unit", priceUnit: product.price, convertValueBaseUnit: 1 },
        ...(product.units ?? []),
    ];

    const selectedUnit = unitOptions.find((u) => u.unit_id === selectedUnitId) ?? unitOptions[0];
    const selectedUnitPrice = Number(selectedUnit?.priceUnit ?? product.price ?? 0);
    const totalAmount = selectedUnitPrice * quantity;
    const canSlideImages = galleryImages.length > 1;

    const decreaseQuantity = () => setQuantity((prev) => Math.max(1, prev - 1));
    const increaseQuantity = () => setQuantity((prev) => prev + 1);
    const goToPreviousImage = () => {
        if (!canSlideImages) return;
        setSelectedImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
    };
    const goToNextImage = () => {
        if (!canSlideImages) return;
        setSelectedImageIndex((prev) => (prev + 1) % galleryImages.length);
    };

    const handleBuyNow = async () => {
        if (addingToCart) return;

        const finalQuantity = quantity;

        try {
            setAddingToCart(true);
            const profileRes = await getProfile();
            const unitIdToSend = selectedUnit?.unit_id === "base" ? undefined : selectedUnit?.unit_id;
            await addToCart(profileRes.data.user_id, product.product_id, finalQuantity, unitIdToSend);
            showToast("Đã thêm sản phẩm vào giỏ hàng.", "success");
            // router.push("/cart");
        } catch (error) {
            console.error("Failed to buy product:", error);
            clearAuthSession();
            showToast("Vui lòng đăng nhập để mua hàng.", "error");
            router.push("/login");
        } finally {
            setAddingToCart(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="space-y-6">
                    <div className="card relative rounded-lg bg-white p-8">
                        <div
                            className="h-130 w-full bg-contain bg-center bg-no-repeat"
                            style={{
                                backgroundImage: `url(${mainImage})`,
                            }}
                        />

                        {canSlideImages && (
                            <>
                                <button
                                    type="button"
                                    aria-label="Previous image"
                                    className="absolute left-3 top-1/2 flex h-12 w-10 -translate-y-1/2 items-center justify-center rounded-r-lg bg-[#9ca3af]/70 text-white transition hover:bg-[#6b7280]/80"
                                    onClick={goToPreviousImage}
                                >
                                    <ChevronLeft className="h-6 w-6" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next image"
                                    className="absolute right-3 top-1/2 flex h-12 w-10 -translate-y-1/2 items-center justify-center rounded-l-lg bg-[#9ca3af]/70 text-white transition hover:bg-[#6b7280]/80"
                                    onClick={goToNextImage}
                                >
                                    <ChevronRight className="h-6 w-6" />
                                </button>
                            </>
                        )}
                    </div>
                    <div className="flex gap-4 overflow-x-auto">
                        {galleryImages.map((image, idx) => (
                            <div
                                key={`${image}-${idx}`}
                                className={`h-24 w-24 shrink-0 rounded-lg border-2 bg-cover bg-center transition-all ${idx === selectedImageIndex
                                    ? "border-brand bg-white"
                                    : "border-transparent bg-[#f6f3f2]"
                                    }`}
                                style={{
                                    backgroundImage: `url(${image})`,
                                }}
                                role="button"
                                tabIndex={0}
                                onClick={() => setSelectedImageIndex(idx)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        setSelectedImageIndex(idx);
                                    }
                                }}
                            />
                        ))}
                    </div>
                </div>

                <aside className="card h-fit p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Daily heritage • fresh daily</p>
                    <h1 className="mt-3 text-2xl font-bold text-ink">{product.name}</h1>
                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-soft">Selection</p>

                    <div className="mt-3 space-y-2">
                        {unitOptions.map((option, idx) => (
                            <label
                                key={idx}
                                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-2.5 transition-all ${selectedUnitId === option.unit_id || (selectedUnitId === null && option.unit_id === "base")
                                    ? "border-brand bg-brand/5"
                                    : "border-line hover:border-ink-soft"
                                    }`}
                            >
                                <input
                                    type="radio"
                                    name="selection"
                                    checked={selectedUnitId === option.unit_id || (selectedUnitId === null && option.unit_id === "base")}
                                    onChange={() => setSelectedUnitId(option.unit_id)}
                                    className="h-4 w-4 accent-brand"
                                />
                                <span className="flex-1 text-sm font-medium text-ink">
                                    {option.unit_id === "base"
                                        ? option.nameConvertUnit
                                        : `${option.nameConvertUnit} (${option.convertValueBaseUnit ?? 1} ${product.baseUnit ?? "Unit"})`}
                                </span>
                                <span className={`text-sm font-bold ${selectedUnitId === option.unit_id ? "text-brand" : "text-ink-soft"}`}>
                                    {toVnd(Number(option.priceUnit ?? 0))}
                                </span>
                            </label>
                        ))}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between gap-4">
                        <div>
                            <p className="text-xs uppercase text-ink-soft">Total Amount</p>
                            <p className="mt-1 text-3xl font-bold text-brand">{toVnd(totalAmount)}</p>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg border border-line">
                            <button
                                className="p-1.5 text-ink-soft transition hover:text-ink"
                                aria-label="Decrease quantity"
                                onClick={decreaseQuantity}
                            >
                                <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-8 text-center text-sm font-medium text-ink">{quantity}</span>
                            <button
                                className="p-1.5 text-ink-soft transition hover:text-ink"
                                aria-label="Increase quantity"
                                onClick={increaseQuantity}
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="btn-primary mt-5 w-full rounded-lg py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-70"
                        onClick={() => void handleBuyNow()}
                        disabled={addingToCart}
                    >
                        {addingToCart ? "Đang xử lý..." : "Mua"}
                    </button>

                    <div className="mt-4 rounded-lg bg-[#e9fbf4] px-4 py-3 text-sm">
                        <p className="font-semibold text-[#059669]">Free Cold-Chain Delivery</p>
                        <p className="mt-1 text-xs text-[#0f766e]">Orders over 550,000d qualify for express delivery.</p>
                    </div>
                </aside>
            </div>

            <div className="space-y-6">
                <article className="card rounded-lg bg-[#f6f3f2] p-8">
                    <h2 className="text-base font-bold uppercase tracking-wider text-ink-soft">Mô tả sản phẩm</h2>
                    <div className="mt-6 grid grid-cols-3 gap-0">
                        {/* {productInfoRows.map((spec) => (
                            <div key={spec.label} className="col-span-3 border-t border-[rgba(189,202,185,0.2)] first:border-t-0 py-4">
                                <div className="grid grid-cols-3 gap-0">
                                    <span className="text-sm font-semibold uppercase text-ink-soft">{spec.label}</span>
                                    <span className="col-span-2 text-base font-normal text-ink">{spec.value}</span>
                                </div>
                            </div>
                        ))} */}
                    </div>

                    <div className="mt-6 space-y-4 border-t border-[rgba(189,202,185,0.2)] pt-4">
                        <div>
                            <h3 className="text-sm font-semibold uppercase text-ink-soft">Mô tả</h3>
                            <p className="mt-1 text-sm leading-relaxed text-ink">{product.description || "Không có mô tả."}</p>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold uppercase text-ink-soft">Câu chuyện sản phẩm</h3>
                            <p className="mt-1 text-sm leading-relaxed text-ink">{product.blogProduct || "Không có thông tin bổ sung."}</p>
                        </div>
                    </div>
                </article>

                <article className="card rounded-lg bg-white p-8">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold uppercase tracking-wider text-ink-soft">Đánh giá sản phẩm</h2>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                className="text-xs font-semibold uppercase text-brand"
                                onClick={() => setIsReviewModalOpen(true)}
                            >
                                Viết đánh giá
                            </button>
                            <button className="text-xs font-semibold uppercase text-brand">Xem tất cả</button>
                        </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className="h-4 w-4 fill-[#f59e0b] text-[#f59e0b]"
                                />
                            ))}
                        </div>
                        <p className="text-sm font-bold text-ink">
                            {product.starAvg.toFixed(1)} <span className="font-normal text-ink-soft">({product.reviewCount} đánh giá)</span>
                        </p>
                    </div>

                    <div className="mt-4 space-y-3">
                        {reviews.map((review, idx) => {
                            const authorName = review.user?.name ?? "Ẩn danh";
                            const avatarText = authorName
                                .split(" ")
                                .map((part: string) => part[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase();

                            return (
                                <div key={review.comment_id}>
                                    <div className="flex items-start justify-between gap-3 pb-3">
                                        <div className="flex items-start gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d1d5db] text-xs font-bold text-ink">
                                                {avatarText}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-1">
                                                    <p className="text-sm font-bold text-ink">{authorName}</p>
                                                    <p className="text-xs text-ink-soft">• Verified customer</p>
                                                </div>
                                                <div className="mt-1 flex items-center gap-1">
                                                    {Array.from({ length: review.star }).map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className="h-3 w-3 fill-[#f59e0b] text-[#f59e0b]"
                                                        />
                                                    ))}
                                                </div>
                                                <p className="mt-2 text-sm text-ink">{review.comment}</p>
                                            </div>
                                        </div>
                                        <p className="shrink-0 text-xs text-ink-soft">{new Date(review.create_at).toLocaleDateString("en-US")}</p>
                                    </div>
                                    {idx < reviews.length - 1 && <div className="border-b border-line" />}
                                </div>
                            );
                        })}

                        {reviews.length === 0 && (
                            <p className="text-sm text-ink-soft">Chưa có đánh giá nào cho sản phẩm này.</p>
                        )}
                    </div>
                </article>

                {/* <article className="card rounded-lg bg-white p-8">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold uppercase tracking-wider text-ink-soft">Bình luận</h2>
                    </div>

                    <textarea
                        className="mt-3 min-h-24 w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-brand"
                        placeholder="Moi ban binh luan hoac dat cau hoi"
                        value={inlineComment}
                        onChange={(event) => setInlineComment(event.target.value)}
                        onFocus={() => setShowInlineCommentButton(true)}
                        onClick={() => setShowInlineCommentButton(true)}
                    />
                    <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="text-xs text-ink-soft">Bình luận sẽ được gửi với đánh giá mặc định 5 sao.</p>
                        {showInlineCommentButton ? (
                            <button
                                type="button"
                                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-70"
                                onClick={() => void handleSubmitInlineComment()}
                                disabled={submittingInlineComment}
                            >
                                {submittingInlineComment ? "Đang gửi..." : "Gửi bình luận"}
                            </button>
                        ) : null}
                    </div>
                </article> */}
            </div>

            {isReviewModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-ink">Write your review</h3>
                            <button
                                type="button"
                                className="text-sm font-semibold text-ink-soft transition hover:text-ink"
                                onClick={() => setIsReviewModalOpen(false)}
                            >
                                Close
                            </button>
                        </div>

                        <p className="mt-4 text-sm font-semibold text-ink">Rating</p>
                        <div className="mt-2 flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, index) => {
                                const value = index + 1;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        className="transition"
                                        onClick={() => setReviewRating(value)}
                                        aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
                                    >
                                        <Star
                                            className={`h-6 w-6 ${value <= reviewRating
                                                ? "fill-[#f59e0b] text-[#f59e0b]"
                                                : "text-[#d1d5db]"
                                                }`}
                                        />
                                    </button>
                                );
                            })}
                        </div>

                        <label className="mt-4 block text-sm font-semibold text-ink" htmlFor="review-comment">
                            Review content
                        </label>
                        <textarea
                            id="review-comment"
                            className="mt-2 min-h-28 w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-brand"
                            placeholder="Share your experience with this product..."
                            value={reviewComment}
                            onChange={(event) => setReviewComment(event.target.value)}
                        />

                        <div className="mt-5 flex justify-end gap-3">
                            <button
                                type="button"
                                className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink-soft transition hover:text-ink"
                                onClick={() => setIsReviewModalOpen(false)}
                                disabled={submittingReview}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-70"
                                onClick={() => void handleSubmitReview()}
                                disabled={submittingReview}
                            >
                                {submittingReview ? "Submitting..." : "Submit Review"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div>
                <SectionTitle title="Sản phẩm khác" />
                <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {relatedProducts.map((item) => (
                        <ProductCard
                            key={item.product_id}
                            product={item}
                            isFavorite={Boolean(favoriteMap[item.product_id])}
                            favoriteId={favoriteMap[item.product_id]}
                            onFavoriteChanged={handleFavoriteChanged}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
