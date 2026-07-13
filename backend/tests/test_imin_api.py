"""Comprehensive backend API tests for I'mIn marketplace."""
import os
import uuid
import time
import json
import pytest
import requests
import websocket  # websocket-client
import threading

BASE_URL = "https://nearby-work-17.preview.emergentagent.com"
API = f"{BASE_URL}/api"


# ---------------- Fixtures ----------------
@pytest.fixture(scope="module")
def poster():
    """Create a fresh poster account."""
    email = f"TEST_poster_{uuid.uuid4().hex[:8]}@test.com"
    r = requests.post(f"{API}/auth/signup", json={"email": email, "password": "password123", "name": "Test Poster"})
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "user": d["user"], "email": email.lower(), "password": "password123"}


@pytest.fixture(scope="module")
def worker():
    """Create a fresh worker account."""
    email = f"TEST_worker_{uuid.uuid4().hex[:8]}@test.com"
    r = requests.post(f"{API}/auth/signup", json={"email": email, "password": "password123", "name": "Test Worker"})
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "user": d["user"], "email": email, "password": "password123"}


def auth(t):
    return {"Authorization": f"Bearer {t}"}


# ---------------- Health ----------------
class TestHealth:
    def test_root(self):
        r = requests.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"

    def test_categories(self):
        r = requests.get(f"{API}/meta/categories")
        assert r.status_code == 200
        cats = r.json().get("categories", [])
        assert len(cats) >= 5
        assert all("key" in c and "label" in c for c in cats)


# ---------------- Auth ----------------
class TestAuth:
    def test_signup_login_me(self, poster):
        # /me with valid token
        r = requests.get(f"{API}/auth/me", headers=auth(poster["token"]))
        assert r.status_code == 200
        u = r.json()["user"]
        assert u["email"] == poster["email"]
        assert u["user_id"].startswith("user_")

    def test_me_without_token_401(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_invalid_token_401(self):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer bad.token.here"})
        assert r.status_code == 401

    def test_login_wrong_password(self, poster):
        r = requests.post(f"{API}/auth/login", json={"email": poster["email"], "password": "wrong"})
        assert r.status_code == 401

    def test_login_ok(self, poster):
        r = requests.post(f"{API}/auth/login", json={"email": poster["email"], "password": poster["password"]})
        assert r.status_code == 200
        d = r.json()
        assert "token" in d and d["user"]["email"] == poster["email"]

    def test_signup_duplicate(self, poster):
        r = requests.post(f"{API}/auth/signup", json={"email": poster["email"], "password": "x", "name": "dup"})
        assert r.status_code == 400


# ---------------- Profile ----------------
class TestProfile:
    def test_patch_profile(self, poster):
        payload = {"name": "Poster Updated", "bio": "hi", "skills": ["clean"], "city": "Delhi", "area": "Rohini", "phone": "999"}
        r = requests.patch(f"{API}/users/me", json=payload, headers=auth(poster["token"]))
        assert r.status_code == 200
        u = r.json()
        assert u["name"] == "Poster Updated"
        assert u["city"] == "Delhi"
        assert "clean" in u["skills"]
        # verify persistence
        r2 = requests.get(f"{API}/auth/me", headers=auth(poster["token"]))
        assert r2.json()["user"]["city"] == "Delhi"


# ---------------- Jobs ----------------
@pytest.fixture(scope="module")
def created_job(poster):
    payload = {
        "title": "Deep clean apartment",
        "description": "2BHK deep cleaning",
        "category": "cleaning",
        "city": "Delhi",
        "area": "Rohini",
        "lat": 28.7041, "lng": 77.1025,
        "date_time": "2026-02-01T10:00:00Z",
        "hours": 3.0, "budget": 1500.0, "currency": "INR",
    }
    r = requests.post(f"{API}/jobs", json=payload, headers=auth(poster["token"]))
    assert r.status_code == 200, r.text
    return r.json()


class TestJobs:
    def test_create_job(self, created_job):
        assert created_job["job_id"].startswith("job_")
        assert created_job["status"] == "open"

    def test_list_jobs_with_filters(self, poster, created_job):
        r = requests.get(f"{API}/jobs", params={"city": "Delhi", "category": "cleaning"}, headers=auth(poster["token"]))
        assert r.status_code == 200
        jobs = r.json()
        assert any(j["job_id"] == created_job["job_id"] for j in jobs)
        for j in jobs:
            assert "bid_count" in j

    def test_list_jobs_with_geo(self, poster):
        r = requests.get(f"{API}/jobs", params={"lat": 28.7, "lng": 77.1}, headers=auth(poster["token"]))
        assert r.status_code == 200

    def test_list_jobs_search(self, poster):
        r = requests.get(f"{API}/jobs", params={"q": "clean"}, headers=auth(poster["token"]))
        assert r.status_code == 200

    def test_get_job(self, poster, created_job):
        r = requests.get(f"{API}/jobs/{created_job['job_id']}", headers=auth(poster["token"]))
        assert r.status_code == 200
        assert "bids" in r.json()

    def test_jobs_mine(self, poster, created_job):
        r = requests.get(f"{API}/jobs/mine", headers=auth(poster["token"]))
        assert r.status_code == 200
        d = r.json()
        assert any(j["job_id"] == created_job["job_id"] for j in d["posted"])

    def test_own_job_bid_rejected(self, poster, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/bids",
                          json={"amount": 100, "message": "self"}, headers=auth(poster["token"]))
        assert r.status_code == 400


# ---------------- Bids + Hire + Complete + Review ----------------
class TestBidHireCompleteReview:
    def test_bid_create_and_update(self, worker, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/bids",
                          json={"amount": 1200, "message": "I can do it"}, headers=auth(worker["token"]))
        assert r.status_code == 200, r.text
        bid1 = r.json()
        # resubmit → should update same bid_id
        r2 = requests.post(f"{API}/jobs/{created_job['job_id']}/bids",
                           json={"amount": 1100, "message": "lower"}, headers=auth(worker["token"]))
        assert r2.status_code == 200
        assert r2.json()["bid_id"] == bid1["bid_id"]
        assert r2.json()["amount"] == 1100

    def test_hire_only_by_poster(self, worker, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/hire/{worker['user']['user_id']}",
                          headers=auth(worker["token"]))
        assert r.status_code == 403

    def test_hire_worker(self, poster, worker, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/hire/{worker['user']['user_id']}",
                          headers=auth(poster["token"]))
        assert r.status_code == 200
        # verify
        r2 = requests.get(f"{API}/jobs/{created_job['job_id']}", headers=auth(poster["token"]))
        j = r2.json()
        assert j["status"] == "assigned"
        assert j["hired_worker_id"] == worker["user"]["user_id"]

    def test_complete_only_by_poster(self, worker, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/complete", headers=auth(worker["token"]))
        assert r.status_code == 403

    def test_complete_job(self, poster, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/complete", headers=auth(poster["token"]))
        assert r.status_code == 200
        r2 = requests.get(f"{API}/jobs/{created_job['job_id']}", headers=auth(poster["token"]))
        assert r2.json()["status"] == "completed"

    def test_review_updates_rating(self, poster, worker, created_job):
        r = requests.post(f"{API}/jobs/{created_job['job_id']}/review",
                          json={"rating": 5, "comment": "great"}, headers=auth(poster["token"]))
        assert r.status_code == 200
        # worker rating updated
        r2 = requests.get(f"{API}/users/{worker['user']['user_id']}", headers=auth(poster["token"]))
        u = r2.json()
        assert u["rating_avg"] == 5.0
        assert u["rating_count"] == 1


# ---------------- Threads / Messages / WS ----------------
class TestChat:
    def test_open_thread_and_message(self, poster, worker, created_job):
        r = requests.post(f"{API}/threads/open",
                          params={"job_id": created_job["job_id"], "other_user_id": worker["user"]["user_id"]},
                          headers=auth(poster["token"]))
        assert r.status_code == 200
        t = r.json()
        self.tid = t["thread_id"]

        # send REST message
        r2 = requests.post(f"{API}/threads/{self.tid}/messages",
                           json={"text": "hello worker"}, headers=auth(poster["token"]))
        assert r2.status_code == 200
        assert r2.json()["text"] == "hello worker"

        # list threads
        r3 = requests.get(f"{API}/threads", headers=auth(worker["token"]))
        assert r3.status_code == 200
        assert any(x["thread_id"] == self.tid for x in r3.json())

        # messages
        r4 = requests.get(f"{API}/threads/{self.tid}/messages", headers=auth(worker["token"]))
        assert r4.status_code == 200
        d = r4.json()
        assert any(m["text"] == "hello worker" for m in d["messages"])

    def test_ws_message_broadcast(self, poster, worker, created_job):
        # re-open thread to get tid
        r = requests.post(f"{API}/threads/open",
                          params={"job_id": created_job["job_id"], "other_user_id": worker["user"]["user_id"]},
                          headers=auth(poster["token"]))
        tid = r.json()["thread_id"]

        ws_url = BASE_URL.replace("https://", "wss://").replace("http://", "ws://")
        url_worker = f"{ws_url}/api/ws/chat/{tid}?token={worker['token']}"
        url_poster = f"{ws_url}/api/ws/chat/{tid}?token={poster['token']}"

        received = []

        def worker_listener():
            try:
                ws = websocket.create_connection(url_worker, timeout=10)
                ws.settimeout(8)
                msg = ws.recv()
                received.append(msg)
                ws.close()
            except Exception as e:
                received.append(f"ERROR:{e}")

        th = threading.Thread(target=worker_listener)
        th.start()
        time.sleep(1.5)

        ws_p = websocket.create_connection(url_poster, timeout=10)
        ws_p.send(json.dumps({"text": "hi via ws"}))
        time.sleep(1)
        ws_p.close()

        th.join(timeout=12)
        assert received, "worker received nothing"
        assert "hi via ws" in received[0], f"got: {received[0]}"
