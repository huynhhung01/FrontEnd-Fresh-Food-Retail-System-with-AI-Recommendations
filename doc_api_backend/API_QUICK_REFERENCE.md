# 🚀 API Quick Reference Guide

**Base URL:** `http://localhost:3000`

---

## Authentication

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/auth/Register` | Register with profile image |
| POST | `/auth/Login` | Login & get tokens |
| POST | `/auth/refresh-token` | Refresh access token |
| GET | `/auth/Profile` | Get current user profile |
| POST | `/auth/request-password-reset` | Send password reset OTP |
| POST | `/auth/reset-password` | Reset password |
| POST | `/auth/request-verify-user-register-otp` | Send email verification OTP |
| POST | `/auth/verify-user-register-otp` | Verify email |

---

## Users

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/user/createUser` | Create user (Admin) |
| GET | `/user` | Get all users |
| GET | `/user/GetAllPagination` | Paginated users |
| GET | `/user/FilterPagination` | Filter users |
| GET | `/user/:id` | Get user by ID |
| PATCH | `/user/update/:id` | Update user |
| DELETE | `/user/:id` | Delete user |

---

## Products

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/products` | Create product (Admin) |
| GET | `/products` | Get all products |
| GET | `/products/GetAllPagination` | Paginated products |
| GET | `/products/FilterPagination` | Filter products |
| GET | `/products/:id` | Get product details |
| PATCH | `/products/update/:id` | Update product |
| DELETE | `/products/:id` | Delete product |

---

## Categories

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/Categorys` | Create category (Admin) |
| GET | `/Categorys` | Get all categories |
| GET | `/Categorys/GetAllPagination` | Paginated categories |
| GET | `/Categorys/FilterPagination` | Filter categories |
| GET | `/Categorys/:id` | Get category details |
| PATCH | `/Categorys/update/:id` | Update category |
| DELETE | `/Categorys/:id` | Delete category |

---

## Shopping Cart

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/carts` | Create cart |
| GET | `/carts` | Get all carts |
| GET | `/carts/GetAllPagination` | Paginated carts |
| GET | `/carts/FilterPagination` | Filter carts |
| GET | `/carts/:id` | Get cart by ID |
| PATCH | `/carts/update/:id` | Update cart |
| DELETE | `/carts/:id` | Delete cart |
| POST | `/cart-items` | Add item to cart |
| GET | `/cart-items` | Get all cart items |
| GET | `/cart-items/GetAllPagination` | Paginated cart items |
| GET | `/cart-items/FilterPagination` | Filter cart items |
| GET | `/cart-items/:id` | Get cart item by ID |
| PATCH | `/cart-items/update/:id` | Update cart item |
| DELETE | `/cart-items/:id` | Remove item from cart |

---

## Orders

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/orders` | Create order |
| GET | `/orders` | Get all orders |
| GET | `/orders/GetAllPagination` | Paginated orders |
| GET | `/orders/FilterPagination` | Filter orders |
| GET | `/orders/:id` | Get order details |
| PATCH | `/orders/update/:id` | Update order status |
| DELETE | `/orders/:id` | Delete order |
| POST | `/order-items` | Add item to order |
| GET | `/order-items` | Get all order items |
| GET | `/order-items/GetAllPagination` | Paginated order items |
| GET | `/order-items/FilterPagination` | Filter order items |
| GET | `/order-items/:id` | Get order item by ID |
| PATCH | `/order-items/update/:id` | Update order item |
| DELETE | `/order-items/:id` | Delete order item |

---

## Payments

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/payments` | Create payment |
| GET | `/payments` | Get all payments |
| GET | `/payments/GetAllPagination` | Paginated payments |
| GET | `/payments/FilterPagination` | Filter payments |
| GET | `/payments/:id` | Get payment by ID |
| PATCH | `/payments/update/:id` | Update payment status |
| DELETE | `/payments/:id` | Delete payment |

---

## Addresses

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/address` | Create address |
| GET | `/address` | Get all addresses |
| GET | `/address/GetAllPagination` | Paginated addresses |
| GET | `/address/FilterPagination` | Filter addresses |
| GET | `/address/:id` | Get address by ID |
| PATCH | `/address/update/:id` | Update address |
| DELETE | `/address/:id` | Delete address |

---

## Favorites

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/favourites` | Add to favorites |
| GET | `/favourites` | Get all favorites |
| GET | `/favourites/GetAllPagination` | Paginated favorites |
| GET | `/favourites/FilterPagination` | Filter favorites |
| GET | `/favourites/:id` | Get favorite by ID |
| PATCH | `/favourites/:id` | Update favorite |
| DELETE | `/favourites/:id` | Remove from favorites |

---

## Reviews

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/reviews` | Create review |
| GET | `/reviews` | Get all reviews |
| GET | `/reviews/GetAllPagination` | Paginated reviews |
| GET | `/reviews/FilterPagination` | Filter reviews |
| GET | `/reviews/:id` | Get review by ID |
| PATCH | `/reviews/:id` | Update review |
| DELETE | `/reviews/:id` | Delete review |

---

## Images

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/images/createImage` | Upload single image |
| POST | `/images/createMutipleImage` | Upload multiple images |
| GET | `/images` | Get all images |
| GET | `/images/:id` | Get image by ID |
| GET | `/images/ProductId/:id` | Get product images |
| PATCH | `/images/:id` | Update image |
| DELETE | `/images/:id` | Delete image |

---

## Branches

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/branchs` | Create branch |
| GET | `/branchs` | Get all branches |
| GET | `/branchs/GetAllPagination` | Paginated branches |
| GET | `/branchs/FilterPagination` | Filter branches |
| GET | `/branchs/:id` | Get branch details |
| PATCH | `/branchs/update/:id` | Update branch |
| DELETE | `/branchs/:id` | Delete branch |

---

## Inventory

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/inventorys` | Create inventory record |
| GET | `/inventorys` | Get all inventory |
| GET | `/inventorys/GetAllPagination` | Paginated inventory |
| GET | `/inventorys/FilterPagination` | Filter inventory |
| GET | `/inventorys/:id` | Get inventory by ID |
| PATCH | `/inventorys/update/:id` | Update inventory |
| DELETE | `/inventorys/:id` | Delete inventory |

---

## Batch Products

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/batch-products` | Create batch |
| GET | `/batch-products` | Get all batches |
| GET | `/batch-products/GetAllPagination` | Paginated batches |
| GET | `/batch-products/FilterPagination` | Filter batches |
| GET | `/batch-products/:id` | Get batch by ID |
| PATCH | `/batch-products/update/:id` | Update batch |
| DELETE | `/batch-products/:id` | Delete batch |

---

## Suppliers

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/suppliers` | Create supplier |
| GET | `/suppliers` | Get all suppliers |
| GET | `/suppliers/GetAllPagination` | Paginated suppliers |
| GET | `/suppliers/FilterPagination` | Filter suppliers |
| GET | `/suppliers/:id` | Get supplier details |
| PATCH | `/suppliers/update/:id` | Update supplier |
| DELETE | `/suppliers/:id` | Delete supplier |

---

## Transactions

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/transactions/InOutcoin` | Create coin transaction |
| POST | `/transactions/RutTien` | Create withdrawal |
| POST | `/transactions/UpdateBalanceRutTien/:id` | Update withdrawal balance |
| POST | `/transactions/CancelRutTien/:id` | Cancel withdrawal |
| GET | `/transactions/FilterPagination` | Filter transactions |
| GET | `/transactions/status/:id` | Get payment status |
| GET | `/transactions/stream/:id` | SSE payment stream |
| GET | `/transactions/simulate/:id` | Simulate payment |

---

## Units

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/units` | Create unit |
| GET | `/units` | Get all units |
| GET | `/units/GetAllPagination` | Paginated units |
| GET | `/units/FilterPagination` | Filter units |
| GET | `/units/:id` | Get unit by ID |
| PATCH | `/units/update/:id` | Update unit |
| DELETE | `/units/:id` | Delete unit |

---

## Basic Setup in Frontend

### 1. Login & Get Token
```javascript
const response = await fetch('http://localhost:3000/auth/Login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const data = await response.json();
// data.access_token, data.refresh_token
localStorage.setItem('token', data.access_token);
```

### 2. Use Token in Requests
```javascript
const token = localStorage.getItem('token');
const response = await fetch('http://localhost:3000/products', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### 3. Handle Pagination
```javascript
// page=1, limit=20
const response = await fetch('http://localhost:3000/products/GetAllPagination?page=1&limit=20', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const data = await response.json();
// data.products, data.countProducts
```

### 4. Filter Data
```javascript
const params = new URLSearchParams({
  page: 1,
  limit: 20,
  name: 'laptop',
  status: 'active'
});

const response = await fetch(`http://localhost:3000/products/FilterPagination?${params}`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### 5. Upload Image
```javascript
const formData = new FormData();
formData.append('name', 'New Product');
formData.append('price', 299000);
formData.append('file', imageFile);

const response = await fetch('http://localhost:3000/branchs', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});
```

---

## Common Query Parameters

| Parameter | Usage | Example |
|-----------|-------|---------|
| `page` | Pagination page number | `?page=1` |
| `limit` | Items per page | `?limit=20` |
| `name` | Search by name | `?name=laptop` |
| `status` | Filter by status | `?status=active` |
| `userId` | Filter by user | `?userId=1` |
| `productId` | Filter by product | `?productId=5` |
| `categoryId` | Filter by category | `?categoryId=3` |
| `branchId` | Filter by branch | `?branchId=2` |

---

## Default Response Format

**Success:**
```json
{
  "id": 1,
  "name": "Item Name",
  "createdAt": "2024-04-07T10:30:00Z",
  "updatedAt": "2024-04-07T10:30:00Z"
}
```

**List:**
```json
{
  "items": [...],
  "count<Type>": 100
}
```

**Error:**
```json
{
  "statusCode": 400,
  "message": "Error message",
  "error": "Bad Request"
}
```

---

## Headers Required

| Endpoint Type | Header | Value |
|---------------|--------|-------|
| Protected API | `Authorization` | `Bearer <token>` |
| File Upload | `Content-Type` | `multipart/form-data` |
| JSON Request | `Content-Type` | `application/json` |

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created |
| 204 | No Content - Successful DELETE |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing/invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 500 | Server Error |

---

## Role-Based Access

- **USER**: Can view products, create orders, manage own cart
- **STAFF**: Can manage inventory, view orders
- **ADMIN**: Full access to all endpoints

Most write operations require `@UseGuards(JwtAuthGuard)` + appropriate role.

---

**Quick Links:**
- Full API Docs: See `API_DOCUMENTATION.md`
- Backend File: `src/` folder in repository
- Database: TiDB Cloud (MySQL compatible)
