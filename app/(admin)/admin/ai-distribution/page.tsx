"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TrendingUp, AlertCircle, Package, Zap } from "lucide-react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import type {
    AiForecastProductDemandPoint,
    AiForecastSlowMovingProduct,
    AiForecastTopSellingProduct,
    Branch,
    Inventory,
    Product,
} from "@/lib/types";
import {
    chatAIAInventory,
    getAiForecastProductDemand,
    getAiForecastSlowMoving,
    getAiForecastTopSelling,
    getBranches,
    getInventories,
    getProducts,
} from "@/lib/api";
import dynamic from "next/dynamic";

const ForecastChart = dynamic(() => import("@/components/ui/forecast-chart"), { ssr: false });

type Message = {
    id: number;
    sender: "user" | "ai";
    text: string;
};

type AiRecommendation = {
    product_id?: number;
    product_name?: string;
    branch_id?: number;
    current_inventory?: number;
    forecast_next_days?: number;
    safety_stock?: number;
    recommended_import_quantity?: number;
    recommendation_note?: string;
    [k: string]: unknown;
};

type AiStockTransfer = {
    branch_analysis?: Array<{
        branch_id: number;
        branch_name: string;
        current_inventory: number;
        forecast_demand: number;
        balance: number;
        surplus: number;
        shortage: number;
    }>;
    transfer_recommendations?: Array<Record<string, unknown>>;
    [k: string]: unknown;
};

// StatCard component
function StatCard({
    label,
    value,
    change,
    trend,
    icon: Icon,
}: {
    label: string;
    value: string | number;
    change: string;
    trend: "up" | "down" | "neutral";
    icon: React.ComponentType<{ className: string }>;
}) {
    const trendColor =
        trend === "up" ? "text-green-600" : trend === "down" ? "text-red-600" : "text-gray-600";
    const trendBg =
        trend === "up" ? "bg-green-50" : trend === "down" ? "bg-red-50" : "bg-gray-50";

    return (
        <div className={`rounded-lg ${trendBg} border border-line p-4`}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">

                        {label}
                        {label}
                    </p>
                    <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
                    <p className={`mt-1 text-sm font-semibold ${trendColor}`}>{change}</p>
                </div>
                <Icon className={`h-6 w-6 ${trendColor}`} />
            </div>
        </div>
    );
}

// Parse and render AI response with inline images and product links
function RecommendationContent({ text }: { text: string }) {
    const parts: Array<{
        type: "text" | "image" | "productLink";
        value: string;
    }> = [];

    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            parts.push({
                type: "text",
                value: text.substring(lastIndex, match.index),
            });
        }

        const [, label, url] = match;

        if (label === "urlImage") {
            parts.push({ type: "image", value: url });
        } else if (label === "productId") {
            parts.push({ type: "productLink", value: url });
        }

        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        parts.push({
            type: "text",
            value: text.substring(lastIndex),
        });
    }

    return (
        <div className="space-y-3">
            {parts.map((part, idx) => {
                if (part.type === "text") {
                    return (
                        <div key={idx} className="whitespace-pre-wrap text-sm text-ink">
                            {part.value}
                        </div>
                    );
                }

                if (part.type === "image") {
                    return (
                        <img
                            key={idx}
                            src={part.value}
                            alt="product"
                            className="my-2 h-24 w-24 rounded-lg object-cover"
                        />
                    );
                }

                if (part.type === "productLink") {
                    return (
                        <Link
                            key={idx}
                            href={`/admin/products/${part.value}`}
                            className="inline-block rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#166c29]"
                        >
                            Xem chi tiết →
                        </Link>
                    );
                }

                return null;
            })}
        </div>
    );
}

function formatOneDecimal(value: unknown) {
    const numberValue = Number(value);
    if (!Number.isFinite(numberValue)) return "0.0";
    return numberValue.toFixed(1);
}

export default function AiDistributionPage() {
    const [branches, setBranches] = useState<Branch[]>([]);
    const [selectedForecastBranchId, setSelectedForecastBranchId] = useState("");
    const [selectedAiBranchId, setSelectedAiBranchId] = useState("");
    const [forecastSearchTerm, setForecastSearchTerm] = useState("");
    const [selectedForecastProductId, setSelectedForecastProductId] = useState("");
    const [selectedForecastProductName, setSelectedForecastProductName] = useState("");
    const [aiSearchTerm, setAiSearchTerm] = useState("");
    const [selectedAiProductId, setSelectedAiProductId] = useState("");
    const [selectedAiProductName, setSelectedAiProductName] = useState("");
    const [forecastDays, setForecastDays] = useState("14");
    const [topSellingDays, setTopSellingDays] = useState(7);
    const [topSellingLimit, setTopSellingLimit] = useState(5);
    const [slowMovingMinDays, setSlowMovingMinDays] = useState(180);
    const [messages, setMessages] = useState<Message[]>([]);
    const [showRecommendationModal, setShowRecommendationModal] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [aiRecommendation, setAiRecommendation] = useState<AiRecommendation | null>(null);
    const [aiStockTransfer, setAiStockTransfer] = useState<AiStockTransfer | null>(null);
    const [aiSuggestionResponse, setAiSuggestionResponse] = useState<string>("");
    const [products, setProducts] = useState<Product[]>([]);
    const [forecastData, setForecastData] = useState<AiForecastProductDemandPoint[]>([]);
    const [inventoryData, setInventoryData] = useState<Inventory[]>([]);
    const [topSelling, setTopSelling] = useState<AiForecastTopSellingProduct[]>([]);
    const [slowMoving, setSlowMoving] = useState<AiForecastSlowMovingProduct[]>([]);
    const [demandLoading, setDemandLoading] = useState(false);
    const [inventoryLoading, setInventoryLoading] = useState(false);
    const [showInventoryTable, setShowInventoryTable] = useState(false);
    const [inventoryError, setInventoryError] = useState("");
    const [topSellingLoading, setTopSellingLoading] = useState(false);
    const [slowMovingLoading, setSlowMovingLoading] = useState(false);
    const [forecastDebouncedSearchTerm, setForecastDebouncedSearchTerm] = useState("");
    const [aiDebouncedSearchTerm, setAiDebouncedSearchTerm] = useState("");
    const [forecastError, setForecastError] = useState("");

    useEffect(() => {
        const load = async () => {
            try {
                const [branchesRes, productsRes] = await Promise.all([
                    getBranches(1, 50),
                    getProducts(1, 200),
                ]);
                setBranches(branchesRes.data || []);
                setProducts(productsRes.data || []);
                if (branchesRes.data?.[0]) {
                    setSelectedForecastBranchId(branchesRes.data[0].branch_id);
                    setSelectedAiBranchId(branchesRes.data[0].branch_id);
                }
            } catch (err) {
                console.error("Failed to load branches and products", err);
            }
        };

        load();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setForecastDebouncedSearchTerm(forecastSearchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [forecastSearchTerm]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setAiDebouncedSearchTerm(aiSearchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [aiSearchTerm]);

    const filteredForecastProducts = useMemo(
        () =>
            forecastDebouncedSearchTerm.trim()
                ? products
                    .filter((p) => p.name?.toLowerCase().includes(forecastDebouncedSearchTerm.toLowerCase()))
                    .slice(0, 6)
                : [],
        [forecastDebouncedSearchTerm, products]
    );

    const filteredAiProducts = useMemo(
        () =>
            aiDebouncedSearchTerm.trim()
                ? products
                    .filter((p) => p.name?.toLowerCase().includes(aiDebouncedSearchTerm.toLowerCase()))
                    .slice(0, 6)
                : [],
        [aiDebouncedSearchTerm, products]
    );

    const maxForecastQuantity = useMemo(
        () => Math.max(1, ...forecastData.map((point) => Number(point.forecast_quantity) || 0)),
        [forecastData]
    );

    const handleGenerateForecast = async () => {
        if (!selectedForecastBranchId || !selectedForecastProductId) {
            setForecastError("Vui lòng chọn chi nhánh và sản phẩm trước khi dự báo.");
            return;
        }

        setForecastError("");
        setInventoryError("");
        setShowInventoryTable(true);
        setDemandLoading(true);
        setInventoryLoading(true);

        try {
            const [forecastResponse, inventoryResponse] = await Promise.all([
                getAiForecastProductDemand(selectedForecastProductId, selectedForecastBranchId, Number(forecastDays)),
                getInventories(1, 100, selectedForecastProductId),
            ]);

            setForecastData(forecastResponse.forecasts ?? []);
            setInventoryData(inventoryResponse.data ?? []);
        } catch (err) {
            console.error("Failed to load product demand forecast", err);
            setForecastData([]);
            setInventoryData([]);
            setForecastError("Không tải được dự báo. Vui lòng thử lại.");
            setInventoryError("Không tải được tồn kho của sản phẩm. Vui lòng thử lại.");
        } finally {
            setDemandLoading(false);
            setInventoryLoading(false);
        }
    };

    useEffect(() => {
        if (!selectedForecastBranchId) {
            setTopSelling([]);
            return;
        }

        const load = async () => {
            try {
                setTopSellingLoading(true);
                const response = await getAiForecastTopSelling(selectedForecastBranchId, topSellingDays, topSellingLimit);
                setTopSelling(response.top_products ?? []);
            } catch (err) {
                console.error("Failed to load top selling AI data", err);
                setTopSelling([]);
            } finally {
                setTopSellingLoading(false);
            }
        };

        load();
    }, [selectedForecastBranchId, topSellingDays, topSellingLimit]);

    useEffect(() => {
        const load = async () => {
            try {
                setSlowMovingLoading(true);
                const response = await getAiForecastSlowMoving(slowMovingMinDays);
                setSlowMoving(response.slow_moving_products ?? []);
            } catch (err) {
                console.error("Failed to load slow-moving AI data", err);
                setSlowMoving([]);
            } finally {
                setSlowMovingLoading(false);
            }
        };

        load();
    }, [slowMovingMinDays]);

    const handleGenerateRecommendation = async () => {
        const branchName = branches.find((branch) => branch.branch_id === selectedAiBranchId)?.name ?? "All branches";
        const prompt = `Generate AI recommendations for:
- Location: ${branchName}
- Product: ${selectedAiProductName || "All products"}
- Forecast days: ${forecastDays}

Provide inventory optimization strategies and distribution recommendations.`;

        const trimmed = prompt.trim();
        if (isLoading) return;

        const userMessage: Message = {
            id: Date.now(),
            sender: "user",
            text: trimmed,
        };
        setMessages((prev) => [...prev, userMessage]);
        setIsLoading(true);

        // build message history if needed in future; currently API expects product/branch/days only

        try {
            const resp = await chatAIAInventory(
                selectedAiProductId,
                selectedAiBranchId,
                Number(forecastDays)
            );

            // store structured pieces for richer UI
            setAiRecommendation(resp?.recommendation ?? null);
            setAiStockTransfer(resp?.stockTransfer ?? null);
            setAiSuggestionResponse(resp?.aiSuggestion?.response ?? "");

            const aiText =
                resp?.aiSuggestion?.response ??
                resp?.recommendation?.recommendation_note ??
                resp?.recommendation?.recommendation ??
                "Không thể tạo gợi ý. Vui lòng thử lại.";

            const aiMessage: Message = {
                id: Date.now() + 1,
                sender: "ai",
                text: aiText,
            };
            setMessages((prev) => [...prev, aiMessage]);
        } catch (error) {
            console.error("Error calling AI:", error);
            const errorMessage: Message = {
                id: Date.now() + 1,
                sender: "ai",
                text: "Lỗi kết nối AI. Vui lòng thử lại.",
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header Section */}
            <div className="space-y-2">
                <h1 className="text-4xl font-bold text-ink">GreenMart Forecast</h1>
                <p className="text-sm text-ink-soft">
                    AI-powered inventory intelligence for regional hubs. Predicting demand based on
                    seasonal shifts and consumption trends.
                </p>
                <div className="mt-4 flex items-center justify-between">
                    <div className="flex gap-3">
                        <select
                            value={selectedForecastBranchId}
                            onChange={(e) => setSelectedForecastBranchId(e.target.value)}
                            className="input text-sm"
                        >
                            {branches.length > 0 ? (
                                branches.map((branch) => (
                                    <option key={branch.branch_id} value={branch.branch_id}>
                                        {branch.name}
                                    </option>
                                ))
                            ) : (
                                <option value="">Đang tải chi nhánh...</option>
                            )}
                        </select>
                    </div>
                    <button className="btn-primary inline-flex items-center gap-2 text-sm">
                        📊 Xuất báo cáo
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* <StatCard
                    label="Forecast Demand"
                    value="14.2k"
                    change="+12.4%"
                    trend="up"
                    icon={TrendingUp}
                />
                <StatCard
                    label="Slow-moving SKU"
                    value="184 items"
                    change="-2.1%"
                    trend="down"
                    icon={Package}
                />
                <StatCard
                    label="Transfers Recomm."
                    value="1,250 kg"
                    change="24 pending"
                    trend="neutral"
                    icon={Zap}
                />
                <StatCard
                    label="Stock Alerts"
                    value="12"
                    change="Critical"
                    trend="down"
                    icon={AlertCircle}
                /> */}
            </div>

            {/* Demand Horizon Chart */}
            <article className="card space-y-4 p-6">
                <div>
                    <h2 className="text-lg font-bold text-ink">Demand Horizon (Model: XGBoost)</h2>
                    <p className="text-xs text-ink-soft">
                        Dự đoán nhu cầu tiêu thụ của các sản phảm theo chi nhánh trong 7, 14, 30 ngày tới
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
                    <div className="lg:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                            Chọn sản phẩm
                        </label>
                        <input
                            type="text"
                            placeholder="Tìm kiếm sản phẩm..."
                            value={selectedForecastProductName}
                            onChange={(e) => {
                                setSelectedForecastProductName(e.target.value);
                                setSelectedForecastProductId("");
                                setForecastSearchTerm(e.target.value);
                            }}
                            className="input mt-2 text-sm"
                        />
                        {forecastSearchTerm.trim() ? (
                            <div className="mt-3">
                                {filteredForecastProducts.length > 0 ? (
                                    <>
                                        <span className="mb-2 block text-sm font-semibold text-ink">Gợi ý sản phẩm</span>
                                        <div className="grid gap-2 grid-cols-2 md:grid-cols-3">
                                            {filteredForecastProducts.map((product) => (
                                                <button
                                                    key={product.product_id}
                                                    type="button"
                                                    onClick={() => {
                                                        setForecastSearchTerm(product.name);
                                                        setSelectedForecastProductId(product.product_id);
                                                        setSelectedForecastProductName(product.name);
                                                    }}
                                                    className={`flex items-start gap-3 rounded-md border p-2 text-left text-sm transition ${selectedForecastProductId === product.product_id
                                                        ? "border-brand bg-brand/5"
                                                        : "border-line hover:border-brand/50"
                                                        }`}
                                                >
                                                    <div className="overflow-hidden rounded-sm">
                                                        <img
                                                            src={product.url_image}
                                                            alt={product.name}
                                                            className="h-16 w-16 object-cover"
                                                        />
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="line-clamp-2 font-semibold text-ink text-sm">{product.name}</div>
                                                        <div className="mt-1 text-xs text-ink-soft">{product.price ? `${product.price} đ` : ""}</div>
                                                        {selectedForecastProductId === product.product_id && (
                                                            <div className="mt-2 inline-block rounded-md bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">Đã chọn</div>
                                                        )}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="mt-2 text-sm text-ink-soft">Không có gợi ý phù hợp.</div>
                                )}
                            </div>
                        ) : null}
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                            Chi nhánh
                        </label>
                        <select
                            value={selectedForecastBranchId}
                            onChange={(e) => setSelectedForecastBranchId(e.target.value)}
                            className="input mt-2 text-sm"
                        >
                            {branches.length > 0 ? (
                                branches.map((branch) => (
                                    <option key={branch.branch_id} value={branch.branch_id}>
                                        {branch.name}
                                    </option>
                                ))
                            ) : (
                                <option value="">Đang tải chi nhánh...</option>
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                            Số ngày dự báo
                        </label>
                        <select
                            value={forecastDays}
                            onChange={(e) => setForecastDays(e.target.value)}
                            className="input mt-2 text-sm"
                        >
                            <option value="7">7 ngày</option>
                            <option value="14">14 ngày</option>
                            <option value="30">30 ngày</option>
                            <option value="60">60 ngày</option>
                        </select>
                    </div>
                    <div className="flex items-end justify-end">
                        <button
                            type="button"
                            onClick={handleGenerateForecast}
                            disabled={demandLoading || !selectedForecastBranchId || !selectedForecastProductId}
                            className="btn-primary w-full rounded-2xl px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:bg-[#84bb7d]"
                        >
                            {demandLoading ? "Đang dự báo..." : "Dự đoán biểu đồ"}
                        </button>
                    </div>
                </div>

                <div className="rounded-lg border border-line bg-[#f9fbf9] p-4">
                    {demandLoading ? (
                        <div className="flex h-60 items-center justify-center text-sm text-ink-soft">
                            Đang tải dự báo...
                        </div>
                    ) : forecastData.length > 0 ? (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between text-xs text-ink-soft">
                                <span>{selectedForecastProductName || "Chưa chọn sản phẩm"}</span>
                                <span>{branches.find((branch) => branch.branch_id === selectedForecastBranchId)?.name ?? "Không có chi nhánh"}</span>
                            </div>
                            <ForecastChart data={forecastData} max={maxForecastQuantity} />
                        </div>
                    ) : (
                        <div className="flex h-40 items-center justify-center text-sm text-ink-soft">
                            {forecastError || "Chọn chi nhánh và sản phẩm hợp lệ rồi bấm nút Dự đoán biểu đồ."}
                        </div>
                    )}
                </div>
                {showInventoryTable ? (
                    <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base font-bold text-ink">Tồn kho theo chi nhánh</h3>
                                <p className="text-xs text-ink-soft">
                                    Hiển thị sau khi bấm Dự đoán biểu đồ cho sản phẩm đã chọn.
                                </p>
                            </div>
                        </div>

                        {inventoryLoading ? (
                            <div className="flex h-28 items-center justify-center text-sm text-ink-soft">
                                Đang tải tồn kho...
                            </div>
                        ) : inventoryError ? (
                            <div className="flex h-28 items-center justify-center text-sm text-red-600">
                                {inventoryError}
                            </div>
                        ) : inventoryData.length > 0 ? (
                            <div className="overflow-x-auto rounded-2xl border border-line">
                                <table className="w-full text-sm">
                                    <thead className="bg-[#f8faf8]">
                                        <tr className="border-b border-line">
                                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">Branch</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">Product</th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-soft">Quantity</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {inventoryData.map((item, index) => (
                                            <tr key={`${item.inventory_id}-${item.branch_id}-${item.product_id}-${index}`} className="border-b border-line last:border-b-0 hover:bg-[#f9fbf9]">
                                                <td className="px-4 py-3 text-ink">
                                                    <div className="font-semibold">{item.branch?.name ?? item.branch_id}</div>
                                                    <div className="text-xs text-ink-soft">{item.branch?.district ?? item.branch?.city ?? ""}</div>
                                                </td>
                                                <td className="px-4 py-3 text-ink">
                                                    <div className="font-medium">{item.product?.name ?? item.product_id}</div>
                                                    <div className="text-xs text-ink-soft">{item.product?.baseUnit ?? ""}</div>
                                                </td>
                                                <td className="px-4 py-3 text-right font-semibold text-ink">{item.quantity}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="flex h-28 items-center justify-center text-sm text-ink-soft">
                                Không có dữ liệu tồn kho cho sản phẩm này.
                            </div>
                        )}
                    </div>
                ) : null}
                {forecastError ? (
                    <div className="mt-3 text-right text-xs text-red-600">{forecastError}</div>
                ) : null}

                <div className="flex items-center justify-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                        <div className="h-2 w-4 rounded-full bg-brand" />
                        <span className="text-ink">FORECAST</span>
                    </div>
                </div>
            </article>

            {/* AI Recommendation Engine */}
            <article className="card space-y-4 p-6">
                <div className="border-b border-line pb-4">
                    <div className="mb-2 flex items-center gap-2">
                        <Zap className="h-4 w-4 text-brand" />
                        <p className="text-xs font-semibold uppercase tracking-wide text-brand">
                            Smart Insights
                        </p>
                    </div>
                    <h2 className="text-lg font-bold text-ink">AI Recommendation Engine</h2>
                    <p className="mt-1 text-xs text-ink-soft">
                        Generate real-time inventory optimization strategies using our harvest-trained
                        neural models.
                    </p>
                </div>

                <button
                    onClick={() => {
                        setAiRecommendation(null);
                        setAiStockTransfer(null);
                        setAiSuggestionResponse("");
                        setShowRecommendationModal(true);
                    }}
                    className="btn-primary inline-flex items-center justify-center gap-2"
                >
                    <Zap className="h-4 w-4" />
                    Generate AI Recommendation
                </button>

                {showRecommendationModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                        <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
                            <div className="mb-4 flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-brand">
                                        Smart Insights
                                    </p>
                                    <h3 className="mt-2 text-2xl font-bold text-ink">
                                        AI Recommendation Settings
                                    </h3>
                                    <p className="mt-2 text-sm text-ink-soft">
                                        Chọn sản phẩm, chi nhánh và số ngày forecast trước khi tạo gợi ý.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowRecommendationModal(false)}
                                    className="rounded-full bg-slate-100 p-2 text-ink-soft transition hover:bg-slate-200"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Chi nhánh
                                    </label>
                                    <select
                                        value={selectedAiBranchId}
                                        onChange={(e) => setSelectedAiBranchId(e.target.value)}
                                        className="input mt-2 text-sm"
                                    >
                                        {branches.length > 0 ? (
                                            branches.map((branch) => (
                                                <option key={branch.branch_id} value={branch.branch_id}>
                                                    {branch.name}
                                                </option>
                                            ))
                                        ) : (
                                            <option value="">Đang tải chi nhánh...</option>
                                        )}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Số ngày forecast
                                    </label>
                                    <select
                                        value={forecastDays}
                                        onChange={(e) => setForecastDays(e.target.value)}
                                        className="input mt-2 text-sm"
                                    >
                                        <option value="7">7 ngày</option>
                                        <option value="14">14 ngày</option>
                                        <option value="30">30 ngày</option>
                                        <option value="60">60 ngày</option>
                                    </select>
                                </div>
                            </div>

                            {/* Product search on its own row below branch/forecast */}
                            <div className="mt-4">
                                <label className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                    Sản phẩm
                                </label>
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm sản phẩm..."
                                    value={aiSearchTerm}
                                    onChange={(e) => {
                                        setAiSearchTerm(e.target.value);
                                        setSelectedAiProductId("");
                                        setSelectedAiProductName(e.target.value);
                                    }}
                                    className="input mt-2 text-sm max-w-xl"
                                />
                            </div>

                            {/* Compact product suggestions (only when user typed) */}
                            {aiSearchTerm.trim() ? (
                                <div className="mt-3">
                                    {filteredAiProducts.length > 0 ? (
                                        <>
                                            <span className="mb-2 block text-sm font-semibold text-ink">Gợi ý sản phẩm</span>
                                            <div className="grid gap-2 grid-cols-2 md:grid-cols-3">
                                                {filteredAiProducts.map((product) => (
                                                    <button
                                                        key={product.product_id}
                                                        type="button"
                                                        onClick={() => {
                                                            setAiSearchTerm(product.name);
                                                            setSelectedAiProductId(product.product_id);
                                                            setSelectedAiProductName(product.name);
                                                        }}
                                                        className={`flex items-start gap-3 rounded-md border p-2 text-left text-sm transition ${selectedAiProductId === product.product_id
                                                            ? "border-brand bg-brand/5"
                                                            : "border-line hover:border-brand/50"
                                                            }`}
                                                    >
                                                        <div className="overflow-hidden rounded-sm">
                                                            <img
                                                                src={product.url_image}
                                                                alt={product.name}
                                                                className="h-16 w-16 object-cover"
                                                            />
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="line-clamp-2 font-semibold text-ink text-sm">{product.name}</div>
                                                            <div className="mt-1 text-xs text-ink-soft">{product.price ? `${product.price} đ` : ""}</div>
                                                            {selectedAiProductId === product.product_id && (
                                                                <div className="mt-2 inline-block rounded-md bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">Đã chọn</div>
                                                            )}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="mt-2 text-sm text-ink-soft">Không có gợi ý phù hợp.</div>
                                    )}
                                </div>
                            ) : null}

                            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowRecommendationModal(false)}
                                    className="rounded-2xl border border-line px-5 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        setShowRecommendationModal(false);
                                        await handleGenerateRecommendation();
                                    }}
                                    disabled={isLoading}
                                    className="rounded-2xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#166c29] disabled:cursor-not-allowed disabled:bg-[#84bb7d]"
                                >
                                    {isLoading ? "Đang tạo..." : "Generate AI Recommendation"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {aiStockTransfer?.branch_analysis?.length ? (
                    <div className="mt-6 space-y-4 border-t border-line pt-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base font-bold text-ink">Branch Analysis</h3>
                                <p className="text-xs text-ink-soft">
                                    So sánh tồn kho, nhu cầu dự báo và chênh lệch theo từng chi nhánh.
                                </p>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
                            <table className="w-full text-sm">
                                <thead className="bg-[#f8faf8]">
                                    <tr className="border-b border-line">
                                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Branch ID
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Branch Name
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Current Inventory
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Forecast Demand
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Balance
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Surplus
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                            Shortage
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {aiStockTransfer.branch_analysis.map((branch) => (
                                        <tr key={branch.branch_id} className="border-b border-line last:border-b-0 hover:bg-[#f9fbf9]">
                                            <td className="px-4 py-3 font-medium text-ink">{branch.branch_id}</td>
                                            <td className="px-4 py-3 text-ink">{branch.branch_name}</td>
                                            <td className="px-4 py-3 text-right text-ink">{formatOneDecimal(branch.current_inventory)}</td>
                                            <td className="px-4 py-3 text-right text-ink">{formatOneDecimal(branch.forecast_demand)}</td>
                                            <td className="px-4 py-3 text-right font-semibold text-ink">{formatOneDecimal(branch.balance)}</td>
                                            <td className="px-4 py-3 text-right text-ink">{formatOneDecimal(branch.surplus)}</td>
                                            <td className="px-4 py-3 text-right text-ink">{formatOneDecimal(branch.shortage)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : null}

                {/* Recommendations Content */}
                {messages.length > 0 && (
                    <div className="mt-6 space-y-4 border-t border-line pt-4">
                        {messages.map((message) => {
                            // Skip initial greeting message, show other AI responses
                            if (
                                message.text.includes("Xin chào") ||
                                message.text.includes("Vui lòng cho tôi")
                            ) {
                                return null;
                            }

                            return (
                                <div key={message.id} className="space-y-3">
                                    {message.sender === "ai" ? (
                                        <RecommendationContent text={message.text} />
                                    ) : (
                                        <div className="text-xs font-semibold text-brand uppercase tracking-wide">
                                            Query: {message.text.substring(0, 100)}...
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {isLoading && (
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 animate-bounce rounded-full bg-brand" />
                                <div className="animation-delay-100 h-2 w-2 animate-bounce rounded-full bg-brand" />
                                <div className="animation-delay-200 h-2 w-2 animate-bounce rounded-full bg-brand" />
                                <span className="text-sm text-ink-soft">Đang tạo gợi ý...</span>
                            </div>
                        )}
                    </div>
                )}
            </article>

            {/* Slow-moving Products Table */}
            {/* <article className="card space-y-4 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-ink">Slow-moving Products</h2>
                        <p className="text-xs text-ink-soft">AI detects products with high inventory days and low velocity.</p>
                    </div>
                    <label className="flex items-center gap-3 text-xs text-ink-soft">
                        <span className="font-semibold text-ink">Min days inventory</span>
                        <input
                            type="number"
                            min={0}
                            value={slowMovingMinDays}
                            onChange={(e) => setSlowMovingMinDays(Number(e.target.value) || 0)}
                            className="input w-24 text-sm"
                        />
                    </label>
                </div>
                <div className="overflow-x-auto">
                    {slowMovingLoading ? (
                        <div className="flex h-40 items-center justify-center text-sm text-ink-soft">
                            Đang tải sản phẩm slow-moving...
                        </div>
                    ) : slowMoving.length > 0 ? (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-line">
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Product
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Branch
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Stock
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Velocity
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Days Inv.
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Recommendation
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {slowMoving.map((item) => (
                                    <tr key={`${item.product_id}-${item.branch_id}`} className="border-b border-line hover:bg-[#f9fbf9]">
                                        <td className="px-4 py-3 text-ink">{item.product_name}</td>
                                        <td className="px-4 py-3 text-ink">{item.branch_id}</td>
                                        <td className="px-4 py-3 text-ink">{item.current_stock}</td>
                                        <td className="px-4 py-3 text-ink">{Number(item.current_sales_velocity).toFixed(2)}</td>
                                        <td className="px-4 py-3 font-semibold text-ink">{Math.round(item.days_of_inventory)}</td>
                                        <td className="px-4 py-3 text-xs text-ink-soft">{item.recommendation}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="flex h-40 items-center justify-center text-sm text-ink-soft">
                            Không có dữ liệu slow-moving phù hợp.
                        </div>
                    )}
                </div>
            </article> */}

            {/* Top Selling Products Table */}
            {/* <article className="card space-y-4 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-ink">Top Selling Products</h2>
                        <p className="text-xs text-ink-soft">AI identifies best-selling items in the selected branch and period.</p>
                    </div>
                    <div className="grid w-full max-w-sm gap-3 sm:grid-cols-3">
                        <label className="text-xs text-ink-soft">
                            <span className="block font-semibold text-ink">Days</span>
                            <input
                                type="number"
                                min={1}
                                value={topSellingDays}
                                onChange={(e) => setTopSellingDays(Number(e.target.value) || 1)}
                                className="input mt-2 text-sm"
                            />
                        </label>
                        <label className="text-xs text-ink-soft">
                            <span className="block font-semibold text-ink">Limit</span>
                            <input
                                type="number"
                                min={1}
                                value={topSellingLimit}
                                onChange={(e) => setTopSellingLimit(Number(e.target.value) || 1)}
                                className="input mt-2 text-sm"
                            />
                        </label>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    {topSellingLoading ? (
                        <div className="flex h-40 items-center justify-center text-sm text-ink-soft">
                            Đang tải sản phẩm bán chạy...
                        </div>
                    ) : topSelling.length > 0 ? (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-line">
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Product
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Category
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Total Quantity
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Order Count
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                                        Growth
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {topSelling.map((item) => {
                                    const product = products.find((p) => p.product_id === item.product_id);
                                    return (
                                        <tr key={item.product_id} className="border-b border-line hover:bg-[#f9fbf9]">
                                            <td className="px-4 py-3 text-ink font-semibold">{product?.name ?? item.product_id}</td>
                                            <td className="px-4 py-3 text-ink">{product?.category_id ?? "N/A"}</td>
                                            <td className="px-4 py-3 text-ink">{item.total_quantity}</td>
                                            <td className="px-4 py-3 text-ink">{item.order_count}</td>
                                            <td className="px-4 py-3 text-green-600">—</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <div className="flex h-40 items-center justify-center text-sm text-ink-soft">
                            Không có dữ liệu top-selling.
                        </div>
                    )}
                </div>
            </article> */}
        </div>
    );
}
