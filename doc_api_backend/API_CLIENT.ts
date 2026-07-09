/**
 * PBL6 Project - API Client
 * 
 * This is a comprehensive API client for the PBL6 Backend
 * 
 * Usage:
 * const api = new PBL6ApiClient('http://localhost:3000');
 * const products = await api.products.getAll();
 * 
 * Install dependencies:
 * npm install axios
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

function appendObjectToFormData<T extends object>(formData: FormData, data: T) {
    Object.entries(data as { [key: string]: unknown }).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        if (value instanceof Blob) {
            formData.append(key, value);
            return;
        }
        if (value instanceof Date) {
            formData.append(key, value.toISOString());
            return;
        }
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            formData.append(key, String(value));
        }
    });
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    access_token: string;
    refresh_token: string;
    user: {
        id: number;
        fullName: string;
        email: string;
        role: string;
    };
}

export interface RegisterRequest {
    fullName: string;
    email: string;
    passWord: string;
    phoneNumber: string;
    address?: string;
    birthDay?: string;
    gender?: string;
}

export interface PaginationParams {
    page?: number;
    limit?: number;
}

export interface PaginationResponse<T> {
    count?: number;
    items?: T[];
}

// ============ AUTH CLIENT ============
export class AuthClient {
    private api: AxiosInstance;

    constructor(baseURL: string) {
        this.api = axios.create({
            baseURL: `${baseURL}/auth`,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }

    setToken(token: string) {
        this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    async register(data: RegisterRequest, file?: File) {
        const formData = new FormData();
        appendObjectToFormData(formData, data);
        if (file) formData.append('file', file);

        const response = await this.api.post('/Register', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    }

    async login(data: LoginRequest) {
        const response = await this.api.post<LoginResponse>('/Login', data);
        return response.data;
    }

    async refreshToken(refreshToken: string) {
        const response = await this.api.post('/refresh-token', { refreshToken });
        return response.data;
    }

    async getProfile() {
        const response = await this.api.get('/Profile');
        return response.data;
    }

    async requestPasswordReset(email: string) {
        const response = await this.api.post('/request-password-reset', { email });
        return response.data;
    }

    async resetPassword(email: string, otp: string, newPassword: string) {
        const response = await this.api.post('/reset-password', {
            email,
            otp,
            newPassword,
        });
        return response.data;
    }

    async requestVerifyOtp(email: string) {
        const response = await this.api.post('/request-verify-user-register-otp', {
            email,
        });
        return response.data;
    }

    async verifyOtp(email: string, otp: string) {
        const response = await this.api.post('/verify-user-register-otp', {
            email,
            otp,
        });
        return response.data;
    }
}

// ============ GENERIC CRUD CLIENT ============
export class CrudClient<T = any> {
    protected api: AxiosInstance;
    protected endpoint: string;

    constructor(baseURL: string, endpoint: string) {
        this.api = axios.create({ baseURL });
        this.endpoint = endpoint;
    }

    setToken(token: string) {
        this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    async getAll() {
        const response = await this.api.get<T[]>(this.endpoint);
        return response.data;
    }

    async getPaginated(params: PaginationParams) {
        const response = await this.api.get(
            `${this.endpoint}/GetAllPagination`,
            { params }
        );
        return response.data;
    }

    async getFiltered(params: any) {
        const response = await this.api.get(
            `${this.endpoint}/FilterPagination`,
            { params }
        );
        return response.data;
    }

    async getById(id: number) {
        const response = await this.api.get<T>(`${this.endpoint}/${id}`);
        return response.data;
    }

    async create(data: any) {
        const response = await this.api.post<T>(this.endpoint, data);
        return response.data;
    }

    async update(id: number, data: any) {
        const response = await this.api.patch<T>(
            `${this.endpoint}/update/${id}`,
            data
        );
        return response.data;
    }

    async delete(id: number) {
        const response = await this.api.delete(`${this.endpoint}/${id}`);
        return response.data;
    }
}

// ============ PRODUCTS CLIENT ============
export class ProductsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/products');
    }
}

// ============ ORDERS CLIENT ============
export class OrdersClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/orders');
    }
}

// ============ CARTS CLIENT ============
export class CartsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/carts');
    }
}

// ============ CART ITEMS CLIENT ============
export class CartItemsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/cart-items');
    }
}

// ============ CATEGORIES CLIENT ============
export class CategoriesClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/Categorys');
    }
}

// ============ ADDRESSES CLIENT ============
export class AddressesClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/address');
    }
}

// ============ BRANCHES CLIENT ============
export class BranchesClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/branchs');
    }

    async create(data: any, file?: File) {
        const formData = new FormData();
        appendObjectToFormData(formData, data);
        if (file) formData.append('file', file);

        const response = await this.api.post(this.endpoint, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    }

    async update(id: number, data: any, file?: File) {
        const formData = new FormData();
        appendObjectToFormData(formData, data);
        if (file) formData.append('file', file);

        const response = await this.api.patch(
            `${this.endpoint}/update/${id}`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        return response.data;
    }
}

// ============ USERS CLIENT ============
export class UsersClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/user');
    }

    async createWithImage(data: any, file?: File) {
        const formData = new FormData();
        appendObjectToFormData(formData, data);
        if (file) formData.append('file', file);

        const response = await this.api.post('/user/createUser', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    }
}

// ============ IMAGES CLIENT ============
export class ImagesClient {
    private api: AxiosInstance;

    constructor(baseURL: string) {
        this.api = axios.create({ baseURL });
    }

    setToken(token: string) {
        this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    async uploadSingle(productId: number, file: File, description?: string) {
        const formData = new FormData();
        formData.append('product_id', productId.toString());
        if (description) formData.append('description', description);
        formData.append('file', file);

        const response = await this.api.post('/images/createImage', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    }

    async uploadMultiple(productId: number, files: File[], description?: string) {
        const formData = new FormData();
        formData.append('product_id', productId.toString());
        if (description) formData.append('description', description);
        files.forEach((file) => formData.append('files', file));

        const response = await this.api.post(
            '/images/createMutipleImage',
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        return response.data;
    }

    async getAll() {
        const response = await this.api.get('/images');
        return response.data;
    }

    async getById(id: number) {
        const response = await this.api.get(`/images/${id}`);
        return response.data;
    }

    async getByProductId(productId: number) {
        const response = await this.api.get(`/images/ProductId/${productId}`);
        return response.data;
    }

    async delete(id: number) {
        const response = await this.api.delete(`/images/${id}`);
        return response.data;
    }
}

// ============ PAYMENTS CLIENT ============
export class PaymentsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/payments');
    }
}

// ============ FAVORITES CLIENT ============
export class FavoritesClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/favourites');
    }
}

// ============ REVIEWS CLIENT ============
export class ReviewsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/reviews');
    }
}

// ============ SUPPLIERS CLIENT ============
export class SuppliersClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/suppliers');
    }
}

// ============ INVENTORY CLIENT ============
export class InventoryClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/inventorys');
    }
}

// ============ BATCH PRODUCTS CLIENT ============
export class BatchProductsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/batch-products');
    }
}

// ============ TRANSACTIONS CLIENT ============
export class TransactionsClient {
    private api: AxiosInstance;

    constructor(baseURL: string) {
        this.api = axios.create({ baseURL });
    }

    setToken(token: string) {
        this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    async createCoinTransaction(userWalletAccountId: number, amount: number, type: 'NAP_TIEN' | 'RUT_TIEN') {
        const response = await this.api.post('/transactions/InOutcoin', {
            userWalletAccountId,
            amount,
            type,
        });
        return response.data;
    }

    async createWithdrawal(userWalletAccountId: number, amount: number) {
        const response = await this.api.post('/transactions/RutTien', {
            userWalletAccountId,
            amount,
            type: 'RUT_TIEN',
        });
        return response.data;
    }

    async updateWithdrawalBalance(id: number) {
        const response = await this.api.post(
            `/transactions/UpdateBalanceRutTien/${id}`
        );
        return response.data;
    }

    async cancelWithdrawal(id: number) {
        const response = await this.api.post(`/transactions/CancelRutTien/${id}`);
        return response.data;
    }

    async getFiltered(params: any) {
        const response = await this.api.get('/transactions/FilterPagination', {
            params,
        });
        return response.data;
    }

    async getStatus(id: number) {
        const response = await this.api.get(`/transactions/status/${id}`);
        return response.data;
    }

    async simulatePayment(id: number) {
        const response = await this.api.get(`/transactions/simulate/${id}`);
        return response.data;
    }

    // SSE streaming for real-time payment updates
    streamPaymentUpdates(id: number): EventSource {
        return new EventSource(
            `${this.api.defaults.baseURL}/transactions/stream/${id}`
        );
    }
}

// ============ UNITS CLIENT ============
export class UnitsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/units');
    }
}

// ============ ORDER ITEMS CLIENT ============
export class OrderItemsClient extends CrudClient {
    constructor(baseURL: string) {
        super(baseURL, '/order-items');
    }
}

// ============ MAIN API CLIENT ============
export class PBL6ApiClient {
    public auth: AuthClient;
    public users: UsersClient;
    public products: ProductsClient;
    public orders: OrdersClient;
    public orderItems: OrderItemsClient;
    public carts: CartsClient;
    public cartItems: CartItemsClient;
    public categories: CategoriesClient;
    public addresses: AddressesClient;
    public branches: BranchesClient;
    public images: ImagesClient;
    public payments: PaymentsClient;
    public favorites: FavoritesClient;
    public reviews: ReviewsClient;
    public suppliers: SuppliersClient;
    public inventory: InventoryClient;
    public batchProducts: BatchProductsClient;
    public transactions: TransactionsClient;
    public units: UnitsClient;

    private baseURL: string;
    private token: string | null = null;

    constructor(baseURL: string = 'http://localhost:3000') {
        this.baseURL = baseURL;

        // Initialize all clients
        this.auth = new AuthClient(baseURL);
        this.users = new UsersClient(baseURL);
        this.products = new ProductsClient(baseURL);
        this.orders = new OrdersClient(baseURL);
        this.orderItems = new OrderItemsClient(baseURL);
        this.carts = new CartsClient(baseURL);
        this.cartItems = new CartItemsClient(baseURL);
        this.categories = new CategoriesClient(baseURL);
        this.addresses = new AddressesClient(baseURL);
        this.branches = new BranchesClient(baseURL);
        this.images = new ImagesClient(baseURL);
        this.payments = new PaymentsClient(baseURL);
        this.favorites = new FavoritesClient(baseURL);
        this.reviews = new ReviewsClient(baseURL);
        this.suppliers = new SuppliersClient(baseURL);
        this.inventory = new InventoryClient(baseURL);
        this.batchProducts = new BatchProductsClient(baseURL);
        this.transactions = new TransactionsClient(baseURL);
        this.units = new UnitsClient(baseURL);

        // Load token from localStorage if available
        this.loadToken();
    }

    /**
     * Set authentication token
     */
    setToken(token: string) {
        this.token = token;
        localStorage.setItem('api_token', token);
        this.auth.setToken(token);
        this.users.setToken(token);
        this.products.setToken(token);
        this.orders.setToken(token);
        this.orderItems.setToken(token);
        this.carts.setToken(token);
        this.cartItems.setToken(token);
        this.categories.setToken(token);
        this.addresses.setToken(token);
        this.branches.setToken(token);
        this.images.setToken(token);
        this.payments.setToken(token);
        this.favorites.setToken(token);
        this.reviews.setToken(token);
        this.suppliers.setToken(token);
        this.inventory.setToken(token);
        this.batchProducts.setToken(token);
        this.transactions.setToken(token);
        this.units.setToken(token);
    }

    /**
     * Get current token
     */
    getToken(): string | null {
        return this.token;
    }

    /**
     * Load token from localStorage
     */
    private loadToken() {
        const token = localStorage.getItem('api_token');
        if (token) {
            this.setToken(token);
        }
    }

    /**
     * Clear token
     */
    clearToken() {
        this.token = null;
        localStorage.removeItem('api_token');
        localStorage.removeItem('api_refresh_token');
    }

    /**
     * Login user and set token
     */
    async login(email: string, password: string) {
        const response = await this.auth.login({ email, password });
        this.setToken(response.access_token);
        localStorage.setItem('api_refresh_token', response.refresh_token);
        return response;
    }

    /**
     * Logout user
     */
    logout() {
        this.clearToken();
    }

    /**
     * Refresh access token
     */
    async refreshAccessToken() {
        const refreshToken = localStorage.getItem('api_refresh_token');
        if (!refreshToken) {
            throw new Error('No refresh token available');
        }

        try {
            const response = await this.auth.refreshToken(refreshToken);
            this.setToken(response.access_token);
            localStorage.setItem('api_refresh_token', response.refresh_token);
            return response;
        } catch (error) {
            this.clearToken();
            throw error;
        }
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        return this.token !== null;
    }
}

// ============ USAGE EXAMPLES ============
/*

// 1. Initialize client
const api = new PBL6ApiClient('http://localhost:3000');

// 2. Login
async function login() {
  try {
    await api.login('user@example.com', 'password123');
    console.log('Logged in successfully');
  } catch (error) {
    console.error('Login failed:', error);
  }
}

// 3. Get products
async function getProducts() {
  try {
    const products = await api.products.getAll();
    console.log(products);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 4. Get paginated products
async function getPaginatedProducts() {
  try {
    const response = await api.products.getPaginated({ page: 1, limit: 20 });
    console.log(response);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 5. Filter products
async function filterProducts() {
  try {
    const response = await api.products.getFiltered({
      page: 1,
      limit: 20,
      name: 'laptop',
      status: 'active'
    });
    console.log(response);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 6. Create product (admin only)
async function createProduct() {
  try {
    const product = await api.products.create({
      name: 'New Product',
      description: 'Product description',
      price: 299000,
      urlImage: 'https://example.com/image.jpg',
      status: 'active'
    });
    console.log(product);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 7. Get user profile
async function getProfile() {
  try {
    const profile = await api.auth.getProfile();
    console.log(profile);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 8. Create order
async function createOrder() {
  try {
    const order = await api.orders.create({
      userId: 1,
      branchId: 2,
      totalPrice: 598000,
      status: 'pending',
      address: '123 Main St',
      phone: '0901234567',
      receiverName: 'John Doe'
    });
    console.log(order);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 9. Upload image
async function uploadImage() {
  try {
    const file = new File(['...'], 'image.jpg', { type: 'image/jpeg' });
    const image = await api.images.uploadSingle(5, file, 'Product image');
    console.log(image);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 10. Add to favorites
async function addToFavorites() {
  try {
    const favorite = await api.favorites.create({
      userId: 1,
      productId: 5
    });
    console.log(favorite);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 11. Add to cart
async function addToCart() {
  try {
    const cartItem = await api.cartItems.create({
      cartId: 1,
      productId: 5,
      quantity: 2
    });
    console.log(cartItem);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 12. Create review
async function createReview() {
  try {
    const review = await api.reviews.create({
      productId: 5,
      userId: 1,
      rating: 5,
      comment: 'Great product!'
    });
    console.log(review);
  } catch (error) {
    console.error('Error:', error);
  }
}

// 13. Refresh token
async function refreshToken() {
  try {
    await api.refreshAccessToken();
    console.log('Token refreshed');
  } catch (error) {
    console.error('Token refresh failed:', error);
  }
}

// 14. Logout
function logout() {
  api.logout();
}

// 15. Stream payment updates
function listenPaymentUpdates(transactionId: number) {
  const eventSource = api.transactions.streamPaymentUpdates(transactionId);
  
  eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    console.log('Payment status updated:', data);
  };
  
  eventSource.onerror = (error) => {
    console.error('Stream error:', error);
    eventSource.close();
  };
}

*/

export default PBL6ApiClient;
