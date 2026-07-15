"""Iter-4 focused tests: multi-currency PATCH, DELETE /users/me cascade, radius_km regression."""
import os
import time
import random
import string
import pytest
import requests

BASE_URL = os.environ.get('EXPO_BACKEND_URL', 'https://nearby-work-17.preview.emergentagent.com').rstrip('/') + '/api'


def rand(n=6):
    return ''.join(random.choices(string.ascii_lowercase + string.digits, k=n))


def signup(session, name="TestU"):
    r = rand()
    email = f"test_iter4_{r}@example.com"
    phone = f"+1555{random.randint(1000000, 9999999)}"
    body = {"name": name, "email": email, "phone": phone, "password": "Test1234!", "account_type": "both"}
    resp = session.post(f"{BASE_URL}/auth/signup", json=body, timeout=30)
    assert resp.status_code == 200, f"signup failed: {resp.status_code} {resp.text}"
    d = resp.json()
    return d["token"], d["user"], email, phone


@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# --- 1) PATCH /users/me new fields ---
class TestProfilePatchNewFields:
    def test_username_country_currency(self, api):
        token, user, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        # patch username + country + currency + theme
        uname = f"user_{rand(4)}"
        body = {"username": uname, "country": "Italy", "country_code": "it",
                "currency": "eur", "theme": "dark"}
        r = api.patch(f"{BASE_URL}/users/me", json=body, headers=h, timeout=15)
        assert r.status_code == 200, r.text
        u = r.json()
        assert u["username"] == uname
        assert u["country"] == "Italy"
        assert u["country_code"] == "IT", f"country_code should be upper ISO-2: {u['country_code']}"
        assert u["currency"] == "EUR"
        assert u["theme"] == "dark"

        # verify persistence via GET /users/me
        r2 = api.get(f"{BASE_URL}/users/me", headers=h, timeout=15)
        assert r2.status_code == 200
        u2 = r2.json()
        assert u2["username"] == uname and u2["currency"] == "EUR"

    def test_username_invalid_short(self, api):
        token, _, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        r = api.patch(f"{BASE_URL}/users/me", json={"username": "ab"}, headers=h, timeout=15)
        assert r.status_code == 400, r.text

    def test_username_taken(self, api):
        # A takes 'shareduser', B tries same
        token_a, _, _, _ = signup(api)
        token_b, _, _, _ = signup(api)
        uname = f"shared_{rand(4)}"
        ha = {"Authorization": f"Bearer {token_a}"}
        hb = {"Authorization": f"Bearer {token_b}"}
        r1 = api.patch(f"{BASE_URL}/users/me", json={"username": uname}, headers=ha, timeout=15)
        assert r1.status_code == 200, r1.text
        r2 = api.patch(f"{BASE_URL}/users/me", json={"username": uname}, headers=hb, timeout=15)
        assert r2.status_code == 400
        assert "taken" in r2.text.lower()

    def test_username_alnum_underscore_lowercased(self, api):
        token, _, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        # Uppercase + special chars → normalized
        r = api.patch(f"{BASE_URL}/users/me",
                      json={"username": "Sara.Rossi!@2026"},
                      headers=h, timeout=15)
        assert r.status_code == 200, r.text
        u = r.json()
        # dots and ! are stripped; digits kept
        assert u["username"] == "sararossi2026", f"got {u['username']}"

    def test_bangladesh_bdt_flow(self, api):
        token, _, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        r = api.patch(f"{BASE_URL}/users/me",
                      json={"country": "Bangladesh", "country_code": "BD", "currency": "BDT"},
                      headers=h, timeout=15)
        assert r.status_code == 200
        u = r.json()
        assert u["country_code"] == "BD" and u["currency"] == "BDT"


# --- 2) DELETE /users/me cascade ---
class TestDeleteMeCascade:
    def test_delete_cascades_and_401_after(self, api):
        token, user, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        uid = user["user_id"]

        # create a job posted by user
        job_body = {"title": "TEST_del_job", "description": "x", "category": "cleaning",
                    "city": "Rome", "area": "Centro", "date_time": "2026-02-01T10:00:00Z",
                    "hours": 2.0, "budget": 50.0, "currency": "EUR"}
        rj = api.post(f"{BASE_URL}/jobs", json=job_body, headers=h, timeout=15)
        assert rj.status_code == 200, rj.text
        job_id = rj.json()["job_id"]

        # create a listing
        li_body = {"title": "TEST_del_listing", "description": "x", "category": "furniture",
                   "listing_type": "sell", "price": 20.0, "currency": "EUR",
                   "city": "Rome", "area": "Centro"}
        rl = api.post(f"{BASE_URL}/listings", json=li_body, headers=h, timeout=15)
        assert rl.status_code == 200, rl.text
        listing_id = rl.json()["listing_id"]

        # DELETE /users/me
        rd = api.delete(f"{BASE_URL}/users/me", headers=h, timeout=15)
        assert rd.status_code == 200, rd.text
        assert rd.json().get("deleted") is True

        # GET /auth/me should now 401
        rme = api.get(f"{BASE_URL}/auth/me", headers=h, timeout=15)
        assert rme.status_code == 401, f"expected 401 after delete, got {rme.status_code}: {rme.text}"

        # Log in as another user to try fetching the job (should be gone)
        token2, _, _, _ = signup(api)
        h2 = {"Authorization": f"Bearer {token2}"}
        rjob = api.get(f"{BASE_URL}/jobs/{job_id}", headers=h2, timeout=15)
        assert rjob.status_code == 404, f"job should cascade-delete: {rjob.status_code}"

        rlis = api.get(f"{BASE_URL}/listings/{listing_id}", headers=h2, timeout=15)
        assert rlis.status_code == 404, f"listing should cascade-delete: {rlis.status_code}"


# --- 3) regression: /jobs and /listings with radius_km ---
class TestRadiusRegression:
    def test_jobs_with_radius(self, api):
        token, _, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        # post a job with coords
        job_body = {"title": "TEST_rad", "description": "x", "category": "cleaning",
                    "city": "Rome", "area": "Centro", "lat": 41.9, "lng": 12.5,
                    "date_time": "2026-02-01T10:00:00Z",
                    "hours": 1.0, "budget": 30.0, "currency": "EUR"}
        r = api.post(f"{BASE_URL}/jobs", json=job_body, headers=h, timeout=15)
        assert r.status_code == 200
        # list with radius_km
        r2 = api.get(f"{BASE_URL}/jobs?lat=41.9&lng=12.5&radius_km=5", headers=h, timeout=15)
        assert r2.status_code == 200, r2.text
        assert isinstance(r2.json(), list)

    def test_listings_with_radius(self, api):
        token, _, _, _ = signup(api)
        h = {"Authorization": f"Bearer {token}"}
        li = {"title": "TEST_rad_l", "description": "x", "category": "furniture",
              "listing_type": "sell", "price": 5.0, "currency": "EUR",
              "city": "Rome", "area": "Centro", "lat": 41.9, "lng": 12.5}
        r = api.post(f"{BASE_URL}/listings", json=li, headers=h, timeout=15)
        assert r.status_code == 200
        r2 = api.get(f"{BASE_URL}/listings?lat=41.9&lng=12.5&radius_km=10", headers=h, timeout=15)
        assert r2.status_code == 200
        assert isinstance(r2.json(), list)
