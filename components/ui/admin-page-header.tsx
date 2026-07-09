import type { ReactNode } from "react";

type AdminPageHeaderProps = {
    eyebrow?: string;
    title: string;
    description?: string;
    action?: ReactNode;
};

export default function AdminPageHeader({ eyebrow, title, description, action }: AdminPageHeaderProps) {
    return (
        <header className="space-y-2">
            {eyebrow ? <p className="text-sm font-semibold text-brand">{eyebrow}</p> : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-4xl font-extrabold text-ink">{title}</h1>
                    {description ? <p className="mt-1 text-sm text-ink-soft">{description}</p> : null}
                </div>
                {action ? <div>{action}</div> : null}
            </div>
        </header>
    );
}
