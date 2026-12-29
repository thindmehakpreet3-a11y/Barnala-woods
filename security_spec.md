# Security Specification — Kala & Timber 3D Furniture Showroom

## 1. Data Invariants
1. **Default Deny**: Any unmatched Firestore path denies read and write.
2. **Verified Admin Only**: Owner/Admin access requires `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped owner email (`thindmehakpreet3@gmail.com`) or existence in `/admins/{request.auth.uid}`.
3. **Order PII Isolation**: Guest visitors may `create` orders in `/orders/{orderId}` (with `paymentStatus` restricted to `'awaiting-verification'` or `'pending'`), but may NEVER `read`, `list`, `update`, or `delete` any order. Only `isAdmin()` or the authenticated `customerUid` may read/list matching orders.
4. **No Client Payment Forgery**: A client `create` on `/orders/{orderId}` cannot set `paymentStatus: 'paid'`. Only `isAdmin()` may transition `paymentStatus` to `'paid'`.
5. **Private Owner Operational Data**: `/inventory`, `/leads`, `/customers`, `/purchaseOrders`, `/dailySales`, and `/admins` are strictly `isAdmin()` only—protecting wholesale costs, supplier phones, and customer PII.
6. **Bounded Payloads & Timestamps**: All IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string enforces `.size()` limits, `items` array is bounded (`1..20`), and `createdAt`/`updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: User with email `thindmehakpreet3@gmail.com` and `email_verified: false` reading `/orders`.
2. **Order Payment Forgery**: Guest creating `/orders/ORD-1` with `"paymentStatus": "paid"`.
3. **Cross-Customer PII Scrape**: Guest or non-admin listing `/orders` without `customerUid == auth.uid`.
4. **Shadow Field Injection**: Guest creating `/orders/ORD-2` with extra ghost field `"isApproved": true`.
5. **Negative Price Tampering**: Guest creating `/orders/ORD-3` with `"total": -500`.
6. **Unbounded Items Array**: Guest creating `/orders/ORD-4` with 25 items in `items`.
7. **Shop Brand Hijack**: Non-admin updating `/settings/shop` `upiId` to attacker's UPI ID.
8. **Supplier Cost Leak**: Non-admin reading `/inventory/deccan-sofa`.
9. **CRM Scraping**: Non-admin listing `/customers`.
10. **Lead Hijack**: Non-admin updating `/leads/lead-1` status to `recovered`.
11. **ID Poisoning**: Creating `/appointments/` with a 200-char ID containing invalid characters (`../../`).
12. **Client Timestamp Spoof**: Creating `/appointments/APT-1` with a forged past timestamp instead of `request.time`.
