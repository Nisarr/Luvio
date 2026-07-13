# I'mIn — Local Work Marketplace

## What is it?
A mobile-first marketplace where neighbors post small jobs (cleaning, moving, gardening, repairs, tutoring, etc.) and locals bid to help. Post → get offers → chat → hire → complete → review.

## Stack
- **Mobile app**: Expo (React Native) + Expo Router (file-based)
- **Backend**: FastAPI + MongoDB (motor)
- **Auth**: JWT email/password AND Emergent-managed Google OAuth
- **Real-time chat**: FastAPI WebSockets + REST fallback

## Core features (MVP shipped)
- Auth: email/password (JWT) + Google social login (Emergent)
- Location-based job feed with GPS + city text filter, distance sorting (haversine)
- Job posting with category, description, date/time, hours, budget
- Bidding: workers submit/update offers with amount + message
- Real-time chat between poster and each bidder (WebSocket + fallback)
- Hire flow: poster picks winning bid, others auto-declined
- Complete job + rating/review (5-star + comment); rating aggregated on profile
- Profile: name, bio, skills, city/area, phone, avatar; reviews list

## API (prefix /api)
- POST `/auth/signup`, `/auth/login`, `/auth/google-session`, `/auth/logout`
- GET `/auth/me`, `/users/me`, `/users/{id}`; PATCH `/users/me`
- GET `/jobs`, `/jobs/mine`, `/jobs/{id}`; POST `/jobs`
- POST `/jobs/{id}/bids`, `/jobs/{id}/hire/{worker_id}`, `/jobs/{id}/complete`, `/jobs/{id}/review`
- POST `/threads/open`; GET `/threads`, `/threads/{id}/messages`; POST `/threads/{id}/messages`
- WS `/api/ws/chat/{thread_id}?token=...`
- GET `/meta/categories`

## Not in MVP (roadmap)
- Payments (Stripe) — deferred as requested
- Push notifications
- Native web app (mobile-only for now)
- Advanced search filters (distance slider, budget range, verified badges)
