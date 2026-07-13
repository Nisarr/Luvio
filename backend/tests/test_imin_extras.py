"""Extra backend tests for I'mIn: photos, payments, notifications, review guards, meta."""
import os
import uuid
import pytest
import requests

BASE_URL = "https://nearby-work-17.preview.emergentagent.com"
API = f"{BASE_URL}/api"


def _signup(name):
    email = f"TEST_{name}_{uuid.uuid4().hex[:8]}@test.com"
    r = requests.post(f"{API}/auth/signup",
                      json={"email": email, "password": "password123", "name": f"Test {name}"})
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "user": d["user"], "email": email}


def auth(t):
    return {"Authorization": f"Bearer {t}"}


@pytest.fixture(scope="module")
def poster():
    return _signup("poster2")


@pytest.fixture(scope="module")
def worker():
    return _signup("worker2")


TINY_PNG_B64 = (
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)


# ---------------- Jobs with photos + notes + payment_method ----------------
class TestJobExtras:
    def test_create_job_with_photos_and_notes_online(self, poster):
        payload = {
            "title": "Move sofa",
            "description": "Second floor",
            "category": "moving",
            "city": "Mumbai", "area": "Andheri",
            "lat": 19.12, "lng": 72.87,
            "date_time": "2026-02-05T09:00:00Z",
            "hours": 2.0, "budget": 900.0, "currency": "USD",
            "photos": [TINY_PNG_B64, TINY_PNG_B64],
            "notes": "Bring dolly",
            "payment_method": "online",
        }
        r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["payment_method"] == "online"
        assert j["payment_status"] == "unpaid"
        assert j["notes"] == "Bring dolly"
        assert len(j["photos"]) == 2
        # GET returns photos + bids
        r2 = requests.get(f"{API}/jobs/{j['job_id']}", headers=auth(poster["token"]))
        assert r2.status_code == 200
        detail = r2.json()
        assert "bids" in detail
        assert len(detail["photos"]) == 2
        # List should exclude photos (bandwidth)
        r3 = requests.get(f"{API}/jobs", params={"city": "Mumbai"}, headers=auth(poster["token"]))
        assert r3.status_code == 200
        for jj in r3.json():
            assert "photos" not in jj

    def test_create_job_defaults_payment_method_online(self, poster):
        payload = {
            "title": "Fix tap", "description": "Kitchen tap leak", "category": "repairs",
            "city": "Mumbai", "area": "Andheri",
            "date_time": "2026-02-05T09:00:00Z", "hours": 1.0, "budget": 200.0,
            # no payment_method
        }
        r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        assert r.status_code == 200
        assert r.json()["payment_method"] == "online"

    def test_create_job_invalid_payment_method_coerced(self, poster):
        payload = {
            "title": "Weed garden", "description": "Backyard", "category": "gardening",
            "city": "Mumbai", "area": "Andheri",
            "date_time": "2026-02-05T09:00:00Z", "hours": 1.5, "budget": 400.0,
            "payment_method": "crypto",  # invalid → coerced to online
        }
        r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        assert r.status_code == 200
        assert r.json()["payment_method"] == "online"


# ---------------- Payments: online checkout URL + mark-cash ----------------
@pytest.fixture(scope="module")
def paid_job(poster, worker):
    payload = {
        "title": "Assemble bed", "description": "IKEA", "category": "assembly",
        "city": "Delhi", "area": "Saket",
        "date_time": "2026-02-10T10:00:00Z",
        "hours": 2.0, "budget": 50.0, "currency": "USD",
        "payment_method": "online",
    }
    r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
    assert r.status_code == 200
    job = r.json()
    # worker bids
    rb = requests.post(f"{API}/jobs/{job['job_id']}/bids",
                       json={"amount": 45, "message": "sure"}, headers=auth(worker["token"]))
    assert rb.status_code == 200
    # hire
    rh = requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                       headers=auth(poster["token"]))
    assert rh.status_code == 200
    return job


class TestPayments:
    def test_checkout_requires_poster(self, paid_job, worker):
        r = requests.post(f"{API}/jobs/{paid_job['job_id']}/pay/checkout",
                          headers=auth(worker["token"]))
        assert r.status_code == 403

    def test_checkout_returns_url(self, paid_job, poster):
        r = requests.post(f"{API}/jobs/{paid_job['job_id']}/pay/checkout",
                          headers=auth(poster["token"]))
        assert r.status_code == 200, r.text
        d = r.json()
        assert "checkout_url" in d
        assert d["checkout_url"].startswith("https://")
        assert "session_id" in d
        # status endpoint
        rs = requests.get(f"{API}/jobs/{paid_job['job_id']}/pay/status",
                          headers=auth(poster["token"]))
        assert rs.status_code == 200
        st = rs.json()
        # pending because checkout not completed
        assert st["payment_status"] in ("pending", "unpaid")

    def test_checkout_requires_hired_worker(self, poster):
        # brand-new job, no hire
        payload = {
            "title": "Walk dog", "description": "Golden", "category": "petcare",
            "city": "Delhi", "area": "Saket",
            "date_time": "2026-02-11T10:00:00Z",
            "hours": 1.0, "budget": 20.0, "currency": "USD",
            "payment_method": "online",
        }
        r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        job = r.json()
        r2 = requests.post(f"{API}/jobs/{job['job_id']}/pay/checkout", headers=auth(poster["token"]))
        assert r2.status_code == 400

    def test_mark_cash(self, poster, worker):
        payload = {
            "title": "Tutor math", "description": "Grade 8", "category": "tutoring",
            "city": "Delhi", "area": "CP",
            "date_time": "2026-02-12T10:00:00Z",
            "hours": 1.0, "budget": 30.0, "currency": "USD",
            "payment_method": "cash",
        }
        rj = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        job = rj.json()
        # bid + hire
        requests.post(f"{API}/jobs/{job['job_id']}/bids",
                      json={"amount": 25, "message": "yes"}, headers=auth(worker["token"]))
        requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                      headers=auth(poster["token"]))
        # mark cash
        r = requests.post(f"{API}/jobs/{job['job_id']}/pay/mark-cash",
                          headers=auth(poster["token"]))
        assert r.status_code == 200
        # verify status
        rs = requests.get(f"{API}/jobs/{job['job_id']}/pay/status",
                          headers=auth(poster["token"]))
        assert rs.status_code == 200
        st = rs.json()
        assert st["payment_status"] == "cash_paid"
        assert st["payment_method"] == "cash"


# ---------------- Reviews: only after completed + clamp ----------------
class TestReviewGuards:
    def test_review_requires_completed(self, poster, worker):
        # open job, hire, but not completed
        payload = {
            "title": "Walk cat", "description": "black cat", "category": "petcare",
            "city": "Delhi", "area": "Saket",
            "date_time": "2026-02-12T10:00:00Z", "hours": 0.5, "budget": 10.0, "currency": "USD",
        }
        r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        job = r.json()
        requests.post(f"{API}/jobs/{job['job_id']}/bids",
                      json={"amount": 8, "message": "yes"}, headers=auth(worker["token"]))
        requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                      headers=auth(poster["token"]))
        rv = requests.post(f"{API}/jobs/{job['job_id']}/review",
                           json={"rating": 5, "comment": "early"}, headers=auth(poster["token"]))
        assert rv.status_code == 400

    def test_review_rating_clamped(self, poster, worker):
        payload = {
            "title": "Deliver pkg", "description": "1kg", "category": "delivery",
            "city": "Delhi", "area": "Saket",
            "date_time": "2026-02-12T10:00:00Z", "hours": 0.5, "budget": 12.0, "currency": "USD",
        }
        r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
        job = r.json()
        requests.post(f"{API}/jobs/{job['job_id']}/bids",
                      json={"amount": 12, "message": "yes"}, headers=auth(worker["token"]))
        requests.post(f"{API}/jobs/{job['job_id']}/hire/{worker['user']['user_id']}",
                      headers=auth(poster["token"]))
        requests.post(f"{API}/jobs/{job['job_id']}/complete", headers=auth(poster["token"]))
        # rating 9 → clamped to 5
        rv = requests.post(f"{API}/jobs/{job['job_id']}/review",
                           json={"rating": 9, "comment": "clamped high"}, headers=auth(poster["token"]))
        assert rv.status_code == 200
        assert rv.json()["rating"] == 5
        # user detail should include reviews[]
        ru = requests.get(f"{API}/users/{worker['user']['user_id']}", headers=auth(poster["token"]))
        assert ru.status_code == 200
        u = ru.json()
        assert "reviews" in u and isinstance(u["reviews"], list)
        assert "password_hash" not in u
        assert "_id" not in u


# ---------------- Notifications ----------------
class TestNotifications:
    def test_worker_gets_bid_and_hire_notifications(self, poster, worker):
        # worker gets 'hired' notif, poster gets 'new_bid' notif
        # Poster's notifications
        rp = requests.get(f"{API}/notifications", headers=auth(poster["token"]))
        assert rp.status_code == 200
        pdata = rp.json()
        assert "items" in pdata and "unread" in pdata
        kinds_p = [i["kind"] for i in pdata["items"]]
        assert "new_bid" in kinds_p, f"expected new_bid in {kinds_p}"

        rw = requests.get(f"{API}/notifications", headers=auth(worker["token"]))
        assert rw.status_code == 200
        wdata = rw.json()
        kinds_w = [i["kind"] for i in wdata["items"]]
        assert "hired" in kinds_w, f"expected hired in {kinds_w}"

        # mark all read
        rr = requests.post(f"{API}/notifications/read-all", headers=auth(worker["token"]))
        assert rr.status_code == 200
        rw2 = requests.get(f"{API}/notifications", headers=auth(worker["token"]))
        assert rw2.json()["unread"] == 0
