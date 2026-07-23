# Luvio — Handover Document

**Project:** Luvio (neighborhood work marketplace + community)
**Domain:** luvio.it
**Version:** 1.0.0 (Launch)
**Handover date:** June 2026

---

## 1. Product Summary

Luvio is a mobile-first neighborhood marketplace. Users can:
- Post small jobs (cleaning, repairs, gardening, etc.) with photos, budget, time and location.
- Bid on jobs, chat in real time, complete work and pay via Stripe escrow.
- Buy, sell, or give away second-hand items in the community market.
- Verify identity via email + phone OTP, Google, or Apple Sign-In.
- Manage a wallet, upgrade to Premium/Business, feature listings.

Supported languages (13): English, Spanish, French, German, Portuguese, Italian, Russian, Turkish, Arabic (RTL), Hindi, Chinese, Japanese, Bangla.

---

## 2. Tech Stack

| Layer         | Technology                                                                 |
| ------------- | -------------------------------------------------------------------------- |
| Mobile        | Expo SDK (React Native, Expo Router file-based)                            |
| Web landing   | Same Expo app compiled to web (`app/index.tsx`)                            |
| Backend       | FastAPI (Python) + Motor (async MongoDB driver)                            |
| Database      | MongoDB (local for dev; Atlas recommended for prod)                        |
| Auth          | JWT (7-day) + Apple Sign-In (JWKS) + Google (Emergent-managed) + Phone OTP |
| Realtime      | WebSocket `/api/ws/chat/{thread_id}` + REST fallback                       |
| Payments      | Stripe Checkout via `emergentintegrations.payments.stripe`                 |
| Maps          | `react-native-maps` (native) + WebView OSM iframe (web fallback)           |
| Storage       | `expo-secure-store` (mobile) / `localStorage` (web) for tokens             |
| Push (future) | Emergent-managed (not yet wired)                                           |

---

## 3. Repository Layout

```
/app
├── backend/
│   ├── server.py            # ~2000 lines: routes, auth, WS, payments
│   ├── requirements.txt
│   ├── .env                 # env vars (see LAUNCH_CHECKLIST.md)
│   └── tests/               # pytest files
├── frontend/
│   ├── app.json             # Expo config, permissions, privacy manifest
│   ├── package.json
│   ├── app/                 # Expo Router pages
│   │   ├── _layout.tsx
│   │   ├── index.tsx        # Web landing page / mobile redirect
│   │   ├── (auth)/          # login, signup, forgot
│   │   ├── (tabs)/          # home, market, post, chats, profile
│   │   ├── legal/           # privacy, terms, cookies, delete, contact...
│   │   ├── chat/[id].tsx
│   │   ├── job/[id].tsx
│   │   ├── listing/[id].tsx
│   │   ├── map.tsx
│   │   ├── wallet.tsx
│   │   ├── premium.tsx
│   │   └── business.tsx
│   └── src/
│       ├── api/             # client.ts, storage.ts, images.ts
│       ├── components/      # JobCard, LuvioMap, LocationPickerModal, AppleSignInButton, RootErrorBoundary
│       ├── context/         # AuthContext.tsx
│       ├── data/            # countries.ts, countryList.ts
│       ├── hooks/           # useCurrency.ts
│       └── i18n/            # 13 locale files + index.tsx
├── memory/
│   ├── PRD.md               # Product Requirements
│   └── test_credentials.md  # dev-mode test credentials
├── LAUNCH_CHECKLIST.md
└── HANDOVER.md              # this file
```

---

## 4. Database Schema (MongoDB collections)

| Collection      | Key fields (non-exhaustive)                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `users`         | `user_id, username, name, email, phone, password_hash, account_type, wallet, is_premium, premium_tier, is_business, business_tier, country, currency, google_id, apple_id, phone_verified, email_verified, avatar_base64, created_at` |
| `jobs`          | `job_id, poster_id, title, description, photos[], budget, currency, lat, lng, city, category, status, payment_status, featured_until, created_at` |
| `bids`          | `bid_id, job_id, worker_id, amount, currency, status, created_at`                                                       |
| `listings`      | `listing_id, seller_id, title, description, photos[], price, currency, free (bool), category, lat, lng, city, status, featured_until` |
| `threads`       | `thread_id, participants[], job_id?, listing_id?, last_message, updated_at`                                             |
| `messages`      | `message_id, thread_id, sender_id, content, created_at`                                                                 |
| `payments`      | `payment_id, job_id, payer_id, payee_id, amount, currency, platform_fee, worker_amount, status`  (pending → held → released) |
| `wallets`       | `user_id, balances{currency:amount}, total_earned{currency:amount}, updated_at`                                         |
| `otps`          | `identifier, purpose, code, expires_at, attempts`                                                                       |
| `notifications` | `user_id, type, title, body, related_id, read (bool), created_at`                                                       |
| `reviews`       | `job_id, from_user, to_user, rating (1-5), comment, created_at`                                                         |
| `reports`       | `target_type, target_id, reporter_id, reason, details, created_at`                                                      |
| `user_sessions` | Emergent Google session bridge tokens                                                                                   |
| `platform_revenue` | commission + subscription rows (audit trail)                                                                         |

### Database migration

To move to MongoDB Atlas:
1. Create a free/paid cluster at https://cloud.mongodb.com.
2. Whitelist Emergent deployment IPs (or `0.0.0.0/0` initially).
3. Get connection string, set as `MONGO_URL` in production `.env`.
4. Run `mongodump` from local + `mongorestore` to Atlas (or start fresh — recommended for launch).

---

## 5. Backend API Reference (grouped)

Base URL: `https://<your-domain>/api`

### Auth
- `POST /api/auth/signup` — create account (email + phone + password)
- `POST /api/auth/login` — email or phone + password
- `POST /api/auth/google` — Emergent Google session exchange
- `POST /api/auth/apple` — Apple Identity Token verification (JWKS)
- `POST /api/auth/otp/send` — purpose: `signup | login | reset`
- `POST /api/auth/otp/verify`
- `POST /api/auth/password/reset`
- `GET  /api/auth/me`
- `PATCH /api/users/me` — update profile (username, country, currency, avatar)

### Jobs
- `POST /api/jobs`, `GET /api/jobs` (filters: q, category, city, distance, lat, lng)
- `GET /api/jobs/{id}`, `PATCH /api/jobs/{id}`, `DELETE /api/jobs/{id}`
- `POST /api/jobs/{id}/bids`, `GET /api/jobs/{id}/bids`
- `POST /api/jobs/{id}/hire` — accept a bid
- `POST /api/jobs/{id}/complete`
- `POST /api/jobs/{id}/review`
- `POST /api/jobs/{id}/feature` — pay to feature (⚠ see SEC-002 in Launch Checklist)

### Marketplace listings
- `POST /api/listings`, `GET /api/listings`
- `GET /api/listings/{id}`, `PATCH /api/listings/{id}`, `DELETE /api/listings/{id}`
- `POST /api/listings/{id}/sold`, `POST /api/listings/{id}/report`

### Chat
- `GET /api/threads` — user's inbox
- `GET /api/threads/{id}/messages`
- `POST /api/threads/{id}/messages`
- `WS   /api/ws/chat/{thread_id}`

### Payments (Stripe)
- `POST /api/jobs/{id}/pay/create-session` — create Stripe Checkout
- `GET  /api/payments/status?session_id=...`
- `POST /api/jobs/{id}/pay/release` — release escrow to worker wallet
- `POST /api/jobs/{id}/pay/mark-cash` — worker confirms cash received

### Wallet & subscriptions
- `GET  /api/wallet`
- `POST /api/wallet/withdraw`
- `POST /api/subscriptions/premium`
- `POST /api/subscriptions/business`

### Notifications
- `GET /api/notifications`, `PATCH /api/notifications/{id}/read`

### Legal / GDPR
- `DELETE /api/users/me` — permanently delete account + data

---

## 6. Data Collected (for App Store / Play Store data-safety forms)

| Type              | Collected? | Purpose                              | Optional? |
| ----------------- | ---------- | ------------------------------------ | --------- |
| Email             | Yes        | Auth, notifications                  | No        |
| Phone number      | Yes        | Auth via OTP                         | No        |
| Name / Username   | Yes        | Display in listings & chat           | No        |
| Precise location  | Yes        | Show nearby jobs & listings          | Yes       |
| Photos            | Yes (base64) | Job/listing images, avatar         | Yes       |
| Payment info      | No         | Handled entirely by Stripe           | —         |
| Device identifiers| No         | —                                    | —         |
| Chat content      | Yes        | Deliver messages between users       | No        |

Data is **not** sold. Users can delete their account (and all associated data) from **Profile → Delete Account**.

---

## 7. Store Copy (short + long)

### Short description (80 chars)
> Your neighborhood for jobs, help, and second-hand deals.

### Long description
> Luvio is the neighborhood app for finding local jobs, hiring trusted help, buying, selling, and giving away items — all near you.
>
> • **Post small jobs** — cleaning, gardening, repairs, moving, tutoring and more.
> • **Bid or hire** — get quotes from verified locals, chat in real time.
> • **Community market** — sell items you don't need or give them away for free.
> • **Safe payments** — pay online with escrow protection or in cash.
> • **Trust badges** — verified phone, email, ID, and reviews.
> • **13 languages** — including English, Spanish, French, German, Italian, Portuguese, Arabic, Hindi, Chinese and more.
>
> Luvio is free to post. Optional Premium and Business plans unlock featured placement, higher photo limits, and dedicated support.

### Keywords
`neighborhood, local jobs, gigs, marketplace, buy sell, community, second hand, tasks, hire, freelance`

---

## 8. Support & Contact

- Support email: `support@luvio.it` (set up via SendGrid / your email provider)
- Legal / Privacy: `privacy@luvio.it`
- In-app contact: `Profile → Contact Us` (`/legal/contact`)

---

## 9. Post-Launch Roadmap (optional)

1. Address security fixes (SEC-001 to SEC-005) — see `LAUNCH_CHECKLIST.md §3`.
2. Refactor `server.py` into `routes/`, `models/`, `services/` for scalability.
3. Add push notifications (Emergent-managed) — requires `google-services.json`.
4. AI features: description generator, price suggester, recommendations.
5. Optional: standalone Next.js website for SEO.

---

## 10. Contact & Ownership

- **Owner:** the user (all code, database, domain, and third-party accounts).
- **Emergent** provides the deployment platform and can be swapped for self-hosting later.
- **All third-party services** (Stripe, Twilio, SendGrid, Apple, Google, MongoDB Atlas) are billed directly to the user's accounts.

*Prepared as the final launch handover for Luvio v1.0.0.*
