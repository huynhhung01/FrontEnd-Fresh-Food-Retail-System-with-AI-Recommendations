"use client";

import { useEffect, useMemo, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { Calendar, CircleCheck, Info, Plus, Tag, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { createSupplier, getAuthUser, getBatch, getBranches, getProducts, getSuppliers, getUser, updateBatch } from "@/lib/api";
import type { AuthUser } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { Branch, Product, Supplier } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

export default function EditBatchPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const router = useRouter();
    const { showToast } = useAppToast();

    const [authUser, setAuthUser] = useState<AuthUser | null>(null);
    const [resolvedBranchId, setResolvedBranchId] = useState("");
    const [products, setProducts] = useState<Product[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [creatingSupplier, setCreatingSupplier] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [supplierModalOpen, setSupplierModalOpen] = useState(false);
    const [searchProduct, setSearchProduct] = useState("");
    const [supplierForm, setSupplierForm] = useState({
        name: "",
        phone: "",
        email: "",
        address: "",
    });

    const [formData, setFormData] = useState({
        product_id: "",
        supplier_id: "",
        branch_id: "",
        import_price: "",
        sell_price: "",
        amount: "",
        remain: "",
        manufacture_date: "",
        expiration_date: "",
        import_date: "",
    });

    const normalizeBranchToken = (value?: string | null) => {
        const raw = String(value ?? "").trim().toLowerCase();
        if (!raw) return "";
        const token = raw.replace(/^br-/, "").replace(/^branch-/, "");
        const numeric = Number(token);
        if (Number.isFinite(numeric)) return String(numeric);
        return token;
    };

    const canUseSelectedBranch = (branchId: string) => {
        if (!authUser) return true;
        if (authUser.role === "admin" || authUser.role === "manager") return true;
        if (authUser.role !== "staff" && authUser.role !== "employee") return true;

        const userBranchToken = normalizeBranchToken(resolvedBranchId || authUser.branchId);
        const selectedBranchToken = normalizeBranchToken(branchId);
        return Boolean(userBranchToken && selectedBranchToken && userBranchToken === selectedBranchToken);
    };

    useEffect(() => {
        const sessionUser = getAuthUser();
        setAuthUser(sessionUser);
        setResolvedBranchId(sessionUser?.branchId ?? "");

        const resolveStaffBranch = async () => {
            if (!sessionUser?.id || sessionUser.role === "admin" || sessionUser.role === "manager") return;
            try {
                const response = await getUser(sessionUser.id);
                setResolvedBranchId(response.data?.branch?.branch_id ?? sessionUser.branchId ?? "");
            } catch (error) {
                console.error("Failed to resolve staff branch", error);
            }
        };

        void resolveStaffBranch();

        const loadData = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);
                const [productsRes, suppliersRes, branchesRes, batchRes] = await Promise.all([
                    getProducts(1, 200),
                    getSuppliers(1, 200),
                    getBranches(1, 200),
                    getBatch(id),
                ]);

                setProducts(productsRes.data);
                setSuppliers(suppliersRes.data);
                setBranches(branchesRes.data);
                setFormData({
                    product_id: batchRes.data.product_id,
                    supplier_id: batchRes.data.supplier_id,
                    branch_id: batchRes.data.branch_id,
                    import_price: String(batchRes.data.import_price),
                    sell_price: String(batchRes.data.sell_price),
                    amount: String(batchRes.data.amount),
                    remain: String(batchRes.data.remain ?? batchRes.data.amount),
                    manufacture_date: batchRes.data.manufacture_date.slice(0, 10),
                    expiration_date: batchRes.data.expiration_date.slice(0, 10),
                    import_date: batchRes.data.import_date.slice(0, 10),
                });
            } catch (error) {
                console.error("Failed to load batch data", error);
                setErrorMessage("Could not load batch data.");
                showToast("Could not load batch", "error");
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            loadData();
        }
    }, [id, showToast]);

    const totalValue = useMemo(() => {
        const importPrice = Number(formData.import_price) || 0;
        const amount = Number(formData.amount) || 0;
        return importPrice * amount;
    }, [formData.amount, formData.import_price]);

    const filteredProducts = useMemo(() => {
        if (!searchProduct.trim()) {
            return formData.product_id
                ? [products.find((p) => p.product_id === formData.product_id)].filter((p): p is Product => Boolean(p))
                : [];
        }
        const query = searchProduct.toLowerCase();
        return products.filter((p) => p.name.toLowerCase().includes(query));
    }, [searchProduct, products, formData.product_id]);

    const handleCreateSupplier = async () => {
        const nextName = supplierForm.name.trim();
        const nextPhone = supplierForm.phone.trim();
        const nextEmail = supplierForm.email.trim();
        const nextAddress = supplierForm.address.trim();

        if (!nextName || !nextPhone || !nextEmail || !nextAddress) {
            showToast("Vui lòng nhập đầy đủ thông tin nhà cung cấp", "error");
            return;
        }

        try {
            setCreatingSupplier(true);
            const response = await createSupplier({
                name: nextName,
                phone: nextPhone,
                email: nextEmail,
                address: nextAddress,
            });

            const createdSupplier = response.data;
            setSuppliers((current) => [...current, createdSupplier]);
            setFormData((prev) => ({ ...prev, supplier_id: createdSupplier.supplier_id }));
            setSupplierForm({ name: "", phone: "", email: "", address: "" });
            setSupplierModalOpen(false);
            showToast("Tạo nhà cung cấp thành công", "success");
        } catch (error) {
            console.error("Failed to create supplier", error);
            showToast("Không thể tạo nhà cung cấp", "error");
        } finally {
            setCreatingSupplier(false);
        }
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!canUseSelectedBranch(formData.branch_id)) {
            const userBranchLabel = resolvedBranchId || authUser?.branchId || "không xác định";
            const selectedBranchLabel = branches.find((branch) => branch.branch_id === formData.branch_id)?.name || formData.branch_id;
            const message = `Nhân viên chi nhánh ${userBranchLabel} không được cập nhật lô hàng của chi nhánh ${selectedBranchLabel}.`;
            setErrorMessage(message);
            showToast(message, "error");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);
            await updateBatch(id, {
                product_id: formData.product_id,
                supplier_id: formData.supplier_id,
                branch_id: formData.branch_id,
                import_price: Number(formData.import_price) || 0,
                sell_price: Number(formData.sell_price) || 0,
                amount: Number(formData.amount) || 0,
                remain: Number(formData.remain) || 0,
                manufacture_date: formData.manufacture_date,
                expiration_date: formData.expiration_date,
                import_date: formData.import_date,
            });

            showToast("Batch updated successfully", "success");
            router.push(`/admin/batches/${id}`);
        } catch (error) {
            console.error("Failed to update batch", error);
            setErrorMessage("Could not update batch. Please try again.");
            showToast("Could not update batch", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="py-8 text-center text-ink-soft">Loading batch form...</div>;
    }

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <AdminPageHeader
                eyebrow="Product Batches > Edit Batch"
                title={`Cap Nhat Lo Hang ${id}`}
                description="Điều chỉnh giá, số lượng và hạn sử dụng cho lô hàng đã nhập."
            />

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <div className="flex justify-end gap-3">
                <Link href={`/admin/batches/${id}`} className="btn-outline">Hủy</Link>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Đang lưu..." : "Lưu Lô Hàng"}</button>
            </div>

            <article className="card p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                    <Info className="h-4 w-4 text-brand" />
                    <h2 className="text-2xl font-bold text-ink">Thong Tin Lô Hàng</h2>
                </div>
                <div className="space-y-4">
                    <div>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Tìm Kiếm Sản Phẩm</span>
                        <input
                            type="text"
                            placeholder="Nhập tên sản phẩm để tìm kiếm..."
                            value={searchProduct}
                            onChange={(event) => setSearchProduct(event.target.value)}
                            className="input mb-3 bg-[#f7f7f6]"
                        />
                    </div>
                    {filteredProducts.length > 0 ? (
                        <div>
                            <span className="mb-3 block text-sm font-semibold text-ink">Chọn Sản Phẩm</span>
                            <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
                                {filteredProducts.map((product) => (
                                    <button
                                        key={product.product_id}
                                        type="button"
                                        onClick={() => setFormData((prev) => ({ ...prev, product_id: product.product_id }))}
                                        className={`rounded-lg border-2 transition-all ${formData.product_id === product.product_id
                                            ? "border-brand bg-brand/5"
                                            : "border-line hover:border-brand/50"
                                            }`}
                                    >
                                        <div className="overflow-hidden rounded-md">
                                            <img
                                                src={product.url_image}
                                                alt={product.name}
                                                className="h-32 w-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <h3 className="line-clamp-2 text-sm font-semibold text-ink">{product.name}</h3>
                                            <p className="mt-1 text-xs text-ink-soft">{toVnd(product.price)}</p>
                                            {formData.product_id === product.product_id && (
                                                <div className="mt-2 rounded-md bg-brand/10 px-2 py-1 text-xs font-semibold text-brand">
                                                    Đã chọn
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : searchProduct.trim() ? (
                        <div className="rounded-lg border border-line bg-[#f7f7f6] px-4 py-6 text-center">
                            <p className="text-sm text-ink-soft">Không tìm thấy sản phẩm nào phù hợp.</p>
                        </div>
                    ) : (
                        <div className="rounded-lg border border-line bg-[#f7f7f6] px-4 py-6 text-center">
                            <p className="text-sm text-ink-soft">Hãy tìm kiếm sản phẩm hoặc chọn từ danh sách.</p>
                        </div>
                    )}
                    <label>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="block text-sm font-semibold text-ink">Nhà Cung Cấp</span>
                            <button
                                type="button"
                                className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-semibold text-brand hover:bg-[#f5f7f3]"
                                onClick={() => setSupplierModalOpen(true)}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tạo Nhanh
                            </button>
                        </div>
                        <select
                            className="input bg-[#f7f7f6]"
                            value={formData.supplier_id}
                            onChange={(event) => setFormData((prev) => ({ ...prev, supplier_id: event.target.value }))}
                        >
                            {suppliers.map((supplier) => (
                                <option key={supplier.supplier_id} value={supplier.supplier_id}>{supplier.name}</option>
                            ))}
                        </select>
                    </label>
                </div>
            </article>

            {supplierModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
                        <div className="mb-4 flex items-start justify-between gap-4 border-b border-line pb-3">
                            <div>
                                <h3 className="text-xl font-bold text-ink">Tạo Nhà Cung ấp Mới</h3>
                                <p className="mt-1 text-sm text-ink-soft">Nhập nhanh thông tin supplier để tiếp tục cập nhật lô hàng.</p>
                            </div>
                            <button
                                type="button"
                                className="rounded-full border border-line p-2 text-ink-soft hover:bg-[#f5f7f3]"
                                onClick={() => setSupplierModalOpen(false)}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="grid gap-4">
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Tên nhà cung cấp</span>
                                <input
                                    className="input"
                                    value={supplierForm.name}
                                    onChange={(event) => setSupplierForm((prev) => ({ ...prev, name: event.target.value }))}
                                    placeholder="Cong ty Cà Phê"
                                />
                            </label>
                            <div className="grid gap-4 md:grid-cols-2">
                                <label>
                                    <span className="mb-1.5 block text-sm font-semibold text-ink">Số điện thoại</span>
                                    <input
                                        className="input"
                                        value={supplierForm.phone}
                                        onChange={(event) => setSupplierForm((prev) => ({ ...prev, phone: event.target.value }))}
                                        placeholder="0912345678"
                                    />
                                </label>
                                <label>
                                    <span className="mb-1.5 block text-sm font-semibold text-ink">Email</span>
                                    <input
                                        className="input"
                                        type="email"
                                        value={supplierForm.email}
                                        onChange={(event) => setSupplierForm((prev) => ({ ...prev, email: event.target.value }))}
                                        placeholder="supplier@example.com"
                                    />
                                </label>
                            </div>
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Địa chỉ</span>
                                <textarea
                                    className="input min-h-24 resize-y"
                                    value={supplierForm.address}
                                    onChange={(event) => setSupplierForm((prev) => ({ ...prev, address: event.target.value }))}
                                    placeholder="123 Duong ABC, Quan 1"
                                />
                            </label>
                        </div>

                        <div className="mt-5 flex justify-end gap-3">
                            <button
                                type="button"
                                className="btn-outline"
                                onClick={() => setSupplierModalOpen(false)}
                                disabled={creatingSupplier}
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={handleCreateSupplier}
                                disabled={creatingSupplier}
                            >
                                {creatingSupplier ? "Đang tạo..." : "Lưu Nhà Cung ấp"}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            <article className="card p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                    <Tag className="h-4 w-4 text-[#b06b24]" />
                    <h2 className="text-2xl font-bold text-ink">Giá Cả & Số Lượng</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-4">
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Giá Nhập</span>
                        <input
                            className="input"
                            type="number"
                            min="0"
                            value={formData.import_price}
                            onChange={(event) => setFormData((prev) => ({ ...prev, import_price: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Giá Bán</span>
                        <input
                            className="input"
                            type="number"
                            min="0"
                            value={formData.sell_price}
                            onChange={(event) => setFormData((prev) => ({ ...prev, sell_price: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Số Lượng</span>
                        <input
                            className="input"
                            type="number"
                            min="0"
                            value={formData.amount}
                            onChange={(event) => setFormData((prev) => ({ ...prev, amount: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Còn Lại</span>
                        <input
                            className="input"
                            type="number"
                            min="0"
                            value={formData.remain}
                            onChange={(event) => setFormData((prev) => ({ ...prev, remain: event.target.value }))}
                        />
                    </label>
                </div>
            </article>

            <article className="card p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                    <Calendar className="h-4 w-4 text-[#2d5bff]" />
                    <h2 className="text-2xl font-bold text-ink">Thời Gian & Kho Hàng</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-4">
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Ngày Sản Xuất</span>
                        <input
                            className="input"
                            type="date"
                            value={formData.manufacture_date}
                            onChange={(event) => setFormData((prev) => ({ ...prev, manufacture_date: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Hạn Sử Dụng</span>
                        <input
                            className="input"
                            type="date"
                            value={formData.expiration_date}
                            onChange={(event) => setFormData((prev) => ({ ...prev, expiration_date: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Ngày Nhập Kho</span>
                        <input
                            className="input"
                            type="date"
                            value={formData.import_date}
                            onChange={(event) => setFormData((prev) => ({ ...prev, import_date: event.target.value }))}
                        />
                    </label>
                    <label>
                        <span className="mb-1.5 block text-sm font-semibold text-ink">Kho / Chi Nhánh</span>
                        <select
                            className="input bg-[#f7f7f6]"
                            value={formData.branch_id}
                            onChange={(event) => setFormData((prev) => ({ ...prev, branch_id: event.target.value }))}
                        >
                            {branches.map((branch) => (
                                <option key={branch.branch_id} value={branch.branch_id}>{branch.name}</option>
                            ))}
                        </select>
                    </label>
                </div>
            </article>

            <div className="rounded-xl border border-[#d6ecdb] bg-[#f2fbf4] px-4 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-brand">Kiểm Tra Lại Dữ Liệu</h3>
                        <p className="mt-1 text-sm text-ink-soft">Sau khi nhấn &quot;Lưu Lô Hàng&quot;, thông tin sẽ được cập nhật vào hệ thống.</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Tổng giá trị lô hàng</p>
                        <p className="text-4xl font-black text-brand">{toVnd(totalValue)}</p>
                    </div>
                    <CircleCheck className="h-6 w-6 text-brand" />
                </div>
            </div>
        </form>
    );
}
