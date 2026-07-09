# Mock API System - Quick Start Guide

## What Was Created

A complete mock API system for the Food Economic e-commerce platform that mirrors a real backend with RESTful endpoints and realistic data.

## Project Structure

```
/app
  /api
    /data
      - users.ts           (5 test users)
      - products.ts        (8 products + images)
      - categories.ts      (12 categories)
      - units.ts           (11 units)
      - branches.ts        (4 branches)
      - suppliers.ts       (5 suppliers)
      - cart.ts            (2 carts + items)
      - orders.ts          (5 orders + items)
      - addresses.ts       (4 addresses)
      - comments.ts        (5 comments + 5 favorites)
      - batches.ts         (4 batches + payments)
    
    /products
      - route.ts           (GET /api/products)
      - [id]
        - route.ts         (GET /api/products/[id])
    
    /categories
      - route.ts           (GET /api/categories)
    
    /units
      - route.ts           (GET /api/units)
    
    /branches
      - route.ts           (GET /api/branches)
    
    /suppliers
      - route.ts           (GET /api/suppliers)
    
    /cart
      - route.ts           (GET/POST /api/cart)
    
    /orders
      - route.ts           (GET /api/orders)
    
    /addresses
      - route.ts           (GET /api/addresses)
    
    /comments
      - route.ts           (GET /api/comments)
    
    /favorites
      - route.ts           (GET/POST /api/favorites)
    
    /batches
      - route.ts           (GET /api/batches)
    
    /users
      - route.ts           (GET /api/users)

/lib
  - types.ts               (All TypeScript interfaces)
  - api.ts                 (API client helper functions)

/components/ui
  - product-card.tsx       (Updated to support both data formats)

/(store)
  - page.tsx               (Updated to use getProducts API)
  - products
    - page.tsx             (Updated to use API with pagination)
```

## API Base

All requests go to `/api` - examples:
- `GET /api/products`
- `GET /api/products/PROD-001`
- `POST /api/cart`
- `GET /api/orders?user_id=U-001`

## Getting Started

### 1. Start Development Server
```bash
npm run dev
```

### 2. Test API Endpoints

Open your browser or use cURL:

```bash
# Get all products
curl http://localhost:3000/api/products

# Get specific product
curl http://localhost:3000/api/products/PROD-001

# Get user's cart
curl http://localhost:3000/api/cart?user_id=U-001

# Get user's orders
curl http://localhost:3000/api/orders?user_id=U-001
```

### 3. Using the API Client in Components

```typescript
"use client";

import { useEffect, useState } from "react";
import { getProducts } from "@/lib/api";
import type { Product } from "@/lib/types";

export default function MyComponent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await getProducts(1, 10); // page 1, 10 items
        if (response.success) {
          setProducts(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div>
      {loading ? "Loading..." : products.map(p => <div key={p.product_id}>{p.name}</div>)}
    </div>
  );
}
```

## Test User IDs

For testing features like cart, orders, and favorites:
- **U-001** - Alex Verdant (GOLD MEMBER, default user)
- **U-002** - Le Thi Lan
- **U-003** - Tran Nam (Employee)
- **U-004** - Pham Thuy (Admin)
- **U-005** - Nguyen Van A (Inactive)

## Test Product IDs

- PROD-001: Premium Grass-Fed Beef - 245,000 VND
- PROD-002: Fresh Atlantic Salmon - 189,000 VND
- PROD-003: Organic Dalat Carrots - 35,000 VND
- PROD-004: Honey Mango Special - 42,000 VND
- PROD-005: Organic Hokkaido Whole Milk - 85,000 VND
- PROD-006: Free-Range Farm Eggs - 68,000 VND
- PROD-007: Organic Spinach Bundle - 28,000 VND
- PROD-008: Premium Rice Bran Oil - 125,000 VND

## Example API Responses

### Get Products (Paginated)
```bash
GET /api/products?page=1&limit=4
```

Response:
```json
{
  "success": true,
  "data": [
    {
      "product_id": "PROD-001",
      "name": "Premium Grass-Fed Beef",
      "price": 245000,
      "url_image": "https://images.unsplash.com/...",
      ...
    }
  ],
  "pagination": {
    "total": 8,
    "page": 1,
    "limit": 4,
    "pages": 2
  }
}
```

### Get Cart
```bash
GET /api/cart?user_id=U-001
```

Response:
```json
{
  "success": true,
  "data": {
    "cart_id": "CART-001",
    "user_id": "U-001",
    "items": [
      {
        "cart_item_id": "CI-001",
        "product_id": "PROD-001",
        "quantity": 2,
        "product": { ...product details... }
      }
    ],
    "total": 490000
  }
}
```

### Add to Cart
```bash
POST /api/cart
Content-Type: application/json

{
  "user_id": "U-001",
  "product_id": "PROD-003",
  "quantity": 3
}
```

Response:
```json
{
  "success": true,
  "data": {
    "cart_item_id": "CI-NEW",
    "cart_id": "CART-001",
    "product_id": "PROD-003",
    "quantity": 3
  },
  "message": "Item added to cart"
}
```

## API Features

### Filtering
- **Products**: Filter by category and search terms
  ```bash
  GET /api/products?category=CAT-002&search=beef
  ```

- **Orders**: Filter by status
  ```bash
  GET /api/orders?user_id=U-001&status=delivered
  ```

- **Batches**: Filter by status (con_han, sap_het_han, het_han)
  ```bash
  GET /api/batches?branch_id=BR-001&status=con_han
  ```

### Pagination
All list endpoints support pagination:
```bash
GET /api/products?page=2&limit=12
GET /api/orders?page=1&limit=10
GET /api/comments?product_id=PROD-001&page=1&limit=5
```

### Data Enrichment
Endpoints automatically enrich responses with related data:
- **Orders**: Include user, branch, address, and items with products
- **Favorites**: Include full product details
- **Comments**: Include user information
- **Batches**: Include product, branch, and supplier details
- **Cart**: Include product details for each item

## Common Patterns

### Pattern 1: Fetch and Display List
```typescript
const [items, setItems] = useState([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  getProducts(1, 10)
    .then(res => setItems(res.data))
    .catch(console.error)
    .finally(() => setLoading(false));
}, []);
```

### Pattern 2: Paginated List with Navigation
```typescript
const [page, setPage] = useState(1);
const [items, setItems] = useState([]);
const [totalPages, setTotalPages] = useState(1);

useEffect(() => {
  getProducts(page, 12).then(res => {
    setItems(res.data);
    setTotalPages(res.pagination.pages);
  });
}, [page]);
```

### Pattern 3: User-Specific Data
```typescript
useEffect(() => {
  getCart("U-001").then(res => {
    setCartItems(res.data.items);
    setTotal(res.data.total);
  });
}, [userId]);
```

## Transitioning to Real Backend

When ready to connect a real backend:

1. **Update `/app/api` routes** to proxy requests to your backend
2. **Keep the same response structure** for frontend compatibility
3. **Add authentication** (JWT, OAuth, etc.)
4. **Maintain data format** to minimize frontend changes

Example API proxy route:
```typescript
// /app/api/products/route.ts
export async function GET(request: NextRequest) {
  const params = new URLSearchParams(request.nextUrl.searchParams);
  const response = await fetch(
    `https://your-backend.com/api/products?${params}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.API_KEY}`
      }
    }
  );
  return response;
}
```

## Available Helper Functions

In `/lib/api.ts`:

- `getProducts(page, limit, category?, search?)` - Get paginated products
- `getProduct(id)` - Get single product with details
- `getCategories(parentId?)` - Get categories
- `getUnits()` - Get all units
- `getBranches(page, limit)` - Get branches
- `getSuppliers(page, limit)` - Get suppliers
- `getCart(userId)` - Get user's cart
- `addToCart(userId, productId, quantity)` - Add item to cart
- `getOrders(page, limit, userId?, status?)` - Get orders
- `getAddresses(userId)` - Get user's addresses
- `getComments(page, limit, productId?)` - Get comments
- `getFavorites(userId, page, limit)` - Get user's favorites
- `addToFavorites(userId, productId)` - Add to favorites
- `getBatches(page, limit, branchId?, status?)` - Get batches
- `getUsers(page, limit, role?)` - Get users

## Debugging

### Enable detailed logging:
```typescript
// In your API call
try {
  const response = await getProducts(1, 10);
  console.log("API Response:", response);
} catch (error) {
  console.error("API Error:", error);
}
```

### Check API directly in browser:
1. Open http://localhost:3000/api/products
2. View raw JSON response
3. Check pagination and data structure

## Notes

- All mock data is in-memory. Changes won't persist.
- IDs follow naming conventions (PROD-, U-, ORD-, etc.)
- Timestamps use ISO 8601 format
- VND is the currency throughout
- Product images use Unsplash URLs

## Next Steps

1. ✅ API system created and tested
2. ⬜ Refactor remaining frontend pages to use APIs
3. ⬜ Add loading/error states to all pages
4. ⬜ Implement form submissions (login, checkout, etc.)
5. ⬜ Add caching layer
6. ⬜ Connect to real backend when ready
