"""Iteration 3 tests for I'mIn — OTP, phone signup/login, marketplace, reports, Stripe via emergentintegrations."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_BACKEND_URL", "https://nearby-work-17.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


def auth(t):
    return {"Authorization": f"Bearer {t}"}


def _uniq_phone():
    n = uuid.uuid4().int % 10_000_000
    return f"+1555{n:07d}"


def _uniq_email(prefix="TEST"):
    return f"{prefix}_{uuid.uuid4().hex[:8]}@example.com"


# ---------------- Meta ----------------
class TestMeta:
    def test_categories_has_both_lists(self):
        r = requests.get(f"{API}/meta/categories")
        assert r.status_code == 200
        d = r.json()
        assert "categories" in d and isinstance(d["categories"], list) and len(d["categories"]) >= 5
        assert "listing_categories" in d and isinstance(d["listing_categories"], list) and len(d["listing_categories"]) >= 5
        for c in d["listing_categories"]:
            assert "key" in c and "label" in c


# ---------------- OTP ----------------
class TestOtp:
    def test_send_returns_dev_code(self):
        phone = _uniq_phone()
        r = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "verify"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("sent") is True
        assert isinstance(d.get("dev_code"), str) and len(d["dev_code"]) == 6

    def test_verify_success(self):
        phone = _uniq_phone()
        code = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "verify"}).json()["dev_code"]
        r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "code": code, "purpose": "verify"})
        assert r.status_code == 200 and r.json().get("verified") is True

    def test_verify_wrong_code(self):
        phone = _uniq_phone()
        requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "verify"})
        r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "code": "000000", "purpose": "verify"})
        assert r.status_code == 400

    def test_verify_no_send(self):
        phone = _uniq_phone()
        r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "code": "123456", "purpose": "verify"})
        assert r.status_code == 400

    def test_invalid_phone(self):
        r = requests.post(f"{API}/auth/otp/send", json={"phone": "12", "purpose": "verify"})
        assert r.status_code == 400


# ---------------- Signup + Login ----------------
class TestSignupLogin:
    def test_signup_with_phone_verified(self):
        phone = _uniq_phone()
        email = _uniq_email()
        code = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "signup"}).json()["dev_code"]
        requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "code": code, "purpose": "signup"})
        r = requests.post(f"{API}/auth/signup", json={
            "email": email, "password": "Test1234!", "name": "Verified",
            "phone": phone, "account_type": "worker",
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d
        assert d["user"]["phone_verified"] is True
        assert d["user"]["account_type"] == "worker"
        assert "password_hash" not in d["user"]

    def test_signup_without_otp_unverified(self):
        phone = _uniq_phone()
        r = requests.post(f"{API}/auth/signup", json={
            "email": _uniq_email(), "password": "Test1234!", "name": "NoOTP",
            "phone": phone, "account_type": "both",
        })
        assert r.status_code == 200
        assert r.json()["user"]["phone_verified"] is False

    def test_signup_dup_email(self):
        email = _uniq_email()
        p1 = _uniq_phone(); p2 = _uniq_phone()
        r1 = requests.post(f"{API}/auth/signup", json={"email": email, "password": "Test1234!", "name": "A", "phone": p1})
        assert r1.status_code == 200
        r2 = requests.post(f"{API}/auth/signup", json={"email": email, "password": "Test1234!", "name": "B", "phone": p2})
        assert r2.status_code == 400

    def test_signup_dup_phone(self):
        phone = _uniq_phone()
        r1 = requests.post(f"{API}/auth/signup", json={"email": _uniq_email(), "password": "Test1234!", "name": "A", "phone": phone})
        assert r1.status_code == 200
        r2 = requests.post(f"{API}/auth/signup", json={"email": _uniq_email(), "password": "Test1234!", "name": "B", "phone": phone})
        assert r2.status_code == 400

    def test_login_by_email_and_phone(self):
        phone = _uniq_phone(); email = _uniq_email(); pwd = "Test1234!"
        requests.post(f"{API}/auth/signup", json={"email": email, "password": pwd, "name": "L", "phone": phone})
        r1 = requests.post(f"{API}/auth/login", json={"identifier": email, "password": pwd})
        assert r1.status_code == 200 and "token" in r1.json()
        r2 = requests.post(f"{API}/auth/login", json={"identifier": phone, "password": pwd})
        assert r2.status_code == 200 and "token" in r2.json()


# ---------------- Password reset ----------------
class TestPasswordReset:
    def test_reset_flow(self):
        phone = _uniq_phone(); email = _uniq_email()
        requests.post(f"{API}/auth/signup", json={"email": email, "password": "OldPass1!", "name": "R", "phone": phone})
        code = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "purpose": "reset"}).json()["dev_code"]
        r = requests.post(f"{API}/auth/password/reset", json={"phone": phone, "code": code, "new_password": "NewPass1!"})
        assert r.status_code == 200
        # old fails, new works
        assert requests.post(f"{API}/auth/login", json={"identifier": email, "password": "OldPass1!"}).status_code == 401
        assert requests.post(f"{API}/auth/login", json={"identifier": email, "password": "NewPass1!"}).status_code == 200


# ---------------- Profile ----------------
class TestProfile:
    def test_change_phone_unverifies_and_verify_phone(self):
        phone1 = _uniq_phone(); phone2 = _uniq_phone(); email = _uniq_email()
        code = requests.post(f"{API}/auth/otp/send", json={"phone": phone1, "purpose": "signup"}).json()["dev_code"]
        requests.post(f"{API}/auth/otp/verify", json={"phone": phone1, "code": code, "purpose": "signup"})
        d = requests.post(f"{API}/auth/signup", json={"email": email, "password": "Test1234!", "name": "P", "phone": phone1}).json()
        token = d["token"]
        assert d["user"]["phone_verified"] is True
        # change account_type + phone
        r = requests.patch(f"{API}/users/me", json={"account_type": "seller", "phone": phone2}, headers=auth(token))
        assert r.status_code == 200
        u = r.json()
        assert u["account_type"] == "seller"
        assert u["phone_verified"] is False
        assert u["phone"] == phone2
        # verify new phone
        code2 = requests.post(f"{API}/auth/otp/send", json={"phone": phone2, "purpose": "verify"}).json()["dev_code"]
        r2 = requests.post(f"{API}/users/me/verify-phone", json={"phone": phone2, "code": code2, "purpose": "verify"}, headers=auth(token))
        assert r2.status_code == 200 and r2.json()["phone_verified"] is True


# ---------------- Marketplace ----------------
@pytest.fixture(scope="module")
def seller():
    email = _uniq_email("SELLER")
    phone = _uniq_phone()
    r = requests.post(f"{API}/auth/signup", json={"email": email, "password": "Test1234!", "name": "Seller1", "phone": phone, "account_type": "seller"})
    d = r.json()
    return {"token": d["token"], "user": d["user"]}


@pytest.fixture(scope="module")
def buyer():
    email = _uniq_email("BUYER")
    phone = _uniq_phone()
    r = requests.post(f"{API}/auth/signup", json={"email": email, "password": "Test1234!", "name": "Buyer1", "phone": phone, "account_type": "customer"})
    d = r.json()
    return {"token": d["token"], "user": d["user"]}


class TestListings:
    lid = None

    def test_create_listing(self, seller):
        payload = {
            "title": "TEST_Old sofa", "description": "Comfy", "category": "furniture",
            "listing_type": "sell", "price": 50.0, "city": "Delhi", "area": "Rohini",
            "lat": 28.7, "lng": 77.1, "photos": ["data:image/png;base64,AAA"]
        }
        r = requests.post(f"{API}/listings", json=payload, headers=auth(seller["token"]))
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["listing_id"].startswith("lst_")
        assert d["price"] == 50.0
        assert d["status"] == "active"
        TestListings.lid = d["listing_id"]

    def test_giveaway_price_zero(self, seller):
        r = requests.post(f"{API}/listings", json={
            "title": "TEST_Free books", "description": "Take", "category": "books",
            "listing_type": "giveaway", "price": 100, "city": "Delhi", "area": "Rohini"
        }, headers=auth(seller["token"]))
        assert r.status_code == 200
        assert r.json()["price"] == 0.0

    def test_list_filters(self, buyer):
        r = requests.get(f"{API}/listings", params={"listing_type": "sell", "category": "furniture", "city": "Delhi"}, headers=auth(buyer["token"]))
        assert r.status_code == 200
        assert any(x["listing_id"] == TestListings.lid for x in r.json())

    def test_get_detail_with_seller(self, buyer):
        r = requests.get(f"{API}/listings/{TestListings.lid}", headers=auth(buyer["token"]))
        assert r.status_code == 200
        d = r.json()
        assert "seller" in d and "rating_avg" in d["seller"]

    def test_patch_sold(self, seller):
        r = requests.patch(f"{API}/listings/{TestListings.lid}", json={"status": "sold"}, headers=auth(seller["token"]))
        assert r.status_code == 200 and r.json()["status"] == "sold"

    def test_mine(self, seller):
        r = requests.get(f"{API}/listings/mine", headers=auth(seller["token"]))
        assert r.status_code == 200
        assert any(x["listing_id"] == TestListings.lid for x in r.json())

    def test_thread_self_forbidden(self, seller):
        r = requests.post(f"{API}/listings/{TestListings.lid}/thread", headers=auth(seller["token"]))
        assert r.status_code == 400

    def test_thread_ok_other_user(self, buyer):
        r = requests.post(f"{API}/listings/{TestListings.lid}/thread", headers=auth(buyer["token"]))
        assert r.status_code == 200
        assert r.json()["thread_id"].startswith("lth_")

    def test_delete_only_owner(self, buyer, seller):
        r = requests.delete(f"{API}/listings/{TestListings.lid}", headers=auth(buyer["token"]))
        assert r.status_code == 403
        r2 = requests.delete(f"{API}/listings/{TestListings.lid}", headers=auth(seller["token"]))
        assert r2.status_code == 200
        # GET should now 404
        r3 = requests.get(f"{API}/listings/{TestListings.lid}", headers=auth(seller["token"]))
        assert r3.status_code == 404


# ---------------- Reports ----------------
class TestReports:
    def test_valid_report(self, buyer):
        r = requests.post(f"{API}/reports", json={
            "target_type": "user", "target_id": "user_fake", "reason": "spam"
        }, headers=auth(buyer["token"]))
        assert r.status_code == 200
        assert r.json()["report_id"].startswith("rep_")

    def test_invalid_type(self, buyer):
        r = requests.post(f"{API}/reports", json={
            "target_type": "invalid", "target_id": "x", "reason": "spam"
        }, headers=auth(buyer["token"]))
        assert r.status_code == 400

    def test_empty_reason(self, buyer):
        r = requests.post(f"{API}/reports", json={
            "target_type": "listing", "target_id": "x", "reason": "   "
        }, headers=auth(buyer["token"]))
        assert r.status_code == 400


# ---------------- Stripe (emergentintegrations) ----------------
class TestStripe:
    def test_full_pay_checkout(self, seller, buyer):
        # buyer posts job (poster), seller bids (worker) — reuse fixtures
        poster = buyer; worker = seller
        job = requests.post(f"{API}/jobs", json={
            "title": "TEST_Move sofa", "description": "help", "category": "moving",
            "city": "Delhi", "area": "Rohini", "date_time": "2026-03-01T10:00:00Z",
            "hours": 2.0, "budget": 25.0, "currency": "USD"
        }, headers=auth(poster["token"]))
        assert job.status_code == 200, job.text
        job_id = job.json()["job_id"]
        bid = requests.post(f"{API}/jobs/{job_id}/bids", json={"amount": 25.0, "message": "yes"}, headers=auth(worker["token"]))
        assert bid.status_code == 200, bid.text
        hire = requests.post(f"{API}/jobs/{job_id}/hire/{worker['user']['user_id']}", headers=auth(poster["token"]))
        assert hire.status_code == 200
        # checkout
        r = requests.post(f"{API}/jobs/{job_id}/pay/checkout", headers=auth(poster["token"]))
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("checkout_url", "").startswith("http")
        assert d.get("session_id")
        # status
        s = requests.get(f"{API}/jobs/{job_id}/pay/status", headers=auth(poster["token"]))
        assert s.status_code == 200
        assert s.json().get("payment_status") in ("unpaid", "pending")
