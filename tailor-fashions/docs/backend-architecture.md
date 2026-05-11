# Tailor Fashions Backend Architecture

## Core Principles

- Firestore is the source of truth for profiles, orders, chats, appointments, commissions, and notifications.
- Firebase Auth owns identity and session persistence.
- Firebase Storage stores media, documents, and portfolio assets.
- Cloud Functions handle payment webhooks, commission settlement, OTP flows, and KYC reviews.
- App Check is enforced on every backend entry point that supports it.

## Collections

### `users/{uid}`

Stores customer, vendor, and admin profiles.

Example:

```json
{
  "uid": "abc123",
  "fullName": "Ada Mensah",
  "username": "adastyle",
  "email": "ada@example.com",
  "phoneNumber": "+233000000000",
  "role": "customer",
  "country": "Ghana",
  "onboardingStatus": "customer_measurements",
  "profileComplete": false,
  "rememberMe": true,
  "biometricEnabled": false,
  "createdAt": "2026-05-10T00:00:00.000Z",
  "updatedAt": "2026-05-10T00:00:00.000Z"
}
```

### `vendors/{vendorId}`

Vendor storefront configuration, payout details, verification status, and analytics rollups.

### `products/{productId}`

Ready-made dresses, tailoring services, and custom packages.

### `orders/{orderId}`

Customer order lifecycle with payment state, fulfilment, shipping, and commission metadata.

### `appointments/{appointmentId}`

Booking records for consultations, fittings, and pickups.

### `chats/{chatId}` and `chats/{chatId}/messages/{messageId}`

Real-time customer-to-vendor conversations with typing indicators and read receipts.

### `measurements/{profileId}`

If you prefer collection-group reads, you can mirror measurement profiles under a top-level collection as well as user subcollections.

### `transactions/{transactionId}`

Payment ledger entries, wallet movements, escrow releases, and payout confirmations.

### `withdrawals/{withdrawalId}`

Vendor payout requests and admin approval records.

### `notifications/{notificationId}`

Per-user notification inbox with delivery and read state.

### `reviews/{reviewId}`

Ratings for vendors, products, and appointments.

### `portfolios/{portfolioId}`

Optional mirrored portfolio metadata for global search and discovery.

### `analytics/{bucketId}`

Aggregated reporting documents written only by admins or scheduled functions.

### `commissions/{commissionId}`

Commission ledger entries. These are never edited by clients.

## Relationship Model

- `users/{uid}` owns `measurements`, notification preferences, and onboarding status.
- `vendors/{vendorId}` belongs to `users/{uid}` where `role = vendor`.
- `orders/{orderId}` references `customerId`, `vendorId`, `productId`, and `appointmentId`.
- `chats/{chatId}` stores `participants` as a two-item array of user IDs.
- `transactions/{transactionId}` references order and payout records.
- `commissions/{commissionId}` mirrors the platform fee calculated from each successful sale.

## Commission Flow

1. Customer pays into escrow.
2. Cloud Function confirms payment and creates a `transactions` doc.
3. Commission is calculated from the admin-configured rate in `settings/commission`.
4. Vendor balance is updated in Firestore.
5. Payout becomes available after the configured delay.
6. Withdrawal requests are approved by admin or automated payout logic.

## Security Notes

- Never store raw card data in Firestore.
- Never expose service account credentials to the mobile app.
- Use App Check plus Firestore rules plus Functions auth checks together.
- Store only minimal profile metadata in SecureStore.
- Use Cloud Functions to verify payment webhooks, not the client.

## Index Strategy

The provided index file covers the highest-frequency reads:

- Orders by customer and vendor
- Appointments by schedule
- Chat inbox by participants and update time
- Notifications by user and recency

Add composite indexes for any vendor filtering combinations you introduce later, especially:

- category + location + rating
- role + onboardingStatus
- paymentStatus + createdAt
- participants + updatedAt
