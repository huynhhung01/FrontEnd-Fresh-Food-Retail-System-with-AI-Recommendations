"use client";

import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    ChevronRight,
    CirclePlus,
    Filter,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import {
    getBranches,
    getDashboardBestProducts,
    getDashboardRevenue,
    getDashboardSalesStructure,
    getDashboardSummary,
    getDashboardTopBranches,
} from "@/lib/api";
import type {
    Branch,
    DashboardBestProduct,
    DashboardRevenuePoint,
    DashboardSalesStructureItem,
    DashboardSummary,
    DashboardTopBranch,
} from "@/lib/types";

type TimePreset = "today" | "week" | "month" | "custom";
type TrendMode = "monthly" | "quarterly" | "yearly";
type DonutMode = "branch" | "category";

type DrillState =
    | {
        type: "line";
        label: string;
        revenue: number;
    }
    | {
        type: "donut";
        label: string;
        value: number;
        share: number;
    }
    | null;

type RevenuePoint = {
    label: string;
    revenue: number;
};

const DONUT_COLORS = ["#0E7A35", "#FF851B", "#EE6189", "#1B5CC8", "#6B7280", "#14B8A6", "#F59E0B", "#8B5CF6"];

const VND = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

const SHORT_VND = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    notation: "compact",
    maximumFractionDigits: 1,
});

const EMPTY_SUMMARY: DashboardSummary = {
    totalRevenue: 0,
    totalOrders: 0,
    collected: 0,
    grossProfit: 0,
    newCustomers: 0,
};

function formatDateInput(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function parseDateInput(value: string) {
    return new Date(`${value}T00:00:00`);
}

function shiftDateInput(value: string, deltaDays: number) {
    const date = parseDateInput(value);
    date.setDate(date.getDate() + deltaDays);
    return formatDateInput(date);
}

function getPresetRange(preset: TimePreset): { start: string; end: string } {
    const today = formatDateInput(new Date());

    if (preset === "today") {
        return { start: today, end: today };
    }

    if (preset === "week") {
        return { start: shiftDateInput(today, -6), end: today };
    }

    if (preset === "month") {
        const current = parseDateInput(today);
        return { start: formatDateInput(new Date(current.getFullYear(), current.getMonth(), 1)), end: today };
    }

    return { start: today, end: today };
}

function getPreviousRange(start: string, end: string) {
    const startDate = parseDateInput(start);
    const endDate = parseDateInput(end);
    const spanDays = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1);
    const previousEndDate = new Date(startDate);
    previousEndDate.setDate(startDate.getDate() - 1);
    const previousStartDate = new Date(previousEndDate);
    previousStartDate.setDate(previousEndDate.getDate() - (spanDays - 1));

    return {
        start: formatDateInput(previousStartDate),
        end: formatDateInput(previousEndDate),
    };
}

function pctChange(current: number, previous: number): number | null {
    if (previous === 0) return null;
    return ((current - previous) / previous) * 100;
}

function formatPct(value: number | null): string {
    if (value === null) return "N/A";
    const sign = value > 0 ? "+" : "";
    return `${sign}${value.toFixed(1)}%`;
}

function dateLabel(date: string): string {
    return new Date(date).toLocaleDateString("vi-VN", { month: "2-digit", day: "2-digit" });
}

function monthLabel(date: string): string {
    return new Date(date).toLocaleDateString("vi-VN", { month: "short", year: "numeric" });
}

function formatRevenueTooltip(value: number | undefined) {
    if (value === undefined || !Number.isFinite(value)) return "0";
    return VND.format(value);
}

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ payload?: RevenuePoint }>; label?: string }) {
    if (!active || !payload?.length) return null;
    const revenue = payload[0]?.payload?.revenue ?? 0;

    return (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-sm shadow-xl">
            <p className="mb-1 font-bold text-ink">{label}</p>
            <p className="font-semibold text-brand">Value: {formatRevenueTooltip(revenue)}</p>
        </div>
    );
}

function toConicGradient(items: Array<{ color: string; value: number }>): string {
    const total = items.reduce((acc, item) => acc + item.value, 0);
    if (!total) {
        return "conic-gradient(#e6e8e6 0deg 360deg)";
    }

    let offset = 0;
    const segments = items.map((item) => {
        const start = (offset / total) * 360;
        offset += item.value;
        const end = (offset / total) * 360;
        return `${item.color} ${start}deg ${end}deg`;
    });

    return `conic-gradient(${segments.join(",")})`;
}

function normalizeRevenueSeries(series: DashboardRevenuePoint[], trendMode: TrendMode): RevenuePoint[] {
    if (!series.length) return [];

    if (trendMode === "monthly") {
        return series.map((point) => ({ label: dateLabel(point.date), revenue: point.revenue }));
    }

    if (trendMode === "quarterly") {
        const buckets: RevenuePoint[] = [];
        for (let i = 0; i < series.length; i += 7) {
            const chunk = series.slice(i, i + 7);
            buckets.push({
                label: `${dateLabel(chunk[0].date)} - ${dateLabel(chunk[chunk.length - 1].date)}`,
                revenue: chunk.reduce((acc, item) => acc + item.revenue, 0),
            });
        }
        return buckets;
    }

    const grouped = new Map<string, number>();
    series.forEach((point) => {
        const key = point.date.slice(0, 7);
        grouped.set(key, (grouped.get(key) ?? 0) + point.revenue);
    });

    return Array.from(grouped.entries()).map(([month, revenue]) => ({
        label: monthLabel(`${month}-01`),
        revenue,
    }));
}

export default function ExecutiveDashboardPage() {
    const [preset, setPreset] = useState<TimePreset>("month");
    const [trendMode, setTrendMode] = useState<TrendMode>("monthly");
    const [donutMode, setDonutMode] = useState<DonutMode>("category");
    const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [startDate, setStartDate] = useState(getPresetRange("month").start);
    const [endDate, setEndDate] = useState(getPresetRange("month").end);
    const [drill, setDrill] = useState<DrillState>(null);
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [revenueSeries, setRevenueSeries] = useState<DashboardRevenuePoint[]>([]);
    const [topBranches, setTopBranches] = useState<DashboardTopBranch[]>([]);
    const [topProducts, setTopProducts] = useState<DashboardBestProduct[]>([]);
    const [branchStructure, setBranchStructure] = useState<DashboardSalesStructureItem[]>([]);
    const [categoryStructure, setCategoryStructure] = useState<DashboardSalesStructureItem[]>([]);
    const [loadingBranches, setLoadingBranches] = useState(true);
    const [loadingDashboard, setLoadingDashboard] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const effectiveRange = useMemo(() => {
        if (preset === "custom") {
            return { start: startDate, end: endDate };
        }
        return getPresetRange(preset);
    }, [preset, startDate, endDate]);

    useEffect(() => {
        let cancelled = false;

        const loadBranches = async () => {
            try {
                setLoadingBranches(true);
                const response = await getBranches(1, 500);
                if (cancelled) return;
                setBranches(response.data);
                setSelectedBranches((current) => (current.length > 0 ? current : response.data.map((branch) => branch.branch_id)));
            } catch (error) {
                console.error("Failed to load dashboard branches", error);
                if (!cancelled) {
                    setErrorMessage("Không tải được danh sách chi nhánh.");
                }
            } finally {
                if (!cancelled) {
                    setLoadingBranches(false);
                }
            }
        };

        loadBranches();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!branches.length) return;

        const activeBranches = selectedBranches.length > 0 ? selectedBranches : branches.map((branch) => branch.branch_id);
        if (!activeBranches.length) return;

        const previousRange = getPreviousRange(effectiveRange.start, effectiveRange.end);
        let cancelled = false;

        const loadDashboard = async () => {
            try {
                setLoadingDashboard(true);
                setErrorMessage(null);

                const [currentSummary, revenueData, branchData, productData, branchStructureData, categoryStructureData] = await Promise.all([
                    getDashboardSummary(activeBranches, effectiveRange.start, effectiveRange.end),
                    getDashboardRevenue(activeBranches, effectiveRange.start, effectiveRange.end),
                    getDashboardTopBranches(activeBranches, effectiveRange.start, effectiveRange.end, 5),
                    getDashboardBestProducts(activeBranches, effectiveRange.start, effectiveRange.end, 20),
                    getDashboardSalesStructure(activeBranches, effectiveRange.start, effectiveRange.end, "branch", 20),
                    getDashboardSalesStructure(activeBranches, effectiveRange.start, effectiveRange.end, "category", 20),
                ]);

                if (cancelled) return;

                setSummary(currentSummary ?? null);
                setRevenueSeries(Array.isArray(revenueData) ? revenueData : []);
                setTopBranches(Array.isArray(branchData) ? branchData : []);
                setTopProducts(Array.isArray(productData) ? productData : []);
                setBranchStructure(Array.isArray(branchStructureData) ? branchStructureData : []);
                setCategoryStructure(Array.isArray(categoryStructureData) ? categoryStructureData : []);
            } catch (error) {
                console.error("Failed to load dashboard data", error);
                if (!cancelled) {
                    setErrorMessage("Không tải được dữ liệu dashboard. Vui lòng thử lại.");
                    setSummary(null);
                    setRevenueSeries([]);
                    setTopBranches([]);
                    setTopProducts([]);
                    setBranchStructure([]);
                    setCategoryStructure([]);
                }
            } finally {
                if (!cancelled) {
                    setLoadingDashboard(false);
                }
            }
        };

        loadDashboard();

        return () => {
            cancelled = true;
        };
    }, [branches, selectedBranches, effectiveRange.end, effectiveRange.start]);

    const summaryData = summary ?? EMPTY_SUMMARY;
    const allBranchIds = branches.map((branch) => branch.branch_id);
    const selectedBranchCount = selectedBranches.length || branches.length;

    const selectedBranchNameMap = useMemo(() => {
        return new Map(branches.map((branch) => [branch.branch_id, branch.name]));
    }, [branches]);

    const kpis = useMemo(() => {
        const growthPercent = summaryData.growthPercent ?? EMPTY_SUMMARY.growthPercent ?? {
            totalRevenue: 0,
            totalOrders: 0,
            collected: 0,
            grossProfit: 0,
            newCustomers: 0,
        };

        return [
            {
                id: "revenue",
                label: "Tổng doanh thu",
                value: SHORT_VND.format(summaryData.totalRevenue),
                compare: growthPercent.totalRevenue,
                tone: "green" as const,
            },
            {
                id: "orders",
                label: "Tổng đơn hàng",
                value: Math.round(summaryData.totalOrders).toLocaleString("vi-VN"),
                compare: growthPercent.totalOrders,
                tone: "amber" as const,
            },
            {
                id: "collected",
                label: "Đã thu",
                value: SHORT_VND.format(summaryData.collected),
                compare: growthPercent.collected,
                tone: "green" as const,
            },
            {
                id: "profit",
                label: "Lợi nhuận ",
                value: SHORT_VND.format(summaryData.grossProfit),
                compare: growthPercent.grossProfit,
                tone: "pink" as const,
            },
            {
                id: "customers",
                label: "Khách hàng mới",
                value: Math.round(summaryData.newCustomers).toLocaleString("vi-VN"),
                compare: growthPercent.newCustomers,
                tone: "green" as const,
            },
        ];
    }, [summaryData]);

    const trendData = useMemo(() => normalizeRevenueSeries(revenueSeries, trendMode), [revenueSeries, trendMode]);
    const trendChartData = useMemo(() => trendData.map((item) => ({ label: item.label, revenue: item.revenue })), [trendData]);

    const donutData = useMemo(() => {
        const source = donutMode === "branch" ? branchStructure : categoryStructure;
        return source.map((item, index) => ({
            ...item,
            color: DONUT_COLORS[index % DONUT_COLORS.length],
        }));
    }, [branchStructure, categoryStructure, donutMode]);

    const donutTotal = donutData.reduce((acc, item) => acc + item.value, 0);

    const topBranchesRows = useMemo(
        () => topBranches.slice(0, 5).map((branch, index) => ({ ...branch, rank: index + 1 })),
        [topBranches]
    );

    return (
        <section className="space-y-6 pb-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-5xl font-extrabold text-ink">Dashboard Overview</h1>
                    <p className="mt-2 text-sm text-ink-soft">Tổng quan sức khỏe doanh nghiệp theo bộ lọc chi nhánh và khoảng thời gian.</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {(["monthly", "quarterly", "yearly"] as TrendMode[]).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${trendMode === mode ? "bg-white text-brand shadow-sm border border-line" : "bg-[#f6f3f2] text-ink-soft"}`}
                            onClick={() => setTrendMode(mode)}
                        >
                            {mode}
                        </button>
                    ))}
                </div>
            </div>

            <article className="card p-4">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm text-ink-soft">
                        <Filter className="h-4 w-4" />
                        <span>Bộ lọc</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {(["today", "week", "month", "custom"] as TimePreset[]).map((item) => (
                            <button
                                key={item}
                                type="button"
                                className={`rounded-lg px-3 py-2 text-sm font-semibold capitalize ${preset === item ? "bg-brand text-white" : "bg-[#f6f3f2] text-ink-soft"}`}
                                onClick={() => {
                                    setPreset(item);
                                    if (item !== "custom") {
                                        const range = getPresetRange(item);
                                        setStartDate(range.start);
                                        setEndDate(range.end);
                                    }
                                }}
                            >
                                {item === "week" ? "this week" : item === "month" ? "this month" : item}
                            </button>
                        ))}
                    </div>

                    <label className="inline-flex items-center gap-2 rounded-lg border border-line bg-[#f8f9f7] px-3 py-2 text-sm">
                        <CalendarDays className="h-4 w-4 text-ink-soft" />
                        <input
                            type="date"
                            className="bg-transparent text-ink outline-none"
                            value={startDate}
                            onChange={(event) => {
                                setPreset("custom");
                                setStartDate(event.target.value);
                            }}
                        />
                        <span className="text-ink-soft">to</span>
                        <input
                            type="date"
                            className="bg-transparent text-ink outline-none"
                            value={endDate}
                            onChange={(event) => {
                                setPreset("custom");
                                setEndDate(event.target.value);
                            }}
                        />
                    </label>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-line p-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">Chi nhánh (chọn nhiều)</p>
                            <p className="text-xs font-semibold text-ink-soft">
                                {selectedBranches.length}/{branches.length || selectedBranchCount} đã chọn
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="rounded-full border px-3 py-1 text-xs font-semibold border-brand bg-brand-soft text-brand"
                                onClick={() => setSelectedBranches(allBranchIds)}
                                disabled={!branches.length}
                            >
                                Chọn tất cả
                            </button>
                            {loadingBranches ? (
                                <span className="text-sm text-ink-soft">Đang tải chi nhánh...</span>
                            ) : branches.length === 0 ? (
                                <span className="text-sm text-ink-soft">Không có chi nhánh để chọn.</span>
                            ) : (
                                branches.map((branch) => {
                                    const active = selectedBranches.includes(branch.branch_id);
                                    return (
                                        <button
                                            key={branch.branch_id}
                                            type="button"
                                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${active ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-soft"}`}
                                            onClick={() => {
                                                setSelectedBranches((prev) => {
                                                    if (prev.includes(branch.branch_id)) {
                                                        if (prev.length === 1) {
                                                            return prev;
                                                        }
                                                        return prev.filter((id) => id !== branch.branch_id);
                                                    }
                                                    return [...prev, branch.branch_id];
                                                });
                                            }}
                                        >
                                            {branch.name}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className="rounded-lg border border-line p-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">Tổng quan bộ lọc</p>
                            <p className="text-xs font-semibold text-ink-soft">{selectedBranches.length || branches.length} chi nhánh</p>
                        </div>
                        <div className="flex flex-wrap gap-2 text-sm text-ink-soft">
                            <span className="rounded-full bg-[#f6f3f2] px-3 py-1">{effectiveRange.start}</span>
                            <span className="rounded-full bg-[#f6f3f2] px-3 py-1">{effectiveRange.end}</span>
                            <span className="rounded-full bg-[#f6f3f2] px-3 py-1">
                                {selectedBranches.slice(0, 3).map((branchId) => selectedBranchNameMap.get(branchId) ?? branchId).join(", ") || "Đang tải..."}
                            </span>
                        </div>
                    </div>
                </div>
            </article>

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {kpis.map((kpi) => {
                    const isPositive = (kpi.compare ?? 0) >= 0;
                    const compareClass = kpi.compare === null ? "text-ink-soft" : isPositive ? "text-success" : "text-danger";
                    return (
                        <article key={kpi.id} className="card p-5">
                            <div className="flex items-center justify-between">
                                <p className="text-[11px] font-bold uppercase tracking-widest text-ink-soft">{kpi.label}</p>
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${kpi.compare === null ? "bg-[#eef0ec] text-ink-soft" : isPositive ? "bg-[#e8f7ea] text-success" : "bg-[#ffecec] text-danger"}`}>
                                    {kpi.compare === null ? null : isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                                    {formatPct(kpi.compare)}
                                </span>
                            </div>
                            <p className="mt-3 text-4xl font-black text-ink">{kpi.value}</p>
                            <div className="mt-4 flex items-end gap-1">
                                {[18, 22, 14, 24, 30].map((h, idx) => (
                                    <span
                                        key={idx}
                                        className={`kpi-mini-bar h-2 flex-1 rounded-none ${idx === 4 ? (kpi.tone === "amber" ? "bg-[#ff851b]" : kpi.tone === "pink" ? "bg-[#ee6189]" : "bg-brand") : "bg-brand/20"}`}
                                        style={{ height: `${h}px`, animationDelay: `${idx * 80}ms` }}
                                    />
                                ))}
                            </div>
                            <p className={`mt-2 text-xs font-semibold ${compareClass}`}>So với kỳ trước</p>
                        </article>
                    );
                })}
            </div>

            <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
                <article className="card p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-2xl font-extrabold text-ink">Revenue Analytics</h2>
                            <p className="text-sm text-ink-soft">Xu hướng doanh thu theo bộ lọc đã chọn.</p>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-semibold">
                            <span className="inline-flex items-center gap-1 text-brand"><span className="h-2.5 w-2.5 rounded-full bg-brand" />Revenue</span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-line bg-[#fafaf8] p-3">
                        {trendData.length > 0 ? (
                            <div style={{ width: "100%", height: 280 }}>
                                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                    <AreaChart data={trendChartData} margin={{ top: 10, right: 18, left: 0, bottom: 18 }}>
                                        <defs>
                                            <linearGradient id="dashboardRevenueFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#0E7A35" stopOpacity={0.18} />
                                                <stop offset="95%" stopColor="#0E7A35" stopOpacity={0.02} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#edf1ec" />
                                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                        <YAxis tick={{ fontSize: 12 }} />
                                        <Tooltip content={<TrendTooltip />} />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            stroke="#0E7A35"
                                            strokeWidth={3}
                                            fill="url(#dashboardRevenueFill)"
                                            dot={{ r: 4, fill: "#0E7A35" }}
                                            activeDot={{ r: 6, stroke: "#0E7A35", strokeWidth: 2, fill: "#ffffff" }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="flex h-70 items-center justify-center text-sm text-ink-soft">
                                {loadingDashboard ? "Dang tai du lieu..." : "Khong co du lieu doanh thu trong khoang thoi gian nay."}
                            </div>
                        )}
                    </div>
                </article>

                <article className="card p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-extrabold text-ink">Sales Structure</h2>
                            <p className="text-sm text-ink-soft">Tỷ lệ doanh thu theo chi nhánh hoặc danh mục.</p>
                        </div>
                        <div className="flex rounded-full bg-[#f6f3f2] p-1 text-xs font-bold">
                            <button
                                type="button"
                                className={`rounded-full px-3 py-1 ${donutMode === "branch" ? "bg-white text-brand" : "text-ink-soft"}`}
                                onClick={() => setDonutMode("branch")}
                            >
                                Branch
                            </button>
                            <button
                                type="button"
                                className={`rounded-full px-3 py-1 ${donutMode === "category" ? "bg-white text-brand" : "text-ink-soft"}`}
                                onClick={() => setDonutMode("category")}
                            >
                                Category
                            </button>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-center">
                        <div
                            key={`${donutMode}-${donutTotal}`}
                            className="donut-enter donut-sweep-enter relative grid h-44 w-44 place-items-center rounded-full"
                            style={{ background: toConicGradient(donutData.map((item) => ({ color: item.color, value: item.value }))) }}
                        >
                            <div className="grid h-28 w-28 place-items-center rounded-full bg-white text-center">
                                <p className="text-2xl font-black text-ink">{SHORT_VND.format(donutTotal)}</p>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-ink-soft">Total Sales</p>
                            </div>
                        </div>
                    </div>

                    <ul className="mt-5 space-y-2 text-sm">
                        {donutData.slice(0, 5).map((item) => {
                            const share = item.percentage ?? (donutTotal ? (item.value / donutTotal) * 100 : 0);
                            return (
                                <li key={item.id}>
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-lg px-2 py-1 hover:bg-[#f8f9f7]"
                                        onClick={() =>
                                            setDrill({
                                                type: "donut",
                                                label: item.name,
                                                value: item.value,
                                                share,
                                            })
                                        }
                                    >
                                        <span className="inline-flex items-center gap-2 text-ink">
                                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                                            {item.name}
                                        </span>
                                        <span className="font-semibold text-ink-soft">{share.toFixed(1)}%</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </article>
            </div>

            {drill ? (
                <article className="card border-l-4 border-l-brand p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">Drill-down</p>
                            <h3 className="text-xl font-extrabold text-ink">
                                {drill.type === "line" ? `Chi tiet ngay ${drill.label}` : `Chi tiet ${drill.label}`}
                            </h3>
                        </div>
                        {drill.type === "line" ? (
                            <div className="text-right text-sm">
                                <p className="font-semibold text-brand">Revenue: {VND.format(drill.revenue)}</p>
                            </div>
                        ) : (
                            <div className="text-right text-sm">
                                <p className="font-semibold text-brand">Value: {VND.format(drill.value)}</p>
                                <p className="font-semibold text-ink-soft">Share: {drill.share.toFixed(1)}%</p>
                            </div>
                        )}
                    </div>
                </article>
            ) : null}

            <div className="grid gap-4 xl:grid-cols-2">
                <article className="card p-5">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-2xl font-extrabold text-ink">Top Performing Branches</h2>
                        <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
                            View map <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="space-y-2">
                        {topBranchesRows.length > 0 ? (
                            topBranchesRows.map((branch) => (
                                <button
                                    key={branch.branchId}
                                    type="button"
                                    className="flex w-full items-center justify-between rounded-xl bg-[#f8f9f7] px-3 py-3 text-left hover:bg-brand-soft"
                                    onClick={() =>
                                        setDrill({
                                            type: "donut",
                                            label: branch.branchName,
                                            value: branch.revenue,
                                            share: donutTotal ? (branch.revenue / donutTotal) * 100 : 0,
                                        })
                                    }
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e8ebe8] text-sm font-bold text-ink-soft">{branch.rank}</span>
                                        <div>
                                            <p className="font-bold text-ink">{branch.branchName}</p>
                                            <p className="text-xs text-ink-soft">Chi nhanh #{branch.branchId}</p>
                                        </div>
                                    </div>
                                    <p className="font-extrabold text-ink">{VND.format(branch.revenue)}</p>
                                </button>
                            ))
                        ) : (
                            <div className="rounded-xl border border-dashed border-line px-4 py-6 text-sm text-ink-soft">
                                {loadingDashboard ? "Dang tai du lieu chi nhanh..." : "Khong co du lieu chi nhanh."}
                            </div>
                        )}
                    </div>
                </article>

                <article className="card p-5">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-2xl font-extrabold text-ink">Best Selling Products</h2>
                        <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
                            Full inventory <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>

                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-line text-[11px] uppercase tracking-widest text-ink-soft">
                                <th className="py-2 text-left">Product</th>
                                <th className="py-2 text-left">Quantity</th>
                                <th className="py-2 text-right">Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
                            {topProducts.length > 0 ? (
                                topProducts.map((product) => (
                                    <tr key={product.productId} className="border-b border-line last:border-0">
                                        <td className="py-3">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={product.urlImage}
                                                    alt={product.productName}
                                                    className="h-10 w-10 rounded-lg object-cover"
                                                />
                                                <div>
                                                    <p className="font-semibold text-ink">{product.productName}</p>
                                                    <p className="text-xs text-ink-soft">Product #{product.productId}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 text-ink-soft">{product.quantity.toLocaleString("vi-VN")}</td>
                                        <td className="py-3 text-right font-bold text-ink">{VND.format(product.revenue)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={3} className="py-8 text-center text-ink-soft">
                                        {loadingDashboard ? "Dang tai du lieu san pham..." : "Khong co du lieu san pham."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </article>
            </div>

            <button
                type="button"
                className="fixed bottom-7 right-7 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-[0_10px_24px_rgba(14,122,53,0.35)]"
                aria-label="Create quick report"
            >
                <CirclePlus className="h-6 w-6" />
            </button>
        </section>
    );
}
