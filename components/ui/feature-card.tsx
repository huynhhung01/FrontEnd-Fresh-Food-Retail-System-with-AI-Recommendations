type FeatureCardProps = {
    title: string;
    description: string;
    tone?: "green" | "peach" | "pink";
};

export default function FeatureCard({ title, description, tone = "green" }: FeatureCardProps) {
    const toneClass = {
        green: "bg-green-50 text-green-800",
        peach: "bg-orange-50 text-orange-800",
        pink: "bg-rose-50 text-rose-800",
    }[tone];

    return (
        <article className={`card p-4 ${toneClass}`}>
            <h3 className="text-base font-bold">{title}</h3>
            <p className="text-sm opacity-80">{description}</p>
        </article>
    );
}
