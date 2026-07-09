/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { type AxiosRequestConfig } from "axios";
import type {
    Product,
    ProductImage,
    ProductDetail,
    Category,
    Unit,
    Branch,
    Supplier,
    StaffBranch,
    OrderDetail,
    OrderItem,
    Payment,
    CartWithItems,
    Comment,
    FavoriteDetail,
    Address,
    User,
    Batch,
    BatchDetail,
    StockTransfer,
    StockTransferDetail,
    StockTransferItem,
    StockTransferBatchProduct,
    TotalQuantitySold,
    TotalQuantitySoldItem,
    DashboardSummary,
    DashboardRevenuePoint,
    DashboardTopBranch,
    DashboardBestProduct,
    DashboardSalesStructureItem,
    Inventory,
    ApiResponse,
    PaginatedResponse,
    BranchDashboardSummary,
    BatchDashboardSummary,
    OrderDashboardSummary,
    ProductDashboardSummary,
    UserDashboardSummary,
} from "@/lib/types";

const USE_BACKEND_API = true;
const CART_UNIT_ID_CACHE = new Map<string, number>();

const AUTH_USER_KEY = "auth_user";

export type AuthUser = {
    id: string;
    name: string;
    email: string;
    role: "admin" | "employee" | "staff" | "manager" | "customer";
    avatar?: string;
    branchId?: string;
    branchName?: string;
};

export type LoginPayload = {
    email: string;
    password: string;
};

export type RegisterPayload = {
    fullName: string;
    email: string;
    passWord: string;
    phoneNumber: string;
    address?: string;
    birthDay?: string;
    gender?: string;
};

export type LoginResult = {
    access_token: string;
    refresh_token: string;
    user: AuthUser;
};

export function getAccessToken() {
    return null;
}

export function getRefreshToken() {
    return null;
}

export function getAuthUser() {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as AuthUser;
    } catch {
        return null;
    }
}

export function isAuthenticated() {
    return Boolean(getAuthUser());
}

export function clearAuthSession() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem("token");
    void fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
    });
}

function saveAuthSession(session: LoginResult) {
    if (typeof window === "undefined") return;
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(session.user));
}

export function updateStoredAuthUser(user: Partial<AuthUser> & { id?: string }) {
    if (typeof window === "undefined") return;
    const currentUser = getAuthUser();
    const nextUser = {
        ...(currentUser || {}),
        ...user,
    };
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
}

function toPrefixedId(prefix: string, value: unknown, fallback = "001") {
    if (value === null || value === undefined) return `${prefix}-${fallback}`;
    const raw = String(value).trim();
    if (!raw) return `${prefix}-${fallback}`;
    if (raw.includes("-")) return raw;
    const numeric = Number(raw);
    if (Number.isFinite(numeric)) return `${prefix}-${String(numeric).padStart(3, "0")}`;
    return `${prefix}-${raw}`;
}

function toBackendId(value: string | number | undefined) {
    if (value === null || value === undefined) return "";
    const raw = String(value);
    const token = raw.includes("-") ? raw.split("-").pop() || raw : raw;
    const numeric = Number(token);
    return Number.isFinite(numeric) ? String(numeric) : token;
}

function normalizeRole(value: unknown): User["role"] {
    const role = String(value || "customer").toLowerCase();
    if (role === "admin") return "admin";
    if (role === "manager") return "manager";
    if (role === "staff" || role === "employee") return role as User["role"];
    return "customer";
}

function normalizeGender(value: unknown): User["gender"] {
    const gender = String(value || "").toLowerCase();
    if (gender === "male" || gender === "nam") return "Male";
    if (gender === "female" || gender === "nu") return "Female";
    if (!gender) return undefined;
    return "Other";
}

function normalizeOrderStatus(value: unknown): OrderDetail["status"] {
    const status = String(value || "pending").toLowerCase();
    if (["pending", "confirmed", "shipping", "shipped", "delivered", "received", "cancelled"].includes(status)) {
        return status as OrderDetail["status"];
    }
    return "pending";
}

function normalizeBoolean(value: unknown, defaultValue = false): boolean {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return ["true", "y", "1", "yes"].includes(normalized);
    }
    return defaultValue;
}

function mapCategory(raw: any): Category {
    return {
        category_id: toPrefixedId("CAT", raw?.category_id ?? raw?.categoryId ?? raw?.CategoryEntityId ?? raw?.id),
        name: String(raw?.name ?? "Unknown"),
        parent_id: raw?.parent_id ?? raw?.parentId ?? null,
    };
}

function mapUnit(raw: any): Unit {
    return {
        unit_id: toPrefixedId("UNIT", raw?.unit_id ?? raw?.unitId ?? raw?.id),
        nameConvertUnit: String(raw?.nameConvertUnit ?? raw?.name ?? raw?.convertName ?? "Unit"),
        name: String(raw?.nameConvertUnit ?? raw?.name ?? raw?.convertName ?? "Unit"),
        priceUnit: Number(raw?.priceUnit ?? raw?.price ?? 0),
        convertValueBaseUnit: Number(raw?.convertValueBaseUnit ?? raw?.convertValue ?? raw?.value ?? 1),
    } as any;
}

function mapBranch(raw: any): Branch {
    return {
        branch_id: toPrefixedId("BR", raw?.branch_id ?? raw?.branchId ?? raw?.id),
        name: String(raw?.name ?? "Unknown Branch"),
        phone: String(raw?.phone ?? raw?.phoneNumber ?? ""),
        email: String(raw?.email ?? raw?.emailAddress ?? raw?.mail ?? raw?.user?.email ?? raw?.owner?.email ?? ""),
        city: String(raw?.city ?? ""),
        ward: String(raw?.ward ?? ""),
        district: String(raw?.district ?? ""),
        street: String(raw?.street ?? raw?.address ?? ""),
        openTime: String(raw?.openTime ?? raw?.open_time ?? "08:00"),
        closeTime: String(raw?.closeTime ?? raw?.close_time ?? "21:00"),
        urlImage: String(raw?.urlImage ?? raw?.image ?? "https://images.unsplash.com/photo-1556740711-89ef06b3c4ac?w=400&q=80"),
        isActive: normalizeBoolean(raw?.isActive, true),
    };
}

function mapUser(raw: any): User {
    return {
        user_id: toPrefixedId("U", raw?.user_id ?? raw?.userId ?? raw?.id),
        name: String(raw?.name ?? raw?.fullName ?? "Unknown User"),
        phone: String(raw?.phone ?? raw?.phoneNumber ?? ""),
        email: String(raw?.email ?? ""),
        avatar: raw?.avatar ?? raw?.urlImage ?? raw?.image,
        address: String(raw?.address ?? ""),
        birthDay: raw?.birthDay ?? raw?.birth_date,
        gender: normalizeGender(raw?.gender),
        NameBank: raw?.NameBank ?? raw?.nameBank ?? raw?.bankName ?? raw?.bank_name ?? undefined,
        AccountName: raw?.AccountName ?? raw?.accountName ?? raw?.account_name ?? raw?.AccountHolder ?? undefined,
        NumberBank: raw?.NumberBank ?? raw?.numberBank ?? raw?.accountNumber ?? raw?.account_number ?? undefined,
        branch: raw?.branch ? mapBranch(raw.branch) : raw?.branchId || raw?.branch_id ? mapBranch({ branch_id: raw?.branchId ?? raw?.branch_id }) : undefined,
        isActive: normalizeBoolean(raw?.isActive, true),
        role: normalizeRole(raw?.role),
        created_at: String(raw?.createDate ?? raw?.createdAt ?? new Date().toISOString()),
        // created_at: String(raw?.created_at ?? raw?.createdAt ?? new Date().toISOString()),

    };
}

function mapSupplier(raw: any): Supplier {
    return {
        supplier_id: toPrefixedId("SUP", raw?.supplier_id ?? raw?.supplierId ?? raw?.id),
        name: String(raw?.name ?? "Unknown Supplier"),
        phone: String(raw?.phone ?? ""),
        email: String(raw?.email ?? ""),
        address: String(raw?.address ?? ""),
    };
}

function mapStaffBranch(raw: any): StaffBranch {
    return {
        staffBranchId: String(raw?.staffBranchId ?? raw?.staff_branch_id ?? raw?.id ?? ""),
        userName: String(raw?.userName ?? raw?.username ?? ""),
        password: String(raw?.password ?? raw?.passWord ?? ""),
        role: String(raw?.role ?? "staff") === "manager" ? "manager" : "staff",
        isActive: String(raw?.isActive ?? "y") === "n" ? "n" : "y",
        createDate: String(raw?.createDate ?? raw?.createdAt ?? new Date().toISOString()),
        updateDate: raw?.updateDate ?? raw?.updatedAt ?? null,
        user: raw?.user ? mapUser(raw.user) : mapUser({ user_id: raw?.userId ?? raw?.user_id ?? "" }),
        branch: raw?.branch ? mapBranch(raw.branch) : mapBranch({ branch_id: raw?.branchId ?? raw?.branch_id ?? "" }),
    };
}

function mapProduct(raw: any): Product {
    const productId = toPrefixedId("PROD", raw?.product_id ?? raw?.productId ?? raw?.id);
    const categoryId = toPrefixedId("CAT", raw?.category_id ?? raw?.categoryId ?? raw?.category?.CategoryEntityId ?? raw?.category?.id);
    const unitId = toPrefixedId("UNIT", raw?.unit_id ?? raw?.unitId ?? raw?.unit?.unitId ?? raw?.unit?.id);

    let status: Product["status"] = "active";
    const incomingStatus = String(raw?.status ?? "active").toLowerCase();
    if (["inactive", "n", "false", "0"].includes(incomingStatus)) {
        status = "inactive";
    } else if (["active", "y", "true", "1"].includes(incomingStatus)) {
        status = "active";
    }

    return {
        product_id: productId,
        name: String(raw?.name ?? "Unknown Product"),
        category_id: categoryId,
        baseUnit: String(raw?.baseUnit ?? raw?.base_unit ?? raw?.unitName ?? raw?.unit?.name ?? "Unit"),
        description: String(raw?.description ?? ""),
        url_image: String(
            raw?.url_image ?? raw?.urlImage ?? raw?.images?.[0]?.imageURL ?? raw?.images?.[0]?.url_image ?? "https://images.unsplash.com/photo-1447175008436-054170c2e979?w=900&q=80"
        ),
        title: String(raw?.title ?? raw?.unit?.name ?? raw?.name ?? ""),
        blogProduct: raw?.blogProduct,
        price: Number(raw?.price ?? 0),
        reviewCount: Number(raw?.reviewCount ?? raw?.countReviews ?? 0),
        starAvg: Number(raw?.starAvg ?? raw?.ratingAvg ?? 0),
        status,
        createDate: String(raw?.createDate ?? raw?.createdAt ?? new Date().toISOString()),
        updateDate: String(raw?.updateDate ?? raw?.updatedAt ?? new Date().toISOString()),
    };
}

function mapProductImages(rawImages: any, productId: string, fallbackImage: string, fallbackUploadDate: string) {
    const imageSource = Array.isArray(rawImages) ? rawImages : [];

    return imageSource.map((image: any, index: number) => ({
        image_product_id: toPrefixedId("IMG", image?.image_product_id ?? image?.imageId ?? `${productId}-${index + 1}`),
        product_id: productId,
        url_image: String(image?.url_image ?? image?.imageURL ?? fallbackImage),
        description: image?.description,
        isMain: Boolean(image?.isMain ?? index === 0),
        sortOrder: Number(image?.sortOrder ?? index + 1),
        uploadDate: String(image?.uploadDate ?? image?.createdAt ?? fallbackUploadDate),
    }));
}

function mapProductDetail(raw: any, rawImages?: any): ProductDetail {
    const product = mapProduct(raw);
    const imageSource = Array.isArray(rawImages) ? rawImages : Array.isArray(raw?.images) ? raw.images : [];

    return {
        ...product,
        images:
            imageSource.length > 0
                ? mapProductImages(imageSource, product.product_id, product.url_image, product.updateDate)
                : [
                    {
                        image_product_id: toPrefixedId("IMG", `${product.product_id}-1`),
                        product_id: product.product_id,
                        url_image: product.url_image,
                        description: "Main image",
                        isMain: true,
                        sortOrder: 1,
                        uploadDate: product.updateDate,
                    },
                ],
        category: raw?.category ? mapCategory(raw.category) : { category_id: product.category_id, name: "Unknown", parent_id: null },
        baseUnit: product.baseUnit,
        units: Array.isArray(raw?.units)
            ? raw.units.map((u: any) => mapUnit(u))
            : Array.isArray(raw?.unitOptions)
                ? raw.unitOptions.map((u: any) => mapUnit(u))
                : raw?.unit
                    ? [mapUnit(raw.unit)]
                    : [],
    };
}

function mapBatch(raw: any): Batch {
    return {
        batch_id: toPrefixedId("B", raw?.batch_id ?? raw?.batchProductId ?? raw?.batchId ?? raw?.id),
        product_id: toPrefixedId("PROD", raw?.product_id ?? raw?.productId ?? raw?.product?.productId ?? raw?.product?.id),
        branch_id: toPrefixedId("BR", raw?.branch_id ?? raw?.branchId ?? raw?.branch?.branchId ?? raw?.branch?.id),
        supplier_id: toPrefixedId("SUP", raw?.supplier_id ?? raw?.supplierId ?? raw?.supplier?.supplierId ?? raw?.supplier?.id),
        import_price: Number(raw?.import_price ?? raw?.importPrice ?? 0),
        sell_price: Number(raw?.sell_price ?? raw?.sellPrice ?? 0),
        amount: Number(raw?.amount ?? 0),
        remain: raw?.remain !== undefined ? Number(raw.remain) : undefined,
        manufacture_date: String(raw?.manufacture_date ?? raw?.manufactureDate ?? new Date().toISOString()),
        expiration_date: String(raw?.expiration_date ?? raw?.expirationDate ?? new Date().toISOString()),
        import_date: String(raw?.import_date ?? raw?.importDate ?? new Date().toISOString()),
    };
}

function mapBatchDetail(raw: any): BatchDetail {
    const batch = mapBatch(raw);
    return {
        ...batch,
        product: raw?.product ? mapProduct(raw.product) : mapProduct({ product_id: batch.product_id }),
        branch: raw?.branch ? mapBranch(raw.branch) : mapBranch({ branch_id: batch.branch_id }),
        supplier: raw?.supplier ? mapSupplier(raw.supplier) : mapSupplier({ supplier_id: batch.supplier_id }),
    };
}

function normalizeStockTransferStatus(value: unknown): StockTransfer["status"] {
    const status = String(value || "pending").toLowerCase();
    if (
        status === "pending" ||
        status === "approved" ||
        status === "shipping" ||
        status === "completed" ||
        status === "cancelled"
    ) {
        return status;
    }
    return "pending";
}

function mapStockTransferBatchProduct(raw: any): StockTransferBatchProduct {
    return {
        batchId: toPrefixedId("B", raw?.batchId ?? raw?.batch_id ?? raw?.id),
        importPrice: Number(raw?.importPrice ?? raw?.import_price ?? 0),
        sellPrice: Number(raw?.sellPrice ?? raw?.sell_price ?? 0),
        amount: Number(raw?.amount ?? 0),
        manufactureDate: String(raw?.manufactureDate ?? raw?.manufacture_date ?? ""),
        expirationDate: String(raw?.expirationDate ?? raw?.expiration_date ?? ""),
        importDate: String(raw?.importDate ?? raw?.import_date ?? ""),
        updateDate: raw?.updateDate ?? raw?.update_date ?? null,
        product: raw?.product ? mapProduct(raw.product) : undefined,
    };
}

function mapStockTransfer(raw: any): StockTransfer {
    return {
        stockTransferId: toPrefixedId("ST", raw?.stockTransferId ?? raw?.stock_transfer_id ?? raw?.id),
        status: normalizeStockTransferStatus(raw?.status),
        note: String(raw?.note ?? ""),
        createAt: String(raw?.createAt ?? raw?.createdAt ?? new Date().toISOString()),
        approvedAt: raw?.approvedAt ?? raw?.approved_at ?? null,
        completedAt: raw?.completedAt ?? raw?.completed_at ?? null,
        updateAt: raw?.updateAt ?? raw?.updatedAt ?? raw?.update_at ?? null,
        fromBranch: raw?.fromBranch ? mapBranch(raw.fromBranch) : undefined,
        toBranch: raw?.toBranch ? mapBranch(raw.toBranch) : undefined,
        createdBy: raw?.createdBy ? mapUser(raw.createdBy) : undefined,
    };
}

function mapStockTransferItem(raw: any): StockTransferItem {
    const batchSource = raw?.batchProduct ?? raw?.batch_product ?? raw?.batch ?? {};
    return {
        stockTransferItemId: toPrefixedId("STI", raw?.stockTransferItemId ?? raw?.stock_transfer_item_id ?? raw?.id),
        quantity: Number(raw?.quantity ?? 0),
        note: String(raw?.note ?? ""),
        createAt: String(raw?.createAt ?? raw?.createdAt ?? new Date().toISOString()),
        updateAt: raw?.updateAt ?? raw?.updatedAt ?? raw?.update_at ?? null,
        stockTransfer: raw?.stockTransfer ? mapStockTransfer(raw.stockTransfer) : raw?.stock_transfer ? mapStockTransfer(raw.stock_transfer) : undefined,
        batchProduct: mapStockTransferBatchProduct(batchSource),
    };
}

function mapStockTransferDetail(raw: any): StockTransferDetail {
    const transfer = mapStockTransfer(raw);
    const itemsSource = Array.isArray(raw?.stockTransferItems)
        ? raw.stockTransferItems
        : Array.isArray(raw?.items)
            ? raw.items
            : [];

    return {
        ...transfer,
        stockTransferItems: itemsSource.map(mapStockTransferItem),
    };
}

function mapAddress(raw: any): Address {
    return {
        address_id: toPrefixedId("ADD", raw?.address_id ?? raw?.addressId ?? raw?.id),
        user_id: toPrefixedId("U", raw?.user_id ?? raw?.userId ?? raw?.user?.userId ?? raw?.user?.id),
        receiver_name: String(raw?.receiver_name ?? raw?.receiverName ?? raw?.name ?? ""),
        phone: String(raw?.phone ?? ""),
        address_line: String(raw?.address_line ?? raw?.addressLine ?? raw?.street ?? raw?.address ?? ""),
        ward: String(raw?.ward ?? ""),
        district: String(raw?.district ?? ""),
        city: String(raw?.city ?? ""),
        is_default: Boolean(raw?.is_default ?? raw?.isDefault),
        createAt: String(raw?.createAt ?? raw?.createdAt ?? new Date().toISOString()),
    };
}

function mapOrderItem(raw: any) {
    const product = raw?.product ? mapProduct(raw.product) : mapProduct({ product_id: raw?.productId ?? raw?.product_id });

    const unitIdRaw = raw?.unit_id ?? raw?.unitId ?? raw?.unit?.unitId ?? raw?.unit?.unit_id ?? null;
    const unitNameRaw = raw?.unit_name ?? raw?.nameConvertUnit ?? raw?.unit?.nameConvertUnit ?? raw?.unit?.name ?? null;
    const unitPriceRaw = raw?.unit_price ?? raw?.priceUnit ?? raw?.unit?.priceUnit ?? raw?.unit?.price ?? null;
    const unitConvertRaw = raw?.convertValueBaseUnit ?? raw?.unit?.convertValueBaseUnit ?? raw?.unit?.convertValue ?? null;

    return {
        order_item_id: toPrefixedId("OI", raw?.order_item_id ?? raw?.orderItemId ?? raw?.id),
        order_id: toPrefixedId("ORD", raw?.order_id ?? raw?.orderId ?? raw?.order?.orderId ?? raw?.order?.id),
        product_id: toPrefixedId("PROD", raw?.product_id ?? raw?.productId ?? raw?.product?.productId ?? raw?.product?.id),
        quantity: Number(raw?.quantity ?? 0),
        price: Number(raw?.price ?? raw?.unitPrice ?? 0),
        unit_id: unitIdRaw ? toPrefixedId("UNIT", unitIdRaw) : undefined,
        unit_name: unitNameRaw ? String(unitNameRaw) : undefined,
        unit_price: unitPriceRaw !== null && unitPriceRaw !== undefined ? Number(unitPriceRaw) : undefined,
        unit_convertValueBaseUnit: unitConvertRaw !== null && unitConvertRaw !== undefined ? Number(unitConvertRaw) : undefined,
        product,
    };
}

function mapOrderDetail(raw: any): OrderDetail {
    const orderId = toPrefixedId("ORD", raw?.order_id ?? raw?.orderId ?? raw?.id);
    const items = (Array.isArray(raw?.items) ? raw.items : Array.isArray(raw?.orderItems) ? raw.orderItems : []).map(mapOrderItem);
    const addressSource =
        raw?.address && typeof raw.address === "object"
            ? raw.address
            : {
                addressId: raw?.address_id ?? raw?.addressId,
                userId: raw?.user_id ?? raw?.userId ?? raw?.user?.userId ?? raw?.user?.id,
                receiverName: raw?.receiverName ?? raw?.receiver_name,
                phone: raw?.phone,
                addressLine: typeof raw?.address === "string" ? raw.address : raw?.addressLine ?? raw?.address_line,
                ward: raw?.ward,
                district: raw?.district,
                city: raw?.city,
                createAt: raw?.createAt ?? raw?.createdAt,
            };

    return {
        order_id: orderId,
        user_id: toPrefixedId("U", raw?.user_id ?? raw?.userId ?? raw?.user?.userId ?? raw?.user?.id),
        branch_id: toPrefixedId("BR", raw?.branch_id ?? raw?.branchId ?? raw?.branch?.branchId ?? raw?.branch?.id),
        total_price: Number(raw?.total_price ?? raw?.totalPrice ?? 0),
        status: normalizeOrderStatus(raw?.status),
        address_id: toPrefixedId("ADD", raw?.address_id ?? raw?.addressId ?? raw?.address?.addressId ?? raw?.address?.id),
        deliveryTime: raw?.deliveryTime,
        note: String(raw?.note ?? raw?.orderNote ?? ""),
        create_at: String(raw?.create_at ?? raw?.createAt ?? raw?.createdAt ?? raw?.created_at ?? new Date().toISOString()),
        items,
        user: raw?.user ? mapUser(raw.user) : mapUser({ user_id: "U-001", name: "Unknown User" }),
        branch: raw?.branch ? mapBranch(raw.branch) : mapBranch({ branch_id: "BR-001", name: "Unknown Branch" }),
        address: mapAddress(addressSource),
    };
}

function mapPayment(raw: any): Payment {
    const methodRaw = String(raw?.method ?? "cod").toLowerCase();
    const method: Payment["method"] =
        methodRaw === "cash" || methodRaw === "credit_card" || methodRaw === "bank_transfer" || methodRaw === "e_wallet" || methodRaw === "cod"
            ? methodRaw
            : "cod";

    const statusRaw = String(raw?.status ?? "pending").toLowerCase();
    const status: Payment["status"] =
        statusRaw === "completed" || statusRaw === "confirmed" || statusRaw === "paid" || statusRaw === "success" || statusRaw === "failed" || statusRaw === "pending" || statusRaw === "refunded"
            ? statusRaw
            : "pending";

    const createdAt = String(raw?.createdAt ?? raw?.created_at ?? raw?.createAt ?? raw?.create_at ?? "");
    const payAt = raw?.paidAt ?? raw?.pay_at ?? raw?.paid_at ?? (status !== "pending" && createdAt ? createdAt : undefined);

    return {
        payment_id: toPrefixedId("PAY", raw?.payment_id ?? raw?.paymentId ?? raw?.id),
        order_id: toPrefixedId("ORD", raw?.order_id ?? raw?.orderId ?? raw?.order?.orderId ?? raw?.order?.id),
        method,
        amount: Number(raw?.amount ?? 0),
        status,
        pay_at: payAt,
        createdAt: createdAt || undefined,
        created_at: createdAt || undefined,
    };
}

function extractData(raw: any) {
    if (raw && typeof raw === "object" && "data" in raw) {
        return raw.data;
    }
    return raw;
}

function extractItems(payload: any): any[] {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== "object") return [];
    for (const value of Object.values(payload)) {
        if (Array.isArray(value)) return value as any[];
    }
    return [];
}

function extractCartItems(payload: any): any[] {
    const unwrapped = extractData(payload);
    const items = extractItems(unwrapped);
    if (items.length > 0) return items;

    if (!unwrapped || typeof unwrapped !== "object") return [];

    const singleItemId = (unwrapped as any).cartItemId ?? (unwrapped as any).cart_item_id;
    const hasRelations = Boolean((unwrapped as any).cart) || Boolean((unwrapped as any).product);

    if (singleItemId !== undefined || hasRelations) {
        return [unwrapped];
    }

    return [];
}

function extractOrderItems(payload: any): any[] {
    const unwrapped = extractData(payload);
    const items = extractItems(unwrapped);
    if (items.length > 0) return items;

    if (!unwrapped || typeof unwrapped !== "object") return [];

    const singleItemId = (unwrapped as any).orderItemId ?? (unwrapped as any).order_item_id;
    const hasRelations = Boolean((unwrapped as any).order) || Boolean((unwrapped as any).product);

    if (singleItemId !== undefined || hasRelations) {
        return [unwrapped];
    }

    return [];
}

function extractTotal(payload: any, fallback: number) {
    if (!payload || typeof payload !== "object") return fallback;
    for (const [key, value] of Object.entries(payload)) {
        if (key.toLowerCase().startsWith("count") && typeof value === "number") {
            return value;
        }
    }
    return fallback;
}

function pickProductFromPayload(payload: any, backendId: string) {
    const idToMatch = String(backendId);

    if (Array.isArray(payload)) {
        return payload.find((item) => String(item?.productId ?? item?.id ?? item?.product_id) === idToMatch);
    }

    if (payload && typeof payload === "object") {
        const candidateArrays = [
            payload.products,
            payload.items,
            ...Object.values(payload).filter(Array.isArray),
        ].filter(Array.isArray) as any[][];

        for (const items of candidateArrays) {
            const found = items.find((item) => String(item?.productId ?? item?.id ?? item?.product_id) === idToMatch);
            if (found) return found;
        }
    }

    return null;
}

function normalizeAuthUser(raw: any): AuthUser {
    const normalizedRole = normalizeRole(
        raw?.role ?? raw?.Role ?? raw?.userRole ?? raw?.roleName ?? raw?.accountRole
    );

    const branchName =
        raw?.branchName ??
        raw?.branch?.name ??
        raw?.branch?.branchName ??
        raw?.branch?.branch_name ??
        raw?.staffBranch?.branch?.name ??
        raw?.staffBranch?.branch?.branchName ??
        raw?.staffBranch?.branch?.branch_name ??
        raw?.branch_name;

    const branchId =
        raw?.branchId ??
        raw?.branch?.branchId ??
        raw?.branch?.branch_id ??
        raw?.staffBranch?.branch?.branchId ??
        raw?.staffBranch?.branch?.branch_id ??
        raw?.branch_id;

    return {
        id: String(raw?.id ?? raw?.userId ?? raw?.user_id ?? ""),
        name: String(raw?.fullName ?? raw?.name ?? ""),
        email: String(raw?.email ?? ""),
        role: normalizedRole,
        avatar: raw?.avatar ?? raw?.urlImage ?? raw?.image,
        branchId: branchId ? String(branchId) : undefined,
        branchName: branchName ? String(branchName) : undefined,
    };
}

function mapAuthProfile(raw: any): User {
    const profile = raw?.user ?? raw?.profile ?? raw;
    const branchSource =
        profile?.branch ??
        profile?.staffBranch?.branch ??
        (profile?.branchId || profile?.branch_id ? { branch_id: profile?.branchId ?? profile?.branch_id } : undefined);

    return {
        user_id: toPrefixedId("U", profile?.id ?? profile?.userId ?? profile?.user_id),
        name: String(profile?.fullName ?? profile?.name ?? "Unknown User"),
        phone: String(profile?.phoneNumber ?? profile?.phone ?? ""),
        email: String(profile?.email ?? ""),
        avatar: profile?.avatar ?? profile?.urlImage ?? profile?.image,
        address: String(profile?.address ?? ""),
        birthDay: profile?.birthDay ?? profile?.birth_date,
        gender: normalizeGender(profile?.gender),
        isActive: typeof profile?.isActive === "boolean" ? profile.isActive : true,
        NameBank: profile?.NameBank ?? profile?.nameBank ?? profile?.bankName ?? profile?.bank_name ?? undefined,
        AccountName: profile?.AccountName ?? profile?.accountName ?? profile?.account_name ?? profile?.AccountHolder ?? undefined,
        NumberBank: profile?.NumberBank ?? profile?.numberBank ?? profile?.accountNumber ?? profile?.account_number ?? undefined,
        branch: branchSource ? mapBranch(branchSource) : undefined,
        role: normalizeRole(profile?.role),
        created_at: String(profile?.createdAt ?? profile?.created_at ?? new Date().toISOString()),
    };
}

function normalizeLoginResult(raw: any): LoginResult {
    const payload = extractData(raw);
    const userSource = payload?.user ?? payload?.account ?? payload;
    const normalizedUser = normalizeAuthUser({
        ...(userSource || {}),
        role:
            userSource?.role ??
            userSource?.Role ??
            userSource?.userRole ??
            payload?.role ??
            payload?.Role ??
            payload?.userRole,
    });

    return {
        access_token: String(payload?.access_token ?? payload?.accessToken ?? ""),
        refresh_token: String(payload?.refresh_token ?? payload?.refreshToken ?? ""),
        user: normalizedUser,
    };
}

function normalizeDashboardBranchIds(branchIds: string[]) {
    return branchIds.map((branchId) => toBackendId(branchId)).filter(Boolean).join(",");
}

function buildDashboardQueryParams(
    branchIds: string[],
    startDate: string,
    endDate: string,
    extras?: Record<string, string | number | undefined>
) {
    const params = new URLSearchParams();
    const normalizedBranchIds = normalizeDashboardBranchIds(branchIds);

    if (normalizedBranchIds) {
        params.set("branchIds", normalizedBranchIds);
    }

    params.set("startDate", startDate);
    params.set("endDate", endDate);

    if (extras) {
        for (const [key, value] of Object.entries(extras)) {
            if (value !== undefined && value !== null && `${value}`.trim()) {
                params.set(key, String(value));
            }
        }
    }

    return params;
}

function toPaginated<T>(items: T[], page: number, limit: number, total = items.length): PaginatedResponse<T> {
    return {
        success: true,
        data: items,
        pagination: {
            total,
            page,
            limit,
            pages: Math.max(1, Math.ceil(total / Math.max(1, limit))),
        },
    };
}

function headersToObject(headers?: HeadersInit): Record<string, string> {
    if (!headers) return {};

    if (headers instanceof Headers) {
        const result: Record<string, string> = {};
        headers.forEach((value, key) => {
            result[key] = value;
        });
        return result;
    }

    if (Array.isArray(headers)) {
        return Object.fromEntries(headers.map(([key, value]) => [key, String(value)]));
    }

    const source = headers as Record<string, string | number | boolean>;
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(source)) {
        result[key] = String(value);
    }
    return result;
}

async function axiosRequest(path: string, init?: RequestInit, options?: RequestJsonOptions) {
    void options;

    const headers = {
        ...headersToObject(init?.headers),
    };

    const config: AxiosRequestConfig = {
        url: `/api/backend${path}`,
        method: (init?.method ?? "GET") as AxiosRequestConfig["method"],
        headers,
        data: init?.body,
        withCredentials: true,
        validateStatus: () => true,
    };

    const response = await axios.request(config);
    return response;
}

type RequestJsonOptions = {
    forceBackend?: boolean;
    skipAuth?: boolean;
    retryOnUnauthorized?: boolean;
};

async function requestJson(path: string, init?: RequestInit, options?: RequestJsonOptions) {
    void (options?.forceBackend ?? false);
    void (options?.skipAuth ?? false);
    void (options?.retryOnUnauthorized ?? true);

    const response = await axiosRequest(path, init, options);

    if (response.status < 200 || response.status >= 300) {
        const backendMessage =
            response.data?.message ??
            response.data?.error ??
            response.data?.errors?.[0]?.message ??
            response.statusText;
        throw new Error(`API error: ${response.status} ${backendMessage}`);
    }

    return response.data;
}

// Auth
export async function login(payload: LoginPayload) {
    const raw = await requestJson(`/auth/Login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    }, { forceBackend: true, skipAuth: true, retryOnUnauthorized: false });

    const session = normalizeLoginResult(raw);
    if (!session.access_token || !session.refresh_token) {
        throw new Error("Login response is missing tokens.");
    }

    saveAuthSession(session);
    return session;
}

export async function registerCustomer(payload: RegisterPayload) {
    const formData = new FormData();
    formData.append("fullName", payload.fullName);
    formData.append("email", payload.email);
    formData.append("passWord", payload.passWord);
    formData.append("phoneNumber", payload.phoneNumber);
    if (payload.address) formData.append("address", payload.address);
    if (payload.birthDay) formData.append("birthDay", payload.birthDay);
    if (payload.gender) formData.append("gender", payload.gender);

    return requestJson(`/auth/Register`, {
        method: "POST",
        body: formData,
    }, { forceBackend: true, skipAuth: true, retryOnUnauthorized: false });
}

export async function requestVerifyOtp(email: string) {
    return requestJson(`/auth/request-verify-user-register-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
    }, { forceBackend: true, skipAuth: true, retryOnUnauthorized: false });
}

export async function verifyRegisterOtp(email: string, otp: string) {
    return requestJson(`/auth/verify-user-register-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
    }, { forceBackend: true, skipAuth: true, retryOnUnauthorized: false });
}

export async function requestPasswordReset(email: string) {
    return requestJson(`/auth/request-password-reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
    }, { forceBackend: true, skipAuth: true, retryOnUnauthorized: false });
}

export async function getProfile() {
    const raw = await requestJson(`/auth/Profile`, undefined, { forceBackend: true });
    const profile = mapAuthProfile(extractData(raw));
    return { success: true, data: profile } as ApiResponse<User>;
}

// Dashboard
export async function getDashboardSummary(branchIds: string[], startDate: string, endDate: string) {
    const params = buildDashboardQueryParams(branchIds, startDate, endDate);
    const raw = await requestJson(`/payments/dashboard/summary?${params}`, undefined, { forceBackend: true });
    return extractData(raw) as DashboardSummary;
}

export async function getBranchDashboardSummary(branchId?: string) {
    const url = branchId ? `/branchs/dashboard/summary?branchId=${toBackendId(branchId)}` : `/branchs/dashboard/summary`;
    const raw = await requestJson(url, undefined, { forceBackend: true });
    return extractData(raw) as BranchDashboardSummary;
}

export async function getUserDashboardSummary() {
    const raw = await requestJson(`/user/dashboard-summary`, undefined, { forceBackend: true });
    return extractData(raw) as UserDashboardSummary;
}

export async function getBatchDashboardSummary(branchId?: string) {
    const url = branchId ? `/batch-products/dashboard/summary?branchId=${toBackendId(branchId)}` : `/batch-products/dashboard/summary`;
    const raw = await requestJson(url, undefined, { forceBackend: true });
    return extractData(raw) as BatchDashboardSummary;
}

export async function getOrderDashboardSummary(branchId?: string) {
    const url = branchId ? `/orders/dashboard/summary?branchId=${toBackendId(branchId)}` : `/orders/dashboard/summary`;
    const raw = await requestJson(url, undefined, { forceBackend: true });
    return extractData(raw) as OrderDashboardSummary;

}

export async function getProductDashboardSummary() {
    const raw = await requestJson(`/products/dashboard-summary`, undefined, { forceBackend: true });
    return extractData(raw) as ProductDashboardSummary;
}

export async function getDashboardRevenue(branchIds: string[], startDate: string, endDate: string) {
    const params = buildDashboardQueryParams(branchIds, startDate, endDate);
    const raw = await requestJson(`/payments/dashboard/revenue?${params}`, undefined, { forceBackend: true });
    return extractData(raw) as DashboardRevenuePoint[];
}

export async function getDashboardTopBranches(branchIds: string[], startDate: string, endDate: string, limit = 5) {
    const params = buildDashboardQueryParams(branchIds, startDate, endDate, { limit });
    const raw = await requestJson(`/payments/dashboard/top-branches?${params}`, undefined, { forceBackend: true });
    return extractData(raw) as DashboardTopBranch[];
}

export async function getDashboardBestProducts(branchIds: string[], startDate: string, endDate: string, limit = 20) {
    const params = buildDashboardQueryParams(branchIds, startDate, endDate, { limit });
    const raw = await requestJson(`/payments/dashboard/best-products?${params}`, undefined, { forceBackend: true });
    return extractData(raw) as DashboardBestProduct[];
}

export async function getDashboardSalesStructure(
    branchIds: string[],
    startDate: string,
    endDate: string,
    type: "branch" | "category",
    limit = 20
) {
    const params = buildDashboardQueryParams(branchIds, startDate, endDate, { limit, type });
    const raw = await requestJson(`/payments/dashboard/sales-structure?${params}`, undefined, { forceBackend: true });
    return extractData(raw) as DashboardSalesStructureItem[];
}

export async function resetPassword(email: string, otp: string, newPassword: string) {
    return requestJson(`/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
    }, { forceBackend: true, skipAuth: true, retryOnUnauthorized: false });
}

// Products
export async function getProducts(
    page = 1,
    limit = 10,
    category?: string,
    search?: string,
    status?: "active" | "inactive",
    minPrice?: number,
    maxPrice?: number,
    starAvg?: number
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (category) params.append("category", category);
        if (search) params.append("search", search);
        if (status) params.append("status", status);
        if (minPrice !== undefined) params.append("minPrice", String(minPrice));
        if (maxPrice !== undefined) params.append("maxPrice", String(maxPrice));
        if (starAvg !== undefined) params.append("starAvg", String(starAvg));

        const raw = await requestJson(`/products?${params}`);
        return raw as PaginatedResponse<Product>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.append("name", search);
    if (status) params.append("status", status);
    if (category) params.append("categoryId", toBackendId(category));
    if (minPrice !== undefined) params.append("minPrice", String(minPrice));
    if (maxPrice !== undefined) params.append("maxPrice", String(maxPrice));
    if (starAvg !== undefined) params.append("starAvg", String(starAvg));

    const raw = await requestJson(`/products/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapProduct);
    const total = extractTotal(payload, items.length);

    return toPaginated(items, page, limit, total);
}

export async function getProduct(id: string) {
    if (!USE_BACKEND_API) {
        const raw = await requestJson(`/products/${id}`);
        return raw as ApiResponse<ProductDetail>;
    }

    const backendId = toBackendId(id);
    const candidatePaths = [
        `/products/${backendId}`,
        `/products/ProductId/${backendId}`,
        `/products?id=${backendId}`,
    ];

    let lastError: unknown = null;
    for (const path of candidatePaths) {
        try {
            const raw = await requestJson(path, undefined, { forceBackend: true });
            const payload = extractData(raw);

            const exactProduct = pickProductFromPayload(payload, backendId);
            if (exactProduct) {
                const imagesRaw = await requestJson(`/images/ProductId/${backendId}`, undefined, { forceBackend: true }).catch(() => null);
                return { success: true, data: mapProductDetail(exactProduct, extractData(imagesRaw)) } as ApiResponse<ProductDetail>;
            }
            if (payload && !Array.isArray(payload) && typeof payload === "object") {
                const imagesRaw = await requestJson(`/images/ProductId/${backendId}`, undefined, { forceBackend: true }).catch(() => null);
                return { success: true, data: mapProductDetail(payload, extractData(imagesRaw)) } as ApiResponse<ProductDetail>;
            }
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError instanceof Error ? lastError : new Error("Failed to fetch product detail.");
}

// Chat AI for product suggestions
export async function chatProductAi(textChat: string, history: Array<{ role: string; content: string }> = []) {
    const body = { textChat, history };
    const raw = await requestJson(`/products/chatProductAi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }, { forceBackend: true });

    // extractData will return raw.data portion
    const payload = extractData(raw);
    return payload;
}

export async function getAiForecastProductDemand(productId: string, branchId: string, daysAhead: number) {
    const body = {
        product_id: Number(toBackendId(productId)),
        branch_id: Number(toBackendId(branchId)),
        days_ahead: daysAhead,
        model_type: "xgboost",
    };

    const raw = await requestJson(`/inventorys/ai/forecast/product-demand`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }, { forceBackend: true });

    return extractData(raw);
}

export async function getAiForecastTopSelling(branchId: string, days = 7, limit = 5) {
    const params = new URLSearchParams({
        branch_id: String(Number(toBackendId(branchId))),
        days: String(days),
        limit: String(limit),
    });

    const raw = await requestJson(`/inventorys/ai/forecast/top-selling?${params}`, undefined, { forceBackend: true });
    return extractData(raw);
}

export async function getAiForecastSlowMoving(minDaysInventory = 120) {
    const params = new URLSearchParams({
        min_days_inventory: String(minDaysInventory),
    });

    const raw = await requestJson(`/inventorys/ai/forecast/slow-moving?${params}`, undefined, { forceBackend: true });
    return extractData(raw);
}

export async function chatAIAInventory(productId: string, branchId: string, daysAhead: number) {
    const body = {
        product_id: Number(toBackendId(productId)),
        branch_id: Number(toBackendId(branchId)),
        days_ahead: daysAhead,
    };

    const raw = await requestJson(`/inventorys/ai/chatAIAInventory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }, { forceBackend: true });

    return extractData(raw);
}

export async function createProduct(payload: {
    name: string;
    category_id: string;
    baseUnit: string;
    description: string;
    url_image?: string;
    price: number;
    status?: "active" | "inactive";
    title?: string;
    blogProduct?: string;
}) {
    if (!USE_BACKEND_API) {
        const raw = await requestJson(`/products`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        return raw as ApiResponse<Product>;
    }

    const normalizedStatus = payload.status === "inactive" ? "n" : "y";
    const normalizedUrlImage = payload.url_image?.trim();

    const raw = await requestJson(`/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: payload.name,
            categoryId: Number(toBackendId(payload.category_id)),
            baseUnit: payload.baseUnit,
            description: payload.description,
            ...(normalizedUrlImage ? { urlImage: normalizedUrlImage } : {}),
            title: payload.title ?? payload.name,
            blogProduct: payload.blogProduct ?? payload.description,
            price: payload.price,
            status: normalizedStatus,
        }),
    }, { forceBackend: true });

    return { success: true, data: mapProduct(extractData(raw)), message: "Product created successfully" } as ApiResponse<Product>;
}

export async function createProductImage(payload: {
    product_id: string;
    file: File;
    description?: string;
}) {
    const normalizeImageName = (fileName: string) => {
        const dotIndex = fileName.lastIndexOf(".");
        const rawName = dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
        const extension = dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : "jpg";

        const compact = rawName
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-zA-Z0-9]/g, "")
            .toLowerCase();

        return `${compact || "productimage"}.${extension}`;
    };

    const uploadFile = payload.file.name === normalizeImageName(payload.file.name)
        ? payload.file
        : new File([payload.file], normalizeImageName(payload.file.name), { type: payload.file.type });

    const formData = new FormData();
    formData.append("product_id", toBackendId(payload.product_id));
    formData.append("file", uploadFile);
    if (payload.description) formData.append("description", payload.description);

    const raw = await requestJson(`/images/createImage`, {
        method: "POST",
        body: formData,
    }, { forceBackend: true });

    const data = extractData(raw);
    return {
        success: true,
        data: {
            id: Number(data?.id ?? data?.imageId ?? 0),
            product_id: toPrefixedId("PROD", data?.product_id ?? payload.product_id),
            description: String(data?.description ?? payload.description ?? ""),
            imageUrl: String(data?.imageUrl ?? data?.imageURL ?? data?.urlImage ?? data?.url_image ?? ""),
        },
        message: "Image uploaded successfully",
    } as ApiResponse<{ id: number; product_id: string; description: string; imageUrl: string }>;
}

export async function createProductImages(payload: {
    product_id: string;
    files: File[];
    description?: string;
}) {
    const normalizeImageName = (fileName: string) => {
        const dotIndex = fileName.lastIndexOf(".");
        const rawName = dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
        const extension = dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : "jpg";

        const compact = rawName
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-zA-Z0-9]/g, "")
            .toLowerCase();

        return `${compact || "productimage"}.${extension}`;
    };

    const uploadFiles = payload.files.map((file) => (
        file.name === normalizeImageName(file.name)
            ? file
            : new File([file], normalizeImageName(file.name), { type: file.type })
    ));

    const formData = new FormData();
    formData.append("product_id", toBackendId(payload.product_id));
    if (payload.description) formData.append("description", payload.description);
    uploadFiles.forEach((file) => formData.append("files", file));

    const raw = await requestJson(`/images/createMutipleImage`, {
        method: "POST",
        body: formData,
    }, { forceBackend: true });

    const data = extractData(raw);
    const items = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];

    return {
        success: true,
        data: items.map((item: any, index: number) => ({
            id: Number(item?.id ?? item?.imageId ?? index + 1),
            product_id: toPrefixedId("PROD", item?.product_id ?? payload.product_id),
            description: String(item?.description ?? payload.description ?? ""),
            imageUrl: String(item?.imageUrl ?? item?.imageURL ?? item?.urlImage ?? item?.url_image ?? ""),
        })),
        message: "Images uploaded successfully",
    } as ApiResponse<Array<{ id: number; product_id: string; description: string; imageUrl: string }>>;
}

export async function getProductImages(productId: string) {
    const raw = await requestJson(`/images/ProductId/${toBackendId(productId)}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload);

    return {
        success: true,
        data: items.map((image: any, index: number) => ({
            image_product_id: toPrefixedId("IMG", image?.image_product_id ?? image?.imageId ?? image?.id ?? `${productId}-${index + 1}`),
            product_id: toPrefixedId("PROD", image?.product_id ?? image?.productId ?? productId),
            url_image: String(image?.url_image ?? image?.imageUrl ?? image?.imageURL ?? image?.urlImage ?? ""),
            description: image?.description,
            isMain: Boolean(image?.isMain ?? index === 0),
            sortOrder: Number(image?.sortOrder ?? index + 1),
            uploadDate: String(image?.uploadDate ?? image?.createdAt ?? new Date().toISOString()),
        })),
    } as ApiResponse<ProductImage[]>;
}

export async function updateProductImage(
    imageId: string,
    payload: {
        product_id?: string;
        description?: string;
        file?: File;
    }
) {
    if (payload.file) {
        const formData = new FormData();
        if (payload.product_id) {
            formData.append("product_id", toBackendId(payload.product_id));
        }
        formData.append("file", payload.file);
        if (payload.description) formData.append("description", payload.description);

        const raw = await requestJson(`/images/${toBackendId(imageId)}`, {
            method: "PATCH",
            body: formData,
        }, { forceBackend: true });

        return { success: true, data: extractData(raw), message: "Image updated successfully" } as ApiResponse<any>;
    }

    const raw = await requestJson(`/images/${toBackendId(imageId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: payload.description ?? "" }),
    }, { forceBackend: true });

    return { success: true, data: extractData(raw), message: "Image updated successfully" } as ApiResponse<any>;
}

export async function updateProduct(
    id: string,
    payload: Partial<{
        name: string;
        category_id: string;
        unit_id: string;
        description: string;
        url_image: string;
        title: string;
        blogProduct: string;
        price: number;
        status: "active" | "inactive" | "y" | "n";
    }>
) {
    if (!USE_BACKEND_API) {
        const raw = await requestJson(`/products/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        return raw as ApiResponse<Product>;
    }

    const normalizedStatus =
        payload.status === "inactive" || payload.status === "n"
            ? "n"
            : payload.status === "active" || payload.status === "y"
                ? "y"
                : undefined;

    const raw = await requestJson(`/products/update/${toBackendId(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            ...(payload.name ? { name: payload.name } : {}),
            ...(payload.category_id ? { categoryId: Number(toBackendId(payload.category_id)) } : {}),
            ...(payload.unit_id ? { unitId: Number(toBackendId(payload.unit_id)) } : {}),
            ...(payload.description ? { description: payload.description } : {}),
            ...(payload.url_image ? { urlImage: payload.url_image } : {}),
            ...(payload.title ? { title: payload.title } : payload.name ? { title: payload.name } : {}),
            ...(payload.blogProduct ? { blogProduct: payload.blogProduct } : payload.description ? { blogProduct: payload.description } : {}),
            ...(payload.price !== undefined ? { price: payload.price } : {}),
            ...(normalizedStatus ? { status: normalizedStatus } : {}),
        }),
    }, { forceBackend: true });

    return { success: true, data: mapProduct(extractData(raw)), message: "Product updated successfully" } as ApiResponse<Product>;
}

export async function deleteProduct(id: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/products/${id}`, {
            method: "DELETE",
        }) as Promise<ApiResponse<{ message: string }>>;
    }

    const raw = await requestJson(`/products/${toBackendId(id)}`, {
        method: "DELETE",
    }, { forceBackend: true });

    const payload = extractData(raw);
    const message =
        (payload && typeof payload === "object" && "message" in payload
            ? String((payload as { message?: unknown }).message ?? "")
            : "") || "Product deleted successfully";

    return {
        success: true,
        data: { message },
        message: "SUCCESS",
    } as ApiResponse<{ message: string }>;
}

// Categories
export async function getCategories(parentId?: string) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams();
        if (parentId !== undefined) params.append("parent_id", parentId);
        return requestJson(`/categories?${params}`) as Promise<PaginatedResponse<Category>>;
    }

    const raw = await requestJson(`/Categorys`, undefined, { forceBackend: true });
    const items = extractItems(extractData(raw)).map(mapCategory);
    const filtered = parentId !== undefined ? items.filter((item) => String(item.parent_id ?? "") === String(parentId)) : items;
    return toPaginated(filtered, 1, Math.max(1, filtered.length), filtered.length);
}

export async function createCategory(payload: { name: string; parent_id?: string | null }) {
    if (!USE_BACKEND_API) {
        return requestJson(`/categories`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Category>>;
    }

    const raw = await requestJson(`/Categorys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: payload.name,
            ...(payload.parent_id ? { parentId: Number(toBackendId(payload.parent_id)) } : {}),
        }),
    }, { forceBackend: true });

    return { success: true, data: mapCategory(extractData(raw)), message: "Category created successfully" } as ApiResponse<Category>;
}

// Units
export async function getUnits() {
    if (!USE_BACKEND_API) {
        return requestJson(`/units`) as Promise<PaginatedResponse<Unit>>;
    }

    const raw = await requestJson(`/units`, undefined, { forceBackend: true });
    const items = extractItems(extractData(raw)).map(mapUnit);
    return toPaginated(items, 1, Math.max(1, items.length), items.length);
}

export async function createUnit(payload: {
    nameConvertUnit: string;
    priceUnit: number;
    convertValueBaseUnit: number;
    productId: string | number;
}) {
    if (!USE_BACKEND_API) {
        return requestJson(`/units`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Unit>>;
    }

    const raw = await requestJson(`/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            nameConvertUnit: payload.nameConvertUnit,
            priceUnit: payload.priceUnit,
            convertValueBaseUnit: payload.convertValueBaseUnit,
            productId: Number(toBackendId(String(payload.productId).trim())),
        }),
    }, { forceBackend: true });

    return { success: true, data: mapUnit(extractData(raw)), message: "Unit created successfully" } as ApiResponse<Unit>;
}

export async function updateUnit(id: string, payload: {
    nameConvertUnit?: string;
    priceUnit?: number;
    convertValueBaseUnit?: number;
}) {
    if (!USE_BACKEND_API) {
        return requestJson(`/units/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Unit>>;
    }

    const raw = await requestJson(`/units/update/${toBackendId(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            ...(payload.nameConvertUnit !== undefined ? { nameConvertUnit: payload.nameConvertUnit } : {}),
            ...(payload.priceUnit !== undefined ? { priceUnit: payload.priceUnit } : {}),
            ...(payload.convertValueBaseUnit !== undefined ? { convertValueBaseUnit: payload.convertValueBaseUnit } : {}),
        }),
    }, { forceBackend: true });

    return { success: true, data: mapUnit(extractData(raw)), message: "Unit updated successfully" } as ApiResponse<Unit>;
}

export async function deleteUnit(id: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/units/${id}`, {
            method: "DELETE",
        }) as Promise<ApiResponse<null>>;
    }

    await requestJson(`/units/${toBackendId(id)}`, {
        method: "DELETE",
    }, { forceBackend: true });

    return { success: true, data: null, message: "Unit deleted successfully" } as ApiResponse<null>;
}

// Branches
export async function getBranches(page = 1, limit = 10, search?: string, status?: "active" | "inactive") {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (search) params.append("search", search);
        if (status) params.append("status", status);
        return requestJson(`/branches?${params}`) as Promise<PaginatedResponse<Branch>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.append("name", search);
    if (status) params.append("status", status);

    const raw = await requestJson(`/branchs/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapBranch);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function getInventories(page = 1, limit = 10, productId?: string, branchId?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (productId) params.append("productId", toBackendId(productId));
    if (branchId) params.append("branchId", toBackendId(branchId));

    const raw = await requestJson(`/inventorys/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapInventory);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

function mapInventory(raw: any): Inventory {
    return {
        inventory_id: toPrefixedId("INV", raw?.inventory_id ?? raw?.inventoryId ?? raw?.id),
        product_id: toPrefixedId("PR", raw?.product_id ?? raw?.productId ?? raw?.product?.product_id ?? raw?.product?.productId ?? raw?.product?.id),
        branch_id: toPrefixedId("BR", raw?.branch_id ?? raw?.branchId ?? raw?.branch?.branch_id ?? raw?.branch?.branchId ?? raw?.branch?.id),
        quantity: Number(raw?.quantity ?? raw?.amount ?? 0),
        isActive: String(raw?.isActive ?? raw?.is_active ?? "y") === "n" ? "n" : "y",
        createAt: raw?.createAt ?? raw?.createdAt ?? raw?.create_at ?? undefined,
        updatedAt: raw?.updatedAt ?? raw?.updated_at ?? null,
        branch: raw?.branch ? mapBranch(raw.branch) : undefined,
        product: raw?.product ? mapProduct(raw.product) : undefined,
    };
}

export async function updateInventoryActive(inventoryId: string, isActive: "y" | "n") {
    const backendId = toBackendId(inventoryId);
    const raw = await requestJson(`/inventorys/update/${backendId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
    }, { forceBackend: true });

    return { success: true, data: mapInventory(extractData(raw)) } as ApiResponse<Inventory>;
}

export async function getBranch(id: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/branches?id=${id}`) as Promise<ApiResponse<Branch>>;
    }

    const raw = await requestJson(`/branchs/${toBackendId(id)}`, undefined, { forceBackend: true });
    return { success: true, data: mapBranch(extractData(raw)) } as ApiResponse<Branch>;
}

export async function getStaffBranches(
    page = 1,
    limit = 10,
    filters?: Partial<{
        fullName: string;
        userName: string;
        email: string;
        branchName: string;
        branchId: string;
        role: "staff" | "manager";
        isActive: "y" | "n";
    }>
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (filters?.fullName) params.append("fullName", filters.fullName);
        if (filters?.userName) params.append("userName", filters.userName);
        if (filters?.email) params.append("email", filters.email);
        if (filters?.branchName) params.append("branchName", filters.branchName);
        if (filters?.branchId) params.append("branchId", filters.branchId);
        if (filters?.role) params.append("role", filters.role);
        if (filters?.isActive) params.append("isActive", filters.isActive);
        return requestJson(`/staff-branchs?${params}`) as Promise<PaginatedResponse<StaffBranch>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters?.fullName) params.append("fullName", filters.fullName);
    if (filters?.userName) params.append("userName", filters.userName);
    if (filters?.email) params.append("email", filters.email);
    if (filters?.branchName) params.append("branchName", filters.branchName);
    if (filters?.branchId) params.append("branchId", filters.branchId);
    if (filters?.role) params.append("role", filters.role);
    if (filters?.isActive) params.append("isActive", filters.isActive);

    const raw = await requestJson(`/staff-branchs/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapStaffBranch);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function getStaffBranch(id: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/staff-branchs/${id}`) as Promise<ApiResponse<StaffBranch>>;
    }

    const raw = await requestJson(`/staff-branchs/${toBackendId(id)}`, undefined, { forceBackend: true });
    return { success: true, data: mapStaffBranch(extractData(raw)) } as ApiResponse<StaffBranch>;
}

export async function resetStaffPassword(payload: { email: string; newPassword: string }) {
    const raw = await requestJson(
        `/user/resetPasswordStaff`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: payload.email,
                newPassword: payload.newPassword,
            }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: extractData(raw),
        message: raw?.message ?? "Password reset successfully",
    } as ApiResponse<any>;
}

export async function updateUserStaffBranch(payload: {
    staffBranchId: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    birthDay?: string;
    gender?: string;
    role?: "staff" | "manager";
    userName: string;
    branchId: string;
    isActive?: boolean | "y" | "n";
    file?: File;
}) {
    const formData = new FormData();
    formData.append("staffBranchId", String(toBackendId(payload.staffBranchId)));
    formData.append("fullName", payload.fullName);
    formData.append("email", payload.email);
    formData.append("phoneNumber", payload.phoneNumber);
    if (payload.birthDay) formData.append("birthDay", payload.birthDay);
    if (payload.gender) formData.append("gender", payload.gender.toLowerCase());
    if (payload.role) formData.append("role", payload.role);
    formData.append("userName", payload.userName);
    formData.append("branchId", String(toBackendId(payload.branchId)));
    if (payload.isActive !== undefined) {
        formData.append("isActive", payload.isActive === true || payload.isActive === "y" ? "y" : "n");
    }
    if (payload.file) formData.append("file", payload.file);

    const raw = await requestJson(
        `/staff-branchs/updateUserStaffBranch`,
        {
            method: "POST",
            body: formData,
        },
        { forceBackend: true }
    );

    return { success: true, data: mapStaffBranch(extractData(raw)), message: raw?.message ?? "Staff profile updated successfully" } as ApiResponse<StaffBranch>;
}

export async function createBranch(payload: {
    name: string;
    phone: string;
    email?: string;
    city: string;
    ward: string;
    district: string;
    street: string;
    openTime?: string;
    closeTime?: string;
    urlImage?: string;
    file?: File;
    isActive?: boolean | "y" | "n";
}) {
    if (!USE_BACKEND_API) {
        return requestJson(`/branches`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Branch>>;
    }

    const formData = new FormData();
    formData.append("name", payload.name);
    formData.append("phone", payload.phone);
    if (payload.email) formData.append("email", payload.email);
    formData.append("city", payload.city);
    formData.append("ward", payload.ward);
    formData.append("district", payload.district);
    formData.append("street", payload.street);
    formData.append("openTime", payload.openTime ?? "08:00");
    formData.append("closeTime", payload.closeTime ?? "21:00");
    if (payload.urlImage) formData.append("urlImage", payload.urlImage);
    if (payload.file) formData.append("file", payload.file);

    const isActiveValue = payload.isActive === "y" || payload.isActive === true ? "y" : "n";
    formData.append("isActive", isActiveValue);

    const raw = await requestJson(`/branchs`, {
        method: "POST",
        body: formData,
    }, { forceBackend: true });

    return { success: true, data: mapBranch(extractData(raw)), message: "Branch created successfully" } as ApiResponse<Branch>;
}

export async function updateStaffBranch(
    id: string,
    payload: Partial<{
        userName: string;
        password: string;
        role: "staff" | "manager";
        isActive: boolean | "y" | "n";
        branchId: string;
        userId: string;
    }>
) {
    const body: Record<string, string> = {};
    if (payload.userName !== undefined) body.userName = payload.userName;
    if (payload.password !== undefined) body.passWord = payload.password;
    if (payload.role !== undefined) body.role = payload.role;
    if (payload.isActive !== undefined) body.isActive = payload.isActive === true || payload.isActive === "y" ? "y" : "n";
    if (payload.branchId !== undefined) body.branchId = String(toBackendId(payload.branchId));
    if (payload.userId !== undefined) body.userId = String(toBackendId(payload.userId));

    const raw = await requestJson(`/staff-branchs/update/${toBackendId(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }, { forceBackend: true });

    return { success: true, data: mapStaffBranch(extractData(raw)), message: "Staff branch updated successfully" } as ApiResponse<StaffBranch>;
}

export async function updateBranch(
    id: string,
    payload: Partial<{
        name: string;
        phone: string;
        email: string;
        city: string;
        ward: string;
        district: string;
        street: string;
        openTime: string;
        closeTime: string;
        urlImage: string;
        file: File;
        isActive: boolean | "y" | "n";
    }>
) {
    if (!USE_BACKEND_API) {
        return requestJson(`/branches/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Branch>>;
    }

    const formData = new FormData();
    if (payload.name) formData.append("name", payload.name);
    if (payload.phone) formData.append("phone", payload.phone);
    if (payload.email) formData.append("email", payload.email);
    if (payload.city) formData.append("city", payload.city);
    if (payload.ward) formData.append("ward", payload.ward);
    if (payload.district) formData.append("district", payload.district);
    if (payload.street) formData.append("street", payload.street);
    if (payload.openTime) formData.append("openTime", payload.openTime);
    if (payload.closeTime) formData.append("closeTime", payload.closeTime);
    if (payload.urlImage) formData.append("urlImage", payload.urlImage);
    if (payload.file) formData.append("file", payload.file);
    if (payload.isActive !== undefined) {
        formData.append("isActive", payload.isActive === "y" || payload.isActive === true ? "y" : "n");
    }

    const raw = await requestJson(`/branchs/update/${toBackendId(id)}`, {
        method: "PATCH",
        body: formData,
    }, { forceBackend: true });

    return { success: true, data: mapBranch(extractData(raw)), message: "Branch updated successfully" } as ApiResponse<Branch>;
}

export async function deleteBatch(id: string) {
    const raw = await requestJson(
        `/batch-products/${toBackendId(id)}`,
        {
            method: "DELETE",
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: extractData(raw),
        message: raw?.message ?? "Batch product deleted successfully",
    } as ApiResponse<{ message?: string }>;
}

// Suppliers
export async function getSuppliers(page = 1, limit = 10) {
    if (!USE_BACKEND_API) {
        return requestJson(`/suppliers?page=${page}&limit=${limit}`) as Promise<PaginatedResponse<Supplier>>;
    }

    const raw = await requestJson(`/suppliers/FilterPagination?page=${page}&limit=${limit}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapSupplier);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function createSupplier(payload: { name: string; phone: string; email: string; address: string }) {
    if (!USE_BACKEND_API) {
        return requestJson(`/suppliers`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Supplier>>;
    }

    const raw = await requestJson(
        `/suppliers`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapSupplier(extractData(raw)),
        message: raw?.message ?? "Supplier created successfully",
    } as ApiResponse<Supplier>;
}

async function getOrCreateCartId(userId: string) {
    const userBackendId = Number(toBackendId(userId));

    const pickCartNumericId = (source: any): number | null => {
        const candidates = [
            source,
            source?.cart,
            source?.user,
            source?.data,
            source?.data?.cart,
            source?.data?.user,
            Array.isArray(source) ? source[0] : null,
            Array.isArray(source?.data) ? source.data[0] : null,
            Array.isArray(source?.carts) ? source.carts[0] : null,
            Array.isArray(source?.data?.carts) ? source.data.carts[0] : null,
        ];

        for (const candidate of candidates) {
            if (!candidate || typeof candidate !== "object") continue;
            const value =
                candidate.cartId ??
                candidate.cart_id ??
                candidate.id ??
                candidate.cartID ??
                candidate?.cart?.cartId ??
                candidate?.data?.cartId;
            const numericId = Number(value);
            if (Number.isFinite(numericId)) return numericId;
        }

        return null;
    };

    const filterRaw = await requestJson(`/carts/FilterPagination?page=1&limit=1&userId=${userBackendId}`);
    const carts = extractItems(extractData(filterRaw));
    const existing = carts[0];

    if (existing) {
        const existingId = pickCartNumericId(existing);
        if (existingId !== null) return existingId;
    }

    const createdRaw = await requestJson(`/carts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: userBackendId }),
    });

    const created = extractData(createdRaw);
    const createdId = pickCartNumericId(created);
    if (createdId !== null) {
        return createdId;
    }

    // Fallback: some backends return only success flags; refetch to obtain the created cart id.
    const refetchRaw = await requestJson(`/carts/FilterPagination?page=1&limit=1&userId=${userBackendId}`);
    const refetched = extractItems(extractData(refetchRaw))[0];
    const refetchedId = pickCartNumericId(refetched);
    if (refetchedId !== null) {
        return refetchedId;
    }

    // Last-resort fallback for backends that bind cartId=userId but return non-standard payload.
    if (Number.isFinite(userBackendId) && userBackendId > 0) {
        return userBackendId;
    }

    throw new Error("Cannot create cart for user.");
}

// Cart
export async function getCart(userId: string) {
    const cartId = await getOrCreateCartId(userId);

    const cartQueryVariants = [
        `/cart-items/FilterPagination?page=1&limit=200&cartId=${cartId}`,
        `/cart-items/FilterPagination?page=1&limit=200&cart_id=${cartId}`,
        `/cart-items/FilterPagination?page=1&limit=200&idCart=${cartId}`,
    ];

    let cartItems: any[] = [];

    for (const path of cartQueryVariants) {
        try {
            const raw = await requestJson(path);
            const normalized = extractCartItems(raw);
            if (normalized.length > 0) {
                cartItems = normalized;
                break;
            }
        } catch {
            // Try the next query variant.
        }
    }

    if (cartItems.length === 0) {
        try {
            const raw = await requestJson(`/cart-items/FilterPagination?page=1&limit=200`);
            const allItems = extractCartItems(raw);
            const numericCartId = Number(cartId);

            cartItems = allItems.filter((item: any) => {
                const candidate =
                    item?.cartId ??
                    item?.cart_id ??
                    item?.cart?.cartId ??
                    item?.cart?.cart_id ??
                    item?.cart?.id;
                return Number(candidate) === numericCartId;
            });
        } catch {
            cartItems = [];
        }
    }

    const mappedItems = cartItems.map((item: any) => {
        const product = item?.product ? mapProduct(item.product) : mapProduct({ product_id: item?.productId ?? item?.product_id });

        const unitIdRaw = item?.unit_id ?? item?.unitId ?? item?.unit?.unitId ?? item?.unit?.unit_id ?? null;
        const unitPriceRaw = item?.unit_price ?? item?.priceUnit ?? item?.unit?.priceUnit ?? item?.unit?.price ?? null;
        const unitNameRaw = item?.unit_name ?? item?.nameConvertUnit ?? item?.unit?.nameConvertUnit ?? item?.unit?.name ?? null;
        const unitConvertRaw = item?.convertValueBaseUnit ?? item?.unit?.convertValueBaseUnit ?? item?.unit?.convertValue ?? null;

        return {
            cart_item_id: toPrefixedId("CI", item?.cart_item_id ?? item?.cartItemId ?? item?.id),
            cart_id: toPrefixedId("C", item?.cart_id ?? item?.cartId ?? cartId),
            product_id: toPrefixedId("PROD", item?.product_id ?? item?.productId ?? product.product_id),
            quantity: Number(item?.quantity ?? 0),
            unit_id: unitIdRaw ? toPrefixedId("UNIT", unitIdRaw) : undefined,
            unit_name: unitNameRaw ? String(unitNameRaw) : undefined,
            unit_price: unitPriceRaw !== null && unitPriceRaw !== undefined ? Number(unitPriceRaw) : undefined,
            unit_convertValueBaseUnit: unitConvertRaw !== null && unitConvertRaw !== undefined ? Number(unitConvertRaw) : undefined,
            product,
        } as any;
    });

    const total = mappedItems.reduce((sum, item) => {
        const price = item.unit_price !== undefined && item.unit_price !== null ? Number(item.unit_price) : Number(item.product.price ?? 0);
        return sum + item.quantity * price;
    }, 0);

    return {
        success: true,
        data: {
            cart_id: toPrefixedId("C", cartId),
            user_id: toPrefixedId("U", userId),
            create_at: new Date().toISOString(),
            items: mappedItems,
            total,
        },
    } as ApiResponse<CartWithItems>;
}

export async function addToCart(userId: string, productId: string, quantity: number, unitId?: string) {
    const cartId = await getOrCreateCartId(userId);
    const backendProductId = toBackendId(productId);

    let resolvedUnitId: number | null = null;

    if (unitId) {
        const numeric = Number(toBackendId(unitId));
        if (Number.isInteger(numeric) && numeric > 0) {
            resolvedUnitId = numeric;
            CART_UNIT_ID_CACHE.set(backendProductId, numeric);
        }
    }

    if (resolvedUnitId === null) {
        const cachedUnitId = CART_UNIT_ID_CACHE.get(backendProductId);
        if (cachedUnitId && Number.isInteger(cachedUnitId) && cachedUnitId > 0) {
            resolvedUnitId = cachedUnitId;
        }
    }

    if (resolvedUnitId === null) {
        try {
            const productDetailRes = await getProduct(productId);
            const productDetail = productDetailRes.data;
            const baseUnitName = String(productDetail.baseUnit ?? "").trim().toLowerCase();
            const units = Array.isArray(productDetail.units) ? productDetail.units : [];

            const byBaseUnitName = baseUnitName
                ? units.find((unit) => String(unit.nameConvertUnit ?? "").trim().toLowerCase() === baseUnitName)
                : undefined;
            const byBaseRatio = units.find((unit) => Number(unit.convertValueBaseUnit) === 1);
            const fallbackUnit = units[0];
            const selectedUnit = byBaseUnitName ?? byBaseRatio ?? fallbackUnit;

            if (selectedUnit?.unit_id) {
                const numeric = Number(toBackendId(selectedUnit.unit_id));
                if (Number.isInteger(numeric) && numeric > 0) {
                    resolvedUnitId = numeric;
                    CART_UNIT_ID_CACHE.set(backendProductId, numeric);
                }
            }
        } catch {
            resolvedUnitId = null;
        }
    }

    if (resolvedUnitId === null) {
        throw new Error("API error: 400 Unit id must be an integer number,Unit id should not be empty");
    }

    const payload: any = {
        cartId,
        productId: Number(backendProductId),
        quantity,
        unitId: resolvedUnitId,
    };

    await requestJson(`/cart-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    return {
        success: true,
        data: { message: "Added to cart" },
    } as ApiResponse<any>;
}

export async function updateCartItemQuantity(userId: string, cartItemId: string, quantity: number) {
    await requestJson(`/cart-items/update/${toBackendId(cartItemId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
    });

    return getCart(userId);
}

export async function deleteCartItem(userId: string, cartItemId: string) {
    await requestJson(`/cart-items/${toBackendId(cartItemId)}`, {
        method: "DELETE",
    });

    return getCart(userId);
}

// Orders
export async function getOrders(
    page = 1,
    limit = 10,
    userId?: string,
    status?: string,
    branchId?: string,
    search?: string
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (userId) params.append("user_id", userId);
        if (status) params.append("status", status);
        if (branchId) params.append("branch_id", branchId);
        if (search) params.append("search", search);
        return requestJson(`/orders?${params}`) as Promise<PaginatedResponse<OrderDetail>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (userId) params.append("userId", toBackendId(userId));
    if (status) params.append("status", status);
    if (branchId) params.append("branchId", toBackendId(branchId));
    if (search) params.append("name", search);

    const raw = await requestJson(`/orders/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapOrderDetail);
    const total = extractTotal(payload, items.length);

    return toPaginated(items, page, limit, total);
}

export async function getOrderById(orderId: string) {
    const backendOrderId = toBackendId(orderId);
    const raw = await requestJson(`/orders/${backendOrderId}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const order = mapOrderDetail(payload);

    if (order.items.length === 0) {
        try {
            const rawOrderItems = await requestJson(`/order-items/FilterPagination?page=1&limit=200&orderId=${backendOrderId}`, undefined, { forceBackend: true });
            const orderItemsPayload = extractOrderItems(rawOrderItems);
            order.items = orderItemsPayload.map((item: any) => {
                const mapped = mapOrderItem(item);
                return {
                    ...mapped,
                    product: item?.product ? mapProduct(item.product) : mapProduct({ product_id: item?.productId ?? item?.product_id ?? mapped.product_id }),
                };
            });
        } catch {
            // Keep the order header even if the item fetch fails.
        }
    }

    return {
        success: true,
        data: order,
    } as ApiResponse<OrderDetail>;
}

// Stock transfers
export async function getStockTransfers(
    page = 1,
    limit = 10,
    filters?: Partial<{
        stockTransferId: string;
        fromBranchId: string;
        toBranchId: string;
        createById: string;
        status: StockTransfer["status"];
    }>
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (filters?.fromBranchId) params.append("fromBranchId", filters.fromBranchId);
        if (filters?.toBranchId) params.append("toBranchId", filters.toBranchId);
        if (filters?.createById) params.append("createById", filters.createById);
        if (filters?.status) params.append("status", filters.status);
        return requestJson(`/stock-transfers?${params}`) as Promise<PaginatedResponse<StockTransfer>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters?.stockTransferId) params.append("stockTransferId", toBackendId(filters.stockTransferId));
    if (filters?.fromBranchId) params.append("fromBranchId", toBackendId(filters.fromBranchId));
    if (filters?.toBranchId) params.append("toBranchId", toBackendId(filters.toBranchId));
    if (filters?.createById) params.append("createById", toBackendId(filters.createById));
    if (filters?.status) params.append("status", filters.status);

    const raw = await requestJson(`/stock-transfers/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapStockTransfer);
    const total = extractTotal(payload, items.length);

    return toPaginated(items, page, limit, total);
}

export async function getStockTransferById(id: string) {
    const raw = await requestJson(`/stock-transfers/${toBackendId(id)}`, undefined, { forceBackend: true });
    return { success: true, data: mapStockTransfer(extractData(raw)) } as ApiResponse<StockTransfer>;
}

export async function getStockTransferDetailById(id: string) {
    const raw = await requestJson(`/stock-transfers/${toBackendId(id)}`, undefined, { forceBackend: true });
    return { success: true, data: mapStockTransferDetail(extractData(raw)) } as ApiResponse<StockTransferDetail>;
}

export async function getStockTransferItems(
    page = 1,
    limit = 10,
    filters?: Partial<{
        stockTransferId: string;
        batchId: string;
    }>
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (filters?.stockTransferId) params.append("stockTransferId", filters.stockTransferId);
        if (filters?.batchId) params.append("batchId", filters.batchId);
        return requestJson(`/stock-transfer-items?${params}`) as Promise<PaginatedResponse<StockTransferItem>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters?.stockTransferId) params.append("stockTransferId", toBackendId(filters.stockTransferId));
    if (filters?.batchId) params.append("batchId", toBackendId(filters.batchId));

    const raw = await requestJson(`/stock-transfer-items/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapStockTransferItem);
    const total = extractTotal(payload, items.length);

    return toPaginated(items, page, limit, total);
}

export async function createStockTransferWithItems(payload: {
    items: Array<{
        productId: string;
        batchId: string;
        quantity: number;
        note?: string;
    }>;
    fromBranchId: string;
    toBranchId: string;
    createById: string;
    status?: StockTransfer["status"];
    note?: string;
}) {
    const raw = await requestJson(
        `/stock-transfer-items/stockTransfersAndItems`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                items: payload.items.map((item) => ({
                    productId: Number(toBackendId(item.productId)),
                    batchId: Number(toBackendId(item.batchId)),
                    quantity: item.quantity,
                    note: item.note ?? "",
                })),
                fromBranchId: Number(toBackendId(payload.fromBranchId)),
                toBranchId: Number(toBackendId(payload.toBranchId)),
                createById: Number(toBackendId(payload.createById)),
                status: payload.status ?? "pending",
                note: payload.note ?? "",
            }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapStockTransferDetail(extractData(raw)),
        message: "Stock transfer created successfully",
    } as ApiResponse<StockTransferDetail>;
}

export async function updateStockTransferWithItems(
    id: string,
    payload: {
        items: Array<{
            transferItemId?: string; // Optional for new items, required for existing items
            productId: string;
            batchId: string;
            quantity: number;
            note?: string;
        }>;
        fromBranchId: string;
        toBranchId: string;
        createById: string;
        status?: StockTransfer["status"];
        note?: string;
    }
) {
    const raw = await requestJson(
        // `/stock-transfers/update/${toBackendId(id)}`,
        // `/stock-transfers/UpdateStockTransfersAndItem/${toBackendId(id)}`,
        `/stock-transfers/UpdateStockTransfersAndItems/${toBackendId(id)}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                items: payload.items.map((item) => ({
                    transferItemId: item.transferItemId ? Number(toBackendId(item.transferItemId)) : undefined,
                    productId: Number(toBackendId(item.productId)),
                    batchId: Number(toBackendId(item.batchId)),
                    quantity: item.quantity,
                    note: item.note ?? "",
                })),
                fromBranchId: Number(toBackendId(payload.fromBranchId)),
                toBranchId: Number(toBackendId(payload.toBranchId)),
                createById: Number(toBackendId(payload.createById)),
                status: payload.status ?? "pending",
                note: payload.note ?? "",
            }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapStockTransferDetail(extractData(raw)),
        message: "Stock transfer updated successfully",
    } as ApiResponse<StockTransferDetail>;
}

export async function updateStockTransferStatus(id: string, status: StockTransfer["status"]) {
    const raw = await requestJson(
        `/stock-transfers/update/${toBackendId(id)}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapStockTransfer(extractData(raw)),
        message: "Stock transfer updated successfully",
    } as ApiResponse<StockTransfer>;
}

export async function deleteStockTransfer(id: string) {
    await requestJson(
        `/stock-transfers/${toBackendId(id)}`,
        {
            method: "DELETE",
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: { message: "Stock transfer deleted successfully" },
        message: "SUCCESS",
    } as ApiResponse<{ message: string }>;
}

export async function updateStockTransferItem(
    id: string,
    payload: {
        quantity: number;
        note?: string;
    }
) {
    const raw = await requestJson(
        `/stock-transfer-items/update/${toBackendId(id)}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                quantity: payload.quantity,
                note: payload.note ?? "",
            }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapStockTransferItem(extractData(raw)),
        message: "Stock transfer item updated successfully",
    } as ApiResponse<StockTransferItem>;
}

export async function deleteStockTransferItem(id: string) {
    await requestJson(
        `/stock-transfer-items/${toBackendId(id)}`,
        {
            method: "DELETE",
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: null,
        message: "Stock transfer item deleted successfully",
    } as ApiResponse<null>;
}

export async function createOrder(payload: {
    user_id: string;
    branch_id?: string;
    total_price: number;
    status?: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
    address: string;
    phone: string;
    receiver_name: string;
    deliveryTime?: string;
    note?: string;
}) {
    const raw = await requestJson(`/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            userId: Number(toBackendId(payload.user_id)),
            branchId: Number(toBackendId(payload.branch_id ?? "1")),
            totalPrice: payload.total_price,
            status: payload.status ?? "pending",
            address: payload.address,
            phone: payload.phone,
            receiverName: payload.receiver_name,
            deliveryTime: payload.deliveryTime,
            note: payload.note,
        }),
    }, { forceBackend: true });

    const data = extractData(raw);
    const orderId =
        data?.orderId ??
        data?.order_id ??
        data?.id ??
        data?.data?.orderId ??
        data?.data?.order_id ??
        data?.data?.id;

    if (!orderId) {
        throw new Error("Order creation succeeded but order id is missing in response.");
    }

    return {
        success: true,
        data: {
            order_id: toPrefixedId("ORD", orderId),
        },
    } as ApiResponse<{ order_id: string }>;
}

export async function updateOrderStatus(orderId: string, status: "confirmed" | "cancelled") {
    const raw = await requestJson(
        `/orders/update/${toBackendId(orderId)}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapOrderDetail(extractData(raw)),
        message: "Order updated successfully",
    } as ApiResponse<OrderDetail>;
}

export async function updateOrderFulfillmentStatus(orderId: string, status: "confirmed" | "shipping" | "delivered" | "received") {
    const raw = await requestJson(
        `/orders/update/${toBackendId(orderId)}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapOrderDetail(extractData(raw)),
        message: "Order updated successfully",
    } as ApiResponse<OrderDetail>;
}

export async function createOrderItem(payload: {
    order_id: string;
    product_id: string;
    quantity: number;
    price: number;
    unit_id?: string;
}) {
    const raw = await requestJson(`/order-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            orderId: Number(toBackendId(payload.order_id)),
            productId: Number(toBackendId(payload.product_id)),
            quantity: payload.quantity,
            price: payload.price,
            ...(payload.unit_id ? { unitId: Number(toBackendId(payload.unit_id)) } : {}),
        }),
    }, { forceBackend: true });

    const orderItemRaw = extractData(raw);
    const unitIdRaw = orderItemRaw?.unit_id ?? orderItemRaw?.unitId ?? orderItemRaw?.unit?.unitId ?? orderItemRaw?.unit?.unit_id ?? null;
    const unitNameRaw = orderItemRaw?.unit_name ?? orderItemRaw?.nameConvertUnit ?? orderItemRaw?.unit?.nameConvertUnit ?? orderItemRaw?.unit?.name ?? null;
    const unitPriceRaw = orderItemRaw?.unit_price ?? orderItemRaw?.priceUnit ?? orderItemRaw?.unit?.priceUnit ?? orderItemRaw?.unit?.price ?? null;
    const unitConvertRaw = orderItemRaw?.convertValueBaseUnit ?? orderItemRaw?.unit?.convertValueBaseUnit ?? orderItemRaw?.unit?.convertValue ?? null;

    const mapped: OrderItem = {
        order_item_id: toPrefixedId("OI", orderItemRaw?.order_item_id ?? orderItemRaw?.orderItemId ?? orderItemRaw?.id),
        order_id: toPrefixedId("ORD", orderItemRaw?.order_id ?? orderItemRaw?.orderId ?? payload.order_id),
        product_id: toPrefixedId("PROD", orderItemRaw?.product_id ?? orderItemRaw?.productId ?? payload.product_id),
        quantity: Number(orderItemRaw?.quantity ?? payload.quantity),
        price: Number(orderItemRaw?.price ?? payload.price),
        unit_id: unitIdRaw ? toPrefixedId("UNIT", unitIdRaw) : undefined,
        unit_name: unitNameRaw ? String(unitNameRaw) : undefined,
        unit_price: unitPriceRaw !== null && unitPriceRaw !== undefined ? Number(unitPriceRaw) : undefined,
        unit_convertValueBaseUnit: unitConvertRaw !== null && unitConvertRaw !== undefined ? Number(unitConvertRaw) : undefined,
    };

    return {
        success: true,
        data: mapped,
    } as ApiResponse<OrderItem>;
}

export async function createPayment(payload: {
    order_id: string;
    method?: Payment["method"];
    status?: Payment["status"];
    amount: number;
}) {
    const raw = await requestJson(`/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            orderId: Number(toBackendId(payload.order_id)),
            method: payload.method ?? "cod",
            status: payload.status ?? "pending",
            amount: payload.amount,
        }),
    }, { forceBackend: true });

    return {
        success: true,
        data: mapPayment(extractData(raw)),
    } as ApiResponse<Payment>;
}

export async function getPaymentsByOrder(orderId: string, page = 1, limit = 20) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        orderId: toBackendId(orderId),
    });

    const raw = await requestJson(`/payments/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapPayment) as Payment[];
    const total = extractTotal(payload, items.length);

    return toPaginated(items, page, limit, total) as PaginatedResponse<Payment>;
}

export async function updatePaymentStatus(paymentId: string, status: Payment["status"]) {
    const raw = await requestJson(
        `/payments/update/${toBackendId(paymentId)}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
        },
        { forceBackend: true }
    );

    return {
        success: true,
        data: mapPayment(extractData(raw)),
        message: "Payment updated successfully",
    } as ApiResponse<Payment>;
}

export async function createPaymentTransaction(payload: { paymentId: string; userId: string }) {
    const numericPaymentId = Number(toBackendId(payload.paymentId));
    const numericUserId = Number(toBackendId(payload.userId));

    console.log("[createPaymentTransaction] Converting IDs:", {
        input: { paymentId: payload.paymentId, userId: payload.userId },
        output: { paymentId: numericPaymentId, userId: numericUserId },
    });

    const raw = await requestJson(`/transactions/paymentTransaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            paymentId: numericPaymentId,
            userId: numericUserId,
        }),
    }, { forceBackend: true });

    const transaction = extractData(raw);
    return {
        success: true,
        data: {
            payment_id_transaction: String(
                transaction?.paymentIdTransaction ?? transaction?.payment_id_transaction ?? transaction?.id ?? ""
            ),
            transaction_id: String(transaction?.transactionId ?? transaction?.transaction_id ?? ""),
            transaction_content: String(transaction?.transaction_content ?? transaction?.transactionContent ?? ""),
            status: String(transaction?.status ?? "PENDING"),
            amount: Number(transaction?.payment?.amount ?? transaction?.amount ?? 0),
        },
    } as ApiResponse<{
        payment_id_transaction: string;
        transaction_id: string;
        transaction_content: string;
        status: string;
        amount: number;
    }>;
}

// Addresses
export async function getAddresses(userId: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/addresses?user_id=${userId}`) as Promise<PaginatedResponse<Address>>;
    }

    const page = 1;
    const limit = 200;
    const params = new URLSearchParams({ page: String(page), limit: String(limit), userId: toBackendId(userId) });
    const raw = await requestJson(`/address/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapAddress);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function createAddress(payload: {
    user_id: string;
    receiver_name: string;
    phone: string;
    address_line: string;
    ward: string;
    district: string;
    city: string;
    is_default?: boolean;
}) {
    const raw = await requestJson(`/address`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            userId: Number(toBackendId(payload.user_id)),
            receiverName: payload.receiver_name,
            phone: payload.phone,
            addressLine: payload.address_line,
            ward: payload.ward,
            district: payload.district,
            city: payload.city,
            isDefault: payload.is_default ?? false,
        }),
    }, { forceBackend: true });

    return {
        success: true,
        data: mapAddress(extractData(raw)),
        message: "Address created successfully",
    } as ApiResponse<Address>;
}

export async function updateAddress(
    addressId: string,
    payload: Partial<{
        user_id: string;
        receiver_name: string;
        phone: string;
        address_line: string;
        ward: string;
        district: string;
        city: string;
        is_default: boolean;
    }>
) {
    const raw = await requestJson(`/address/update/${toBackendId(addressId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            userId: payload.user_id ? Number(toBackendId(payload.user_id)) : undefined,
            receiverName: payload.receiver_name,
            phone: payload.phone,
            addressLine: payload.address_line,
            ward: payload.ward,
            district: payload.district,
            city: payload.city,
            isDefault: payload.is_default,
        }),
    }, { forceBackend: true });

    return {
        success: true,
        data: mapAddress(extractData(raw)),
        message: "Address updated successfully",
    } as ApiResponse<Address>;
}

export async function deleteAddress(addressId: string) {
    const raw = await requestJson(`/address/${toBackendId(addressId)}`, {
        method: "DELETE",
    }, { forceBackend: true });

    return {
        success: true,
        data: extractData(raw),
        message: "Address deleted successfully",
    } as ApiResponse<{ message?: string }>;
}

// Comments
export async function getComments(page = 1, limit = 10, productId?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (productId) params.append("productId", toBackendId(productId));

    const raw = await requestJson(`/reviews/FilterPagination?${params}`);
    const payload = extractData(raw);
    const items = extractItems(payload).map((review: any) => ({
        comment_id: toPrefixedId("CMT", review?.comment_id ?? review?.reviewId ?? review?.id),
        user_id: toPrefixedId("U", review?.user_id ?? review?.userId ?? review?.user?.userId ?? review?.user?.id),
        product_id: toPrefixedId("PROD", review?.product_id ?? review?.productId ?? review?.product?.productId ?? review?.product?.id),
        comment: String(review?.comment ?? ""),
        star: Number(review?.star ?? review?.rating ?? 0),
        create_at: String(review?.create_at ?? review?.createdAt ?? new Date().toISOString()),
        user: review?.user ? mapUser(review.user) : undefined,
    })) as Comment[];

    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total) as PaginatedResponse<Comment>;
}

export async function createComment(payload: {
    productId: string;
    userId: string;
    rating: number;
    comment: string;
}) {
    const raw = await requestJson(`/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            productId: Number(toBackendId(payload.productId)),
            userId: Number(toBackendId(payload.userId)),
            rating: payload.rating,
            comment: payload.comment,
        }),
    }, { forceBackend: true });

    const review = extractData(raw);
    return {
        success: true,
        data: {
            comment_id: toPrefixedId("CMT", review?.comment_id ?? review?.reviewId ?? review?.id),
            user_id: toPrefixedId("U", review?.user_id ?? review?.userId ?? review?.user?.userId ?? review?.user?.id ?? payload.userId),
            product_id: toPrefixedId("PROD", review?.product_id ?? review?.productId ?? review?.product?.productId ?? review?.product?.id ?? payload.productId),
            comment: String(review?.comment ?? payload.comment),
            star: Number(review?.star ?? review?.rating ?? payload.rating),
            create_at: String(review?.create_at ?? review?.createdAt ?? new Date().toISOString()),
            user: review?.user ? mapUser(review.user) : undefined,
        } as Comment,
        message: "Review created successfully",
    } as ApiResponse<Comment>;
}

// Favorites
export async function getFavorites(userId: string, page = 1, limit = 10) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        userId: toBackendId(userId),
    });
    const raw = await requestJson(`/favourites/FilterPagination?${params}`);
    const payload = extractData(raw);
    const items = extractItems(payload).map((favorite: any) => ({
        favorite_id: toPrefixedId("FAV", favorite?.favorite_id ?? favorite?.favouriteId ?? favorite?.id),
        user_id: toPrefixedId("U", favorite?.user_id ?? favorite?.userId ?? userId),
        product_id: toPrefixedId("PROD", favorite?.product_id ?? favorite?.productId ?? favorite?.product?.productId ?? favorite?.product?.id),
        create_at: String(favorite?.create_at ?? favorite?.createdAt ?? new Date().toISOString()),
        statusFavourite: favorite?.statusFavourite ?? favorite?.status_favourite ?? favorite?.statusFavorite,
        product: favorite?.product ? mapProduct(favorite.product) : mapProduct({ product_id: favorite?.productId ?? favorite?.product_id }),
    })) as FavoriteDetail[];

    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function addToFavorites(userId: string, productId: string) {
    const raw = await requestJson(`/favourites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: Number(toBackendId(userId)), productId: Number(toBackendId(productId)) }),
    });

    return {
        success: true,
        data: extractData(raw),
        message: "Added to favorites",
    } as ApiResponse<any>;
}

export async function updateFavorite(
    favoriteId: string,
    payload: {
        productId?: string;
        statusFavourite?: number;
    }
) {
    const raw = await requestJson(`/favourites/${toBackendId(favoriteId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            ...(payload.productId ? { productId: Number(toBackendId(payload.productId)) } : {}),
            ...(payload.statusFavourite !== undefined ? { statusFavourite: payload.statusFavourite } : {}),
        }),
    }, { forceBackend: true });

    return {
        success: true,
        data: extractData(raw),
        message: "Favorite updated successfully",
    } as ApiResponse<any>;
}

// Order Items - Total Quantity Sold
export async function getTotalQuantitySold(productId: string, branchId?: string) {
    const params = new URLSearchParams({ productId: toBackendId(productId) });
    if (branchId) params.append("branchId", toBackendId(branchId));

    const raw = await requestJson(`/order-items/TotalQuantitySold?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);

    if (branchId) {
        // When branchId is provided, response is a single object
        const item = payload?.totalQuantity;
        if (item) {
            return {
                success: true,
                data: [{
                    branch_id: Number(item.branchId ?? 0),
                    product_id: Number(item.productId ?? 0),
                    total_quantity: Number(item.totalQuantity ?? 0),
                }] as TotalQuantitySold[],
            } as ApiResponse<TotalQuantitySold[]>;
        }
    } else {
        // When branchId is not provided, response is an array
        const items = Array.isArray(payload?.totalQuantity) ? payload.totalQuantity : [];
        return {
            success: true,
            data: items.map((item: any) => ({
                branch_id: Number(item.branchId ?? 0),
                product_id: Number(item.productId ?? 0),
                total_quantity: Number(item.totalQuantity ?? 0),
            })) as TotalQuantitySold[],
        } as ApiResponse<TotalQuantitySold[]>;
    }

    return {
        success: true,
        data: [],
    } as ApiResponse<TotalQuantitySold[]>;
}

// Batches
export async function getBatches(
    page = 1,
    limit = 10,
    branchId?: string,
    status?: string,
    search?: string,
    productId?: string,
    importDate?: string,
    manufactureDate?: string,
    expirationDate?: string
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (branchId) params.append("branch_id", branchId);
        if (status) params.append("status", status);
        if (search) params.append("search", search);
        if (productId) params.append("product_id", productId);
        if (importDate) params.append("import_date", importDate);
        if (manufactureDate) params.append("manufacture_date", manufactureDate);
        if (expirationDate) params.append("expiration_date", expirationDate);
        return requestJson(`/batches?${params}`) as Promise<PaginatedResponse<BatchDetail>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (branchId) params.append("branchId", toBackendId(branchId));
    if (status) params.append("status", status);
    if (search) params.append("name", search);
    if (productId) params.append("productId", toBackendId(productId));
    if (importDate) params.append("importDate", importDate);
    if (manufactureDate) params.append("manufactureDate", manufactureDate);
    if (expirationDate) params.append("expirationDate", expirationDate);

    const raw = await requestJson(`/batch-products/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapBatchDetail);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function getTransferableBatchProducts(branchId: string, productId: string) {
    if (!USE_BACKEND_API) {
        return getBatches(1, 200, branchId, undefined, undefined, productId) as Promise<ApiResponse<BatchDetail[]>>;
    }

    const params = new URLSearchParams();
    params.append("branchId", toBackendId(branchId));
    params.append("productId", toBackendId(productId));

    const raw = await requestJson(`/batch-products/getBatchProductsForTransferStock?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapBatchDetail);
    return {
        success: true,
        data: items,
    } as ApiResponse<BatchDetail[]>;
}

export async function getBatch(id: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/batches/${id}`) as Promise<ApiResponse<Batch>>;
    }

    const raw = await requestJson(`/batch-products/${toBackendId(id)}`, undefined, { forceBackend: true });
    return { success: true, data: mapBatch(extractData(raw)) } as ApiResponse<Batch>;
}

export async function createBatch(payload: {
    product_id: string;
    supplier_id: string;
    branch_id: string;
    import_price: number;
    sell_price: number;
    amount: number;
    manufacture_date: string;
    expiration_date: string;
    import_date: string;
}) {
    if (!USE_BACKEND_API) {
        return requestJson(`/batches`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Batch>>;
    }

    const raw = await requestJson(`/batch-products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            productId: Number(toBackendId(payload.product_id)),
            supplierId: Number(toBackendId(payload.supplier_id)),
            branchId: Number(toBackendId(payload.branch_id)),
            importPrice: payload.import_price,
            sellPrice: payload.sell_price,
            amount: payload.amount,
            manufactureDate: payload.manufacture_date,
            expirationDate: payload.expiration_date,
            importDate: payload.import_date,
        }),
    }, { forceBackend: true });

    return { success: true, data: mapBatch(extractData(raw)), message: "Batch created successfully" } as ApiResponse<Batch>;
}

export async function updateBatch(
    id: string,
    payload: Partial<{
        product_id: string;
        supplier_id: string;
        branch_id: string;
        import_price: number;
        sell_price: number;
        amount: number;
        remain: number;
        manufacture_date: string;
        expiration_date: string;
        import_date: string;
    }>
) {
    if (!USE_BACKEND_API) {
        return requestJson(`/batches/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<Batch>>;
    }

    const raw = await requestJson(`/batch-products/update/${toBackendId(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            productId: payload.product_id ? Number(toBackendId(payload.product_id)) : undefined,
            supplierId: payload.supplier_id ? Number(toBackendId(payload.supplier_id)) : undefined,
            branchId: payload.branch_id ? Number(toBackendId(payload.branch_id)) : undefined,
            importPrice: payload.import_price,
            sellPrice: payload.sell_price,
            amount: payload.amount,
            remain: payload.remain,
            manufactureDate: payload.manufacture_date,
            expirationDate: payload.expiration_date,
            importDate: payload.import_date,
        }),
    }, { forceBackend: true });

    return { success: true, data: mapBatch(extractData(raw)), message: "Batch updated successfully" } as ApiResponse<Batch>;
}

// Users
export async function getUsers(
    page = 1,
    limit = 10,
    role?: string,
    status?: "active" | "inactive",
    gender?: "Male" | "Female" | "Other",
    search?: string,
    branchId?: string
) {
    if (!USE_BACKEND_API) {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (role) params.append("role", role);
        if (status) params.append("status", status);
        if (gender) params.append("gender", gender);
        if (search) params.append("search", search);
        if (branchId) params.append("branch_id", branchId);
        return requestJson(`/users?${params}`) as Promise<PaginatedResponse<User>>;
    }

    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (role) params.append("role", role);
    if (status) params.append("isActive", status === "active" ? "true" : "false");
    if (gender) params.append("gender", gender.toLowerCase());
    if (search) params.append("name", search);
    if (branchId) params.append("branchId", toBackendId(branchId));

    const raw = await requestJson(`/user/FilterPagination?${params}`, undefined, { forceBackend: true });
    const payload = extractData(raw);
    const items = extractItems(payload).map(mapUser);
    const total = extractTotal(payload, items.length);
    return toPaginated(items, page, limit, total);
}

export async function getUser(id: string) {
    if (!USE_BACKEND_API) {
        return requestJson(`/users?id=${id}`) as Promise<ApiResponse<User>>;
    }

    const raw = await requestJson(`/user/${toBackendId(id)}`, undefined, { forceBackend: true });
    return { success: true, data: mapUser(extractData(raw)) } as ApiResponse<User>;
}

export async function createUser(payload: {
    name: string;
    phone: string;
    email: string;
    address?: string;
    passWord?: string;
    birthDay?: string;
    gender?: "Male" | "Female" | "Other";
    role?: "customer" | "employee" | "admin" | "staff" | "manager";
    branchId?: string | number;
    isActive?: boolean;
    file?: File;
}) {
    if (!USE_BACKEND_API) {
        return requestJson(`/users`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<User>>;
    }

    const formData = new FormData();
    const normalizedRole =
        payload.role === "employee"
            ? "staff"
            : payload.role;

    formData.append("fullName", payload.name);
    formData.append("phoneNumber", payload.phone);
    formData.append("email", payload.email);
    formData.append("address", payload.address ?? "");
    if (payload.passWord) formData.append("passWord", payload.passWord);
    if (payload.birthDay) formData.append("birthDay", payload.birthDay);
    if (payload.gender) formData.append("gender", payload.gender.toLowerCase());
    if (normalizedRole) formData.append("role", normalizedRole);
    if (payload.branchId !== undefined && payload.branchId !== null && String(payload.branchId).trim() !== "") {
        formData.append("branchId", String(toBackendId(String(payload.branchId))));
    }
    if (payload.file) formData.append("file", payload.file);

    const raw = await requestJson(`/user/createUser`, {
        method: "POST",
        body: formData,
    }, { forceBackend: true });

    return { success: true, data: mapUser(extractData(raw)), message: "User created successfully" } as ApiResponse<User>;
}

export async function createStaffBranch(payload: {
    user_id: string;
    branch_id: string;
    userName: string;
    password: string;
    role: "staff" | "manager";
    isActive?: boolean;
}) {
    const raw = await requestJson(`/staff-branchs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            userId: Number(toBackendId(payload.user_id)),
            branchId: Number(toBackendId(payload.branch_id)),
            userName: payload.userName,
            passWord: payload.password,
            password: payload.password,
            role: payload.role,
            isActive: payload.isActive === false ? "n" : "y",
        }),
    }, { forceBackend: true });

    return raw as ApiResponse<any>;
}

export async function updateUser(
    payload: {
        user_id: string;
    } & Partial<{
        name: string;
        phone: string;
        email: string;
        address: string;
        birthDay: string;
        gender: "Male" | "Female" | "Other";
        role: "customer" | "employee" | "admin" | "staff" | "manager";
        branchId: string;
        isActive: boolean;
        avatar: string;
        file: File;
    }>
) {
    if (!USE_BACKEND_API) {
        return requestJson(`/users`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<User>>;
    }

    const formData = new FormData();
    if (payload.name !== undefined) formData.append("fullName", payload.name);
    if (payload.phone !== undefined) formData.append("phoneNumber", payload.phone);
    if (payload.email !== undefined) formData.append("email", payload.email);
    if (payload.address !== undefined) formData.append("address", payload.address);
    if (payload.birthDay !== undefined) formData.append("birthDay", payload.birthDay);
    if (payload.gender !== undefined) formData.append("gender", payload.gender.toLowerCase());

    const normalizedRole = payload.role === "employee" ? "staff" : payload.role;
    if (normalizedRole !== undefined) formData.append("role", normalizedRole);
    if (payload.branchId !== undefined) formData.append("branchId", String(toBackendId(payload.branchId)));

    if (payload.isActive !== undefined) formData.append("isActive", payload.isActive ? "y" : "n");
    if (payload.avatar !== undefined) formData.append("avatar", payload.avatar);
    if (payload.file) formData.append("file", payload.file);

    const raw = await requestJson(`/user/updateUser/${toBackendId(payload.user_id)}`, {
        method: "PATCH",
        body: formData,
    }, { forceBackend: true });

    return { success: true, data: mapUser(extractData(raw)), message: "User updated successfully" } as ApiResponse<User>;
}

export async function updateAccountBank(userId: string, payload: { NameBank: string; AccountName: string; NumberBank: string }) {
    if (!USE_BACKEND_API) {
        return requestJson(`/users/${userId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }) as Promise<ApiResponse<User>>;
    }

    const raw = await requestJson(`/user/updateAccountBank/${toBackendId(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            NameBank: payload.NameBank,
            AccountName: payload.AccountName,
            NumberBank: payload.NumberBank,
        }),
    }, { forceBackend: true });

    return { success: true, data: mapUser(extractData(raw)), message: raw?.message ?? "Account bank updated" } as ApiResponse<User>;
}
