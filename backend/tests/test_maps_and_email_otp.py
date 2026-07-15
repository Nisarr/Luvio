"""Iteration 4 — Maps location-picker backend integration tests.

Covers:
- Email OTP send (SendGrid DEV mode fallback: {sent, via:'dev', channel:'email', dev_code})
- Phone OTP send still returns SMS dev channel
- GET /api/jobs?lat=&lng=&radius_km= filters by distance
- GET /api/listings?lat=&lng=&radius_km= filters by distance
- POST /api/jobs and POST /api/listings persist lat/lng from picked location
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_BACKEND_URL", "https://nearby-work-17.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


def _auth(t):
    return {"Authorization": f"Bearer {t}"}


def _uniq_phone():
    n = uuid.uuid4().int % 10_000_000
    return f"+1555{n:07d}"


def _uniq_email(prefix="MAPS"):
    return f"{prefix}_{uuid.uuid4().hex[:8]}@example.com"


@pytest.fixture(scope="module")
def user_a():
    email, phone = _uniq_email("A"), _uniq_phone()
    r = requests.post(f"{API}/auth/signup", json={
        "name": "Alpha Map", "email": email, "phone": phone,
        "password": "Test1234!", "account_type": "both",
    })
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "user": d["user"], "email": email, "phone": phone}


@pytest.fixture(scope="module")
def user_b():
    email, phone = _uniq_email("B"), _uniq_phone()
    r = requests.post(f"{API}/auth/signup", json={
        "name": "Beta Map", "email": email, "phone": phone,
        "password": "Test1234!", "account_type": "seller",
    })
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "user": d["user"]}


# ============ OTP: Email + Phone (DEV mode) ============
class TestOtpChannels:
    def test_email_otp_send_dev(self):
        payload = {"email": _uniq_email("OTP"), "purpose": "signup"}
        r = requests.post(f"{API}/auth/otp/send", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("sent") is True
        assert d.get("channel") == "email"
        assert d.get("via") == "dev"  # SendGrid not configured → dev fallback
        assert isinstance(d.get("dev_code"), str) and len(d["dev_code"]) == 6

    def test_phone_otp_send_dev(self):
        r = requests.post(f"{API}/auth/otp/send", json={"phone": _uniq_phone(), "purpose": "signup"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("sent") is True
        assert d.get("channel") == "sms"
        assert d.get("via") == "dev"
        assert len(d.get("dev_code", "")) == 6

    def test_email_otp_verify_roundtrip(self):
        email = _uniq_email("OTPV")
        code = requests.post(f"{API}/auth/otp/send", json={"email": email, "purpose": "verify"}).json()["dev_code"]
        r = requests.post(f"{API}/auth/otp/verify", json={"email": email, "code": code, "purpose": "verify"})
        assert r.status_code == 200 and r.json().get("verified") is True

    def test_neither_email_nor_phone_rejected(self):
        r = requests.post(f"{API}/auth/otp/send", json={"purpose": "signup"})
        assert r.status_code == 400


# ============ Job creation with picked lat/lng ============
class TestJobsWithLocation:
    """
    Simulate picking:
    - NYC ~ (40.7128, -74.0060)
    - Boston ~ (42.3601, -71.0589)  ~305 km from NYC
    """
    NYC = (40.7128, -74.0060)
    BOSTON = (42.3601, -71.0589)
    nyc_job_id = None
    bos_job_id = None

    def _post_job(self, token, title, lat, lng, city, area):
        payload = {
            "title": title, "description": "Test map pick",
            "category": "moving", "city": city, "area": area,
            "date_time": "2026-06-01T10:00:00Z", "hours": 2.0,
            "budget": 30.0, "currency": "USD",
            "lat": lat, "lng": lng,
        }
        return requests.post(f"{API}/jobs", json=payload, headers=_auth(token))

    def test_create_job_persists_latlng(self, user_a):
        lat, lng = self.NYC
        r = self._post_job(user_a["token"], "TEST_MAP_NYC job", lat, lng, "New York", "Manhattan")
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["lat"] == pytest.approx(lat)
        assert d["lng"] == pytest.approx(lng)
        assert d["city"] == "New York"
        assert d["area"] == "Manhattan"
        TestJobsWithLocation.nyc_job_id = d["job_id"]

    def test_create_second_job_boston(self, user_a):
        lat, lng = self.BOSTON
        r = self._post_job(user_a["token"], "TEST_MAP_BOSTON job", lat, lng, "Boston", "Downtown")
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["lat"] == pytest.approx(lat)
        assert d["lng"] == pytest.approx(lng)
        TestJobsWithLocation.bos_job_id = d["job_id"]

    def test_get_jobs_with_lat_lng_returns_distance(self, user_a):
        lat, lng = self.NYC
        r = requests.get(f"{API}/jobs", params={"lat": lat, "lng": lng}, headers=_auth(user_a["token"]))
        assert r.status_code == 200
        jobs = r.json()
        by_id = {j["job_id"]: j for j in jobs}
        nyc = by_id.get(self.nyc_job_id)
        bos = by_id.get(self.bos_job_id)
        assert nyc is not None and bos is not None
        assert nyc["distance_km"] < 1  # same point
        assert bos["distance_km"] > 250  # ~305 km

    def test_radius_km_filters_boston_out(self, user_a):
        lat, lng = self.NYC
        r = requests.get(
            f"{API}/jobs",
            params={"lat": lat, "lng": lng, "radius_km": 5},
            headers=_auth(user_a["token"]),
        )
        assert r.status_code == 200
        ids = {j["job_id"] for j in r.json()}
        assert self.nyc_job_id in ids, "NYC job within 5km should be present"
        assert self.bos_job_id not in ids, "Boston job (~305km) should be filtered out with radius_km=5"

    def test_radius_km_includes_boston_with_large_radius(self, user_a):
        lat, lng = self.NYC
        r = requests.get(
            f"{API}/jobs",
            params={"lat": lat, "lng": lng, "radius_km": 500},
            headers=_auth(user_a["token"]),
        )
        assert r.status_code == 200
        ids = {j["job_id"] for j in r.json()}
        assert self.nyc_job_id in ids
        assert self.bos_job_id in ids


# ============ Listing creation with picked lat/lng ============
class TestListingsWithLocation:
    NYC = (40.7128, -74.0060)
    LA = (34.0522, -118.2437)  # ~3940 km
    nyc_id = None
    la_id = None

    def _post_listing(self, token, title, lat, lng, city, area, price=25.0, ltype="sell"):
        return requests.post(f"{API}/listings", json={
            "title": title, "description": "Test map pick listing",
            "category": "furniture", "listing_type": ltype,
            "price": price, "city": city, "area": area,
            "lat": lat, "lng": lng, "photos": ["data:image/png;base64,AAA"],
        }, headers=_auth(token))

    def test_create_listing_persists_latlng(self, user_b):
        lat, lng = self.NYC
        r = self._post_listing(user_b["token"], "TEST_MAP_NYC_ITEM", lat, lng, "New York", "SoHo")
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["lat"] == pytest.approx(lat)
        assert d["lng"] == pytest.approx(lng)
        TestListingsWithLocation.nyc_id = d["listing_id"]

    def test_create_listing_la(self, user_b):
        lat, lng = self.LA
        r = self._post_listing(user_b["token"], "TEST_MAP_LA_ITEM", lat, lng, "Los Angeles", "Downtown")
        assert r.status_code == 200
        TestListingsWithLocation.la_id = r.json()["listing_id"]

    def test_radius_km_10_filters_la_out(self, user_b):
        lat, lng = self.NYC
        r = requests.get(
            f"{API}/listings",
            params={"lat": lat, "lng": lng, "radius_km": 10},
            headers=_auth(user_b["token"]),
        )
        assert r.status_code == 200
        ids = {x["listing_id"] for x in r.json()}
        assert self.nyc_id in ids
        assert self.la_id not in ids

    def test_listing_detail_returns_latlng(self, user_b):
        r = requests.get(f"{API}/listings/{self.nyc_id}", headers=_auth(user_b["token"]))
        assert r.status_code == 200
        d = r.json()
        assert d["lat"] == pytest.approx(self.NYC[0])
        assert d["lng"] == pytest.approx(self.NYC[1])

    def test_cleanup(self, user_b):
        for lid in (self.nyc_id, self.la_id):
            if lid:
                requests.delete(f"{API}/listings/{lid}", headers=_auth(user_b["token"]))
