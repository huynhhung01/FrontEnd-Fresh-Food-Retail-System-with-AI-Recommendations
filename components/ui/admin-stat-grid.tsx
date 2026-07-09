type AdminStatItem = {
    label: string;
    value: string;
    delta?: string;
    tone?: "brand" | "mint" | "amber" | "rose";
};

type AdminStatGridProps = {
    stats: AdminStatItem[];
};

const toneClassMap: Record<NonNullable<AdminStatItem["tone"]>, string> = {
    brand: "border-l-brand",
    mint: "border-l-[#20c997]",
    amber: "border-l-[#f97316]",
    rose: "border-l-[#ef5da8]",
};

export default function AdminStatGrid({ stats }: AdminStatGridProps) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
                <article key={stat.label} className={`card border-l-4 p-4 ${toneClassMap[stat.tone ?? "brand"]}`}>
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{stat.label}</p>
                    <p className="mt-2 text-4xl font-extrabold text-ink">{stat.value}</p>
                    {stat.delta ? <span className="mt-2 inline-block text-sm font-semibold text-brand">{stat.delta}</span> : null}
                </article>
            ))}
        </div>
    );
}
