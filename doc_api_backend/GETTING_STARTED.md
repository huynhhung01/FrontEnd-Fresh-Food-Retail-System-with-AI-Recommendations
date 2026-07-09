# 📚 API Documentation - Getting Started

Welcome! Your complete API documentation is ready. Here are all the files created:

## 📄 Documentation Files

### 1. **API_DOCUMENTATION.md** (Full Reference)
- **What it is:** Complete, detailed API documentation with examples
- **Best for:** Understanding all endpoints, request/response formats, error handling
- **Includes:** 
  - Detailed endpoint descriptions
  - Full request/response examples (JSON)
  - Error codes and status codes
  - Authentication flow explanations
  - File upload guidelines
  - Testing instructions

### 2. **API_QUICK_REFERENCE.md** (Quick Lookup)
- **What it is:** Quick reference table of all endpoints
- **Best for:** Fast lookup while coding, checklists
- **Includes:**
  - All endpoints organized by module
  - HTTP method + path
  - One-line description
  - Basic setup examples
  - Common query parameters
  - Quick integration guide

### 3. **API_CLIENT.ts** (TypeScript SDK)
- **What it is:** Ready-to-use TypeScript/JavaScript API client
- **Best for:** Direct integration into frontend projects
- **Includes:**
  - Type-safe API methods
  - Automatic token management
  - All 18 modules implemented
  - LocalStorage integration
  - Token refresh logic
  - Usage examples

---

## 🚀 Quick Start for Frontend

### Option 1: Copy-Paste API Client (Recommended)

```bash
# Install axios
npm install axios
```

```typescript
// 1. Import the client
import PBL6ApiClient from './API_CLIENT.ts';

// 2. Initialize
const api = new PBL6ApiClient('http://localhost:3000');

// 3. Login
await api.login('user@example.com', 'password');

// 4. Use any module
const products = await api.products.getAll();
const orders = await api.orders.getPaginated({ page: 1, limit: 20 });
```

### Option 2: Manual HTTP Requests

If you prefer fetch/axios directly, use the quick reference or full documentation.

```javascript
const token = localStorage.getItem('token');

// Get products with pagination
const response = await fetch(
  'http://localhost:3000/products/GetAllPagination?page=1&limit=20',
  {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);
const data = await response.json();
```

---

## 📋 Available Modules (18 Total)

| # | Module | Main Operations |
|---|--------|-----------------|
| 1 | **Auth** | Register, Login, Profile, Token Refresh |
| 2 | **Users** | CRUD operations, Filtering, Pagination |
| 3 | **Products** | Get, Search, Create, Update, Delete |
| 4 | **Orders** | Create, Track, Update Status |
| 5 | **Order Items** | Add items to orders |
| 6 | **Cart** | Create cart, Manage items |
| 7 | **Cart Items** | Add, Update, Remove items |
| 8 | **Categories** | Organize products |
| 9 | **Addresses** | Manage user addresses |
| 10 | **Branches** | Location management |
| 11 | **Payments** | Payment tracking |
| 12 | **Favorites** | User wishlist |
| 13 | **Reviews** | Product reviews & ratings |
| 14 | **Images** | Product images, Upload |
| 15 | **Suppliers** | Supplier management |
| 16 | **Inventory** | Stock tracking |
| 17 | **Batch Products** | Product batches |
| 18 | **Transactions** | Wallet transactions |
| 19 | **Units** | Measurement units |

---

## 🔑 Authentication

All API endpoints follow this pattern:

1. **Register/Login** (No token needed)
   ```javascript
   const result = await api.login(email, password);
   // Returns: access_token, refresh_token
   ```

2. **Authenticated Requests** (Token required)
   ```javascript
   const products = await api.products.getAll();
   // Token automatically included in headers
   ```

3. **Token Refresh** (When token expires)
   ```javascript
   await api.refreshAccessToken();
   // Automatically updates stored token
   ```

---

## 📊 Common Patterns

### Get All Items
```typescript
const items = await api.products.getAll();
// Returns: ProductEntity[]
```

### Get Paginated Items (Recommended)
```typescript
const result = await api.products.getPaginated({
  page: 1,
  limit: 20
});
// Returns: { products: [], countProducts: 100 }
```

### Filter Items
```typescript
const result = await api.products.getFiltered({
  page: 1,
  limit: 20,
  name: 'laptop',
  status: 'active'
});
// Returns: { products: [], countProducts: 5 }
```

### Get Single Item
```typescript
const product = await api.products.getById(5);
// Returns: ProductEntity
```

### Create Item
```typescript
const newProduct = await api.products.create({
  name: 'Product Name',
  price: 299000,
  description: '...'
});
// Returns: ProductEntity
```

### Update Item
```typescript
const updated = await api.products.update(5, {
  price: 349000
});
// Returns: ProductEntity
```

### Delete Item
```typescript
await api.products.delete(5);
// Returns: { message: 'Deleted' }
```

---

## 📁 Endpoints by Category

### Shopping Flow
1. **Browse Products**: `GET /products` or `/products/FilterPagination`
2. **View Product**: `GET /products/:id`
3. **Add to Cart**: `POST /cart-items`
4. **Create Order**: `POST /orders`
5. **Payment**: `POST /payments`

### User Management
1. **Register**: `POST /auth/Register`
2. **Login**: `POST /auth/Login`
3. **Get Profile**: `GET /auth/Profile`
4. **Update Profile**: `PATCH /user/update/:id`
5. **Add Address**: `POST /address`

### Product Management (Admin)
1. **List Products**: `GET /products`
2. **Create Product**: `POST /products` (Admin)
3. **Edit Product**: `PATCH /products/update/:id` (Admin)
4. **Delete Product**: `DELETE /products/:id` (Admin)
5. **Upload Images**: `POST /images/createImage`

### Order Management
1. **Create Order**: `POST /orders`
2. **View Order**: `GET /orders/:id`
3. **Track Orders**: `GET /orders/FilterPagination`
4. **Update Status**: `PATCH /orders/update/:id` (Admin)

---

## 🔒 Authentication Rules

### Public Endpoints (No token needed)
- `POST /auth/Register`
- `POST /auth/Login`
- `GET /products`
- `GET /products/:id`
- `GET /Categorys`
- `GET /reviews`
- `GET /branchs`
- `GET /units`

### Protected Endpoints (Token required)
- All `POST` operations (Create)
- All `PATCH` operations (Update)
- All `DELETE` operations (Delete)
- `GET /auth/Profile`
- Some filtered/paginated results

### Admin Only Endpoints
- `POST /products` (Create product)
- `POST /user/createUser` (Create user)
- `DELETE /user/:id` (Delete user)
- Category management
- Branch management
- Supplier management

---

## 🎯 Frontend Setup Checklist

- [ ] Read `API_DOCUMENTATION.md` for complete reference
- [ ] Copy `API_CLIENT.ts` to your project
- [ ] Install axios: `npm install axios`
- [ ] Initialize client: `const api = new PBL6ApiClient('http://localhost:3000')`
- [ ] Test login: `await api.login(email, password)`
- [ ] Implement authentication pages (Register, Login)
- [ ] Create product browse page
- [ ] Implement cart functionality
- [ ] Create order checkout
- [ ] Build user profile page
- [ ] Test all CRUD operations

---

## 🧪 Testing Endpoints

### Using TypeScript Client (Easiest)
```typescript
import PBL6ApiClient from './API_CLIENT.ts';

const api = new PBL6ApiClient('http://localhost:3000');

// Test login
async function test() {
  try {
    await api.login('user@example.com', 'pass');
    const products = await api.products.getAll();
    console.log('Success:', products);
  } catch (error) {
    console.error('Error:', error);
  }
}
```

### Using Postman
1. Create new collection
2. Set base URL: `http://localhost:3000`
3. Add requests from quick reference
4. Use token variable after login
5. Test each endpoint

### Using curl
```bash
# Login
curl -X POST http://localhost:3000/auth/Login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'

# Get products with token
curl -X GET http://localhost:3000/products/GetAllPagination?page=1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📱 Common Frontend Features

### User Registration
```typescript
async function register() {
  const file = document.getElementById('avatar').files[0];
  await api.auth.register({
    fullName: 'John Doe',
    email: 'john@example.com',
    passWord: 'password123',
    phoneNumber: '0901234567',
    address: '123 Main St',
    gender: 'male'
  }, file);
}
```

### Product Search
```typescript
async function searchProducts(query) {
  return await api.products.getFiltered({
    page: 1,
    limit: 20,
    name: query,
    status: 'active'
  });
}
```

### Add to Cart
```typescript
async function addToCart(productId, quantity) {
  return await api.cartItems.create({
    cartId: userCart.id,
    productId: productId,
    quantity: quantity
  });
}
```

### Create Order
```typescript
async function checkout(cartItems, address) {
  const totalPrice = cartItems.reduce((sum, item) => 
    sum + (item.price * item.quantity), 0
  );
  
  return await api.orders.create({
    userId: currentUser.id,
    totalPrice: totalPrice,
    status: 'pending',
    address: address.addressLine,
    phone: address.phone,
    receiverName: address.receiverName
  });
}
```

### Leave Review
```typescript
async function submitReview(productId, rating, comment) {
  return await api.reviews.create({
    productId: productId,
    userId: currentUser.id,
    rating: rating,
    comment: comment
  });
}
```

---

## ⚠️ Common Issues & Solutions

### Issue: "401 Unauthorized"
**Solution:** Token is missing or expired
- Check token is stored in localStorage
- Refresh token: `await api.refreshAccessToken()`
- Re-login if necessary

### Issue: "403 Forbidden"
**Solution:** You don't have permission
- Check user role (Admin/Staff/User)
- Use appropriate endpoints for your role
- Contact backend team for role upgrade

### Issue: CORS Error
**Solution:** Backend doesn't allow requests from your domain
- Development: Should allow localhost
- Production: Backend needs CORS configuration
- Contact backend team

### Issue: "400 Bad Request"
**Solution:** Invalid request data
- Check required fields in documentation
- Validate data types (string, number, etc.)
- Check query parameter format

### Issue: Upload fails
**Solution:** File size or format issue
- Keep images under 10MB
- Use PNG, JPG, JPEG, GIF formats
- Check form data is properly formatted

---

## 📞 Support

| Question | Answer |
|----------|--------|
| What's the base URL? | `http://localhost:3000` (Development) |
| How to authenticate? | `POST /auth/Login` with email & password |
| How to handle tokens? | Client automatically manages with localStorage |
| How to retry on 401? | Call `api.refreshAccessToken()` and retry |
| Where are type definitions? | Check `API_CLIENT.ts` for interfaces |
| How to upload files? | Use `createImage()` or `create()` with file |
| How to filter results? | Use `getFiltered()` with query params |
| How to paginate? | Use `getPaginated()` with page & limit |
| Any rate limiting? | Implement on frontend (10 req/sec per endpoint) |
| Real-time updates? | Use `/transactions/stream/:id` for payments |

---

## 🎓 Best Practices

1. **Always use pagination** instead of `getAll()` for large datasets
2. **Handle token refresh** automatically before requests fail
3. **Validate input** before sending to API
4. **Use try-catch** around all API calls
5. **Cache products/categories** to reduce API calls
6. **Implement error handling** with user-friendly messages
7. **Test authentication flow** thoroughly
8. **Handle network errors** gracefully
9. **Don't expose tokens** in URLs or logs
10. **Keep API base URL configurable** for different environments

---

## 📝 Example React Component

```typescript
import { useEffect, useState } from 'react';
import PBL6ApiClient from './API_CLIENT';

export function ProductList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  const api = new PBL6ApiClient('http://localhost:3000');

  useEffect(() => {
    fetchProducts();
  }, [page]);

  async function fetchProducts() {
    setLoading(true);
    try {
      const result = await api.products.getPaginated({
        page: page,
        limit: 20
      });
      setProducts(result.products);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {products.map(product => (
        <div key={product.id}>
          <h3>{product.name}</h3>
          <p>₫{product.price.toLocaleString('vi-VN')}</p>
        </div>
      ))}
      <button onClick={() => setPage(page - 1)}>Previous</button>
      <button onClick={() => setPage(page + 1)}>Next</button>
    </div>
  );
}
```

---

**Last updated:** April 7, 2024  
**Status:** ✅ Complete and ready for integration  
**Total Endpoints:** 139+  
**Modules:** 18  
**Documentation Files:** 3  

---

## 📚 Next Steps

1. **Read** `API_QUICK_REFERENCE.md` for quick lookup
2. **Study** `API_DOCUMENTATION.md` for detailed examples
3. **Copy** `API_CLIENT.ts` to your project
4. **Test** each endpoint with the client
5. **Build** your frontend features

**Happy coding! 🚀**
