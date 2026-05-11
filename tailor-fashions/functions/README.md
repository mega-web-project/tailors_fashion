# Cloud Functions Scaffold

This folder contains backend function examples for:

- phone OTP verification
- commission settlement
- notification fan-out
- order-triggered alerts

Recommended production additions:

- Twilio or equivalent SMS provider
- Stripe/Paystack webhook verification
- FCM topic and device-token fan-out
- KYC approval workflows
- scheduled payout jobs

If you split this into a standalone Firebase Functions project, add:

- `package.json`
- `tsconfig.json`
- `firebase-functions`
- `firebase-admin`
- `eslint` and `prettier`
