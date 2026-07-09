type StatusBadgeProps = {
    status: string;
};

export default function StatusBadge({ status }: StatusBadgeProps) {
    const normalized = status.toLowerCase();
    let className = "bg-gray-100 text-gray-700";

    if (normalized.includes("giao") || normalized.includes("hoat") || normalized.includes("con han")) {
        className = "bg-green-100 text-green-700";
    } else if (normalized.includes("cho") || normalized.includes("pend") || normalized.includes("sap")) {
        className = "bg-amber-100 text-amber-700";
    } else if (normalized.includes("khoa") || normalized.includes("tam")) {
        className = "bg-rose-100 text-rose-700";
    }

    return <span className={`badge ${className}`}>{status}</span>;
}
