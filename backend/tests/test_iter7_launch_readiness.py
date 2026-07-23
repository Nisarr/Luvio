"""
Iter-7 Luvio launch-readiness E2E backend test suite.

Covers the 11 flows requested in the review: auth (OTP, signup, login, /me,
password reset, duplicate rejection), profile, jobs, bids, hire, complete,
review, listings, chat REST+WebSocket, payments (Stripe test), wallet,
notifications, multi-currency, GDPR delete, and health/CORS.

Uses EXPO_PUBLIC_BACKEND_URL (from frontend/.env) — no localhost.
"""
import os
import json
import time
import uuid
import asyncio
from pathlib import Path

import pytest
import requests
import websockets

# --- Base URL ---------------------------------------------------------------
_env_file = Path("/app/frontend/.env")
_backend = None
for line in _env_file.read_text().splitlines():
    if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
        _backend = line.split("=", 1)[1].strip().strip('"')
        break
if not _backend:
    _backend = os.environ.get("EXPO_BACKEND_URL", "").rstrip("/")
assert _backend, "EXPO_PUBLIC_BACKEND_URL not found"
BASE = _backend.rstrip("/") + "/api"
WS_BASE = BASE.replace("https://", "wss://").replace("http://", "ws://")


def _uniq() -> str:
    return uuid.uuid4().hex[:8]


@pytest.fixture(scope="session")
def sess():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------------------------------------------------------------------------
# 11. Health + CORS
# ---------------------------------------------------------------------------
class TestHealth:
    def test_health(self, sess):
        r = sess.get(f"{BASE}/")
        assert r.status_code == 200
        d = r.json()
        assert d.get("status") == "ok"

    def test_cors_wildcard(self, sess):
        r = sess.options(
            f"{BASE}/",
            headers={
                "Origin": "https://example.com",
                "Access-Control-Request-Method": "GET",
            },
        )
        # CORS_ORIGINS=* → wildcard header present. Some FastAPI/Starlette
        # setups reflect the origin instead — accept either.
        allow = r.headers.get("access-control-allow-origin", "")
        assert allow in ("*", "https://example.com"), f"CORS header missing: {r.headers}"


# ---------------------------------------------------------------------------
# 1. Auth flows
# ---------------------------------------------------------------------------
class TestAuth:
    """OTP → signup → login (email + phone) → /me → password reset → duplicates"""

    def _signup(self, sess, email, phone, password="Test1234!", name="Launch Cust", verify_phone=True):
        # OTP send/verify for phone to persist phone_verified=true
        if verify_phone:
            r = sess.post(f"{BASE}/auth/otp/send", json={"phone": phone, "purpose": "signup"})
            assert r.status_code == 200, r.text
            dev_code = r.json().get("dev_code")
            assert dev_code, f"dev_code missing (OTP_DEV_MODE off?): {r.json()}"
            r = sess.post(
                f"{BASE}/auth/otp/verify",
                json={"phone": phone, "code": dev_code, "purpose": "signup"},
            )
            assert r.status_code == 200 and r.json().get("verified") is True

        r = sess.post(
            f"{BASE}/auth/signup",
            json={
                "email": email,
                "phone": phone,
                "password": password,
                "name": name,
                "account_type": "both",
            },
        )
        assert r.status_code == 200, r.text
        return r.json()

    def test_full_auth_flow(self, sess):
        stamp = _uniq()
        email = f"launch_cust_{stamp}@example.com"
        phone = f"+1555999{stamp[:4].zfill(4)}"

        # OTP send returns dev_code
        r = sess.post(f"{BASE}/auth/otp/send", json={"phone": phone, "purpose": "signup"})
        assert r.status_code == 200
        payload = r.json()
        assert payload.get("sent") is True
        assert payload.get("channel") == "sms"
        dev_code = payload.get("dev_code")
        assert dev_code and len(dev_code) >= 4

        # Verify OTP
        r = sess.post(
            f"{BASE}/auth/otp/verify",
            json={"phone": phone, "code": dev_code, "purpose": "signup"},
        )
        assert r.status_code == 200
        assert r.json().get("verified") is True

        # Signup
        r = sess.post(
            f"{BASE}/auth/signup",
            json={
                "email": email,
                "phone": phone,
                "password": "Test1234!",
                "name": "Launch Cust",
                "account_type": "both",
            },
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and "user" in data
        token = data["token"]
        assert data["user"]["email"] == email
        assert data["user"].get("phone_verified") is True  # phone was OTP-verified
        assert "password_hash" not in data["user"]

        # Login with email
        r = sess.post(
            f"{BASE}/auth/login",
            json={"identifier": email, "password": "Test1234!"},
        )
        assert r.status_code == 200
        assert r.json()["user"]["user_id"] == data["user"]["user_id"]

        # Login with phone
        r = sess.post(
            f"{BASE}/auth/login",
            json={"identifier": phone, "password": "Test1234!"},
        )
        assert r.status_code == 200

        # /auth/me
        r = sess.get(f"{BASE}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        me_env = r.json()
        # /auth/me returns {"user": {...}}
        me = me_env.get("user") or me_env
        assert me["email"] == email
        assert me["user_id"] == data["user"]["user_id"]

        # Wrong password
        r = sess.post(f"{BASE}/auth/login", json={"identifier": email, "password": "bad"})
        assert r.status_code == 401

        # Duplicate email
        r = sess.post(
            f"{BASE}/auth/signup",
            json={"email": email, "phone": "+15550009999", "password": "Test1234!", "name": "Dup"},
        )
        assert r.status_code == 400
        assert "email" in r.json().get("detail", "").lower()

        # Duplicate phone
        r = sess.post(
            f"{BASE}/auth/signup",
            json={
                "email": f"dup_{stamp}@example.com",
                "phone": phone,
                "password": "Test1234!",
                "name": "Dup",
            },
        )
        assert r.status_code == 400
        assert "phone" in r.json().get("detail", "").lower()

    def test_password_reset_flow(self, sess):
        stamp = _uniq()
        email = f"reset_{stamp}@example.com"
        phone = f"+1555888{stamp[:4].zfill(4)}"
        # Create user
        self._signup(sess, email, phone, verify_phone=False)

        # OTP send purpose=reset
        r = sess.post(f"{BASE}/auth/otp/send", json={"phone": phone, "purpose": "reset"})
        assert r.status_code == 200
        code = r.json().get("dev_code")
        assert code

        # Reset with new password
        r = sess.post(
            f"{BASE}/auth/password/reset",
            json={"phone": phone, "code": code, "new_password": "NewPass123!"},
        )
        assert r.status_code == 200 and r.json().get("ok") is True

        # Old password fails
        r = sess.post(f"{BASE}/auth/login", json={"identifier": email, "password": "Test1234!"})
        assert r.status_code == 401
        # New password works
        r = sess.post(f"{BASE}/auth/login", json={"identifier": email, "password": "NewPass123!"})
        assert r.status_code == 200


# ---------------------------------------------------------------------------
# Shared fixture: two verified users (customer + worker)
# ---------------------------------------------------------------------------
@pytest.fixture(scope="module")
def two_users(sess):
    stamp = _uniq()

    def create(prefix, seed):
        email = f"{prefix}_{stamp}@example.com"
        phone = f"+1555{seed}{stamp[:4].zfill(4)}"
        r = sess.post(f"{BASE}/auth/otp/send", json={"phone": phone, "purpose": "signup"})
        code = r.json().get("dev_code")
        sess.post(
            f"{BASE}/auth/otp/verify",
            json={"phone": phone, "code": code, "purpose": "signup"},
        )
        r = sess.post(
            f"{BASE}/auth/signup",
            json={
                "email": email,
                "phone": phone,
                "password": "Test1234!",
                "name": prefix.capitalize(),
                "account_type": "both",
            },
        )
        assert r.status_code == 200, r.text
        return r.json()

    cust = create("launch_cust", "777")
    work = create("launch_work", "778")
    return {"cust": cust, "work": work}


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# 2. User profile
# ---------------------------------------------------------------------------
class TestProfile:
    def test_patch_and_get_profile(self, sess, two_users):
        cust = two_users["cust"]
        tok = cust["token"]
        uid = cust["user_id"] if "user_id" in cust else cust["user"]["user_id"]

        new_username = f"launchcust_{_uniq()[:6]}"
        avatar_data = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=="
        r = sess.patch(
            f"{BASE}/users/me",
            json={
                "username": new_username,
                "country_code": "it",
                "currency": "eur",
                "avatar_url": avatar_data,
                "city": "Rome",
            },
            headers=_auth(tok),
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["username"] == new_username.lower()
        assert d["country_code"] == "IT"
        assert d["currency"] == "EUR"
        assert d["avatar_url"] == avatar_data

        # GET /users/{id}
        r = sess.get(f"{BASE}/users/{uid}", headers=_auth(tok))
        assert r.status_code == 200
        d = r.json()
        assert d["user_id"] == uid
        assert d["username"] == new_username.lower()
        assert "password_hash" not in d
        assert "reviews" in d and isinstance(d["reviews"], list)

    def test_username_length_validation(self, sess, two_users):
        tok = two_users["cust"]["token"]
        r = sess.patch(
            f"{BASE}/users/me",
            json={"username": "ab"},
            headers=_auth(tok),
        )
        assert r.status_code == 400


# ---------------------------------------------------------------------------
# 3. Jobs marketplace + bids + hire + complete + review
# ---------------------------------------------------------------------------
@pytest.fixture(scope="module")
def job_flow(sess, two_users):
    """Post job, place bid, hire, complete, review. Returns ids for reuse."""
    cust_tok = two_users["cust"]["token"]
    work_tok = two_users["work"]["token"]
    work_id = two_users["work"]["user"]["user_id"]

    # 3a. Post job with photos, budget, lat/lng
    tiny_photo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=="
    job_payload = {
        "title": f"TEST_iter7 job {_uniq()}",
        "description": "Need help",
        "category": "cleaning",
        "city": "Rome",
        "area": "Trastevere",
        "lat": 41.8902,
        "lng": 12.4922,
        "date_time": "2026-02-01T10:00:00Z",
        "hours": 2.0,
        "budget": 100.0,
        "currency": "EUR",
        "photos": [tiny_photo, tiny_photo],
        "payment_method": "online",
    }
    r = sess.post(f"{BASE}/jobs", json=job_payload, headers=_auth(cust_tok))
    assert r.status_code == 200, r.text
    job = r.json()
    assert job["status"] == "open"
    assert len(job["photos"]) == 2
    assert job["lat"] == 41.8902
    assert job["currency"] == "EUR"

    return {
        "job": job,
        "cust_tok": cust_tok,
        "work_tok": work_tok,
        "work_id": work_id,
    }


class TestJobs:
    def test_list_jobs_and_filters(self, sess, two_users, job_flow):
        tok = two_users["cust"]["token"]
        # unfiltered
        r = sess.get(f"{BASE}/jobs", headers=_auth(tok))
        assert r.status_code == 200
        arr = r.json()
        assert isinstance(arr, list)
        assert any(j["job_id"] == job_flow["job"]["job_id"] for j in arr)

        # category filter
        r = sess.get(f"{BASE}/jobs?category=cleaning", headers=_auth(tok))
        assert r.status_code == 200
        assert all(j["category"] == "cleaning" for j in r.json())

        # city filter
        r = sess.get(f"{BASE}/jobs?city=Rome", headers=_auth(tok))
        assert r.status_code == 200
        assert all("rome" in j.get("city", "").lower() for j in r.json())

        # distance filter (lat/lng + radius)
        r = sess.get(
            f"{BASE}/jobs?lat=41.89&lng=12.49&radius_km=5",
            headers=_auth(tok),
        )
        assert r.status_code == 200

    def test_get_job_detail(self, sess, job_flow):
        tok = job_flow["cust_tok"]
        jid = job_flow["job"]["job_id"]
        r = sess.get(f"{BASE}/jobs/{jid}", headers=_auth(tok))
        assert r.status_code == 200
        d = r.json()
        assert d["job_id"] == jid
        assert "bids" in d and isinstance(d["bids"], list)
        assert "bid_count" in d

    def test_bid_hire_complete_review(self, sess, two_users, job_flow):
        cust_tok = job_flow["cust_tok"]
        work_tok = job_flow["work_tok"]
        work_id = job_flow["work_id"]
        jid = job_flow["job"]["job_id"]

        # Worker posts bid
        r = sess.post(
            f"{BASE}/jobs/{jid}/bids",
            json={"amount": 90.0, "message": "I can do this today"},
            headers=_auth(work_tok),
        )
        assert r.status_code == 200, r.text
        bid = r.json()
        assert bid["status"] == "pending"
        assert bid["amount"] == 90.0

        # Job detail returns embedded bids
        r = sess.get(f"{BASE}/jobs/{jid}", headers=_auth(cust_tok))
        assert r.status_code == 200
        d = r.json()
        assert d["bid_count"] >= 1
        assert any(b["worker_id"] == work_id for b in d["bids"])

        # Poster hires worker
        r = sess.post(
            f"{BASE}/jobs/{jid}/hire/{work_id}",
            headers=_auth(cust_tok),
        )
        assert r.status_code == 200 and r.json().get("ok")

        r = sess.get(f"{BASE}/jobs/{jid}", headers=_auth(cust_tok))
        j = r.json()
        assert j["status"] == "assigned"
        assert j["hired_worker_id"] == work_id
        # accepted bid state
        assert any(b["worker_id"] == work_id and b["status"] == "accepted" for b in j["bids"])

        # Complete
        r = sess.post(f"{BASE}/jobs/{jid}/complete", headers=_auth(cust_tok))
        assert r.status_code == 200
        r = sess.get(f"{BASE}/jobs/{jid}", headers=_auth(cust_tok))
        assert r.json()["status"] == "completed"

        # Review (only after completed)
        r = sess.post(
            f"{BASE}/jobs/{jid}/review",
            json={"rating": 5, "comment": "Great work!"},
            headers=_auth(cust_tok),
        )
        assert r.status_code == 200, r.text

    def test_new_bid_notification(self, sess, two_users):
        """New bid must create a notification for the poster."""
        stamp = _uniq()
        # Create a fresh job for this test
        job_payload = {
            "title": f"TEST_iter7 notif {stamp}",
            "description": "d", "category": "cleaning",
            "city": "Rome", "area": "X",
            "date_time": "2026-02-01T10:00:00Z", "hours": 1.0,
            "budget": 50.0, "currency": "EUR",
        }
        r = sess.post(
            f"{BASE}/jobs",
            json=job_payload,
            headers=_auth(two_users["cust"]["token"]),
        )
        assert r.status_code == 200
        jid = r.json()["job_id"]

        # Worker bids
        r = sess.post(
            f"{BASE}/jobs/{jid}/bids",
            json={"amount": 40, "message": "hi"},
            headers=_auth(two_users["work"]["token"]),
        )
        assert r.status_code == 200

        # Poster notifications include a new_bid
        r = sess.get(
            f"{BASE}/notifications",
            headers=_auth(two_users["cust"]["token"]),
        )
        assert r.status_code == 200
        items = r.json().get("items", [])
        assert any(
            (n.get("kind") == "new_bid" or n.get("type") == "new_bid") for n in items
        ), f"no new_bid notification: {items}"


# ---------------------------------------------------------------------------
# 4. Community listings
# ---------------------------------------------------------------------------
class TestListings:
    def test_full_listing_flow(self, sess, two_users):
        seller_tok = two_users["cust"]["token"]
        buyer_tok = two_users["work"]["token"]

        # for-sale listing
        r = sess.post(
            f"{BASE}/listings",
            json={
                "title": f"TEST_iter7 sofa {_uniq()}",
                "description": "Comfy",
                "category": "furniture",
                "listing_type": "sell",
                "price": 50.0,
                "currency": "EUR",
                "city": "Rome",
                "area": "X",
            },
            headers=_auth(seller_tok),
        )
        assert r.status_code == 200
        sale = r.json()
        assert sale["listing_type"] == "sell" and sale["price"] == 50.0
        assert sale["status"] == "active"

        # free / giveaway
        r = sess.post(
            f"{BASE}/listings",
            json={
                "title": f"TEST_iter7 free books {_uniq()}",
                "description": "Free!",
                "category": "books",
                "listing_type": "giveaway",
                "price": 999,  # should be forced to 0
                "currency": "EUR",
                "city": "Rome",
                "area": "X",
            },
            headers=_auth(seller_tok),
        )
        assert r.status_code == 200
        free = r.json()
        assert free["listing_type"] == "giveaway"
        assert free["price"] == 0.0

        # List all
        r = sess.get(f"{BASE}/listings", headers=_auth(buyer_tok))
        assert r.status_code == 200
        arr = r.json()
        ids = {l["listing_id"] for l in arr}
        assert sale["listing_id"] in ids
        assert free["listing_id"] in ids

        # Filter sale-only
        r = sess.get(f"{BASE}/listings?listing_type=sell", headers=_auth(buyer_tok))
        assert r.status_code == 200
        assert all(l["listing_type"] == "sell" for l in r.json())

        # Filter free-only
        r = sess.get(f"{BASE}/listings?listing_type=giveaway", headers=_auth(buyer_tok))
        assert r.status_code == 200
        assert all(l["listing_type"] == "giveaway" for l in r.json())

        # Get details
        r = sess.get(f"{BASE}/listings/{sale['listing_id']}", headers=_auth(buyer_tok))
        assert r.status_code == 200
        assert r.json()["listing_id"] == sale["listing_id"]

        # Mark sold (PATCH status=sold)
        r = sess.patch(
            f"{BASE}/listings/{sale['listing_id']}",
            json={"status": "sold"},
            headers=_auth(seller_tok),
        )
        assert r.status_code == 200 and r.json()["status"] == "sold"

        # Report the listing
        r = sess.post(
            f"{BASE}/reports",
            json={
                "target_type": "listing",
                "target_id": sale["listing_id"],
                "reason": "inappropriate",
                "details": "Test report",
            },
            headers=_auth(buyer_tok),
        )
        assert r.status_code == 200
        rep = r.json()
        assert rep["target_id"] == sale["listing_id"]
        assert rep["status"] == "open"


# ---------------------------------------------------------------------------
# 5. Chat (REST + WebSocket)
# ---------------------------------------------------------------------------
class TestChat:
    def test_chat_rest_and_websocket(self, sess, two_users):
        cust_tok = two_users["cust"]["token"]
        work_tok = two_users["work"]["token"]
        cust_id = two_users["cust"]["user"]["user_id"]
        work_id = two_users["work"]["user"]["user_id"]

        # Create a job to anchor the thread
        r = sess.post(
            f"{BASE}/jobs",
            json={
                "title": f"TEST_iter7 chat {_uniq()}",
                "description": "d", "category": "cleaning",
                "city": "Rome", "area": "X",
                "date_time": "2026-02-01T10:00:00Z",
                "hours": 1.0, "budget": 10.0, "currency": "EUR",
            },
            headers=_auth(cust_tok),
        )
        assert r.status_code == 200
        jid = r.json()["job_id"]

        # Open thread
        r = sess.post(
            f"{BASE}/threads/open?job_id={jid}&other_user_id={work_id}",
            headers=_auth(cust_tok),
        )
        assert r.status_code == 200
        thread = r.json()
        tid = thread["thread_id"]
        assert cust_id in thread["participants"] and work_id in thread["participants"]

        # REST send message
        r = sess.post(
            f"{BASE}/threads/{tid}/messages",
            json={"text": "Hello via REST"},
            headers=_auth(cust_tok),
        )
        assert r.status_code == 200
        msg = r.json()
        assert msg["text"] == "Hello via REST"
        assert msg["sender_id"] == cust_id

        # GET messages
        r = sess.get(f"{BASE}/threads/{tid}/messages", headers=_auth(work_tok))
        assert r.status_code == 200
        d = r.json()
        assert d["thread"]["thread_id"] == tid
        assert any(m["text"] == "Hello via REST" for m in d["messages"])

        # WebSocket send + receive
        async def _ws():
            uri = f"{WS_BASE}/ws/chat/{tid}?token={work_tok}"
            async with websockets.connect(uri, open_timeout=10) as ws_worker:
                # customer connects too and sends via WS
                uri2 = f"{WS_BASE}/ws/chat/{tid}?token={cust_tok}"
                async with websockets.connect(uri2, open_timeout=10) as ws_cust:
                    await asyncio.sleep(0.3)  # let both connect
                    await ws_cust.send(json.dumps({"text": "hi via WS"}))
                    # worker should receive
                    got = await asyncio.wait_for(ws_worker.recv(), timeout=8)
                    return json.loads(got)

        payload = asyncio.get_event_loop().run_until_complete(_ws()) \
            if not asyncio.get_event_loop().is_running() else asyncio.run(_ws())
        assert payload.get("type") == "message"
        assert payload["data"]["text"] == "hi via WS"

        # Confirm message persisted via REST
        r = sess.get(f"{BASE}/threads/{tid}/messages", headers=_auth(work_tok))
        assert r.status_code == 200
        assert any(m["text"] == "hi via WS" for m in r.json()["messages"])


# ---------------------------------------------------------------------------
# 6/7. Payments (Stripe) + Wallet
# ---------------------------------------------------------------------------
class TestPaymentsAndWallet:
    def test_stripe_checkout_session_creation(self, sess, two_users):
        cust_tok = two_users["cust"]["token"]
        work_tok = two_users["work"]["token"]
        work_id = two_users["work"]["user"]["user_id"]

        # Post a fresh job
        r = sess.post(
            f"{BASE}/jobs",
            json={
                "title": f"TEST_iter7 pay {_uniq()}",
                "description": "d", "category": "cleaning",
                "city": "Rome", "area": "X",
                "date_time": "2026-02-01T10:00:00Z",
                "hours": 1.0, "budget": 20.0, "currency": "USD",
                "payment_method": "online",
            },
            headers=_auth(cust_tok),
        )
        jid = r.json()["job_id"]

        # Bid + hire so hire prerequisite satisfied
        sess.post(
            f"{BASE}/jobs/{jid}/bids",
            json={"amount": 20, "message": "ok"},
            headers=_auth(work_tok),
        )
        r = sess.post(f"{BASE}/jobs/{jid}/hire/{work_id}", headers=_auth(cust_tok))
        assert r.status_code == 200

        # Start checkout
        r = sess.post(f"{BASE}/jobs/{jid}/pay/checkout", headers=_auth(cust_tok))
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("checkout_url", "").startswith("http")
        assert d.get("session_id")
        assert d["worker_amount"] < 20  # commission taken
        assert d["platform_fee"] > 0

        # Poll status
        r = sess.get(f"{BASE}/jobs/{jid}/pay/status", headers=_auth(cust_tok))
        assert r.status_code == 200
        st = r.json()
        assert "payment_status" in st
        # (no return; keep pytest happy)

    def test_release_escrow_and_wallet(self, sess, two_users):
        """Simulate 'held' payment via mark-cash path (documented cash flow),
        then verify wallet balance appears. Also verifies /pay/release error path
        without breaking Stripe test-mode state."""
        cust_tok = two_users["cust"]["token"]
        work_tok = two_users["work"]["token"]
        work_id = two_users["work"]["user"]["user_id"]

        # Post job with cash payment
        r = sess.post(
            f"{BASE}/jobs",
            json={
                "title": f"TEST_iter7 cash {_uniq()}",
                "description": "d", "category": "cleaning",
                "city": "Rome", "area": "X",
                "date_time": "2026-02-01T10:00:00Z",
                "hours": 1.0, "budget": 100.0, "currency": "USD",
                "payment_method": "cash",
            },
            headers=_auth(cust_tok),
        )
        assert r.status_code == 200
        jid = r.json()["job_id"]

        sess.post(
            f"{BASE}/jobs/{jid}/bids",
            json={"amount": 100, "message": "ok"},
            headers=_auth(work_tok),
        )
        r = sess.post(f"{BASE}/jobs/{jid}/hire/{work_id}", headers=_auth(cust_tok))
        assert r.status_code == 200

        # Wallet before
        r = sess.get(f"{BASE}/wallet", headers=_auth(work_tok))
        assert r.status_code == 200
        before = float(r.json().get("balances", {}).get("USD", 0) or 0)

        # Mark cash paid → credits worker wallet (net of commission)
        r = sess.post(f"{BASE}/jobs/{jid}/pay/mark-cash", headers=_auth(cust_tok))
        assert r.status_code == 200, r.text

        # Wallet after — worker credited by budget * (1 - commission)
        r = sess.get(f"{BASE}/wallet", headers=_auth(work_tok))
        assert r.status_code == 200
        w = r.json()
        after = float(w["balances"].get("USD", 0) or 0)
        assert after > before
        assert w["total_earned"] >= after
        # transactions include this payment
        assert any(t["job_id"] == jid for t in w["transactions"])

        # /pay/release: should reject cash-paid (payment_status != 'held')
        r = sess.post(f"{BASE}/jobs/{jid}/pay/release", headers=_auth(cust_tok))
        assert r.status_code == 400

    def test_wallet_withdraw(self, sess, two_users):
        work_tok = two_users["work"]["token"]

        # Get balance
        r = sess.get(f"{BASE}/wallet", headers=_auth(work_tok))
        assert r.status_code == 200
        w = r.json()
        avail = float(w["balances"].get("USD", 0) or 0)

        # Withdraw 0 → 400
        r = sess.post(f"{BASE}/wallet/withdraw", json={"amount": 0, "currency": "USD"},
                      headers=_auth(work_tok))
        assert r.status_code == 400

        # Withdraw too much → 400
        r = sess.post(f"{BASE}/wallet/withdraw", json={"amount": avail + 9999, "currency": "USD"},
                      headers=_auth(work_tok))
        assert r.status_code == 400

        if avail > 0:
            # Partial withdraw
            r = sess.post(
                f"{BASE}/wallet/withdraw",
                json={"amount": round(avail / 2, 2), "currency": "USD"},
                headers=_auth(work_tok),
            )
            assert r.status_code == 200, r.text
            assert r.json().get("ok") is True


# ---------------------------------------------------------------------------
# 8. Notifications list + mark read
# ---------------------------------------------------------------------------
class TestNotifications:
    def test_list_and_mark_read(self, sess, two_users):
        tok = two_users["cust"]["token"]
        r = sess.get(f"{BASE}/notifications", headers=_auth(tok))
        assert r.status_code == 200
        d = r.json()
        assert "items" in d and "unread" in d
        assert isinstance(d["items"], list)

        r = sess.post(f"{BASE}/notifications/read-all", headers=_auth(tok))
        assert r.status_code == 200 and r.json().get("ok") is True

        r = sess.get(f"{BASE}/notifications", headers=_auth(tok))
        assert r.status_code == 200
        assert r.json().get("unread") == 0


# ---------------------------------------------------------------------------
# 9. Multi-currency / country
# ---------------------------------------------------------------------------
class TestMultiCurrency:
    def test_country_currency_and_job_currency(self, sess):
        stamp = _uniq()
        email = f"mc_{stamp}@example.com"
        phone = f"+1555444{stamp[:4].zfill(4)}"
        r = sess.post(
            f"{BASE}/auth/signup",
            json={"email": email, "phone": phone, "password": "Test1234!", "name": "MC"},
        )
        assert r.status_code == 200
        tok = r.json()["token"]

        # Set country BD → currency BDT
        r = sess.patch(
            f"{BASE}/users/me",
            json={"country_code": "BD", "currency": "BDT"},
            headers=_auth(tok),
        )
        assert r.status_code == 200
        assert r.json()["country_code"] == "BD"
        assert r.json()["currency"] == "BDT"

        # Post job in BDT
        r = sess.post(
            f"{BASE}/jobs",
            json={
                "title": "TEST_iter7 BDT", "description": "d", "category": "cleaning",
                "city": "Dhaka", "area": "X",
                "date_time": "2026-02-01T10:00:00Z",
                "hours": 1.0, "budget": 500.0, "currency": "BDT",
            },
            headers=_auth(tok),
        )
        assert r.status_code == 200
        j = r.json()
        assert j["currency"] == "BDT"
        assert j["budget"] == 500.0


# ---------------------------------------------------------------------------
# 10. Legal / GDPR delete
# ---------------------------------------------------------------------------
class TestGDPR:
    def test_delete_me_cascades(self, sess):
        # fresh user + job + listing
        stamp = _uniq()
        email = f"gdpr_{stamp}@example.com"
        phone = f"+1555222{stamp[:4].zfill(4)}"
        r = sess.post(
            f"{BASE}/auth/signup",
            json={"email": email, "phone": phone, "password": "Test1234!", "name": "GD"},
        )
        assert r.status_code == 200
        u = r.json()
        tok = u["token"]
        uid = u["user"]["user_id"]

        # Create job + listing
        r = sess.post(
            f"{BASE}/jobs",
            json={
                "title": "TEST_iter7 gdpr", "description": "d", "category": "cleaning",
                "city": "Rome", "area": "X",
                "date_time": "2026-02-01T10:00:00Z",
                "hours": 1.0, "budget": 10.0, "currency": "USD",
            },
            headers=_auth(tok),
        )
        assert r.status_code == 200
        jid = r.json()["job_id"]

        r = sess.post(
            f"{BASE}/listings",
            json={
                "title": "TEST_iter7 gdpr lst", "description": "d", "category": "books",
                "listing_type": "sell", "price": 1.0, "currency": "USD",
                "city": "Rome", "area": "X",
            },
            headers=_auth(tok),
        )
        assert r.status_code == 200
        lid = r.json()["listing_id"]

        # Delete self
        r = sess.delete(f"{BASE}/users/me", headers=_auth(tok))
        assert r.status_code == 200 and r.json().get("deleted") is True

        # /auth/me should now 401
        r = sess.get(f"{BASE}/auth/me", headers=_auth(tok))
        assert r.status_code in (401, 404)

        # User fetch by id → 404 (need any live token to authenticate the request)
        stamp2 = _uniq()
        r = sess.post(
            f"{BASE}/auth/signup",
            json={
                "email": f"probe_{stamp2}@example.com",
                "phone": f"+1555333{stamp2[:4].zfill(4)}",
                "password": "Test1234!", "name": "P",
            },
        )
        probe_tok = r.json()["token"]
        r = sess.get(f"{BASE}/users/{uid}", headers=_auth(probe_tok))
        assert r.status_code == 404

        # Job should be gone (cascade)
        r = sess.get(f"{BASE}/jobs/{jid}", headers=_auth(probe_tok))
        assert r.status_code == 404

        # Listing should be gone (cascade)
        r = sess.get(f"{BASE}/listings/{lid}", headers=_auth(probe_tok))
        assert r.status_code == 404
