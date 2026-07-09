# Food Economic API Documentation

## Overview
This document provides complete API endpoint documentation for the Food Economic e-commerce platform.

## Base URL
```
http://localhost:3000/api
```

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Paginated Response
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "pages": 10
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message"
}
```

## Endpoints

### Products

#### Get All Products
- **Method**: `GET`
- **URL**: `/api/products`
- **Query Parameters**:
  - `page` (int, default: 1) - Page number
  - `limit` (int, default: 10) - Items per page
  - `category` (string, optional) - Filter by category_id
  - `search` (string, optional) - Search by name or description
- **Example**: `/api/products?page=1&limit=12&category=CAT-002`
- **Response**: `PaginatedResponse<Product>`

#### Get Product Details
- **Method**: `GET`
- **URL**: `/api/products/[id]`
- **URL Parameters**: `id` - Product ID (e.g., PROD-001)
- **Example**: `/api/products/PROD-001`
- **Response**: `ApiResponse<ProductDetail>`
- **Includes**: Product images, category, unit

### Categories

#### Get All Categories
- **Method**: `GET`
- **URL**: `/api/categories`
- **Query Parameters**:
  - `parent_id` (string, optional) - Filter by parent category
- **Example**: `/api/categories?parent_id=CAT-002`
- **Response**: `PaginatedResponse<Category>`

### Units

#### Get All Units
- **Method**: `GET`
- **URL**: `/api/units`
- **Response**: `PaginatedResponse<Unit>` (all units, no pagination)

### Branches

#### Get All Branches
- **Method**: `GET`
- **URL**: `/api/branches`
- **Query Parameters**:
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
  - `id` (string, optional) - Get specific branch
- **Example**: `/api/branches?page=1&limit=10` or `/api/branches?id=BR-001`
- **Response**: `PaginatedResponse<Branch>`

### Suppliers

#### Get All Suppliers
- **Method**: `GET`
- **URL**: `/api/suppliers`
- **Query Parameters**:
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
- **Response**: `PaginatedResponse<Supplier>`

### Cart

#### Get User's Cart
- **Method**: `GET`
- **URL**: `/api/cart`
- **Query Parameters**: `user_id` (required) - User ID
- **Example**: `/api/cart?user_id=U-001`
- **Response**: `ApiResponse<CartWithItems>`
- **Includes**: Cart items with product details and total price

#### Add Item to Cart
- **Method**: `POST`
- **URL**: `/api/cart`
- **Request Body**:
  ```json
  {
    "user_id": "U-001",
    "product_id": "PROD-001",
    "quantity": 2
  }
  ```
- **Response**: `ApiResponse<CartItem>`

### Orders

#### Get Orders
- **Method**: `GET`
- **URL**: `/api/orders`
- **Query Parameters**:
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
  - `user_id` (string, optional) - Filter by user
  - `status` (string, optional) - Filter by status (pending, confirmed, shipped, delivered, cancelled)
- **Example**: `/api/orders?user_id=U-001&status=delivered`
- **Response**: `PaginatedResponse<OrderDetail>`
- **Includes**: Order items, user, branch, and address details

### Addresses

#### Get User's Addresses
- **Method**: `GET`
- **URL**: `/api/addresses`
- **Query Parameters**: `user_id` (required) - User ID
- **Example**: `/api/addresses?user_id=U-001`
- **Response**: `PaginatedResponse<Address>`

### Comments

#### Get Product Comments
- **Method**: `GET`
- **URL**: `/api/comments`
- **Query Parameters**:
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
  - `product_id` (string, optional) - Filter by product
- **Example**: `/api/comments?product_id=PROD-001&page=1`
- **Response**: `PaginatedResponse<CommentDetail>`
- **Includes**: User information for each comment

### Favorites

#### Get User's Favorites
- **Method**: `GET`
- **URL**: `/api/favorites`
- **Query Parameters**:
  - `user_id` (required) - User ID
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
- **Example**: `/api/favorites?user_id=U-001&page=1`
- **Response**: `PaginatedResponse<FavoriteDetail>`
- **Includes**: Product details for each favorite

#### Add to Favorites
- **Method**: `POST`
- **URL**: `/api/favorites`
- **Request Body**:
  ```json
  {
    "user_id": "U-001",
    "product_id": "PROD-001"
  }
  ```
- **Response**: `ApiResponse<Favorite>`

### Batches

#### Get Batches
- **Method**: `GET`
- **URL**: `/api/batches`
- **Query Parameters**:
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
  - `branch_id` (string, optional) - Filter by branch
  - `status` (string, optional) - Filter by status (con_han, sap_het_han, het_han)
- **Example**: `/api/batches?branch_id=BR-001&status=con_han`
- **Response**: `PaginatedResponse<BatchDetail>`
- **Includes**: Product, branch, and supplier details

### Users

#### Get Users
- **Method**: `GET`
- **URL**: `/api/users`
- **Query Parameters**:
  - `page` (int, default: 1)
  - `limit` (int, default: 10)
  - `role` (string, optional) - Filter by role (customer, employee, admin)
  - `id` (string, optional) - Get specific user
- **Example**: `/api/users?role=customer` or `/api/users?id=U-001`
- **Response**: `PaginatedResponse<User>`
- **Note**: Passwords are excluded for security

## Data Types

### Product
```typescript
{
  product_id: string;
  name: string;
  category_id: string;
  unit_id: string;
  description: string;
  url_image: string;
  title: string;
  price: number;
  reviewCount: number;
  starAvg: number;
  status: "active" | "inactive";
  createDate: string; // ISO 8601
  updateDate: string; // ISO 8601
}
```

### Order
```typescript
{
  order_id: string;
  user_id: string;
  branch_id: string;
  total_price: number;
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  address_id: string;
  deliveryTime?: string; // ISO 8601
  create_at: string; // ISO 8601
}
```

### Cart Item
```typescript
{
  cart_item_id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
}
```

## Usage Examples

### Fetch Products for Homepage
```typescript
import { getProducts } from "@/lib/api";

const response = await getProducts(1, 4); // page 1, 4 items
if (response.success) {
  console.log(response.data); // Array of 4 products
}
```

### Fetch Product Details
```typescript
import { getProduct } from "@/lib/api";

const response = await getProduct("PROD-001");
if (response.success) {
  console.log(response.data); // ProductDetail with images
}
```

### Fetch User's Cart
```typescript
import { getCart } from "@/lib/api";

const response = await getCart("U-001");
if (response.success) {
  console.log(response.data.items); // Cart items
  console.log(response.data.total); // Total price
}
```

### Add to Cart
```typescript
import { addToCart } from "@/lib/api";

const response = await addToCart("U-001", "PROD-001", 2);
if (response.success) {
  console.log("Item added to cart");
}
```

### Fetch Favorites
```typescript
import { getFavorites } from "@/lib/api";

const response = await getFavorites("U-001", 1, 10);
if (response.success) {
  console.log(response.data); // Array of favorites
}
```

## Error Handling

```typescript
try {
  const response = await getProducts(1, 10);
  // Process response
} catch (error) {
  console.error("API Error:", error.message);
  // Show user-friendly error message
}
```

## Pagination

For paginated endpoints, you can navigate pages:
```typescript
// Get page 2 with 12 items per page
const response = await getProducts(2, 12);

// Access pagination info
console.log(response.pagination.total); // Total items
console.log(response.pagination.pages); // Total pages
console.log(response.pagination.page); // Current page
```

## Mock Data IDs

### Products
- PROD-001 to PROD-008

### Users
- U-001 to U-005

### Categories
- CAT-001 to CAT-007 (main)
- CAT-002-1 to CAT-002-3 (subcategories)

### Units
- UNIT-001 to UNIT-011

### Branches
- BR-001 to BR-004

### Orders
- ORD-001 to ORD-005

## Development Notes

- All API responses follow RESTful conventions
- Timestamps are in ISO 8601 format (e.g., "2024-01-21T10:30:00.000Z")
- Currency is in Vietnamese Dong (VND)
- IDs use uppercase prefixes (PROD-, USER-, etc.)
- Enums use snake_case (e.g., "active", "pending", "delivered")

## Future Integration

When connecting to a real backend:
1. Update `/app/api` routes to forward requests to backend
2. Maintain the same response format for consistency
3. Add authentication headers (JWT, OAuth, etc.)
4. Add error handling for network failures
5. Implement caching strategies
