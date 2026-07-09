import StatusBadge from "@/components/ui/status-badge";

type DataTableProps = {
    headers: string[];
    rows: string[][];
    statusColumn?: number;
};

export default function DataTable({ headers, rows, statusColumn }: DataTableProps) {
    return (
        <div className="card overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full border-collapse text-left">
                    <thead>
                        <tr className="bg-[#f6f8f5] text-sm text-ink-soft">
                            {headers.map((header) => (
                                <th key={header} className="px-4 py-3 font-semibold">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row[0]} className="border-t border-line text-sm">
                                {row.map((cell, index) => (
                                    <td key={`${row[0]}-${index}`} className="px-4 py-3">
                                        {statusColumn === index ? <StatusBadge status={cell} /> : cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
