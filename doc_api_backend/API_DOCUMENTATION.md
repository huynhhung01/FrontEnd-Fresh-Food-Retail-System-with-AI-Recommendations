# ðŸ›ï¸ PBL6 Project - API Documentation

**Backend URL:** `http://localhost:3000` (Development)

**Authentication:** JWT Bearer Token

---

## ðŸ“‹ Table of Contents

1. [FindOne/Filter Relations (Updated)](#findonefilter-relations-updated)
2. [Response Format (Updated)](#response-format-updated)
3. [Authentication](#authentication)
4. [User Management](#user-management)
5. [Products](#products)
6. [Categories](#categories)
7. [Shopping Cart](#shopping-cart)
8. [Orders](#orders)
9. [Payments](#payments)
10. [Branches](#branches)
11. [Suppliers](#suppliers)
12. [Reviews](#reviews)
13. [Favorites](#favorites)
14. [Addresses](#addresses)
15. [Images](#images)
16. [Inventory](#inventory)
17. [Batch Products](#batch-products)
18. [Transactions](#transactions)
19. [Units](#units)

---

## FindOne/Filter Relations (Updated)

Phan nay cap nhat theo code hien tai cho tat ca endpoint `findOne` va `FilterPagination` (hoac filter tuong duong). Frontend can map theo dung relation duoi day de tranh thieu du lieu long nhau.

### Quy uoc
- `findOne`: endpoint `GET /:id` cua module
- `filter`: endpoint `GET /FilterPagination`
- `none`: khong load relation (chi tra ve field cua bang chinh)

| Module | findOne Endpoint | findOne Relations | Filter Endpoint | Filter Relations |
|---|---|---|---|---|
| products | `GET /products/:id` | `category`, `unit`, `images` | `GET /products/FilterPagination` | `category` |
| orders | `GET /orders/:id` | `user`, `branch` | `GET /orders/FilterPagination` | `user`, `branch` |
| user | `GET /user/:id` | none | `GET /user/FilterPagination` | none |
| carts | `GET /carts/:id` | `user` | `GET /carts/FilterPagination` | `user` |
| cart-items | `GET /cart-items/:id` | `cart`, `product` | `GET /cart-items/FilterPagination` | `cart`, `product` |
| order-items | `GET /order-items/:id` | `order`, `product` | `GET /order-items/FilterPagination` | `order`, `product` |
| favourites | `GET /favourites/:id` | `user`, `product` | `GET /favourites/FilterPagination` | `product` |
| reviews | `GET /reviews/:id` | none | `GET /reviews/FilterPagination` | `product`, `user` |
| address | `GET /address/:id` | `user` | `GET /address/FilterPagination` | none |
| categorys | `GET /Categorys/:id` | none | `GET /Categorys/FilterPagination` | none |
| branchs | `GET /branchs/:id` | none | `GET /branchs/FilterPagination` | none |
| suppliers | `GET /suppliers/:id` | none | `GET /suppliers/FilterPagination` | none |
| units | `GET /units/:id` | none | `GET /units/FilterPagination` | none |
| images | `GET /images/:id` | `product` | none | none |
| inventorys | `GET /inventorys/:id` | `branch`, `product` | `GET /inventorys/FilterPagination` | `branch`, `product` |
| batch-products | `GET /batch-products/:id` | `product`, `branch`, `supplier` | `GET /batch-products/FilterPagination` | `product`, `branch`, `supplier` |
| payments | `GET /payments/:id` | `order` | `GET /payments/FilterPagination` | `order` |
| transactions | none (controller khong mo `GET /transactions/:id`) | none | `GET /transactions/FilterPagination` | `account` |
| refresh-tokens | `GET /refresh-tokens/:id` (stub) | none | none | none |

### Luu y quan trong cho frontend
- O cung mot module, `findOne` va `filter` co the tra ve relation khac nhau.
- Vi du `products`: `findOne` co `unit`, `images` nhung `filter` chi join `category`.
- Vi du `favourites`: `findOne` co `user + product`, nhung `filter` chi co `product`.
- Vi du `reviews`: `findOne` khong include relation, nhung `filter` include `product + user`.
- Neu frontend can du lieu relation ma endpoint hien tai khong tra ve, can goi bo sung endpoint lien quan hoac de nghi backend mo rong query.

---

## Response Format (Updated)

Backend hien tai tra ve theo wrapper `ResponseData<T>` o nhieu endpoint controller.

Ghi chu khi doc cac section ben duoi:
- Cac block JSON trong tung endpoint duoc xem la payload chinh (`data`).
- Response thuc te tu backend la payload do, duoc boc boi `message` va `statusCode` theo mau `ResponseData`.

### 1) Standard success envelope

```json
{
  "data": {},
  "message": "SUCCESS",
  "statusCode": 200
}
```

### 2) Standard list envelope (FilterPagination)

```json
{
  "data": {
    "<modulePlural>": [],
    "count<ModulePlural>": 0
  },
  "message": "SUCCESS",
  "statusCode": 200
}
```

### 3) findOne / filter responses by module (relation-aware)

#### Products

`GET /products/:id` (`category`, `unit`, `images`):

```json
{
  "data": {
    "productId": 1,
    "name": "Cafe Arabica",
    "price": 120000,
    "category": { "CategoryEntityId": 2, "name": "Coffee" },
    "unit": { "unitId": 1, "name": "hop" },
    "images": [
      { "imageId": 10, "imageURL": "https://..." }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

`GET /products/FilterPagination` (chi co `category`):

```json
{
  "data": {
    "products": [
      {
        "productId": 1,
        "name": "Cafe Arabica",
        "category": { "CategoryEntityId": 2, "name": "Coffee" }
      }
    ],
    "countProducts": 1
  },
  "message": "SUCCESS",
  "statusCode": 200
}
```

#### Orders

`GET /orders/:id` va `GET /orders/FilterPagination` deu co `user`, `branch`:

```json
{
  "data": {
    "orderId": 1001,
    "status": "pending",
    "user": { "userId": 5, "fullName": "Nguyen Van A" },
    "branch": { "branchId": 2, "name": "CN Da Nang" },
  "message": "SUCCESS",
  "statusCode": 200
}
```

#### Carts / CartItems / OrderItems

`GET /carts/:id`, `GET /carts/FilterPagination` -> `user`.

`GET /cart-items/:id`, `GET /cart-items/FilterPagination` -> `cart`, `product`.

`GET /order-items/:id`, `GET /order-items/FilterPagination` -> `order`, `product`.

```json
{
  "data": {
    "cartItemId": 9,
    "quantity": 2,
    "cart": { "cartId": 3 },
    "product": { "productId": 1, "name": "Cafe Arabica" },
  "message": "SUCCESS",
  "statusCode": 200
}
```

#### Favourites

`GET /favourites/:id` -> `user`, `product`.

`GET /favourites/FilterPagination` -> chi `product`.

```json
{
  "data": {
    "favouriteId": 7,
    "statusFavourite": 1,
    "product": { "productId": 1, "name": "Cafe Arabica" },
  "message": "SUCCESS",
  "statusCode": 200
}
```

#### Reviews

`GET /reviews/:id` -> khong relation.

`GET /reviews/FilterPagination` -> `product`, `user`.

```json
{
  "data": {
    "reviews": [
      {
        "reviewId": 11,
        "rating": 5,
        "comment": "Tot",
        "product": { "productId": 1, "name": "Cafe Arabica" },
        "user": { "userId": 5, "fullName": "Nguyen Van A" }
      }
    ],
    "countReviews": 1
  },
  "message": "SUCCESS",
  "statusCode": 200
}
```

#### Address

`GET /address/:id` -> `user`.

`GET /address/FilterPagination` -> khong relation.

#### Images

`GET /images/:id` -> `product`.

`GET /images/ProductId/:id` -> danh sach image theo product, khong explicit relation join.

#### Inventory

`GET /inventorys/:id` va `GET /inventorys/FilterPagination` -> `branch`, `product`.

#### Batch Products

`GET /batch-products/:id` va `GET /batch-products/FilterPagination` -> `product`, `branch`, `supplier`.

#### Payments

`GET /payments/:id` va `GET /payments/FilterPagination` -> `order`.

#### Modules khong load relation o findOne/filter

- user
- categorys
- branchs
- suppliers
- units

Response cua nhom nay se la object bang chinh (khong nested relation).

#### Transactions

Controller khong mo `GET /transactions/:id` CRUD theo entity. Endpoint can map la `GET /transactions/FilterPagination` va co relation `account`.

```json
{
  "data": {
    "transactions": [
      {
        "transactionId": 301,
        "status": "SUCCESS",
        "transaction_content": "MWL ... NAPTIEN ...",
        "account": { "id": 9 }
      }
    ],
    "countTransaction": 1
  },
  "message": "SUCCESS",
  "statusCode": 200
}
```

### 4) Error envelope (tham khao)

```json
{
  "data": null,
  "message": "Not Found",
  "statusCode": 404
}
```

---

## Authentication

### ðŸ” Register User
**POST** `/auth/Register`

Upload user profile with image during registration.

**Request (multipart/form-data):**
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "passWord": "SecurePass123",
  "phoneNumber": "0901234567",
  "address": "123 Main St",
  "birthDay": "1990-01-15",
  "gender": "male",
  "file": <image_file>
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "fullName": "John Doe",
      "email": "john@example.com",
      "phoneNumber": "0901234567",
      "address": "123 Main St",
      "birthDay": "1990-01-15",
      "gender": "male",
      "avatar": "image_url",
      "role": "USER",
      "isActive": true
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ”‘ Login
**POST** `/auth/Login`

**Request:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "fullName": "John Doe",
        "email": "john@example.com",
        "role": "USER"
      }
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

**Usage in subsequent requests:**
```
Authorization: Bearer <access_token>
```

---

### ðŸ”„ Refresh Token
**POST** `/auth/refresh-token`

**Request:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "access_token": "new_access_token",
      "refresh_token": "new_refresh_token"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“‹ Get User Profile
**GET** `/auth/Profile`

Requires: `Authorization: Bearer <token>`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "fullName": "John Doe",
      "email": "john@example.com",
      "phoneNumber": "0901234567",
      "avatar": "image_url",
      "role": "USER",
      "isActive": true
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Request Password Reset
**POST** `/auth/request-password-reset`

Send OTP to email for password reset.

**Request:**
```json
{
  "email": "john@example.com"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "OTP sent to email"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Reset Password
**POST** `/auth/reset-password`

**Request:**
```json
{
  "email": "john@example.com",
  "otp": "123456",
  "newPassword": "NewPass456"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Password reset successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“§ Request Email Verification OTP
**POST** `/auth/request-verify-user-register-otp`

**Request:**
```json
{
  "email": "john@example.com"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "OTP sent to email"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœ… Verify Email with OTP
**POST** `/auth/verify-user-register-otp`

**Request:**
```json
{
  "email": "john@example.com",
  "otp": "123456"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Email verified successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## User Management

### ðŸ‘¥ Get All Users
**GET** `/user`

Returns all users in the system.

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "fullName": "John Doe",
        "email": "john@example.com",
        "phoneNumber": "0901234567",
        "role": "USER",
        "isActive": true
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Users
**GET** `/user/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)

**Response (200, ResponseData):**
```json
{
  "data": {
      "users": [
        {
          "id": 1,
          "fullName": "John Doe",
          "email": "john@example.com",
          "role": "USER"
        }
      ],
      "countUsers": 50
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Users with Pagination
**GET** `/user/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `fullName` (string, optional): Filter by full name
- `email` (string, optional): Filter by email
- `phoneNumber` (string, optional): Filter by phone
- `role` (string, optional): Filter by role (USER, ADMIN, STAFF)
- `isActive` (boolean, optional): Filter by active status

**Response (200, ResponseData):**
```json
{
  "data": {
      "users": [...],
      "countUser": 5
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ‘¤ Get User by ID
**GET** `/user/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "fullName": "John Doe",
      "email": "john@example.com",
      "phoneNumber": "0901234567",
      "gender": "male",
      "isActive": true
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âž• Create User (Admin only)
**POST** `/user/createUser`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request (multipart/form-data):**
```json
{
  "fullName": "Jane Doe",
  "email": "jane@example.com",
  "passWord": "Pass123",
  "phoneNumber": "0912345678",
  "address": "456 Oak St",
  "birthDay": "1995-05-20",
  "gender": "female",
  "role": "STAFF",
  "file": <image_file>
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 2,
      "fullName": "Jane Doe",
      "email": "jane@example.com",
      "role": "STAFF"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### âœï¸ Update User
**PATCH** `/user/update/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "fullName": "John Updated",
  "phoneNumber": "0909999999",
  "address": "789 Pine St"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "fullName": "John Updated",
      "phoneNumber": "0909999999"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete User
**DELETE** `/user/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "User deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Products

### ðŸª Get All Products
**GET** `/products`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "name": "Product Name",
        "description": "Product description",
        "price": 299000,
        "urlImage": "image_url",
        "title": "Product Title",
        "starAvg": 4.5,
        "reviewCount": 12,
        "status": "active"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Products
**GET** `/products/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "products": [...],
      "countProducts": 100
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Products with Pagination
**GET** `/products/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `name` (string, optional): Filter by product name
- `status` (string, optional): Filter by status (active, inactive)
- `categoryId` (number, optional): Filter by category

**Response (200, ResponseData):**
```json
{
  "data": {
      "products": [...],
      "countProducts": 25
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ›ï¸ Get Product by ID
**GET** `/products/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Product Name",
      "description": "Detailed description",
      "title": "Product Title",
      "price": 299000,
      "urlImage": "image_url",
      "categoryId": 5,
      "status": "active",
      "starAvg": 4.5,
      "reviewCount": 12
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âž• Create Product
**POST** `/products`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "New Product",
  "description": "Product description",
  "price": 299000,
  "urlImage": "https://example.com/image.jpg",
  "title": "Product Title",
  "categoryId": 5,
  "status": "active"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 101,
      "name": "New Product",
      "price": 299000,
      "status": "active"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### âœï¸ Update Product
**PATCH** `/products/update/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "Updated Product Name",
  "price": 349000,
  "status": "active"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Updated Product Name",
      "price": 349000
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Product
**DELETE** `/products/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Product deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Categories

### ðŸ“š Get All Categories
**GET** `/Categorys`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "name": "Electronics",
        "parentId": null
      },
      {
        "id": 2,
        "name": "Smartphones",
        "parentId": 1
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Categories
**GET** `/Categorys/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "CategoryEntitys": [...],
      "countCategoryEntitys": 20
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Categories
**GET** `/Categorys/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `name` (string, optional): Filter by name
- `parentId` (number, optional): Filter by parent category

**Response (200, ResponseData):**
```json
{
  "data": {
      "Categorys": [...],
      "countCategorys": 5
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“‚ Get Category by ID
**GET** `/Categorys/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Electronics",
      "parentId": null
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âž• Create Category
**POST** `/Categorys`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "New Category",
  "parentId": null
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 10,
      "name": "New Category",
      "parentId": null
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### âœï¸ Update Category
**PATCH** `/Categorys/update/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "Updated Category Name"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Updated Category Name"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Category
**DELETE** `/Categorys/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Category deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Shopping Cart

### ðŸ›’ Create Cart
**POST** `/carts`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userId": 1
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ›’ Get All Carts
**GET** `/carts`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "userId": 1,
        "createdAt": "2024-04-07T10:30:00Z"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Carts
**GET** `/carts/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "carts": [...],
      "countCarts": 50
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Carts
**GET** `/carts/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `userId` (number, optional): Filter by user ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "carts": [...],
      "countCarts": 1
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ›’ Get Cart by ID
**GET** `/carts/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "cartItems": [
        {
          "id": 10,
          "productId": 5,
          "quantity": 2,
          "price": 299000
        }
      ]
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Cart
**PATCH** `/carts/update/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userId": 1
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Cart
**DELETE** `/carts/:id`

Requires: `Authorization: Bearer <token>`

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Cart deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Cart Items

### âž• Add Item to Cart
**POST** `/cart-items`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "cartId": 1,
  "productId": 5,
  "quantity": 2
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 10,
      "cartId": 1,
      "productId": 5,
      "quantity": 2,
      "price": 299000
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ›’ Get All Cart Items
**GET** `/cart-items`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 10,
        "cartId": 1,
        "productId": 5,
        "quantity": 2,
        "price": 299000
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Cart Items
**GET** `/cart-items/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "cartItems": [...],
      "countCartItems": 30
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Cart Items
**GET** `/cart-items/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `cartId` (number, optional): Filter by cart ID
- `productId` (number, optional): Filter by product ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "cartItems": [...],
      "countCartItems": 2
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ›ï¸ Get Cart Item by ID
**GET** `/cart-items/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 10,
      "cartId": 1,
      "productId": 5,
      "quantity": 2
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Cart Item
**PATCH** `/cart-items/update/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "quantity": 3
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 10,
      "cartId": 1,
      "productId": 5,
      "quantity": 3
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Remove Item from Cart
**DELETE** `/cart-items/:id`

Requires: `Authorization: Bearer <token>`

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Cart item deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Orders

### ðŸ“¦ Create Order
**POST** `/orders`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userId": 1,
  "branchId": 2,
  "totalPrice": 598000,
  "status": "pending",
  "address": "123 Main St, District 1, HCMC",
  "phone": "0901234567",
  "receiverName": "John Doe",
  "deliveryTime": "2024-04-08T14:00:00Z",
  "note": "Please deliver in morning"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "totalPrice": 598000,
      "status": "pending",
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ“¦ Get All Orders
**GET** `/orders`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "userId": 1,
        "totalPrice": 598000,
        "status": "pending"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Orders
**GET** `/orders/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "orders": [...],
      "countOrders": 150
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Orders
**GET** `/orders/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `status` (string, optional): pending, processing, shipped, delivered, cancelled
- `userId` (number, optional): Filter by user ID
- `branchId` (number, optional): Filter by branch
- `receiverName` (string, optional): Filter by receiver name
- `phone` (string, optional): Filter by phone

**Response (200, ResponseData):**
```json
{
  "data": {
      "orders": [...],
      "countOrders": 10
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“¦ Get Order by ID
**GET** `/orders/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "totalPrice": 598000,
      "status": "pending",
      "address": "123 Main St",
      "phone": "0901234567",
      "receiverName": "John Doe",
      "orderItems": [
        {
          "id": 1,
          "productId": 5,
          "quantity": 2,
          "price": 299000
        }
      ]
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Order
**PATCH** `/orders/update/:id`

Requires: `Authorization: Bearer <token>` (Admin/Staff role)

**Request:**
```json
{
  "status": "shipped",
  "note": "Order shipped"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "status": "shipped",
      "updatedAt": "2024-04-07T11:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Order
**DELETE** `/orders/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Order deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Order Items

### âž• Add Item to Order
**POST** `/order-items`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "orderId": 1,
  "productId": 5,
  "quantity": 2,
  "price": 299000
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "orderId": 1,
      "productId": 5,
      "quantity": 2,
      "price": 299000
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ“‹ Get All Order Items
**GET** `/order-items`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "orderId": 1,
        "productId": 5,
        "quantity": 2
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Order Items
**GET** `/order-items/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "orderItems": [...],
      "countOrderItems": 200
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Order Items
**GET** `/order-items/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `orderId` (number, optional): Filter by order ID
- `productId` (number, optional): Filter by product ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "orderItems": [...],
      "countOrderItems": 5
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“¦ Get Order Item by ID
**GET** `/order-items/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "orderId": 1,
      "productId": 5,
      "quantity": 2,
      "price": 299000
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Order Item
**PATCH** `/order-items/update/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "quantity": 3,
  "price": 299000
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "quantity": 3
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Order Item
**DELETE** `/order-items/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Order item deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Payments

### ðŸ’³ Create Payment
**POST** `/payments`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "orderId": 1,
  "method": "credit_card",
  "amount": 598000,
  "status": "pending"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "orderId": 1,
      "method": "credit_card",
      "amount": 598000,
      "status": "pending",
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ’³ Get All Payments
**GET** `/payments`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "orderId": 1,
        "method": "credit_card",
        "amount": 598000,
        "status": "completed"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Payments
**GET** `/payments/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "payments": [...],
      "countPayments": 500
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Payments
**GET** `/payments/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `status` (string, optional): pending, completed, failed
- `method` (string, optional): credit_card, bank_transfer, e_wallet
- `orderId` (number, optional): Filter by order ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "payments": [...],
      "countPayments": 50
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ’³ Get Payment by ID
**GET** `/payments/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "orderId": 1,
      "method": "credit_card",
      "amount": 598000,
      "status": "completed",
      "paidAt": "2024-04-07T10:35:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Payment
**PATCH** `/payments/update/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "status": "completed"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "status": "completed"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Payment
**DELETE** `/payments/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Payment deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Branches

### ðŸ¢ Get All Branches
**GET** `/branchs`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "name": "Branch 1",
        "phone": "0912345678",
        "city": "Ho Chi Minh",
        "district": "District 1",
        "street": "Main St",
        "openTime": "08:00",
        "closeTime": "22:00",
        "image": "image_url",
        "isActive": true
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Branches
**GET** `/branchs/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "branchs": [...],
      "countBranchs": 10
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Branches
**GET** `/branchs/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `name` (string, optional): Filter by name
- `city` (string, optional): Filter by city
- `district` (string, optional): Filter by district
- `ward` (string, optional): Filter by ward
- `isActive` (boolean, optional): Filter by active status

**Response (200, ResponseData):**
```json
{
  "data": {
      "branchs": [...],
      "countBranchs": 2
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ¢ Get Branch by ID
**GET** `/branchs/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Branch 1",
      "phone": "0912345678",
      "city": "Ho Chi Minh",
      "image": "image_url",
      "openTime": "08:00",
      "closeTime": "22:00"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âž• Create Branch
**POST** `/branchs`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request (multipart/form-data):**
```json
{
  "name": "New Branch",
  "phone": "0912345678",
  "city": "Ha Noi",
  "district": "Cau Giay",
  "ward": "Dich Vong Hau",
  "street": "Main St",
  "openTime": "08:00",
  "closeTime": "22:00",
  "file": <image_file>
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 2,
      "name": "New Branch",
      "city": "Ha Noi",
      "image": "image_url"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### âœï¸ Update Branch
**PATCH** `/branchs/update/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request (multipart/form-data):**
```json
{
  "name": "Updated Branch",
  "phone": "0912345679",
  "file": <image_file> (optional)
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Updated Branch",
      "phone": "0912345679"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Branch
**DELETE** `/branchs/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Branch deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Addresses

### ðŸ“ Create Address
**POST** `/address`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userId": 1,
  "receiverName": "John Doe",
  "phone": "0901234567",
  "addressLine": "123 Main St",
  "ward": "Ward 1",
  "district": "District 1",
  "city": "Ho Chi Minh",
  "isDefault": true
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "receiverName": "John Doe",
      "phone": "0901234567",
      "city": "Ho Chi Minh",
      "isDefault": true
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ“ Get All Addresses
**GET** `/address`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "userId": 1,
        "receiverName": "John Doe",
        "phone": "0901234567",
        "city": "Ho Chi Minh",
        "isDefault": true
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Addresses
**GET** `/address/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "addresss": [...],
      "countAddresss": 20
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Addresses
**GET** `/address/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `receiverName` (string, optional): Filter by receiver name
- `phone` (string, optional): Filter by phone
- `city` (string, optional): Filter by city
- `district` (string, optional): Filter by district
- `ward` (string, optional): Filter by ward
- `userId` (number, optional): Filter by user ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "addresss": [...],
      "countAddresss": 3
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“ Get Address by ID
**GET** `/address/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "receiverName": "John Doe",
      "phone": "0901234567",
      "addressLine": "123 Main St",
      "city": "Ho Chi Minh",
      "isDefault": true
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Address
**PATCH** `/address/update/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "receiverName": "Jane Doe",
  "phone": "0909999999",
  "addressLine": "456 Oak St"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "receiverName": "Jane Doe",
      "phone": "0909999999"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Address
**DELETE** `/address/:id`

Requires: `Authorization: Bearer <token>`

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Address deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Favorites

### â­ Add to Favorites
**POST** `/favourites`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userId": 1,
  "productId": 5
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "productId": 5,
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### â­ Get All Favorites
**GET** `/favourites`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "userId": 1,
        "productId": 5
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Favorites
**GET** `/favourites/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "favourites": [...],
      "countFavourites": 100
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Favorites
**GET** `/favourites/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `userId` (number, optional): Filter by user ID
- `productId` (number, optional): Filter by product ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "favourites": [...],
      "countFavourites": 5
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### â­ Get Favorite by ID
**GET** `/favourites/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userId": 1,
      "productId": 5,
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Favorite
**PATCH** `/favourites/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "productId": 6
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "productId": 6
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Remove from Favorites
**DELETE** `/favourites/:id`

Requires: `Authorization: Bearer <token>`

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Favorite removed successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Reviews

### â­ Create Review
**POST** `/reviews`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "productId": 5,
  "userId": 1,
  "rating": 5,
  "comment": "Great product! Highly recommended."
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "productId": 5,
      "userId": 1,
      "rating": 5,
      "comment": "Great product! Highly recommended.",
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### â­ Get All Reviews
**GET** `/reviews`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "productId": 5,
        "userId": 1,
        "rating": 5,
        "comment": "Great product!"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Reviews
**GET** `/reviews/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "reviews": [...],
      "countReviews": 1000
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Reviews
**GET** `/reviews/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `userId` (number, optional): Filter by user ID
- `productId` (number, optional): Filter by product ID
- `rating` (number, optional): Filter by rating (1-5)

**Response (200, ResponseData):**
```json
{
  "data": {
      "reviews": [...],
      "countReviews": 12
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### â­ Get Review by ID
**GET** `/reviews/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "productId": 5,
      "userId": 1,
      "rating": 5,
      "comment": "Great product!",
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Review
**PATCH** `/reviews/:id`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "rating": 4,
  "comment": "Good product"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "rating": 4,
      "comment": "Good product"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Review
**DELETE** `/reviews/:id`

Requires: `Authorization: Bearer <token>` (Admin or Review Owner)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Review deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Images

### ðŸ–¼ï¸ Upload Single Image
**POST** `/images/createImage`

**Request (multipart/form-data):**
```json
{
  "product_id": 5,
  "description": "Product front view",
  "file": <image_file>
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "product_id": 5,
      "description": "Product front view",
      "imageUrl": "https://cdn.example.com/image.jpg"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ–¼ï¸ Upload Multiple Images
**POST** `/images/createMutipleImage`

Requires: `Authorization: Bearer <token>`

**Request (multipart/form-data):**
```json
{
  "product_id": 5,
  "description": "Product images",
  "files": [<image_file_1>, <image_file_2>, ...]
}
```

**Response (201, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "product_id": 5,
        "imageUrl": "https://cdn.example.com/image1.jpg"
      },
      {
        "id": 2,
        "product_id": 5,
        "imageUrl": "https://cdn.example.com/image2.jpg"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ–¼ï¸ Get All Images
**GET** `/images`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "product_id": 5,
        "description": "Product front view",
        "imageUrl": "https://cdn.example.com/image.jpg"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ–¼ï¸ Get Image by ID
**GET** `/images/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "product_id": 5,
      "description": "Product front view",
      "imageUrl": "https://cdn.example.com/image.jpg"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ–¼ï¸ Get Product Images
**GET** `/images/ProductId/:id`

Get all images for a specific product.

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "product_id": 5,
        "imageUrl": "https://cdn.example.com/image1.jpg"
      },
      {
        "id": 2,
        "product_id": 5,
        "imageUrl": "https://cdn.example.com/image2.jpg"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Image
**PATCH** `/images/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "description": "Updated description"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "description": "Updated description"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Image
**DELETE** `/images/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Image deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Inventory

### ðŸ“¦ Create Inventory Record
**POST** `/inventorys`

Requires: `Authorization: Bearer <token>` (Admin/Staff role)

**Request:**
```json
{
  "branchId": 1,
  "productId": 5,
  "quantity": 100
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "branchId": 1,
      "productId": 5,
      "quantity": 100,
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ“¦ Get All Inventory Records
**GET** `/inventorys`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "branchId": 1,
        "productId": 5,
        "quantity": 100
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Inventory
**GET** `/inventorys/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "inventorys": [...],
      "countInventorys": 500
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Inventory
**GET** `/inventorys/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `branchId` (number, optional): Filter by branch ID
- `productId` (number, optional): Filter by product ID

**Response (200, ResponseData):**
```json
{
  "data": {
      "inventorys": [...],
      "countInventorys": 20
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“¦ Get Inventory by ID
**GET** `/inventorys/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "branchId": 1,
      "productId": 5,
      "quantity": 100
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Inventory
**PATCH** `/inventorys/update/:id`

Requires: `Authorization: Bearer <token>` (Admin/Staff role)

**Request:**
```json
{
  "quantity": 150
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "quantity": 150
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Inventory Record
**DELETE** `/inventorys/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Inventory deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Batch Products

### ðŸ“¦ Create Batch Product
**POST** `/batch-products`

Requires: `Authorization: Bearer <token>` (Admin/Staff role)

**Request:**
```json
{
  "productId": 5,
  "branchId": 1,
  "supplierId": 3,
  "importPrice": 150000,
  "sellPrice": 299000,
  "amount": 50,
  "manufactureDate": "2024-01-15",
  "expirationDate": "2025-01-15"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "productId": 5,
      "branchId": 1,
      "supplierId": 3,
      "importPrice": 150000,
      "sellPrice": 299000,
      "amount": 50,
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ“¦ Get All Batch Products
**GET** `/batch-products`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "productId": 5,
        "branchId": 1,
        "supplierId": 3,
        "importPrice": 150000,
        "amount": 50
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Batch Products
**GET** `/batch-products/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "batchProducts": [...],
      "countBatchProducts": 200
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Batch Products
**GET** `/batch-products/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `productId` (number, optional): Filter by product ID
- `branchId` (number, optional): Filter by branch ID
- `supplierId` (number, optional): Filter by supplier ID
- `manufactureDate` (date, optional): Filter by manufacture date
- `expirationDate` (date, optional): Filter by expiration date

**Response (200, ResponseData):**
```json
{
  "data": {
      "batchProducts": [...],
      "countBatchProducts": 15
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“¦ Get Batch Product by ID
**GET** `/batch-products/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "productId": 5,
      "branchId": 1,
      "supplierId": 3,
      "importPrice": 150000,
      "sellPrice": 299000,
      "amount": 50,
      "manufactureDate": "2024-01-15",
      "expirationDate": "2025-01-15"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âœï¸ Update Batch Product
**PATCH** `/batch-products/update/:id`

Requires: `Authorization: Bearer <token>` (Admin/Staff role)

**Request:**
```json
{
  "amount": 40,
  "sellPrice": 299000
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "amount": 40,
      "sellPrice": 299000
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Batch Product
**DELETE** `/batch-products/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Batch product deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Suppliers

### ðŸ­ Get All Suppliers
**GET** `/suppliers`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "name": "Supplier 1",
        "phone": "0912345678",
        "email": "supplier@example.com",
        "address": "123 Factory St"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Suppliers
**GET** `/suppliers/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "suppliers": [...],
      "countSuppliers": 50
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Suppliers
**GET** `/suppliers/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `name` (string, optional): Filter by name
- `email` (string, optional): Filter by email
- `phone` (string, optional): Filter by phone
- `address` (string, optional): Filter by address

**Response (200, ResponseData):**
```json
{
  "data": {
      "suppliers": [...],
      "countSuppliers": 5
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ­ Get Supplier by ID
**GET** `/suppliers/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Supplier 1",
      "phone": "0912345678",
      "email": "supplier@example.com",
      "address": "123 Factory St"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âž• Create Supplier
**POST** `/suppliers`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "New Supplier",
  "phone": "0912345678",
  "email": "newsupplier@example.com",
  "address": "789 Supply St"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 5,
      "name": "New Supplier",
      "email": "newsupplier@example.com"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### âœï¸ Update Supplier
**PATCH** `/suppliers/update/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "Updated Supplier",
  "phone": "0987654321"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "Updated Supplier",
      "phone": "0987654321"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Supplier
**DELETE** `/suppliers/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Supplier deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Transactions

### ðŸ’° Create Coin Transaction (In/Out)
**POST** `/transactions/InOutcoin`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userWalletAccountId": 1,
  "amount": 100000,
  "type": "NAP_TIEN"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "userWalletAccountId": 1,
      "amount": 100000,
      "type": "NAP_TIEN",
      "status": "pending",
      "createdAt": "2024-04-07T10:30:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ’¸ Create Withdrawal Transaction
**POST** `/transactions/RutTien`

Requires: `Authorization: Bearer <token>`

**Request:**
```json
{
  "userWalletAccountId": 1,
  "amount": 50000,
  "type": "RUT_TIEN"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 2,
      "userWalletAccountId": 1,
      "amount": 50000,
      "type": "RUT_TIEN",
      "status": "pending"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### ðŸ’¼ Update Withdrawal Balance
**POST** `/transactions/UpdateBalanceRutTien/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 2,
      "status": "completed",
      "message": "Withdrawal balance updated"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âŒ Cancel Withdrawal
**POST** `/transactions/CancelRutTien/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 2,
      "status": "cancelled",
      "message": "Withdrawal cancelled"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Transactions
**GET** `/transactions/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `accountId` (number, optional): Filter by wallet account ID
- `type` (string, optional): NAP_TIEN, RUT_TIEN
- `status` (string, optional): pending, completed, cancelled, failed

**Response (200, ResponseData):**
```json
{
  "data": {
      "transactions": [...],
      "countTransaction": 150
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ’° Get Payment Status
**GET** `/transactions/status/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "status": "completed",
      "amount": 100000,
      "type": "NAP_TIEN",
      "completedAt": "2024-04-07T10:35:00Z"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“¡ Payment Status Stream (SSE)
**GET** `/transactions/stream/:id`

Real-time Server-Sent Events stream for payment status updates.

**Response (streaming):**
```
data: {"status": "pending"}
data: {"status": "processing"}
data: {"status": "completed"}
```

---

### âš™ï¸ Simulate Payment Flow
**GET** `/transactions/simulate/:id`

Test payment flow for development.

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Payment flow simulated",
      "transactionId": 1,
      "status": "completed"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Units

### ðŸ“ Get All Units
**GET** `/units`

**Response (200, ResponseData):**
```json
{
  "data": [
      {
        "id": 1,
        "name": "kg"
      },
      {
        "id": 2,
        "name": "liter"
      }
    ],
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“„ Get Paginated Units
**GET** `/units/GetAllPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page

**Response (200, ResponseData):**
```json
{
  "data": {
      "units": [...],
      "countUnits": 20
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ” Filter Units
**GET** `/units/FilterPagination`

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `name` (string, optional): Filter by unit name

**Response (200, ResponseData):**
```json
{
  "data": {
      "units": [...],
      "countUnits": 5
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ“ Get Unit by ID
**GET** `/units/:id`

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "kg"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### âž• Create Unit
**POST** `/units`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "gram"
}
```

**Response (201, ResponseData):**
```json
{
  "data": {
      "id": 3,
      "name": "gram"
    },
  "message": "SUCCESS",
  "statusCode": 201
}
```

---

### âœï¸ Update Unit
**PATCH** `/units/update/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Request:**
```json
{
  "name": "kilograms"
}
```

**Response (200, ResponseData):**
```json
{
  "data": {
      "id": 1,
      "name": "kilograms"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

### ðŸ—‘ï¸ Delete Unit
**DELETE** `/units/:id`

Requires: `Authorization: Bearer <token>` (Admin role)

**Response (200, ResponseData):**
```json
{
  "data": {
      "message": "Unit deleted successfully"
    },
  "message": "SUCCESS",
  "statusCode": 200
}
```

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Invalid request data",
  "error": "Bad Request"
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "You don't have permission to access this resource",
  "error": "Forbidden"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

---

## Authentication Flow

### Login Flow
1. User sends credentials to **POST** `/auth/Login`
2. Backend returns `access_token` and `refresh_token`
3. Frontend stores both tokens (e.g., localStorage)
4. For all protected endpoints, send: `Authorization: Bearer <access_token>`

### Token Refresh Flow
1. When `access_token` expires, send `refresh_token` to **POST** `/auth/refresh-token`
2. Backend returns new `access_token` and `refresh_token`
3. Update stored tokens
4. Retry original request with new `access_token`

### Logout Flow
1. Clear tokens from storage (localStorage/sessionStorage)
2. Redirect user to login page

---

## Pagination Guidelines

Most list endpoints support pagination with two query parameters:

- **page**: Page number (starts from 1)
- **limit**: Items per page (typically 10, 20, 50, 100)

**Example Request:**
```
GET /products/GetAllPagination?page=2&limit=20
```

**Response always includes:**
```json
{
  "items": [...],
  "count<ItemType>": 150
}
```

---

## File Upload Guidelines

Endpoints supporting file uploads require `multipart/form-data` encoding:

**Supported for:**
- `/auth/Register` - User avatar
- `/user/createUser` - User avatar
- `/branchs` - Branch image
- `/branchs/update/:id` - Branch image
- `/images/createImage` - Product image
- `/images/createMutipleImage` - Multiple product images (max 10)

**File Size Limits:**
- Single image: 10MB (typical)
- Multiple images: 50MB total (typical)

**Example using FormData (JavaScript):**
```javascript
const formData = new FormData();
formData.append('name', 'New Branch');
formData.append('phone', '0912345678');
formData.append('file', imageFile);

fetch('/branchs', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token
  },
  body: formData
});
```

---

## Common Response Status Codes

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **204 No Content**: Successful DELETE operation
- **400 Bad Request**: Invalid input
- **401 Unauthorized**: Missing/invalid authentication token
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **409 Conflict**: Duplicate resource (e.g., email already exists)
- **500 Internal Server Error**: Server error

---

## Rate Limiting

Currently no rate limiting is implemented. Implement rate limiting on frontend to avoid spam:
- Max 10 requests per second per endpoint
- Implement exponential backoff for retries

---

## Development Notes

- **Base URL**: `http://localhost:3000`
- **Environment**: Development (CORS enabled for localhost)
- **Database**: TiDB Cloud MySQL
- **Authentication**: JWT with 15-minute access token expiry
- **WebSocket Support**: Real-time features via Socket.io (see `/gateway`)

---

## Testing the API

### Using cURL
```bash
# Login
curl -X POST http://localhost:3000/auth/Login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Get products with token
curl -X GET http://localhost:3000/products \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Using Postman
1. Import all endpoints as a Postman collection
2. Set `base_url` environment variable to `http://localhost:3000`
3. Set `token` environment variable after login
4. Use `{{base_url}}` and `{{token}}` in requests

### Using Swagger/OpenAPI
Visit: `http://localhost:3000/api/docs` (if enabled)

---

## Support & Questions

For API-related issues, contact the backend development team or create an issue in the repository.

**Last Updated:** April 7, 2024
**Version:** 1.0.0





