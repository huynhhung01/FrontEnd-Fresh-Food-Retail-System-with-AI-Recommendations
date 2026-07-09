// User Types
export interface User {
    user_id: string;
    name: string;
    phone: string;
    email: string;
    avatar?: string;
    password?: string;
    address: string;
    birthDay?: string;
    gender?: "Male" | "Female" | "Other";
    NameBank?: string;
    AccountName?: string;
    NumberBank?: string;
    branch?: Branch;
    isActive: boolean;
    role: "customer" | "employee" | "admin" | "staff" | "manager";
    created_at: string;
}

export interface Address {
    address_id: string;
    user_id: string;
    receiver_name: string;
    phone: string;
    address_line: string;
    ward: string;
    district: string;
    city: string;
    is_default: boolean;
    createAt: string;
}

// Category Types
export interface Category {
    category_id: string;
    name: string;
    parent_id?: string | null;
}

// Unit Types
export interface Unit {
    unit_id: string;
    name: string;
}

// Branch Types
export interface Branch {
    branch_id: string;
    name: string;
    phone: string;
    email?: string;
    city: string;
    ward: string;
    district: string;
    street: string;
    openTime: string;
    closeTime: string;
    urlImage: string;
    isActive: boolean;
}

// Supplier Types
export interface Supplier {
    supplier_id: string;
    name: string;
    phone: string;
    email: string;
    address: string;
}

export interface StaffBranch {
    staffBranchId: string;
    userName: string;
    password: string;
    role: "staff" | "manager";
    isActive: "y" | "n";
    createDate: string;
    updateDate: string | null;
    user: User;
    branch: Branch;
}

// Product Types
export interface Product {
    product_id: string;
    name: string;
    category_id: string;
    baseUnit?: string;
    description: string;
    url_image: string;
    title: string;
    blogProduct?: string;
    price: number;
    reviewCount: number;
    starAvg: number;
    status: "active" | "inactive";
    createDate: string;
    updateDate: string;
}

export interface ProductImage {
    image_product_id: string;
    product_id: string;
    url_image: string;
    description?: string;
    isMain: boolean;
    sortOrder: number;
    uploadDate: string;
}

export interface ProductDetail extends Product {
    images: ProductImage[];
    category: Category;
    baseUnit?: string;
    units?: Unit[];
}

export interface Unit {
    unit_id: string;
    nameConvertUnit: string;
    priceUnit: number;
    convertValueBaseUnit: number;
}

// Batch Types
export interface Batch {
    batch_id: string;
    product_id: string;
    branch_id: string;
    supplier_id: string;
    import_price: number;
    sell_price: number;
    amount: number;
    remain?: number;
    manufacture_date: string;
    expiration_date: string;
    import_date: string;
}

export interface BatchDetail extends Batch {
    product: Product;
    branch: Branch;
    supplier: Supplier;
}

// Inventory Types
export interface Inventory {
    inventory_id: string;
    product_id: string;
    branch_id: string;
    quantity: number;
    isActive: "y" | "n";
    updatedAt?: string;
    createAt?: string;
    branch?: Branch;
    product?: Product;
}

// Cart Types
export interface Cart {
    cart_id: string;
    user_id: string;
    create_at: string;
}

export interface CartItem {
    cart_item_id: string;
    cart_id: string;
    product_id: string;
    quantity: number;
    unit_id?: string;
    unit_name?: string;
    unit_price?: number;
    unit_convertValueBaseUnit?: number;
}

export interface CartWithItems extends Cart {
    items: (CartItem & { product: Product })[];
    total: number;
}

// Order Types
export interface Order {
    order_id: string;
    user_id: string;
    branch_id: string;
    total_price: number;
    status: "pending" | "confirmed" | "shipping" | "shipped" | "delivered" | "received" | "cancelled";
    address_id: string;
    deliveryTime?: string;
    note?: string;
    create_at: string;
}

export interface OrderItem {
    order_item_id: string;
    order_id: string;
    product_id: string;
    quantity: number;
    price: number;
    unit_id?: string;
    unit_name?: string;
    unit_price?: number;
    unit_convertValueBaseUnit?: number;
}

export interface OrderDetail extends Order {
    items: (OrderItem & { product: Product; unit?: Unit })[];
    user: User;
    branch: Branch;
    address: Address;
}

// Stock transfer Types
export interface StockTransferBatchProduct {
    batchId: string;
    importPrice: number;
    sellPrice: number;
    amount: number;
    manufactureDate: string;
    expirationDate: string;
    importDate: string;
    updateDate?: string | null;
    product?: Product;
}

export interface StockTransfer {
    stockTransferId: string;
    status: "pending" | "approved" | "shipping" | "completed" | "cancelled";
    note: string;
    createAt: string;
    approvedAt?: string | null;
    completedAt?: string | null;
    updateAt?: string | null;
    fromBranch?: Branch;
    toBranch?: Branch;
    createdBy?: User;
}

export interface StockTransferItem {
    stockTransferItemId: string;
    quantity: number;
    note: string;
    createAt: string;
    updateAt?: string | null;
    stockTransfer?: StockTransfer;
    batchProduct: StockTransferBatchProduct;
}

export interface StockTransferDetail extends StockTransfer {
    stockTransferItems: StockTransferItem[];
}

// Payment Types
export interface Payment {
    payment_id: string;
    order_id: string;
    method: "cash" | "credit_card" | "bank_transfer" | "e_wallet" | "cod";
    amount: number;
    status: "pending" | "completed" | "confirmed" | "paid" | "success" | "failed" | "refunded";
    pay_at?: string;
    createdAt?: string;
    created_at?: string;
}

// Dashboard Types
export interface DashboardSummary {
    totalRevenue: number;
    totalOrders: number;
    collected: number;
    grossProfit: number;
    newCustomers: number;
    previousPeriod?: {
        startDate: string;
        endDate: string;
    };
    growthPercent?: {
        totalRevenue: number;
        totalOrders: number;
        collected: number;
        grossProfit: number;
        newCustomers: number;
    };
}

export interface BranchDashboardSummary {
    branchId?: number;
    totalBranch: number;
    totalStaff: number;
    totalProduct?: number;
    monthlyRevenue?: number;
    totalOrders?: number;
    maintance: number;
    topSellingProduct?: {
        productId: number;
        productName: string;
        urlImage: string;
        quantity: number;
        revenue: number;
    };
    topSellingProducts?: {
        productId: number;
        productName: string;
        urlImage: string;
        quantity: number;
        revenue: number;
    }[];
}

export interface UserDashboardSummary {
    totalUsers?: number;
    totalActive?: number;
    totalInactive?: number;
    totalCustomers?: number;
    totalEmployee?: number;
}

export interface BatchDashboardSummary {
    totalBatches: number;
    inWarehouseQuantity: number;
    expiringCount: number;
    expiredCount: number;
}

export interface OrderDashboardSummary {
    totalOrders: number;
    todayRevenue: number;
    totalPending: number;
    totalShipping: number;
    totalDelivered: number;
}

export interface ProductDashboardSummary {
    productCount: number;
    categoryCount: number;
    averageStarAvg: number;
}

export interface DashboardRevenuePoint {
    date: string;
    revenue: number;
}

export interface DashboardTopBranch {
    branchId: number;
    branchName: string;
    revenue: number;
}

export interface DashboardBestProduct {
    productId: number;
    productName: string;
    urlImage: string;
    quantity: number;
    revenue: number;
}

export interface DashboardSalesStructureItem {
    id: number;
    name: string;
    value: number;
    percentage: number;
}

export interface Transaction {
    transaction_id: string;
    order_id: string;
    transaction_date: string;
    account_number?: string;
    sub_account?: string;
    amount_in: number;
    transaction_content: string;
    reference_number: string;
    create_at: string;
    status: "success" | "failed" | "pending";
}

// Comment Types
export interface Comment {
    comment_id: string;
    user_id: string;
    product_id: string;
    comment: string;
    star: number;
    create_at: string;
}

export interface CommentDetail extends Comment {
    user: User;
}

// Favorite Types
export interface Favorite {
    favorite_id: string;
    user_id: string;
    product_id: string;
    create_at: string;
}

export interface FavoriteDetail extends Favorite {
    product: Product;
    statusFavourite?: number | boolean;
}

// API Response Types
export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
    error?: string;
}

export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        pages: number;
    };
    message?: string;
}

export interface AiForecastProductDemandPoint {
    forecast_date: string;
    forecast_quantity: number;
    confidence_lower: number;
    confidence_upper: number;
}

export interface AiForecastProductDemandResponse {
    product_id: number;
    branch_id: number;
    model_type: string;
    forecasts: AiForecastProductDemandPoint[];
    created_at: string;
}

export interface AiForecastTopSellingProduct {
    product_id: string;
    total_quantity: number;
    order_count: number;
}

export interface AiForecastTopSellingResponse {
    success: boolean;
    branch_id: number;
    period_days: number;
    top_products: AiForecastTopSellingProduct[];
}

export interface AiForecastSlowMovingProduct {
    product_id: string;
    product_name: string;
    branch_id: string;
    current_sales_velocity: number;
    average_sales_velocity: number;
    days_of_inventory: number;
    current_stock: number;
    recommendation: string;
    confidence_score: number;
}

export interface AiForecastSlowMovingResponse {
    success: boolean;
    slow_moving_products: AiForecastSlowMovingProduct[];
}

export interface AiChatInventoryResponse {
    success?: boolean;
    suggestion?: string;
    textChat?: string;
    history?: Array<{ role: string; content: string }>;
}

// Total Quantity Sold Types
export interface TotalQuantitySoldItem {
    branchId: number;
    productId: number;
    totalQuantity: number;
}

export interface TotalQuantitySold {
    branch_id: number;
    product_id: number;
    total_quantity: number;
}
