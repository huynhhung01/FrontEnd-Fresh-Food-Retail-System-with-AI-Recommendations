import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationItem = number | "ellipsis";

type PaginationProps = {
    page: number;
    totalPages: number;
    onPageChange: (nextPage: number) => void;
};

function getPaginationItems(page: number, totalPages: number): PaginationItem[] {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }

    const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
    if (page <= 3) {
        pages.add(2);
        pages.add(3);
    }
    if (page >= totalPages - 2) {
        pages.add(totalPages - 1);
        pages.add(totalPages - 2);
    }

    const sorted = Array.from(pages)
        .filter((value) => value >= 1 && value <= totalPages)
        .sort((a, b) => a - b);

    const items: PaginationItem[] = [];
    for (let i = 0; i < sorted.length; i += 1) {
        items.push(sorted[i]);
        const next = sorted[i + 1];
        if (next && next - sorted[i] > 1) {
            items.push("ellipsis");
        }
    }

    return items;
}

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
    const safeTotalPages = Math.max(1, totalPages);
    const items = getPaginationItems(page, safeTotalPages);

    return (
        <nav aria-label="Pagination" className="flex items-center gap-2">
            <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => onPageChange(Math.max(1, page - 1))}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#9ca3af] transition hover:bg-[#eef2ff] hover:text-[#3b82f6] disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ChevronLeft className="h-4 w-4" />
            </button>

            {items.map((item, index) => {
                if (item === "ellipsis") {
                    return (
                        <span key={`ellipsis-${index}`} className="px-1 text-sm font-semibold text-[#3b82f6]">
                            ...
                        </span>
                    );
                }

                const isActive = item === page;
                return (
                    <button
                        key={item}
                        type="button"
                        onClick={() => onPageChange(item)}
                        aria-current={isActive ? "page" : undefined}
                        className={isActive
                            ? "inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-[#3b82f6] px-2 text-sm font-semibold text-white"
                            : "inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-sm font-semibold text-[#3b82f6] transition hover:bg-[#eff6ff]"}
                    >
                        {item}
                    </button>
                );
            })}

            <button
                type="button"
                aria-label="Next page"
                disabled={page >= safeTotalPages}
                onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#9ca3af] transition hover:bg-[#eef2ff] hover:text-[#3b82f6] disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ChevronRight className="h-4 w-4" />
            </button>
        </nav>
    );
}
