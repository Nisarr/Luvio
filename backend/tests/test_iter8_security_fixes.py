"""
Iteration 8 — Backend security-fix E2E verification for Luvio.

Covers:
  * SEC-001  OTP disclosure (dev_code only when OTP_DEV_MODE=1)
  * SEC-002  Paid entitlements two-step gating (premium / business / feature job / feature listing)
  * SEC-003  Wallet exploit fix (hire requires a bid + no self-hire; mark-cash no longer credits wallet)
  * SEC-004  JWT rotation & guard (JWT still validates end-to-end)
  * Regression on the flows that touch the changed endpoints:
        - Auth: signup / login / /auth/me / password reset
        - Jobs: post / list / detail / bid / hire / complete
        - Payments: pay/checkout (escrow), pay/status
        - Wallet: GET /wallet + withdraw guardrails
        - Notifications: list + read-all
        - GDPR: DELETE /users/me
"""

import os
import time
import uuid
import pytest
import requests

BASE = os.environ.get("EXPO_BACKEND_URL", "https://nearby-work-17.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"


# ---------- helpers ----------
def _uid() -> str:
    return uuid.uuid4().hex[:10]


def _signup(session_type: str = "customer"):
    """Create a fresh, phone-verified user and return {token, user, phone, email, password}."""
    tag = _uid()
    phone = f"+1555{int(time.time()) % 100000:05d}{tag[:2]}"[:16]
    email = f"iter8_{session_type}_{tag}@example.com"
    password = "Test1234!"

    # dev-mode OTP for signup so phone_verified=true
    r = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "signup"}, timeout=15)
    assert r.status_code == 200, r.text
    code = r.json().get("dev_code")
    assert code, f"OTP_DEV_MODE should return dev_code, got: {r.json()}"
    r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "code": code, "purpose": "signup"}, timeout=15)
    assert r.status_code == 200, r.text

    r = requests.post(f"{API}/auth/signup", json={
        "name": f"Iter8 {session_type} {tag}",
        "email": email,
        "phone": phone,
        "password": password,
        "account_type": "both",
    }, timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    return {
        "token": data["token"],
        "user": data["user"],
        "phone": phone,
        "email": email,
        "password": password,
        "auth": {"Authorization": f"Bearer {data['token']}"},
    }


def _post_job(auth, *, budget=100.0, currency="USD"):
    payload = {
        "title": f"Iter8 Job {_uid()}",
        "description": "Security-fix test job",
        "category": "cleaning",
        "budget": budget,
        "currency": currency,
        "city": "Testville",
        "lat": 12.9,
        "lng": 77.6,
    }
    r = requests.post(f"{API}/jobs", json=payload, headers=auth, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()


def _post_listing(auth):
    payload = {
        "title": f"Iter8 Listing {_uid()}",
        "description": "Sell something",
        "listing_type": "sell",
        "price": 25.0,
        "currency": "USD",
        "city": "Testville",
    }
    r = requests.post(f"{API}/listings", json=payload, headers=auth, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()


# ============================================================
# SEC-001 — OTP disclosure
# ============================================================
class TestSEC001_OTPDisclosure:
    def test_otp_send_returns_dev_code_when_dev_mode_on(self):
        """In dev, OTP send must still expose dev_code so automated tests keep working."""
        phone = f"+15550{int(time.time()) % 100000:05d}"
        r = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "signup"}, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("sent") is True
        assert "dev_code" in body and body["dev_code"]
        assert len(body["dev_code"]) in (4, 5, 6)


# ============================================================
# SEC-004 — JWT rotation + guard
# ============================================================
class TestSEC004_JWT:
    def test_jwt_end_to_end_still_works(self):
        u = _signup("jwt")
        # /auth/me must accept the freshly-issued token
        r = requests.get(f"{API}/auth/me", headers=u["auth"], timeout=15)
        assert r.status_code == 200, r.text
        me = r.json().get("user") or r.json()
        assert me.get("user_id") == u["user"]["user_id"]

    def test_login_with_password_still_works(self):
        u = _signup("login")
        r = requests.post(f"{API}/auth/login", json={"identifier": u["email"], "password": u["password"]}, timeout=15)
        assert r.status_code == 200, r.text
        assert r.json().get("token")

    def test_tampered_jwt_rejected(self):
        u = _signup("tamper")
        bad = u["token"][:-4] + ("aaaa" if u["token"][-4:] != "aaaa" else "bbbb")
        r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {bad}"}, timeout=15)
        assert r.status_code in (401, 403), r.text


# ============================================================
# SEC-002 — Paid entitlements gating
# ============================================================
def _assert_requires_payment(body):
    assert body.get("requires_payment") is True, body
    assert body.get("session_id"), body
    url = body.get("checkout_url") or ""
    # emergentintegrations returns a Stripe checkout URL
    assert url.startswith("https://") and "stripe.com" in url, url


class TestSEC002_PremiumSubscription:
    def test_step1_returns_requires_payment_and_no_entitlement(self):
        u = _signup("prem")
        # user must start non-premium
        me = requests.get(f"{API}/auth/me", headers=u["auth"], timeout=15).json().get("user") or {}
        assert not me.get("is_premium"), me

        r = requests.post(f"{API}/subscriptions/premium",
                          json={"tier": "monthly"}, headers=u["auth"], timeout=20)
        assert r.status_code == 200, r.text
        _assert_requires_payment(r.json())

        # entitlement still false
        me2 = requests.get(f"{API}/auth/me", headers=u["auth"], timeout=15).json().get("user") or {}
        assert not me2.get("is_premium"), me2

    def test_step2_fake_session_id_rejected(self):
        u = _signup("prem2")
        fake = f"cs_test_{_uid()}"
        r = requests.post(f"{API}/subscriptions/premium",
                          json={"tier": "monthly", "session_id": fake}, headers=u["auth"], timeout=20)
        assert r.status_code in (402, 404), r.text
        me = requests.get(f"{API}/auth/me", headers=u["auth"], timeout=15).json().get("user") or {}
        assert not me.get("is_premium"), me


class TestSEC002_BusinessSubscription:
    def test_step1_returns_requires_payment(self):
        u = _signup("biz")
        # discover a valid business tier from /subscriptions/plans
        plans = requests.get(f"{API}/subscriptions/plans", timeout=15).json()
        biz_tiers = list((plans.get("business") or {}).keys())
        if not biz_tiers:
            pytest.skip("No business tiers configured")
        tier = biz_tiers[0]
        r = requests.post(f"{API}/subscriptions/business",
                          json={"tier": tier}, headers=u["auth"], timeout=20)
        assert r.status_code == 200, r.text
        _assert_requires_payment(r.json())

    def test_step2_fake_session_rejected(self):
        u = _signup("biz2")
        plans = requests.get(f"{API}/subscriptions/plans", timeout=15).json()
        biz_tiers = list((plans.get("business") or {}).keys())
        if not biz_tiers:
            pytest.skip("No business tiers configured")
        r = requests.post(f"{API}/subscriptions/business",
                          json={"tier": biz_tiers[0], "session_id": f"cs_bad_{_uid()}"},
                          headers=u["auth"], timeout=20)
        assert r.status_code in (402, 404), r.text


class TestSEC002_FeatureJobAndListing:
    def test_feature_job_step1_and_step2(self):
        u = _signup("feat_job")
        job = _post_job(u["auth"])
        # step 1
        r = requests.post(f"{API}/jobs/{job['job_id']}/feature",
                          json={"hours": 24}, headers=u["auth"], timeout=20)
        assert r.status_code == 200, r.text
        _assert_requires_payment(r.json())
        # confirm job NOT featured yet
        r2 = requests.get(f"{API}/jobs/{job['job_id']}", timeout=15)
        assert r2.status_code == 200
        assert not r2.json().get("featured_until"), r2.json()
        # step 2 with bogus session
        r3 = requests.post(f"{API}/jobs/{job['job_id']}/feature",
                           json={"hours": 24, "session_id": f"cs_bad_{_uid()}"},
                           headers=u["auth"], timeout=20)
        assert r3.status_code in (402, 404), r3.text

    def test_feature_listing_step1_and_step2(self):
        u = _signup("feat_list")
        listing = _post_listing(u["auth"])
        r = requests.post(f"{API}/listings/{listing['listing_id']}/feature",
                          json={"hours": 168}, headers=u["auth"], timeout=20)
        assert r.status_code == 200, r.text
        _assert_requires_payment(r.json())
        r3 = requests.post(f"{API}/listings/{listing['listing_id']}/feature",
                           json={"hours": 168, "session_id": f"cs_bad_{_uid()}"},
                           headers=u["auth"], timeout=20)
        assert r3.status_code in (402, 404), r3.text


# ============================================================
# SEC-003 — Wallet exploit fix
# ============================================================
class TestSEC003_HireRequiresBid:
    def test_hire_without_bid_rejected(self):
        poster = _signup("poster")
        worker = _signup("worker")
        job = _post_job(poster["auth"])
        r = requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                          headers=poster["auth"], timeout=15)
        assert r.status_code == 400, r.text
        assert "has not bid" in r.text.lower() or "bid" in r.text.lower()

    def test_self_hire_rejected(self):
        poster = _signup("selfhire")
        job = _post_job(poster["auth"])
        # place a bid as the poster (edge case) — should still 400 with "cannot hire yourself"
        # bid endpoint requires poster != worker in some impls, so we try; either 400 is fine.
        requests.post(f"{API}/jobs/{job['job_id']}/bids",
                      json={"amount": 50.0, "message": "self"}, headers=poster["auth"], timeout=15)
        r = requests.post(f"{API}/jobs/{job['job_id']}/hire/{poster['user']['user_id']}",
                          headers=poster["auth"], timeout=15)
        assert r.status_code == 400, r.text

    def test_hire_after_bid_succeeds(self):
        poster = _signup("poster2")
        worker = _signup("worker2")
        job = _post_job(poster["auth"])
        r = requests.post(f"{API}/jobs/{job['job_id']}/bids",
                          json={"amount": 55.0, "message": "I'll do it"},
                          headers=worker["auth"], timeout=15)
        assert r.status_code == 200, r.text
        r2 = requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                           headers=poster["auth"], timeout=15)
        assert r2.status_code == 200, r2.text
        # job now assigned to that worker
        j = requests.get(f"{API}/jobs/{job['job_id']}", timeout=15).json()
        assert j.get("status") == "assigned"
        assert j.get("hired_worker_id") == worker["user"]["user_id"]


class TestSEC003_MarkCashNoWalletCredit:
    def test_mark_cash_does_not_credit_wallet(self):
        poster = _signup("cash_poster")
        worker = _signup("cash_worker")
        job = _post_job(poster["auth"], budget=200.0, currency="USD")
        # bid + hire
        r = requests.post(f"{API}/jobs/{job['job_id']}/bids",
                          json={"amount": 200.0, "message": "ok"},
                          headers=worker["auth"], timeout=15)
        assert r.status_code == 200, r.text
        r = requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                          headers=poster["auth"], timeout=15)
        assert r.status_code == 200, r.text

        # baseline wallet
        w0 = requests.get(f"{API}/wallet", headers=worker["auth"], timeout=15).json()
        bal0 = float((w0.get("balances") or {}).get("USD", 0))

        r = requests.post(f"{API}/jobs/{job['job_id']}/pay/mark-cash",
                          headers=poster["auth"], timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "off-platform" in (body.get("note") or "").lower(), body

        # wallet must remain UNCHANGED
        w1 = requests.get(f"{API}/wallet", headers=worker["auth"], timeout=15).json()
        bal1 = float((w1.get("balances") or {}).get("USD", 0))
        assert bal1 == bal0, f"wallet was credited despite cash being off-platform: {bal0} -> {bal1}"


# ============================================================
# Regression — flows adjacent to the changed endpoints
# ============================================================
class TestRegressionAuth:
    def test_signup_login_me_password_reset(self):
        u = _signup("reg_auth")
        # /auth/me
        r = requests.get(f"{API}/auth/me", headers=u["auth"], timeout=15)
        assert r.status_code == 200
        assert (r.json().get("user") or {}).get("email") == u["email"]

        # password reset via phone OTP
        r = requests.post(f"{API}/auth/otp/send", json={"phone": u["phone"], "purpose": "reset"}, timeout=15)
        assert r.status_code == 200, r.text
        code = r.json().get("dev_code")
        new_pw = "Reset9999!"
        r = requests.post(f"{API}/auth/password/reset",
                          json={"phone": u["phone"], "code": code, "new_password": new_pw}, timeout=15)
        assert r.status_code == 200, r.text

        # old password fails
        r = requests.post(f"{API}/auth/login",
                          json={"identifier": u["email"], "password": u["password"]}, timeout=15)
        assert r.status_code == 401
        # new password works
        r = requests.post(f"{API}/auth/login",
                          json={"identifier": u["email"], "password": new_pw}, timeout=15)
        assert r.status_code == 200 and r.json().get("token")


class TestRegressionEscrowFlow:
    def test_pay_checkout_and_status(self):
        poster = _signup("escr_p")
        worker = _signup("escr_w")
        job = _post_job(poster["auth"], budget=80.0, currency="USD")
        r = requests.post(f"{API}/jobs/{job['job_id']}/bids",
                          json={"amount": 80.0, "message": "sure"}, headers=worker["auth"], timeout=15)
        assert r.status_code == 200
        r = requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                          headers=poster["auth"], timeout=15)
        assert r.status_code == 200

        r = requests.post(f"{API}/jobs/{job['job_id']}/pay/checkout",
                          headers=poster["auth"], timeout=25)
        assert r.status_code == 200, r.text
        chk = r.json()
        url = chk.get("checkout_url") or ""
        assert url.startswith("https://") and "stripe.com" in url
        sid = chk.get("session_id")
        assert sid

        # status polling should succeed (payment stays 'pending'/'open' until Stripe pays)
        r2 = requests.get(f"{API}/jobs/{job['job_id']}/pay/status",
                          headers=poster["auth"], timeout=15)
        assert r2.status_code == 200, r2.text

        # release before payment held should be rejected
        r3 = requests.post(f"{API}/jobs/{job['job_id']}/pay/release",
                           headers=poster["auth"], timeout=15)
        assert r3.status_code == 400


class TestRegressionWalletAndNotifications:
    def test_wallet_shape_and_withdraw_guardrails(self):
        u = _signup("wal")
        r = requests.get(f"{API}/wallet", headers=u["auth"], timeout=15)
        assert r.status_code == 200
        w = r.json()
        assert "balances" in w and "transactions" in w
        # withdraw 0 → 400
        r = requests.post(f"{API}/wallet/withdraw",
                          json={"amount": 0, "currency": "USD"}, headers=u["auth"], timeout=15)
        assert r.status_code == 400
        # withdraw more than balance → 400
        r = requests.post(f"{API}/wallet/withdraw",
                          json={"amount": 999999, "currency": "USD"}, headers=u["auth"], timeout=15)
        assert r.status_code == 400

    def test_notifications_list_and_read_all(self):
        u = _signup("notif")
        r = requests.get(f"{API}/notifications", headers=u["auth"], timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert "items" in body and "unread" in body
        r = requests.post(f"{API}/notifications/read-all", headers=u["auth"], timeout=15)
        assert r.status_code == 200


class TestRegressionGDPR:
    def test_delete_me_cascades(self):
        u = _signup("gdpr")
        job = _post_job(u["auth"])
        r = requests.delete(f"{API}/users/me", headers=u["auth"], timeout=15)
        assert r.status_code == 200, r.text
        # subsequent /auth/me should fail
        r2 = requests.get(f"{API}/auth/me", headers=u["auth"], timeout=15)
        assert r2.status_code in (401, 403, 404)
        # job should be gone
        r3 = requests.get(f"{API}/jobs/{job['job_id']}", timeout=15)
        assert r3.status_code == 404
