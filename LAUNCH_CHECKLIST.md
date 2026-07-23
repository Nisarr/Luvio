# Luvio — Launch Checklist

**Version:** 1.0.0
**Status:** Ready for publication with documented pre-launch tasks
**Last updated:** June 2026

---

## 1. Publish Flow (via Emergent)

1. Click **Publish** (top-right in Emergent).
2. Choose **Deploy Web + Mobile builds** in the panel.
3. Add your custom domain `luvio.it` for the web landing.
4. Generate **iOS build** (needs Apple Developer account) → submit via TestFlight → App Store.
5. Generate **Android build** (`.aab` / `.apk`) → upload to Google Play Console → publish.

You can redeploy any time after code changes at no extra cost.

---

## 2. Production Environment Variables (MUST swap before real users)

Update these in `/app/backend/.env` (or the deployed environment):

| Key                       | Current (Dev)                     | Production value                                    |
| ------------------------- | --------------------------------- | --------------------------------------------------- |
| `STRIPE_API_KEY`          | `sk_test_emergent` (test)         | **YOUR live** `sk_live_...` key                     |
| `OTP_DEV_MODE`            | on (implicit — returns code)      | **`0`** (turn off, or set both providers below)     |
| `TWILIO_ACCOUNT_SID`      | empty                             | Your Twilio SID                                     |
| `TWILIO_AUTH_TOKEN`       | empty                             | Your Twilio token                                   |
| `TWILIO_FROM_NUMBER`      | empty                             | Your Twilio SMS number                              |
| `SENDGRID_API_KEY`        | empty                             | Your SendGrid API key                               |
| `SENDGRID_SENDER_EMAIL`   | empty                             | A verified sender (e.g. `noreply@luvio.it`)         |
| `JWT_SECRET`              | committed in repo (see risk)      | **Rotate** to a new 64-hex random value             |
| `APPLE_AUDIENCES`         | bundle + Expo host                | Only your bundle ID for production                  |
| `CORS_ORIGINS`            | `*`                               | `https://luvio.it,https://www.luvio.it`             |
| `FRONTEND_URL`            | preview URL                       | `https://luvio.it`                                  |
| `MONGO_URL`               | local Mongo                       | Managed MongoDB (Atlas cluster URI)                 |
| `DB_NAME`                 | `test_database`                   | `luvio_prod`                                        |

### Where to obtain keys

- **Stripe live:** https://dashboard.stripe.com → Developers → API keys → *Live mode*
- **Twilio:** https://console.twilio.com → Account → API keys & tokens; buy an SMS number
- **SendGrid:** https://app.sendgrid.com → Settings → API Keys; verify sender identity
- **Apple:** https://developer.apple.com/account → Certificates, Identifiers & Profiles
- **Google Play:** https://play.google.com/console → App signing

---

## 3. Known Security Risks — Deferred by user decision

> ⚠️ **The user chose to publish without applying the security-audit fixes.** They are listed here so you can address them immediately after launch. See `/app/test_reports/` and the audit report for full details.

| ID       | Severity | Summary                                                                 | Suggested fix                                                                             |
| -------- | -------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| SEC-001  | CRITICAL | OTP `dev_code` returned in API response → account takeover possible.    | Set `OTP_DEV_MODE=0` and configure Twilio + SendGrid so the code is never in the payload. |
| SEC-002  | HIGH     | Premium / Business / Featured entitlements activate without Stripe pay. | Gate `POST /api/subscriptions/*` and `/feature` behind a verified Stripe session/webhook. |
| SEC-003  | HIGH     | `mark-cash` credits worker wallet with no real payment; hire has no bid check. | Only credit wallets from verified funds; require accepted-bid check in `POST /api/jobs/{id}/hire`. |
| SEC-004  | HIGH     | `JWT_SECRET` committed to the repo — anyone with source can forge JWTs. | Rotate secret, load only from secret store, purge from git history.                       |
| SEC-005  | MEDIUM   | `GET /api/users/{id}` returns phone / email / exact GPS to any logged-in user. | Return only public fields (username, avatar, ratings, city).                          |
| Extra    | LOW      | CORS wildcard + credentials; no OTP-send rate limit; no photo size/MIME cap; web token in localStorage. | See audit doc — hardening tasks. |

**Recommendation:** Fix SEC-001 to SEC-004 within the first week of launch. SEC-005 within one month.

---

## 4. App-Store Readiness

### iOS App Store ✅
- Bundle ID: `com.emergent.nearbywork.e9nq6d` (rename to your final bundle in `app.json` before build)
- Apple Sign-In: implemented (`expo-apple-authentication`)
- Permission strings: Camera, Photo Library (read/save), Location (all set in `app.json`)
- Privacy Manifest (`NSPrivacyAccessedAPITypes`): declared for UserDefaults, FileTimestamp, SystemBootTime, DiskSpace
- Encryption declaration: `ITSAppUsesNonExemptEncryption=false`
- Legal pages inside app: Privacy, Terms, Cookies, Community Guidelines, Delete Account, Contact
- Root Error Boundary in place

### Google Play ✅
- Package: `com.emergent.nearbywork.e9nq6d`
- Adaptive icon + white background
- Permissions declared: `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `CAMERA`, `READ_MEDIA_IMAGES`
- Data-safety form: fill using PRD + `HANDOVER.md#data-collected`
- Account deletion route reachable in-app (satisfies Play Store requirement)

### Both stores
- Add screenshots (min 3 phone screenshots each store)
- Add short description + full description (see `HANDOVER.md#store-copy`)
- Set content rating (Everyone / 12+)
- Add support URL: `https://luvio.it/support` and privacy URL: `https://luvio.it/legal/privacy`

---

## 5. Domain & Web

- Domain `luvio.it` — owned by user.
- After Emergent web deploy, add `CNAME` or `A` records as shown in the Emergent deployment panel.
- SSL is auto-provisioned by Emergent.
- The landing page (`app/index.tsx`) is served for unauthenticated web visitors.

---

## 6. Ownership & Handover

Everything is already yours:

- **Source code** → in this repo (download via Emergent → *Download code*)
- **Domain** `luvio.it` → registered under your account
- **Stripe / Twilio / SendGrid / Google / Apple** → accounts under your name
- **MongoDB data** → move to a MongoDB Atlas cluster (see `HANDOVER.md#database-migration`)
- **Emergent LLM key** → optional; only used if you add AI features later
- **Deployment infra** → Emergent-managed; you can export code and self-host if desired

Nothing requires transfer from anyone else.

---

## 7. Go-Live Sequence (recommended)

1. Rotate `JWT_SECRET` and swap all production env vars (§2).
2. Set `OTP_DEV_MODE=0` and configure Twilio + SendGrid.
3. Move `STRIPE_API_KEY` to live key.
4. Point `luvio.it` DNS to Emergent web deploy.
5. Generate iOS + Android builds; submit for review.
6. Publish + monitor logs for 48h.
7. Schedule SEC-002 / SEC-003 fixes within week 1.
