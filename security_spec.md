# Artesanías Lipita — Security Specification (RBAC 2 Roles)

## Roles
1. **Owner (`owner`)**: Verified email `isaias565@gmail.com` or active `staff_roles/{emailKey}` with `role == 'owner'`. Full access to categories, products (create/edit/delete), orders (read/update/delete), store settings (bank accounts, carriers, hours, WhatsApp), and staff roles.
2. **Seller (`seller`)**: Verified email with active `staff_roles/{emailKey}` where `role == 'seller'`. Can create/edit products and read/dispatch orders (`status`, `trackingNumber`, `notes`, `updatedAt`, `updatedBy`). Cannot delete products/orders, modify categories, alter store settings/banks/carriers, or manage staff roles.
3. **Public Visitor**: Can read active catalog products, categories, and `/settings/public`. Can create a new order forced to `status == 'Pendiente'` and `paymentMethod == 'Transferencia bancaria'`. Cannot read, list, update, or delete any order or staff role.

## Data Invariants
- Every document ID matches `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
- Every `string` field enforces explicit `.size()` boundaries.
- `createdAt` and `updatedAt` are validated against `request.time`.
- `orders` PII (`customerName`, `customerPhone`, `address`) is never readable or listable by unauthenticated users or non-staff accounts.
- `staff_roles` cannot be self-created, self-escalated, or listed by sellers.

## Dirty Dozen Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. Public visitor tries `list` on `/orders` (PII leak).
2. Public visitor creates order with `status: "Confirmado"` (state shortcutting).
3. Public visitor creates order with `paymentMethod: "Contra entrega"` (policy violation).
4. Public visitor updates `/products/{id}` price to `0.01`.
5. Unverified email matching owner tries to access `/staff_roles` (`email_verified: false` spoofing).
6. Seller tries to `delete` `/products/{id}`.
7. Seller tries to `create` or `update` `/categories/{id}`.
8. Seller tries to `update` `/settings/public` bank account number.
9. Seller tries to `update` `/staff_roles/{ownKey}` to `role: "owner"` (privilege escalation).
10. Seller tries to `update` `/orders/{id}` changing `subtotal` or `items` (only `status`, `trackingNumber`, `notes`, `updatedAt`, `updatedBy` allowed).
11. Attacker injects shadow field `isAdmin: true` into `/products/{id}` or `/orders/{id}`.
12. Attacker injects a 500-char invalid document ID or oversized `imageUrl` > 350KB.
