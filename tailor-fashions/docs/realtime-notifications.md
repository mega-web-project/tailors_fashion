# Real-Time System

## Firestore listeners

- `users/{uid}` for auth/profile state
- `orders` queries filtered by `customerId` or `vendorId`
- `appointments` queries filtered by `customerId` or `vendorId`
- `chats/{chatId}/messages` for live messaging
- `notifications` query filtered by `userId`

## Chat behavior

- Store `participants`, `lastMessage`, `updatedAt`, and `typingState` on each chat document.
- Persist every message in the nested `messages` collection.
- Use a per-chat listener for the message timeline and a per-user listener for the inbox.
- Mark messages as read by updating `readAt` and `readBy` fields.

## Notifications

- FCM should fan out order, appointment, and payout events.
- Firestore should remain the delivery log for in-app notifications.
- Use Cloud Functions to send push notifications when a document is created or updated.
- Store device tokens under `users/{uid}/devices/{tokenId}`.

## Typing indicators

- Keep transient typing state in a short-lived `typing` document or chat subcollection.
- Expire typing state with a scheduled cleanup function or TTL field.

## Read receipts

- Keep `lastReadMessageId` and `lastReadAt` on chat participants.
- Update those fields when the chat screen gains focus and when the user scrolls to the bottom.
