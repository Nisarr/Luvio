"""Iteration 6 — Sign in with Apple endpoint shape tests.

We CANNOT generate a real Apple identity_token in this environment (requires a
real iOS device and Apple ID). These tests only verify:
  1. Endpoint exists and is reachable
  2. Missing identity_token → 422 (Pydantic validation)
  3. Malformed identity_token → 401 with 'Invalid Apple token' detail
  4. Endpoint is configured (APPLE_AUDIENCES env var was loaded — otherwise a
     malformed token would 500 with 'Apple auth not configured', not 401)
"""
import os
import requests
import pytest

BASE_URL = os.environ.get("EXPO_BACKEND_URL", "http://localhost:8001").rstrip("/")
APPLE_URL = f"{BASE_URL}/api/auth/apple"


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# --- Apple auth endpoint shape ---
class TestAppleAuthEndpoint:
    def test_missing_identity_token_returns_422(self, api):
        r = api.post(APPLE_URL, json={})
        assert r.status_code == 422, r.text
        body = r.json()
        assert "detail" in body
        # Pydantic v2 shape
        assert any(
            d.get("loc") == ["body", "identity_token"] and d.get("type") == "missing"
            for d in body["detail"]
        ), body

    def test_invalid_identity_token_returns_401(self, api):
        r = api.post(APPLE_URL, json={"identity_token": "not-a-real-jwt"})
        assert r.status_code == 401, r.text
        body = r.json()
        assert "Invalid Apple token" in body.get("detail", ""), body

    def test_apple_audiences_is_configured(self, api):
        """If APPLE_AUDIENCES were empty the server would return 500 'Apple
        auth not configured'. A 401 on a malformed token proves it was
        loaded."""
        r = api.post(APPLE_URL, json={"identity_token": "aaa.bbb.ccc"})
        assert r.status_code == 401
        assert "not configured" not in r.text.lower()

    def test_endpoint_only_accepts_post(self, api):
        r = api.get(APPLE_URL)
        assert r.status_code in (404, 405), r.status_code


# --- Regression: main auth still works ---
class TestAuthRegression:
    def test_signup_and_login(self, api):
        import time
        email = f"TEST_iter6_apple_{int(time.time()*1000)}@example.com"
        r = api.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "AppleTester",
            "email": email,
            "phone": f"+1555{int(time.time())%10000000:07d}",
            "password": "Test1234!",
            "account_type": "both",
        })
        assert r.status_code == 200, r.text
        signup = r.json()
        assert "token" in signup and "user" in signup

        r = api.post(f"{BASE_URL}/api/auth/login", json={
            "identifier": email,
            "password": "Test1234!",
        })
        assert r.status_code == 200, r.text
        login = r.json()
        assert login["user"]["email"].lower() == email.lower()
        assert "token" in login

    def test_subscriptions_plans(self, api):
        r = api.get(f"{BASE_URL}/api/subscriptions/plans")
        assert r.status_code == 200, r.text
        body = r.json()
        assert "premium" in body and "business" in body


# --- Regression: wallet + features + subscription activation ---
@pytest.fixture(scope="module")
def user_token(api):
    import time
    email = f"TEST_iter6_reg_{int(time.time()*1000)}@example.com"
    r = api.post(f"{BASE_URL}/api/auth/signup", json={
        "name": "RegTester",
        "email": email,
        "phone": f"+1555{(int(time.time())+1)%10000000:07d}",
        "password": "Test1234!",
        "account_type": "both",
    })
    assert r.status_code == 200, r.text
    return r.json()["token"], r.json()["user"]["user_id"]


class TestBackendRegression:
    def test_wallet_get(self, api, user_token):
        token, _ = user_token
        r = api.get(f"{BASE_URL}/api/wallet",
                    headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert "balances" in body

    def test_subscribe_premium(self, api, user_token):
        token, _ = user_token
        r = api.post(f"{BASE_URL}/api/subscriptions/premium",
                     json={"tier": "basic"},
                     headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("is_premium") is True
        assert body.get("premium_tier") == "basic"

    def test_subscribe_business(self, api, user_token):
        token, _ = user_token
        r = api.post(f"{BASE_URL}/api/subscriptions/business",
                     json={"tier": "starter"},
                     headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("is_business") is True
        assert body.get("business_tier") == "starter"

    def test_feature_price_catalog(self, api):
        r = api.get(f"{BASE_URL}/api/subscriptions/plans")
        assert r.status_code == 200
        body = r.json()
        assert "commission_by_country" in body

    def test_jobs_list_authed(self, api, user_token):
        token, _ = user_token
        r = api.get(f"{BASE_URL}/api/jobs",
                    headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200, r.text
        assert isinstance(r.json(), list)

    def test_listings_list_authed(self, api, user_token):
        token, _ = user_token
        r = api.get(f"{BASE_URL}/api/listings",
                    headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200, r.text
        assert isinstance(r.json(), list)
