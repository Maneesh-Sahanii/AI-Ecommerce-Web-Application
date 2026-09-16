# Review API Testing Guide

## Prerequisites
- Server running on `http://localhost:4000`
- Postman or Thunder Client installed
- At least one product created in the database
- Test user account ready

---

## Test Flow

### ✅ Step 1: Login to Get Auth Cookie

**Request:**
```
POST http://localhost:4000/api/v1/auth/login
Content-Type: application/json

{
  "email": "testuser@example.com",
  "password": "password123"
}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "id": "uuid-here",
    "name": "Test User",
    "email": "testuser@example.com",
    "role": "user"
  },
  "token": "jwt-token-here",
  "message": "Logged in successfully"
}
```

**Action:** ✅ Copy the token from response OR verify cookie is set in browser's Cookie section
- Postman: Check "Cookies" tab
- Thunder Client: Cookies automatically stored

---

### ✅ Step 2: Create First Review

**Request:**
```
POST http://localhost:4000/api/v1/products/{productId}/reviews
Content-Type: application/json
Authorization: Bearer {token}
(Cookie automatically sent by client)

{
  "rating": 4,
  "comment": "Good product, fast delivery!"
}
```

**Example with real IDs:**
```
POST http://localhost:4000/api/v1/products/550e8400-e29b-41d4-a716-446655440000/reviews
```

**Expected Response (201 CREATED):**
```json
{
  "success": true,
  "message": "Review created successfully",
  "review": {
    "id": "review-uuid",
    "product_id": "product-uuid",
    "user_id": "user-uuid",
    "rating": 4,
    "comment": "Good product, fast delivery!",
    "created_at": "2026-08-18T10:30:00.000Z"
  },
  "product": {
    "id": "product-uuid",
    "name": "Product Name",
    "ratings": 4,
    "num_reviews": 1,
    ...
  }
}
```

**Verify:**
- ✅ `message` says "created successfully" (not updated)
- ✅ `ratings` = 4 (average of reviews)
- ✅ `num_reviews` = 1

---

### ✅ Step 3: Update Same Review (Different Rating)

**Request:** (Same endpoint, same user)
```
POST http://localhost:4000/api/v1/products/{productId}/reviews
Content-Type: application/json
Authorization: Bearer {token}

{
  "rating": 5,
  "comment": "Actually, excellent product! Changed my mind."
}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Review updated successfully",
  "review": {
    "id": "review-uuid",  // ← Same review ID as before
    "product_id": "product-uuid",
    "user_id": "user-uuid",
    "rating": 5,  // ← Updated value
    "comment": "Actually, excellent product! Changed my mind.",
    "created_at": "2026-08-18T10:30:00.000Z"
  },
  "product": {
    "id": "product-uuid",
    "ratings": 5,  // ← Recalculated
    "num_reviews": 1,  // ← Still 1 (not incremented)
    ...
  }
}
```

**Verify:**
- ✅ `message` says "updated successfully" (not created)
- ✅ Review ID is **same** as Step 2 (no new row)
- ✅ `rating` changed to 5
- ✅ `num_reviews` still 1 (didn't create duplicate)

---

### ✅ Step 4: Get All Reviews for Product (Public)

**Request:** (No auth needed)
```
GET http://localhost:4000/api/v1/products/{productId}/reviews
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "count": 1,
  "reviews": [
    {
      "id": "review-uuid",
      "product_id": "product-uuid",
      "user_id": "user-uuid",
      "rating": 5,
      "comment": "Actually, excellent product! Changed my mind.",
      "created_at": "2026-08-18T10:30:00.000Z",
      "user_name": "Test User"  // ← Joined from users table
    }
  ]
}
```

**Verify:**
- ✅ Shows 1 review (count = 1)
- ✅ Contains `user_name` (joined from users table)
- ✅ Shows the updated comment and rating

---

### ✅ Step 5: Create Another Review from Different User

**Request:** (Login with different user first, then POST)
```
POST http://localhost:4000/api/v1/products/{productId}/reviews
Content-Type: application/json
Authorization: Bearer {different-user-token}

{
  "rating": 3,
  "comment": "Average product, nothing special"
}
```

**Expected Response (201 CREATED):**
```json
{
  "success": true,
  "message": "Review created successfully",
  "review": {
    "id": "different-review-uuid",  // ← New ID
    "product_id": "product-uuid",
    "user_id": "different-user-uuid",
    "rating": 3,
    "comment": "Average product, nothing special",
    "created_at": "2026-08-18T10:45:00.000Z"
  },
  "product": {
    "id": "product-uuid",
    "ratings": 4,  // ← Recalculated: (5 + 3) / 2 = 4
    "num_reviews": 2,  // ← Incremented to 2
    ...
  }
}
```

**Verify:**
- ✅ New review ID created
- ✅ `ratings` recalculated to 4 (average of 5 and 3)
- ✅ `num_reviews` incremented to 2

---

### ✅ Step 6: Get All Reviews Again

**Request:**
```
GET http://localhost:4000/api/v1/products/{productId}/reviews
```

**Expected Response:**
```json
{
  "success": true,
  "count": 2,
  "reviews": [
    {
      "id": "different-review-uuid",
      "user_name": "Second User",
      "rating": 3,
      "comment": "Average product, nothing special",
      "created_at": "2026-08-18T10:45:00.000Z"
    },
    {
      "id": "review-uuid",
      "user_name": "Test User",
      "rating": 5,
      "comment": "Actually, excellent product! Changed my mind.",
      "created_at": "2026-08-18T10:30:00.000Z"
    }
  ]
}
```

**Verify:**
- ✅ Shows 2 reviews
- ✅ Ordered by `created_at DESC` (newest first)
- ✅ Both user names displayed

---

### ✅ Step 5: Admin Dashboard and User Management

Login with an admin account first. Keep the authentication cookie in Postman, or use
the token returned by the login endpoint according to the authentication setup.

#### 5.1 Dashboard Statistics

**Request:**
```
GET http://localhost:4000/api/v1/admin/stats
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "totalRevenue": 999,
  "totalOrders": 1,
  "totalUsers": 2,
  "totalProducts": 5,
  "orderStatusBreakdown": [],
  "topSellingProducts": [],
  "recentOrders": [],
  "revenueLast7Days": []
}
```

The values depend on the current database, but all eight fields must be present in
one response.

#### 5.2 List Users Without Passwords

**Request:**
```
GET http://localhost:4000/api/v1/admin/users
```

Verify that every user contains only fields such as `id`, `name`, `email`, `role`,
and `created_at`. The response must not contain a `password` field.

#### 5.3 Delete a Normal User

**Request:**
```
DELETE http://localhost:4000/api/v1/admin/users/{normal-user-id}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "userId": "user-uuid"
}
```

#### 5.4 Attempt to Delete an Admin

**Request:**
```
DELETE http://localhost:4000/api/v1/admin/users/{admin-user-id}
```

**Expected Response (400 BAD REQUEST):**
```json
{
  "success": false,
  "message": "Admin users cannot be deleted"
}
```

The admin record must remain in the database.

### ✅ Step 7: Razorpay Payment and Order Testing

The payment routes are mounted at `/api/v1/payments` and order routes at `/api/v1/orders`.
Both endpoints require the authenticated user's cookie/token.

#### 7.1 Create a Razorpay Order

**Request:**
```
POST http://localhost:4000/api/v1/payments/create-order
Content-Type: application/json

{
  "amount": 999
}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "order": {
    "id": "order_xxxxx"
  },
  "keyId": "rzp_test_xxxxx"
}
```

Save `order.id` as `razorpayOrderId`. A real payment ID and signature are generated by
the Razorpay Checkout widget in the frontend. The test card is `4111 1111 1111 1111`
with any future expiry date and any CVV.

#### 7.2 Generate a Fake Test Signature

For backend-only testing, generate a signature using the same Razorpay secret from
`server/config/config.env`:
```javascript
const crypto = require("crypto");
const razorpayOrderId = "order_xxxxx";
const razorpayPaymentId = "pay_test123";
const signature = crypto
  .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
  .update(`${razorpayOrderId}|${razorpayPaymentId}`)
  .digest("hex");
console.log(signature);
```

When using the Node REPL from the `server` directory, load the project config first:
```javascript
const { config } = await import("dotenv");
config({ path: "./config/config.env" });
```

#### 7.3 Place the Order

**Request:**
```
POST http://localhost:4000/api/v1/orders
Content-Type: application/json
```

```json
{
  "items": [
    {
      "productId": "product-uuid",
      "quantity": 1,
      "price": 999,
      "title": "Product Name",
      "image": "https://example.com/product.jpg"
    }
  ],
  "shippingInfo": {
    "fullName": "Test User",
    "state": "Maharashtra",
    "city": "Mumbai",
    "country": "India",
    "address": "Test address",
    "pincode": "400001",
    "phone": "9876543210"
  },
  "taxPrice": 0,
  "shippingPrice": 0,
  "totalPrice": 999,
  "razorpayOrderId": "order_xxxxx",
  "razorpayPaymentId": "pay_test123",
  "razorpaySignature": "signature-from-previous-step"
}
```

**Expected Response (201 CREATED):**
```json
{
  "success": true,
  "orderId": "order-uuid",
  "message": "Order placed successfully"
}
```

**Invalid signature check:** Change one character in `razorpaySignature` and retry.
The API must return `400` with `Payment verification failed` and must not create an order.

### ✅ Step 8: Delete Review (As Owner)

**Request:**
```
DELETE http://localhost:4000/api/v1/products/{productId}/reviews/{reviewId}
Authorization: Bearer {original-user-token}
```

Use the review ID from Step 2/3 (the first user's review).

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Review deleted successfully",
  "product": {
    "id": "product-uuid",
    "ratings": 3,  // ← Recalculated: only 3 remains
    "num_reviews": 1,  // ← Back to 1
    ...
  }
}
```

**Verify:**
- ✅ Deletion successful
- ✅ `ratings` recalculated to 3 (only second review remains)
- ✅ `num_reviews` decremented to 1

---

### ✅ Step 9: Delete Review as Admin

**Request:** (Login as admin user)
```
DELETE http://localhost:4000/api/v1/products/{productId}/reviews/{reviewId}
Authorization: Bearer {admin-token}
```

Use the remaining review ID (second user's review).

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Review deleted successfully",
  "product": {
    "id": "product-uuid",
    "ratings": 0,  // ← No reviews left
    "num_reviews": 0,
    ...
  }
}
```

**Verify:**
- ✅ Admin can delete any review
- ✅ `ratings` reset to 0 (no reviews)
- ✅ `num_reviews` = 0

---

### ❌ Step 10: Try Unauthorized Delete

**Request:** (Try to delete with different user token)
```
DELETE http://localhost:4000/api/v1/products/{productId}/reviews/{reviewId}
Authorization: Bearer {different-user-token}
```

**Expected Response (403 FORBIDDEN):**
```json
{
  "success": false,
  "message": "You are not authorized to delete this review"
}
```

**Verify:**
- ✅ Returns 403 status
- ✅ Error message displayed
- ✅ Review NOT deleted

---

## Error Cases to Test

### 1. Invalid Rating
```
POST /api/v1/products/{productId}/reviews
{ "rating": 10, "comment": "Out of range" }

Response: 400 BAD REQUEST
{ "message": "Rating must be between 0 and 5" }
```

### 2. Missing Comment
```
POST /api/v1/products/{productId}/reviews
{ "rating": 4 }

Response: 400 BAD REQUEST
{ "message": "Please provide rating and comment" }
```

### 3. Non-existent Product
```
POST /api/v1/products/invalid-id/reviews
{ "rating": 4, "comment": "Test" }

Response: 404 NOT FOUND
{ "message": "Product not found" }
```

### 4. Non-existent Review
```
DELETE /api/v1/products/{productId}/reviews/invalid-id

Response: 404 NOT FOUND
{ "message": "Review not found" }
```

### 5. Unauthenticated Request
```
POST /api/v1/products/{productId}/reviews
(No Authorization header)

Response: 401 UNAUTHORIZED
{ "message": "Please login to access this resource" }
```

---

## Summary Checklist

- [ ] Step 1: Login successful, cookie/token obtained
- [ ] Step 2: Create review → 201 status, 1 review counted
- [ ] Step 3: Update review → 200 status, same review ID, no new row
- [ ] Step 4: Get reviews → Shows user names, 1 review
- [ ] Step 5: Second user review → Average rating calculated, count = 2
- [ ] Step 6: Get reviews → Shows both, ordered by date DESC
- [ ] Step 7: Delete as owner → 200 status, ratings recalculated
- [ ] Step 8: Delete as admin → Works without auth error
- [ ] Step 9: Unauthorized delete → 403 error
- [ ] Error cases → All validations working

---

## Postman Collection Tips

1. **Save Base URL as Variable:**
   - Set `{{base_url}}` = `http://localhost:4000`
   - Use `{{base_url}}/api/v1/products`

2. **Save Tokens:**
   - In auth response, add script to extract token:
   ```javascript
   if (pm.response.code === 200) {
       pm.environment.set("token", pm.response.json().token);
   }
   ```
   - Use `{{token}}` in Authorization header

3. **Organize in Folders:**
   - Auth (Login)
   - Reviews (Create, Get, Delete)
   - Error Cases

4. **Use Tests Tab:**
   - Verify response codes
   - Check fields exist
   - Validate calculations
