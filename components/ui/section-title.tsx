type SectionTitleProps = {
    title: string;
    actionLabel?: string;
};

export default function SectionTitle({ title, actionLabel }: SectionTitleProps) {
    return (
        <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h2>
            {actionLabel ? <button className="text-sm font-semibold text-brand">{actionLabel}</button> : null}
        </div>
    );
}
