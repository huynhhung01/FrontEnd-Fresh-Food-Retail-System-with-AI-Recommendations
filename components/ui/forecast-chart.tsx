"use client";

import React from "react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    BarChart,
    Bar,
    Cell,
} from "recharts";

function formatDateLabel(iso: string) {
    try {
        return new Date(iso).toLocaleDateString("vi-VN", { month: "numeric", day: "numeric" });
    } catch {
        return iso;
    }
}

function fmt1(value: number | null | undefined) {
    if (value == null || !Number.isFinite(value)) return "—";
    return value.toFixed(1);
}

function ForecastTooltip({ active, payload, label }: { active?: boolean; payload?: any[]; label?: string }) {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-sm shadow-xl">
            <p className="mb-2 font-bold text-ink">{label}</p>
            <div className="space-y-1">
                <p className="text-brand">
                    <span className="font-semibold">Forecast: </span>{fmt1(d?.value)}
                </p>
                <p className="text-amber-600">
                    <span className="font-semibold">Lower: </span>{fmt1(d?.lower)}
                </p>
                <p className="text-sky-600">
                    <span className="font-semibold">Upper: </span>{fmt1(d?.upper)}
                </p>
            </div>
        </div>
    );
}

export default function ForecastChart({ data, max }: { data: any[]; max: number }) {
    const chartData = data.map((d) => ({
        date: d.forecast_date,
        label: formatDateLabel(d.forecast_date),
        value: Number(d.forecast_quantity) || 0,
        lower: Number(d.confidence_lower) || null,
        upper: Number(d.confidence_upper) || null,
    }));

    const barData = chartData.map((d) => ({ dateLabel: d.label, label: d.label, value: d.value, lower: d.lower, upper: d.upper, max: max }));

    return (
        <div className="space-y-4">
            <div style={{ width: "100%", height: 220 }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0f5132" stopOpacity={0.12} />
                                <stop offset="95%" stopColor="#0f5132" stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip content={<ForecastTooltip />} />
                        <Area type="monotone" dataKey="value" stroke="#0f5132" fill="url(#colorForecast)" fillOpacity={1} dot={false} />
                        <Line type="monotone" dataKey="value" stroke="#0b7a3a" strokeWidth={2} dot={false} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <div style={{ width: "100%", height: 220 }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart layout="vertical" data={barData} margin={{ top: 6, right: 12, left: 0, bottom: 6 }}>
                        <XAxis type="number" hide domain={[0, Math.max(1, max)]} />
                        <YAxis dataKey="dateLabel" type="category" width={120} tick={{ fontSize: 12 }} />
                        <Tooltip content={<ForecastTooltip />} />
                        {/* background bars */}
                        <Bar dataKey="max" barSize={14} radius={8} fill="#eef2f4" />
                        {/* foreground bars overlay */}
                        <Bar dataKey="value" barSize={14} radius={8} fill="#0b7a3a">
                            {barData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill="#0b7a3a" />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
