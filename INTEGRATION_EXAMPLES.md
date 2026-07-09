# API Integration Examples

This document provides real-world examples for integrating the mock API into your frontend pages.

## 1. Product Listing with Pagination

File: `app/(store)/products/page.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { getProducts } from "@/lib/api";
import type { Product } from "@/lib/types";

export default function ProductListPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const LIMIT = 12;

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await getProducts(page, LIMIT);
        setProducts(response.data);
        setTotalPages(response.pagination.pages);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [page]);

  return (
    <div>
      <h1>All Products</h1>
      
      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="grid gap-4">
          {products.map(product => (
            <ProductCard key={product.product_id} product={product} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            Previous
          </button>
          <span>Page {page} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
```

## 2. Product Detail with Images and Comments

File: `app/(store)/products/[id]/page.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { getProduct, getComments } from "@/lib/api";
import type { ProductDetail, Comment } from "@/lib/types";

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [mainImage, setMainImage] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const productResponse = await getProduct(params.id);
        const commentsResponse = await getComments(1, 5, params.id);
        
        setProduct(productResponse.data);
        setComments(commentsResponse.data);
      } catch (error) {
        console.error("Failed to fetch:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [params.id]);

  if (loading) return <div>Loading...</div>;
  if (!product) return <div>Product not found</div>;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Image Gallery */}
      <div>
        <div className="mb-4">
          <img 
            src={product.images[mainImage]?.url_image || product.url_image}
            alt={product.name}
            className="w-full"
          />
        </div>
        <div className="flex gap-2">
          {product.images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setMainImage(idx)}
              className={`border-2 ${idx === mainImage ? 'border-green' : 'border-gray'}`}
            >
              <img src={img.url_image} alt="thumbnail" className="w-20 h-20" />
            </button>
          ))}
        </div>
      </div>

      {/* Product Info */}
      <div>
        <h1 className="text-3xl font-bold">{product.name}</h1>
        <p className="text-2xl text-green font-bold mt-2">{product.price.toLocaleString()} VND</p>
        
        <div className="mt-4">
          <p className="text-sm text-gray-600">{product.description}</p>
          <p className="mt-2">Rating: {product.starAvg}/5 ({product.reviewCount} reviews)</p>
        </div>

        <button className="btn-primary mt-6 w-full py-3">Add to Cart</button>
      </div>

      {/* Comments */}
      <div className="lg:col-span-2">
        <h2 className="text-2xl font-bold mb-4">Reviews ({comments.length})</h2>
        <div className="space-y-4">
          {comments.map(comment => (
            <div key={comment.comment_id} className="border p-4 rounded">
              <p className="font-bold">{comment.user_id}</p>
              <p className="text-yellow-500">★ {comment.star}/5</p>
              <p className="mt-2">{comment.comment}</p>
              <p className="text-sm text-gray-500 mt-2">{new Date(comment.create_at).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

## 3. Shopping Cart

File: `app/(store)/cart/page.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { getCart, addToCart } from "@/lib/api";
import type { CartWithItems } from "@/lib/types";

export default function CartPage() {
  const [cart, setCart] = useState<CartWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const userId = "U-001"; // Get from auth context in real app

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      setLoading(true);
      const response = await getCart(userId);
      setCart(response.data);
    } catch (error) {
      console.error("Failed to load cart:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading cart...</div>;
  if (!cart || cart.items.length === 0) return <div>Your cart is empty</div>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

      {/* Cart Items */}
      <div className="mb-8">
        {cart.items.map(item => (
          <div key={item.cart_item_id} className="flex gap-4 border-b pb-4 mb-4">
            <img 
              src={item.product.url_image} 
              alt={item.product.name}
              className="w-20 h-20 object-cover"
            />
            <div className="flex-1">
              <h3 className="font-bold">{item.product.name}</h3>
              <p className="text-gray-600">{item.product.price.toLocaleString()} VND</p>
              <p className="mt-2">Quantity: {item.quantity}</p>
            </div>
            <div className="text-right">
              <p className="font-bold">
                {(item.product.price * item.quantity).toLocaleString()} VND
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Cart Summary */}
      <div className="border-t-2 pt-4">
        <div className="flex justify-end gap-8 mb-4">
          <span>Subtotal:</span>
          <span className="font-bold">{cart.total.toLocaleString()} VND</span>
        </div>
        <div className="flex justify-end gap-8 mb-4">
          <span>Shipping:</span>
          <span className="font-bold text-green">FREE</span>
        </div>
        <div className="flex justify-end gap-8 mb-8 text-xl border-t pt-4">
          <span>Total:</span>
          <span className="font-bold">{cart.total.toLocaleString()} VND</span>
        </div>
        <button className="btn-primary w-full py-3">Proceed to Checkout</button>
      </div>
    </div>
  );
}
```

## 4. User Profile with Orders and Favorites

File: `app/(store)/profile/page.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { getOrders, getFavorites, getAddresses } from "@/lib/api";
import type { OrderDetail, FavoriteDetail, Address } from "@/lib/types";

export default function ProfilePage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [favorites, setFavorites] = useState<FavoriteDetail[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const userId = "U-001"; // Get from auth context

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [ordersRes, favRes, addrRes] = await Promise.all([
          getOrders(1, 5, userId),
          getFavorites(userId, 1, 10),
          getAddresses(userId)
        ]);

        setOrders(ordersRes.data);
        setFavorites(favRes.data);
        setAddresses(addrRes.data);
      } catch (error) {
        console.error("Failed to fetch profile data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId]);

  if (loading) return <div>Loading profile...</div>;

  return (
    <div className="space-y-8">
      {/* Addresses */}
      <section>
        <h2 className="text-2xl font-bold mb-4">Addresses</h2>
        <div className="space-y-2">
          {addresses.map(addr => (
            <div key={addr.address_id} className="border p-4 rounded">
              <p className="font-bold">{addr.receiver_name}</p>
              <p>{addr.address_line}, {addr.ward}, {addr.district}, {addr.city}</p>
              <p className="text-gray-600">{addr.phone}</p>
              {addr.is_default && <span className="bg-green text-white px-2 py-1 text-sm">Default</span>}
            </div>
          ))}
        </div>
      </section>

      {/* Recent Orders */}
      <section>
        <h2 className="text-2xl font-bold mb-4">Recent Orders</h2>
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.order_id} className="border p-4 rounded">
              <div className="flex justify-between mb-2">
                <span className="font-bold">Order {order.order_id}</span>
                <span className="bg-blue-100 text-blue-800 px-2 py-1 text-sm">
                  {order.status}
                </span>
              </div>
              <p className="text-gray-600">
                {new Date(order.create_at).toLocaleDateString()}
              </p>
              <p className="font-bold text-lg mt-2">
                {order.total_price.toLocaleString()} VND
              </p>
              <div className="mt-2 space-y-1">
                {order.items.map(item => (
                  <p key={item.order_item_id} className="text-sm">
                    {item.product.name} × {item.quantity}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Favorite Products */}
      <section>
        <h2 className="text-2xl font-bold mb-4">Favorite Products</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {favorites.map(fav => (
            <div key={fav.favorite_id} className="border p-4 rounded text-center">
              <img 
                src={fav.product.url_image} 
                alt={fav.product.name}
                className="w-full h-32 object-cover mb-2 rounded"
              />
              <p className="font-bold text-sm line-clamp-2">{fav.product.name}</p>
              <p className="text-green font-bold mt-1">
                {fav.product.price.toLocaleString()} VND
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
```

## 5. Admin Batch Management

File: `app/admin/batches/page.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { getBatches } from "@/lib/api";
import type { BatchDetail } from "@/lib/types";

export default function BatchesPage() {
  const [batches, setBatches] = useState<BatchDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"con_han" | "sap_het_han" | "het_han" | "all">("all");

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        setLoading(true);
        const response = await getBatches(
          1, 
          20, 
          undefined, 
          statusFilter === "all" ? undefined : statusFilter
        );
        setBatches(response.data);
      } catch (error) {
        console.error("Failed to fetch batches:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBatches();
  }, [statusFilter]);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Batch Management</h1>

      {/* Filter */}
      <div className="mb-6 flex gap-2">
        {["all", "con_han", "sap_het_han", "het_han"].map(status => (
          <button
            key={status}
            onClick={() => setStatusFilter(status as any)}
            className={`px-4 py-2 rounded ${
              statusFilter === status 
                ? "bg-green text-white" 
                : "bg-gray-200"
            }`}
          >
            {status === "all" ? "All" : status === "con_han" ? "In Stock" : status === "sap_het_han" ? "Expiring Soon" : "Expired"}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2">Batch ID</th>
              <th className="border p-2">Product</th>
              <th className="border p-2">Branch</th>
              <th className="border p-2">Quantity</th>
              <th className="border p-2">Expiration</th>
              <th className="border p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {batches.map(batch => {
              const expirationDate = new Date(batch.expiration_date);
              const now = new Date();
              const daysUntilExpiry = Math.ceil((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              
              let status = "In Stock";
              let statusColor = "text-green-600";
              
              if (daysUntilExpiry < 0) {
                status = "Expired";
                statusColor = "text-red-600";
              } else if (daysUntilExpiry < 30) {
                status = "Expiring Soon";
                statusColor = "text-yellow-600";
              }

              return (
                <tr key={batch.batch_id} className="border">
                  <td className="p-2">{batch.batch_id}</td>
                  <td className="p-2">{batch.product?.name}</td>
                  <td className="p-2">{batch.branch?.name}</td>
                  <td className="p-2">{batch.amount}</td>
                  <td className="p-2">{expirationDate.toLocaleDateString()}</td>
                  <td className={`p-2 font-bold ${statusColor}`}>{status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
```

## 6. Category Page with Subcategories

```typescript
"use client";

import { useEffect, useState } from "react";
import { getCategories, getProducts } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

export default function CategoryPage({ params }: { params: { slug: string } }) {
  const [subcategories, setSubcategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Get main category
        const mainCat = await getCategories();
        const main = mainCat.data.find(c => c.category_id === `CAT-${params.slug.toUpperCase()}`);
        
        if (main) {
          // Get subcategories
          const subRes = await getCategories(main.category_id);
          setSubcategories(subRes.data);
          setSelectedCategory(main.category_id);
          
          // Get products for this category
          const prodRes = await getProducts(1, 12, main.category_id);
          setProducts(prodRes.data);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [params.slug]);

  return (
    <div>
      {/* Subcategories */}
      {subcategories.length > 0 && (
        <div className="mb-8 flex gap-4 overflow-x-auto pb-2">
          {subcategories.map(sub => (
            <button
              key={sub.category_id}
              onClick={() => {
                setSelectedCategory(sub.category_id);
                // Fetch products for this subcategory
              }}
              className={`px-4 py-2 rounded whitespace-nowrap ${
                selectedCategory === sub.category_id
                  ? "bg-green text-white"
                  : "bg-gray-100"
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Products Grid */}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {products.map(product => (
            <ProductCard key={product.product_id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
```

## Summary

These examples show:
1. **Fetching** data from APIs
2. **Pagination** handling
3. **Error handling**
4. **Loading states**
5. **Filtering and sorting**
6. **Data enrichment** (related entities)
7. **Conditional rendering** based on data

All use the same patterns and helper functions from `/lib/api.ts`, making your codebase consistent and maintainable.
