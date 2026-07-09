export function toVnd(value: number): string {
    return `${value.toLocaleString("vi-VN")}d`;
}

export function toShortDate(value: string): string {
    return new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
    });
}
