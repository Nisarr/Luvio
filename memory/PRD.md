# Luvio — Product Requirements (Neighborhood marketplace + community)

## Brand
- **Name:** Luvio (formerly LocalTasker / I'mIn)
- **Tagline:** Find help nearby or earn from local jobs

## Users
Every account can act as Customer, Worker, Seller, or All-in-one (`account_type`).

## Feature scope
### Authentication (secure)
- Signup: name, email, **international phone number with country picker (210+ countries, searchable, flag + dial code)**, password + phone OTP verification
- Twilio SMS wired with graceful DEV-mode fallback: real SMS when `TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN`/`TWILIO_FROM_NUMBER` are set, otherwise `dev_code` returned in the response
- Login by email OR phone + password
- Google Social Login (Emergent-managed) — email auto-verified
- Forgot password via phone OTP (also uses country picker)
- Verified phone/email badges; account-type editor

### Jobs marketplace
- Post job with photos, notes, payment method (Online/Cash)
- Location-based feed with GPS distance, category chips, search, city filter
- Offers/bids, hire, chat, complete, rating/review

### Community market (buy / sell / give away)
- Post item — For sale or Free (giveaway)
- 9 categories (furniture, electronics, household, clothing, books, kids, sports, garden, other)
- Photo carousel (5), city/area + GPS, distance sort
- Filter chips (All / For sale / Free)
- Listing detail with seller card, Chat with seller
- Manage own listings (mark sold, delete)
- Report listing (5 reasons + details) for safety

### Chat
- 1:1 threads for jobs and listings
- Real-time WebSocket + REST fallback

### Payments
- Stripe Checkout via `emergentintegrations` (sk_test_emergent) for online
- Cash confirmation for in-person
- Payment status tracked (unpaid → pending → paid / cash_paid)

### Notifications
- In-app bell + list, unread counter
- Triggers: new bid, hired, job completed, payment received

### Multi-language (i18n)
- 12 languages: English, Spanish, French, German, Portuguese, Italian, Russian, Turkish, Arabic (RTL), Hindi, Chinese, Japanese
- Language picker with flags + native names
- Auto-detection from device locale, persisted via SecureStore/localStorage
- Missing keys fall back to English
- Custom lightweight `t()` hook (no i18next needed)

## Design
- Luvio — sage-green primary (#4A6B52), iOS-Native Clean personality
- Bottom tabs (5): Jobs · Market · Post (FAB chooser) · Chats · Profile
- Profile links: My Jobs, My Listings, Notifications, Language

## Backend
- FastAPI + Motor (MongoDB async), all `/api` prefixed
- Collections: users, jobs, bids, threads, messages, reviews, notifications, payments, listings, reports, otps, user_sessions
- JWT (7d) + Emergent session tokens; partial-unique phone index
- WebSocket `/api/ws/chat/{thread_id}`
- OTP TTL 30 min

## Deferred (Post-Launch)
- Apply security-audit fixes (see `LAUNCH_CHECKLIST.md §3`): SEC-001 OTP disclosure, SEC-002 payment gating, SEC-003 wallet exploit, SEC-004 JWT secret rotation, SEC-005 PII exposure
- Real SMS provider (Twilio) — currently DEV mode
- Real Email provider (SendGrid) — currently DEV mode
- Stripe webhook (production) & swap `sk_test_emergent` → live key
- Push notifications (on user request)
- Refactor `server.py` (2000+ lines) into `routes/models/services/`
- AI features (description gen, price suggest, recommendations)
- Standalone Next.js SEO website for `luvio.it`

## Launch Status (v1.0.0 — June 2026)
- Marked launch-ready by user with security fixes deferred to post-launch by explicit user decision.
- Handover documents: `/app/LAUNCH_CHECKLIST.md`, `/app/HANDOVER.md`.
- Domain: luvio.it (owned by user).
- Deployment: via Emergent Publish flow.
