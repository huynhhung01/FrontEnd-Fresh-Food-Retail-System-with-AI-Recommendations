# 📖 Mô Tả Chi Tiết Về Tài Liệu API - Chức Năng & Mục Đích

## 🎯 Tổng Quan

Bộ tài liệu API này được thiết kế để giúp team frontend tích hợp với backend NestJS một cách nhanh chóng, hiệu quả và chuyên nghiệp. Bao gồm **4 tài liệu chính**, mỗi tài liệu có mục đích riêng biệt.

---

## 📋 Chi Tiết 4 Tài Liệu Chính

### **1️⃣ API_DOCUMENTATION.md** (Tài Liệu Chi Tiết Toàn Diện)

#### 🎯 Mục Đích
- **Tài liệu tham khảo hoàn chỉnh** cho tất cả các endpoint
- **Hướng dẫn chi tiết** cách sử dụng mỗi API
- **Thành công lẫn lỗi** - giải thích tất cả trường hợp

#### 📚 Nội Dung Chính
```
✅ 20+ Modules (Auth, Products, Orders, Users, v.v.)
✅ 139+ Endpoints được ghi chép đầy đủ
✅ Request/Response examples (JSON)
✅ Query parameters & filters
✅ File upload guidelines
✅ Authentication flow (Login → Token → Refresh)
✅ Error codes (400, 401, 403, 404, 500)
✅ Status codes & meanings
✅ Best practices (Pagination, Rate Limiting, v.v.)
✅ cURL examples
✅ Postman testing guide
```

#### 💡 Khi Nào Sử Dụng
1. **Phát triển feature mới** - Cần biết endpoint chính xác & params
2. **Gỡ lỗi** - Hiểu response format & error messages
3. **Kiểm tra dữ liệu** - Xem request/response examples
4. **Team onboarding** - Mới vào team muốn hiểu API
5. **Code review** - Kiểm tra có gọi API đúng không

#### 📖 Cấu Trúc
```
📌 Authentication (8 endpoints)
   - /auth/Register
   - /auth/Login
   - /auth/Profile
   - /auth/refresh-token
   - /auth/reset-password
   
📌 Products (7 endpoints)
   - /products (GET/POST)
   - /products/:id (GET/PATCH/DELETE)
   - /products/FilterPagination
   
📌 Orders (7 endpoints)
📌 Cart & Cart Items (14 endpoints)
📌 ... và 15 modules khác
```

#### 🔍 Ví Dụ Thực Tế Trong Docs

**Request:**
```json
POST /auth/Login
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "fullName": "John Doe",
    "email": "john@example.com",
    "role": "USER"
  }
}
```

**Usage:**
```javascript
// Lưu token
localStorage.setItem('token', response.access_token);

// Dùng trong requests
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

### **2️⃣ API_QUICK_REFERENCE.md** (Bảng Tham Khảo Nhanh)

#### 🎯 Mục Đích
- **Tra cứu nhanh** endpoint không cần mở tài liệu dài
- **Kiểm tra danh sách** tất cả endpoints một cái nhìn
- **Quick fix** - Nhanh tìm được path cần dùng

#### 📋 Nội Dung Chính
```
✅ Bảng endpoints theo module
   | Module | HTTP | Endpoint | Mục đích |
   
✅ Ví dụ cơ bản về setup
✅ Common query parameters
✅ Default response format
✅ Status codes
✅ Headers required
✅ Role-based access
```

#### 💡 Khi Nào Sử Dụng
1. **Lập trình nhanh** - Đang code không nhớ path
2. **Kiểm tra danh sách** - Liệt kê tất cả endpoints
3. **Meeting/Sync** - Cần nhanh tìm endpoint nào
4. **Mobile viewing** - Tài liệu nhỏ, dễ xem trên phone

#### 📊 Ví Dụ Bảng Tham Khảo

```
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /auth/Register | Đăng ký user |
| POST | /auth/Login | Đăng nhập |
| GET | /auth/Profile | Lấy thông tin user |
| POST | /products | Tạo sản phẩm |
| GET | /products/GetAllPagination | Danh sách sản phẩm |
| ...
```

---

### **3️⃣ API_CLIENT.ts** (TypeScript SDK - Khách Hàng API)

#### 🎯 Mục Đích
- **Tích hợp trực tiếp** - Copy & paste vào project
- **Type-safe** - Tránh lỗi kiểu dữ liệu
- **Tự động manage token** - Không phải xử lý thủ công
- **Giảm boilerplate code** - Không cần viết axios config

#### 🛠️ Chức Năng Chính
```
✅ 18 Module clients (Auth, Products, Orders, v.v.)
✅ Type-safe methods
✅ Automatic token stored in localStorage
✅ Token refresh logic built-in
✅ All CRUD operations pre-built
✅ Error handling
✅ Pagination support
✅ File upload support
✅ Real-time streaming (SSE)
```

#### 💡 Lợi Ích

**TRƯỚC (Viết thủ công):**
```javascript
const token = localStorage.getItem('token');
const response = await fetch('http://localhost:3000/products?page=1&limit=20', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
if (response.status === 401) {
  // Refresh token...
}
```

**SAU (Dùng API Client):**
```javascript
const api = new PBL6ApiClient('http://localhost:3000');
await api.login('user@example.com', 'password');
const data = await api.products.getPaginated({ page: 1, limit: 20 });
```

#### 📚 Mỗi Module Có Các Method

```typescript
api.products.getAll()                    // Lấy tất cả
api.products.getPaginated({...})         // Phân trang
api.products.getFiltered({...})          // Lọc
api.products.getById(id)                 // Chi tiết
api.products.create(data)                // Tạo mới
api.products.update(id, data)            // Cập nhật
api.products.delete(id)                  // Xóa
```

#### 💻 Ví Dụ Sử Dụng

**Setup:**
```typescript
import PBL6ApiClient from './API_CLIENT.ts';
const api = new PBL6ApiClient('http://localhost:3000');
```

**Đăng nhập:**
```typescript
await api.login('user@example.com', 'password123');
// Token tự động save vào localStorage
```

**Lấy sản phẩm:**
```typescript
const products = await api.products.getAll();
const paginated = await api.products.getPaginated({ 
  page: 1, 
  limit: 20 
});
const filtered = await api.products.getFiltered({
  page: 1,
  limit: 20,
  name: 'laptop',
  status: 'active'
});
```

**Tạo đơn hàng:**
```typescript
const order = await api.orders.create({
  userId: 1,
  totalPrice: 500000,
  status: 'pending',
  address: '123 Main St',
  phone: '0901234567',
  receiverName: 'John Doe'
});
```

**Upload ảnh:**
```typescript
const formData = new FormData();
formData.append('name', 'Product Name');
const file = document.getElementById('image').files[0];

const result = await api.images.uploadSingle(
  productId, 
  file, 
  'Product description'
);
```

#### 🔄 Token Management Tự Động

```typescript
// Login
const result = await api.login(email, password);
// ✅ access_token saved to localStorage
// ✅ refresh_token saved to localStorage

// Khi token hết hạn
await api.refreshAccessToken();
// ✅ Tự động update token mới

// Check authenticated
if (api.isAuthenticated()) {
  // Người dùng đã login
}

// Logout
api.logout();
// ✅ Xóa token khỏi localStorage
```

---

### **4️⃣ GETTING_STARTED.md** (Hướng Dẫn Bắt Đầu)

#### 🎯 Mục Đích
- **Onboarding mới** - Hướng dẫn từng bước
- **Setup project** - Làm thế nào để bắt đầu
- **Best practices** - Làm sao để code tốt
- **Troubleshooting** - Giải quyết vấn đề thường gặp

#### 📚 Nội Dung Chính
```
✅ Giải thích 4 tài liệu
✅ Quick start (2 lựa chọn)
✅ Danh sách 18 modules
✅ 20 modules endpoints
✅ Quy tắc authentication
✅ Common patterns (Get, Filter, Create, Update, Delete)
✅ Shopping flow example
✅ User management example
✅ Testing methods (cURL, Postman, TypeScript)
✅ React component example
✅ Common issues & solutions
✅ Setup checklist
✅ Best practices
```

#### 💡 Khi Nào Sử Dụng
1. **Mới join team** - Hiểu về project API
2. **Setup environment** - Biết cách cài đặt
3. **Gặp vấn đề** - Troubleshooting guide
4. **Học best practices** - Viết code tốt hơn
5. **Implement feature** - Example code

#### 🎓 Ví Dụ Hướng Dẫn

**Quick Setup:**
```bash
# 1. Install axios
npm install axios

# 2. Import client
import PBL6ApiClient from './API_CLIENT.ts';

# 3. Initialize
const api = new PBL6ApiClient('http://localhost:3000');

# 4. Login
await api.login('user@example.com', 'password');

# 5. Use any module
const products = await api.products.getAll();
```

**React Component Example:**
```typescript
import { useEffect, useState } from 'react';
import PBL6ApiClient from './API_CLIENT';

export function ProductList() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const api = new PBL6ApiClient('http://localhost:3000');

  useEffect(() => {
    async function fetch() {
      const result = await api.products.getPaginated({
        page: page,
        limit: 20
      });
      setProducts(result.products);
    }
    fetch();
  }, [page]);

  return (
    <div>
      {products.map(p => (
        <div key={p.id}>{p.name} - ₫{p.price}</div>
      ))}
    </div>
  );
}
```

---

## 🗺️ Sơ Đồ Sử Dụng

```
                      ┌─────────────────────┐
                      │  Frontend Developer │
                      └──────────┬──────────┘
                                 │
                   ┌─────────────┼─────────────┐
                   │             │             │
            ┌──────▼─────┐ ┌─────▼────────┐ ┌─▼──────────┐
            │  New to     │ │ Need quick   │ │ When coding│
            │  API Stack? │ │ reference?   │ │ frontend?  │
            └──────┬─────┘ └─────┬────────┘ └─┬──────────┘
                   │              │            │
          GETTING_STARTED.md    QUICK_REF      FULL_DOCS
                   │              │            │
                   ▼              ▼            ▼
         📚 Setup Guide      📋 1-page     📖 Complete
         📚 Examples         📋 Lookup      📖 Reference
         📚 Best Practices   📋 All APIs   📖 Examples
                   │              │            │
                   └──────────────┼────────────┘
                                  │
                                  ▼
                          📝 Implement with
                        💻 API_CLIENT.ts


                   ┌──────────────────────────┐
                   │ Every team member has    │
                   │ documentation they need  │
                   │ in format they prefer    │
                   └──────────────────────────┘
```

---

## 🎯 18 Modules Được Ghi Chép

| # | Module | Chức Năng Chính | Endpoints |
|---|--------|-----------------|-----------|
| 1 | **Auth** | Đăng ký, Đăng nhập, Profile | 8 |
| 2 | **Users** | Quản lý user | 7 |
| 3 | **Products** | Sản phẩm, Tìm kiếm | 7 |
| 4 | **Orders** | Tạo, Theo dõi, Cập nhật | 7 |
| 5 | **Order Items** | Items trong đơn | 7 |
| 6 | **Carts** | Giỏ hàng | 7 |
| 7 | **Cart Items** | Items trong giỏ | 7 |
| 8 | **Categories** | Phân loại sản phẩm | 7 |
| 9 | **Addresses** | Địa chỉ giao hàng | 7 |
| 10 | **Branches** | Chi nhánh cửa hàng | 7 |
| 11 | **Payments** | Thanh toán | 7 |
| 12 | **Favorites** | Danh sách yêu thích | 7 |
| 13 | **Reviews** | Đánh giá sản phẩm | 7 |
| 14 | **Images** | Ảnh sản phẩm, Upload | 7 |
| 15 | **Suppliers** | Nhà cung cấp | 7 |
| 16 | **Inventory** | Kho hàng | 7 |
| 17 | **Batch Products** | Lô sản phẩm | 7 |
| 18 | **Transactions** | Giao dịch ví | 8 |
| 19 | **Units** | Đơn vị tính | 7 |

**Tổng cộng: 139+ endpoints được ghi chép đầy đủ**

---

## 📊 Các Chức Năng Chính Được Ghi Chép

### ✅ Authentication (Xác Thực)
- User registration (with image upload)
- Login with JWT tokens
- Profile management
- Password reset with OTP
- Email verification
- Token refresh
- Role-based access

### ✅ Shopping Flow (Quy Trình Mua Sắm)
- Browse products with filters
- Add to cart
- Update quantity
- Create orders
- Payment processing
- Order tracking
- Delivery management

### ✅ User Management (Quản Lý User)
- User profiles
- Address management
- Favorites/Wishlist
- Order history
- Review management
- Transaction history

### ✅ Admin Features (Tính Năng Admin)
- Product management (CRUD)
- Inventory tracking
- Branch management
- Supplier management
- Batch product import
- Payment confirmation
- User management
- Order status updates

### ✅ File Uploads (Upload Tệp)
- User avatar during registration
- Product images (single & multiple)
- Branch images
- Max 10MB per file, support PNG/JPG/JPEG/GIF

### ✅ Real-time Features (Tính Năng Thời Gian Thực)
- Payment status streaming (SSE)
- Real-time payment updates
- WebSocket support (Socket.io)

### ✅ Pagination & Filtering (Phân Trang & Lọc)
- All list endpoints support `page` & `limit`
- Filter by fields (name, status, category, v.v.)
- Sort & search functionality
- Count results for pagination

### ✅ Error Handling (Xử Lý Lỗi)
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 500 Internal Server Error
- Detailed error messages

### ✅ Best Practices (Thực Hành Tốt Nhất)
- JWT token management
- Refresh token logic
- CORS handling
- Rate limiting (10 req/sec recommended)
- Input validation
- Error recovery

---

## 🔄 Workflow Thực Tế

### Scenario 1: Mới Tích Hợp API

```
1. Đọc GETTING_STARTED.md
   ↓
2. Copy API_CLIENT.ts vào project
   ↓
3. npm install axios
   ↓
4. const api = new PBL6ApiClient(...)
   ↓
5. await api.login(email, password)
   ↓
6. Dùng các modules: api.products, api.orders, v.v.
   ↓
7. Tham khảo FULL DOCS nếu cần chi tiết
```

### Scenario 2: Fix Bug

```
1. Gặp lỗi khi gọi API
   ↓
2. Mở QUICK_REFERENCE tìm endpoint
   ↓
3. So sánh yêu cầu/response với FULL_DOCS
   ↓
4. Kiểm tra API_CLIENT implementation
   ↓
5. Sửa lỗi
```

### Scenario 3: Thêm Feature Mới

```
1. Định nghĩa requirement
   ↓
2. QUICK_REFERENCE → Tìm endpoint cần
   ↓
3. FULL_DOCS → Chi tiết params & response
   ↓
4. API_CLIENT → Gọi hàm sẵn
   ↓
5. GETTING_STARTED → Best practices
   ↓
6. Code feature
```

---

## 🎓 Ví Dụ Các Tình Huống Sử Dụng

### 📱 Trang Đăng Nhập

**Tài liệu Cần:**
- QUICK_REFERENCE: Tìm endpoint `/auth/Login`
- FULL_DOCS: Xem request/response format
- API_CLIENT: Dùng `api.login()`

**Code:**
```typescript
async function handleLogin(email, password) {
  try {
    await api.login(email, password);
    redirectTo('/dashboard');
  } catch (error) {
    showError('Login failed: ' + error.message);
  }
}
```

### 🛍️ Trang Danh Sách Sản Phẩm

**Tài liệu Cần:**
- QUICK_REFERENCE: `/products/FilterPagination`
- FULL_DOCS: Query parameters, pagination
- API_CLIENT: `api.products.getFiltered()`

**Code:**
```typescript
async function loadProducts(page, filters) {
  const result = await api.products.getFiltered({
    page: page,
    limit: 20,
    ...filters  // name, status, categoryId
  });
  setProducts(result.products);
  setTotal(result.countProducts);
}
```

### 🛒 Giỏ Hàng

**Tài liệu Cần:**
- QUICK_REFERENCE: `/carts`, `/cart-items`
- FULL_DOCS: Create, update, delete operations
- API_CLIENT: `api.cartItems.*`

**Code:**
```typescript
// Add to cart
await api.cartItems.create({
  cartId: userCart.id,
  productId: productId,
  quantity: quantity
});

// Update quantity
await api.cartItems.update(itemId, { quantity: newQty });

// Remove item
await api.cartItems.delete(itemId);
```

### 📦 Checkout & Order

**Tài liệu Cần:**
- QUICK_REFERENCE: `/orders`, `/payments`
- FULL_DOCS: Order creation, payment flow
- API_CLIENT: `api.orders.create()`, `api.payments.create()`

**Code:**
```typescript
// Create order
const order = await api.orders.create({
  userId: user.id,
  totalPrice: totalAmount,
  status: 'pending',
  address: selectedAddress.addressLine,
  phone: selectedAddress.phone,
  receiverName: selectedAddress.receiverName
});

// Process payment
const payment = await api.payments.create({
  orderId: order.id,
  method: 'credit_card',
  amount: totalAmount
});
```

### ⭐ Đánh Giá Sản Phẩm

**Tài liệu Cần:**
- QUICK_REFERENCE: `/reviews`
- FULL_DOCS: Review creation with rating
- API_CLIENT: `api.reviews.create()`

**Code:**
```typescript
await api.reviews.create({
  productId: productId,
  userId: currentUser.id,
  rating: rating,  // 1-5
  comment: userComment
});
```

---

## 💼 Cho Team Lead / Manager

### 📈 Lợi Ích Của Bộ Tài Liệu

| Lợi Ích | Chi Tiết |
|---------|----------|
| ⏱️ **Tiết kiệm thời gian** | Không phải hỏi backend mỗi khi cần endpoint |
| 🎯 **Onboarding nhanh** | Người mới có thể code ngay trong 30 phút |
| 🐛 **Ít bug** | Type-safe client, auto token management |
| 📚 **Documentation duy nhất** | Tất cả ở một chỗ, dễ maintain |
| 🔄 **Dễ cập nhật** | Khi backend thay đổi, update và share |
| 👥 **Team communication** | Rõ ràng endpoint gì làm gì |
| 🚀 **Code review dễ** | Biết code đúng API hay không |
| 💡 **Knowledge sharing** | Mọi người hiểu cách dùng |

---

## 🔗 Mối Liên Hệ Giữa Các Tài Liệu

```
GETTING_STARTED.md
     ↓
     Giới thiệu ← Chọn 1 trong 2 ← Đọc trước
     ↓
     ├─→ Dùng API_CLIENT.ts? ─→ Implement
     │        ↓
     │   Cần chi tiết? ──→ FULL_DOCS
     │
     └─→ Tự viết code? ───→ QUICK_REFERENCE
              ↓
         Cần ví dụ? ────→ FULL_DOCS
```

---

## 📞 Tài Liệu Ref Nhanh

| Câu Hỏi | Tài Liệu |
|--------|-----------|
| Endpoint nào dùng cho...? | QUICK_REFERENCE |
| Cách gọi API như thế nào? | API_CLIENT examples |
| Response format là gì? | FULL_DOCS |
| Params nào là bắt buộc? | FULL_DOCS |
| Làm thế để setup? | GETTING_STARTED |
| Có ví dụ React không? | GETTING_STARTED |
| Error này có nghĩa gì? | FULL_DOCS (Error section) |
| Gọi sai cú pháp thế nào mà lỗi? | FULL_DOCS |
| Setup pagination? | QUICK_REFERENCE hoặc API_CLIENT |
| Upload ảnh ở đâu? | FULL_DOCS (Images section) |

---

## 🎁 Bonus: Các Feature Được Hỗ Trợ

### 🔐 Bảo Mật
```
✅ JWT Authentication
✅ Token refresh automatic
✅ Password reset with OTP
✅ Email verification
✅ Role-based access (USER, ADMIN, STAFF)
✅ Protected endpoints
```

### 📊 Dữ Liệu
```
✅ Pagination support
✅ Filtering & search
✅ Sorting
✅ Counting results
✅ Batch operations
```

### 🎯 Tính Năng
```
✅ Real-time updates (SSE)
✅ File uploads
✅ Wallet transactions
✅ Order tracking
✅ Product reviews
✅ Favorites
✅ Inventory management
```

### 🛠️ Developer Experience
```
✅ Type-safe (TypeScript)
✅ Auto token management
✅ Built-in error handling
✅ Automatic pagination
✅ Filtering helpers
✅ Copy-paste ready
```

---

## 📝 Tóm Tắt

| Tài Liệu | Mục Đích | Ai Dùng | Khi Nào |
|---------|----------|---------|---------|
| **GETTING_STARTED** | Hướng dẫn bắt đầu | Mới join, Team lead | Setup, Onboarding |
| **QUICK_REFERENCE** | Tra cứu nhanh | Mọi người | Đang code, Cần tìm endpoint |
| **FULL_DOCS** | Chi tiết đầy đủ | Developer | Cần hiểu rõ param, response |
| **API_CLIENT.ts** | Implement sẵn | Developer | Tích hợp vào project |

---

**✅ Bộ tài liệu này cung cấp mọi thứ cần thiết để team frontend tích hợp API một cách chuyên nghiệp, nhanh chóng, và hiệu quả!** 🚀
