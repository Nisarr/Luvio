# I'mIn — Product Requirements (MVP)

## What
Local work marketplace mobile app connecting people who need small jobs done (cleaning, gardening, moving, repairs, etc.) with nearby workers.

## Users
- Customer: posts jobs, reviews offers, hires workers, pays.
- Worker: browses nearby jobs, sends offers (bids), chats with customers.
Both roles share the same account (dual-role).

## Core Flows Implemented
1. **Auth** — email/password (JWT, bcrypt) + Emergent-managed Google Social Login
2. **Job Posting** — title, description, category (9 categories), city/area + optional GPS, date/time, hours, budget, up to 4 photos (base64), additional notes, payment method (Online/Cash)
3. **Discovery** — home feed with location filter, category chips, keyword search, GPS-based distance sort, in-app notification bell
4. **Bidding** — workers send/update offers with amount + message
5. **Hiring** — customer compares offers, hires; other bids auto-declined
6. **Real-time Chat** — WebSocket-backed 1:1 chat per job/worker pair; REST fallback
7. **Payments** — Stripe Checkout (test mode) for online payment, cash confirmation for in-person; status recorded (unpaid → pending → paid/cash_paid)
8. **Job Completion & Reviews** — mark complete, then leave 1–5 star review with comment; ratings roll up per user
9. **Notifications** — in-app notifications for new bids, hires, completions, and payments (unread counter on home)
10. **Job History** — My Jobs tab includes Posted / Bidded / History (completed) sections
11. **Profiles** — bio, skills, city/area, phone, avatar, rating average and count, public review list

## Design
- iOS-Native Clean personality, warm sage green (#4A6B52) + sand off-white baseline
- Bottom-tab navigation: Explore, My Jobs, Post (FAB), Chats, Profile
- Sticky headers with search + horizontal category chip row
- Bottom-sheet modals for bid and review flows
- Photo picker w/ base64 storage for images

## Backend
- FastAPI + Motor (MongoDB async), all routes under `/api`
- Collections: users, jobs, bids, threads, messages, reviews, notifications, payments, user_sessions
- JWT (7d) for password auth; Emergent session token for Google
- WebSocket at `/api/ws/chat/{thread_id}?token=…`
- Stripe Checkout Session (retrieve-based confirmation; webhook not exposed in preview env)

## Deferred / Future
- Web/portal companion (same API, different frontend)
- Push notifications (only on user request)
- Stripe webhook handler in production
- Commissions / service fees on payouts
- Automated payouts to workers
