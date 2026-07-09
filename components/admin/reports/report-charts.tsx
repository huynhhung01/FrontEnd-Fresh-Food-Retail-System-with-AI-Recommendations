"use client";

import { Landmark, QrCode, Wallet } from "lucide-react";

type Props = {
    revenueCostData: Array<{ date: string; type: string; value: number }>;
    branchRevenueData: Array<{ branch: string; type: string; value: number }>;
    orderStatusData: Array<{ type: string; value: number }>;
    paymentRevenueData: Array<{ method: string; revenue: number; ratio: number }>;
    totalOrders: number;
};

export default function ReportCharts({ revenueCostData, branchRevenueData, orderStatusData, paymentRevenueData, totalOrders }: Props) {
    const revenueCogsSeries = Array.from(
        revenueCostData.reduce((acc, item) => {
            const current = acc.get(item.date) ?? { date: item.date, revenue: 0, cogs: 0 };
            if (item.type === "Revenue") current.revenue = item.value;
            if (item.type === "COGS") current.cogs = item.value;
            acc.set(item.date, current);
            return acc;
        }, new Map<string, { date: string; revenue: number; cogs: number }>()).values()
    );

    const revenueMax = Math.max(1, ...revenueCogsSeries.map((item) => Math.max(item.revenue, item.cogs)));

    const branchSeries = Array.from(
        branchRevenueData.reduce((acc, item) => {
            const current = acc.get(item.branch) ?? { branch: item.branch, actual: 0, target: 0 };
            if (item.type === "Thuc te") current.actual = item.value;
            if (item.type === "Muc tieu") current.target = item.value;
            acc.set(item.branch, current);
            return acc;
        }, new Map<string, { branch: string; actual: number; target: number }>()).values()
    );

    const branchMax = Math.max(1, ...branchSeries.map((item) => Math.max(item.actual, item.target)));

    const compactMoney = (value: number) => {
        if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
        if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(0)}M`;
        return `${Math.round(value / 1_000)}K`;
    };

    const orderStatusLegend = [
        { key: "Paid", label: "Paid", color: "#22c55e" },
        { key: "Pending", label: "Pending", color: "#ef4444" },
        { key: "Cancelled", label: "Cancelled", color: "#9ca3af" },
    ].map((item) => {
        const found = orderStatusData.find((entry) => entry.type.toLowerCase() === item.key.toLowerCase());
        const value = found?.value ?? 0;
        const ratio = totalOrders > 0 ? (value / totalOrders) * 100 : 0;
        return {
            ...item,
            ratio,
        };
    });

    return (
        <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <article className="card report-card-enter p-4">
                <h3 className="text-[13px] font-semibold text-ink">Revenue vs. Cost of Goods Sold</h3>
                <p className="mb-2 text-[11px] text-ink-soft">This chart compares revenue and COGS over time.</p>
                <div className="flex items-center justify-end gap-3 text-[10px] text-[#6b7280]">
                    <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#0E7A35]" />Revenue</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#cfd6cf]" />COGS</span>
                </div>
                <div className="mt-2 rounded-xl bg-[#f7f7f6] px-4 pb-3 pt-2">
                    <div className="relative grid h-40 grid-cols-6 items-end gap-5">
                        <div className="pointer-events-none absolute inset-0 grid grid-rows-4">
                            {[0, 1, 2, 3].map((line) => (
                                <span key={line} className="border-t border-dashed border-[#ebebeb]" />
                            ))}
                        </div>

                        {revenueCogsSeries.slice(0, 6).map((item, idx) => {
                            const revenueH = Math.max(8, Math.round((item.revenue / revenueMax) * 120));
                            const cogsH = Math.max(8, Math.round((item.cogs / revenueMax) * 120));
                            return (
                                <div key={item.date} className="z-10 flex flex-col items-center justify-end gap-2">
                                    <div className="flex items-end gap-1.5">
                                        <span
                                            className="report-progress-bar block w-2.5 rounded-xs bg-[#0E7A35]"
                                            style={{ height: `${revenueH}px`, animationDelay: `${idx * 80}ms` }}
                                            title={`Revenue: ${compactMoney(item.revenue)}`}
                                        />
                                        <span
                                            className="report-progress-bar block w-2.5 rounded-xs bg-[#cfd6cf]"
                                            style={{ height: `${cogsH}px`, animationDelay: `${idx * 80 + 40}ms` }}
                                            title={`COGS: ${compactMoney(item.cogs)}`}
                                        />
                                    </div>
                                    <span className="text-[9px] font-medium text-[#9a9a9a]">TH. {idx + 1}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </article>

            <div className="space-y-4">
                <article className="card report-card-enter report-card-delay-1 p-4">
                    <h3 className="text-[13px] font-semibold text-ink">Order Status</h3>
                    <div className="mt-4 flex items-center gap-6">
                        <div className="report-ring-spin relative grid h-22 w-22 place-items-center rounded-full border-[5px] border-[#f58220]">
                            <span className="text-[11px] font-semibold text-[#2e2e2e]">100%</span>
                        </div>

                        <ul className="space-y-2 text-xs">
                            {orderStatusLegend.map((item) => (
                                <li key={item.key} className="flex items-center gap-2 text-[#4b5563]">
                                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                                    <span>{`${item.label} (${item.ratio.toFixed(0)}%)`}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </article>

                <article className="card report-card-enter report-card-delay-2 p-4">
                    <h3 className="text-[13px] font-semibold text-ink">Payment Methods</h3>
                    <div className="mt-4 rounded-2xl border border-[#e7e4e1] bg-[#f6f3f2] px-4 py-4">
                        <h4 className="text-[21px] font-extrabold leading-[1.15] text-[#262626]">Payment Methods</h4>
                        <div className="mt-4 space-y-3.5">
                            {paymentRevenueData.map((item) => {
                                const ratio = Math.max(0, Math.min(100, Number(item.ratio) || 0));
                                const Icon = item.method.toLowerCase().includes("vnpay")
                                    ? QrCode
                                    : item.method.toLowerCase().includes("bank")
                                        ? Landmark
                                        : Wallet;
                                const methodLabel = item.method.toLowerCase().includes("vnpay")
                                    ? "VNPay"
                                    : item.method.toLowerCase().includes("bank")
                                        ? "Bank Transfer"
                                        : "Tien mat";

                                return (
                                    <div key={item.method} className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="inline-flex items-center gap-2.5 text-[13px] font-medium text-[#3a3a3a]">
                                                <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-[#dad8d4] bg-[#f3f1ee]">
                                                    <Icon className="h-2.5 w-2.5 text-[#7d7d7d]" strokeWidth={2.25} />
                                                </span>
                                                {methodLabel}
                                            </span>
                                            <span className="text-[13px] font-semibold text-[#4a4a4a]">{ratio.toFixed(0)}%</span>
                                        </div>
                                        <div className="h-0.75 rounded-full bg-[#dddddb]">
                                            <div
                                                className="report-progress-bar h-full rounded-full bg-[#0c7f32]"
                                                style={{ width: `${ratio}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </article>
            </div>

            <article className="card report-card-enter report-card-delay-3 p-4 xl:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                    <div>
                        <h3 className="text-[13px] font-semibold text-ink">Doanh Thu Theo Chi Nhanh</h3>
                        <p className="text-[11px] text-ink-soft">So sanh hieu suat thuc te voi muc tieu tai cac chi nhanh.</p>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-[#6b7280]">
                        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#0E7A35]" />Thuc te</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#bdd5c4]" />Muc tieu</span>
                    </div>
                </div>

                <div className="rounded-xl bg-[#f7f7f6] px-5 pb-3 pt-3">
                    <div className="relative grid h-44 grid-cols-5 items-end gap-7">
                        <div className="pointer-events-none absolute inset-0 grid grid-rows-4">
                            {[0, 1, 2, 3].map((line) => (
                                <span key={line} className="border-t border-dashed border-[#ebebeb]" />
                            ))}
                        </div>

                        {branchSeries.slice(0, 5).map((item, idx) => {
                            const actualH = Math.max(14, Math.round((item.actual / branchMax) * 125));
                            const targetH = Math.max(14, Math.round((item.target / branchMax) * 125));

                            return (
                                <div key={item.branch} className="z-10 flex flex-col items-center gap-2">
                                    <div className="flex h-32.5 items-end gap-1.5">
                                        <span
                                            className="report-progress-bar block w-3 rounded-xs bg-[#0E7A35]"
                                            style={{ height: `${actualH}px`, animationDelay: `${idx * 85}ms` }}
                                            title={`Thuc te: ${compactMoney(item.actual)}`}
                                        />
                                        <span
                                            className="report-progress-bar block w-3 rounded-xs bg-[#bdd5c4]"
                                            style={{ height: `${targetH}px`, animationDelay: `${idx * 85 + 45}ms` }}
                                            title={`Muc tieu: ${compactMoney(item.target)}`}
                                        />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[9px] font-semibold text-[#2c2c2c]">{item.branch}</p>
                                        <p className="text-[8px] text-[#9aa0a0]">{compactMoney(item.actual)}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </article>
        </div>
    );
}
