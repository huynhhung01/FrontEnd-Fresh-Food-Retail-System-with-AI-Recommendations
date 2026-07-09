"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { getCategories } from "@/lib/api";
import type { Category } from "@/lib/types";

export default function CustomerSidebar() {
    const pathname = usePathname();
    const [categories, setCategories] = useState<Category[]>([]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await getCategories();
                const rootCategories = response.data.filter((item) => !item.parent_id);
                setCategories(rootCategories);
            } catch (error) {
                console.error("Failed to fetch categories:", error);
            }
        };

        fetchCategories();
    }, []);

    return (
        <aside className="card sticky top-24 hidden h-fit w-64 shrink-0 self-start p-4 lg:block">
            <h3 className="mb-3 border-l-4 border-brand pl-2 text-sm font-bold uppercase tracking-wide text-brand">Danh mục sản phẩm</h3>
            <ul className="space-y-2 text-sm text-ink-soft">
                {categories.map((category) => {
                    const categoryPath = `/category/${category.category_id}`;
                    const isActive = pathname === categoryPath || pathname.startsWith(`${categoryPath}/`);

                    return (
                        <li key={category.category_id}>
                            <Link
                                href={categoryPath}
                                className={`flex items-center gap-2 rounded-md px-2 py-2 transition ${isActive
                                    ? "border border-brand/25 bg-brand-soft font-semibold text-brand"
                                    : "hover:bg-brand-soft hover:text-brand"
                                    }`}
                            >
                                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-brand" : "bg-transparent"}`} />
                                <span>{category.name}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <div className="mt-5 rounded-lg bg-brand-soft p-3 text-xs text-brand">
                <p className="font-semibold">Weekly Special</p>
                <p className="mt-1 text-ink-soft">Get 20% off on all organic citrus this week.</p>
            </div>
        </aside>
    );
}
