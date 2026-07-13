# I'mIn — Product Requirements (MVP + Marketplace + OTP Auth)

## What
Local work marketplace + community exchange. People post small jobs and nearby workers help. People also sell or give away items to neighbors.

## Users
Every account can act as Customer, Worker, Seller, or All-in-one (`account_type`).

## Feature scope
### Authentication (SECURE)
- Signup: full name, email, phone, password + phone OTP verification (DEV mode returns code in response; swap to Twilio when creds provided)
- Login by email OR phone + password
- Google Social Login (Emergent-managed) — email auto-verified
- Forgot password via phone OTP
- Profile: verified badges (phone, email), account_type selector, phone re-verify flow

### Jobs (marketplace for services)
- Post job with photos (base64), notes, payment method (Online/Cash)
- Nearby feed with GPS distance, category chips, search, city filter
- Offers/bids, hire flow, chat, complete, review/rating

### Community Market (buy / sell / give away)
- Post item — For sale ($ price) or Free (giveaway)
- Categories (furniture, electronics, household, clothing, books, kids, sports, garden, other)
- Photo carousel (up to 5), city/area + GPS
- Grid feed with distance, category chips, type filter (All / For sale / Free)
- Listing detail with seller profile card, chat with seller
- Manage own listings (mark sold, delete)
- Report listing (safety) with reasons and details

### Chat
- 1:1 threads for both jobs and listings
- Real-time via WebSocket (`/api/ws/chat/{thread_id}?token=…`) + REST fallback

### Payments
- Stripe Checkout Session via `emergentintegrations` (sk_test_emergent) for online payment
- Cash confirmation option for in-person payment
- Payment status recorded (unpaid / pending / paid / cash_paid)

### Notifications
- In-app bell + list; unread counter on Home
- Triggers: new bid, hired, job completed, payment received

### Safety
- Reports collection stores reports against listings/users/jobs

## Design
- I'mIn — iOS-Native Clean personality, sage green primary (#4A6B52)
- Bottom tabs: Jobs · Market · Post (FAB chooser) · Chats · Profile
- Profile has links to My Jobs, My Listings, Notifications

## Backend
- FastAPI + Motor MongoDB, all `/api` prefixed
- Collections: users, jobs, bids, threads, messages, reviews, notifications, payments, listings, reports, otps, user_sessions
- JWT (7 day) + Emergent session tokens
- WebSocket for chat
- Partial unique index on phone (empty ignored)
- OTP TTL 30 min (auto-expire)

## Deferred
- Real SMS provider (Twilio) — currently DEV mode returns code in response body
- Stripe webhook handler (in prod)
- Web frontend (same API)
- Push notifications (only on user request)
- Commissions/service fees on payouts
