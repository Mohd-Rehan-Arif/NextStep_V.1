"""Billing / paywall / entitlement tests for the Pro subscription feature."""
import os
import uuid
from datetime import datetime, timezone, timedelta

import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://roadmap-hub-49.preview.emergentagent.com").rstrip("/")
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "test_database")

SEED_TOKEN = "test_session_seed"
SEED_USER = "test-user-seed"

_client = MongoClient(MONGO_URL)
_db = _client[DB_NAME]


def _mkuser(email=None, is_admin=False, is_pro=False):
    uid = f"TEST_user_{uuid.uuid4().hex[:8]}"
    token = f"TEST_sess_{uuid.uuid4().hex[:12]}"
    _db.users.insert_one({
        "user_id": uid, "email": email or f"TEST_{uid}@x.io", "name": "Test",
        "picture": "", "created_at": datetime.now(timezone.utc).isoformat(),
        "is_admin": is_admin, "is_pro": is_pro,
        "offer_started_at": datetime.now(timezone.utc).isoformat(),
    })
    _db.user_sessions.insert_one({
        "user_id": uid, "session_token": token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return uid, token


@pytest.fixture(scope="module")
def seed_headers():
    return {"Authorization": f"Bearer {SEED_TOKEN}"}


@pytest.fixture
def cleanup():
    created = {"users": [], "goals": [], "sessions": []}
    yield created
    if created["users"]:
        _db.users.delete_many({"user_id": {"$in": created["users"]}})
        _db.user_sessions.delete_many({"user_id": {"$in": created["users"]}})
        _db.goals.delete_many({"user_id": {"$in": created["users"]}})
    if created["sessions"]:
        _db.user_sessions.delete_many({"session_token": {"$in": created["sessions"]}})


# ---------- BILLING STATUS ----------
class TestBillingStatus:
    def test_status_seed_non_pro(self, seed_headers):
        r = requests.get(f"{BASE_URL}/api/billing/status", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d["entitled"] is False
        assert d["is_pro"] is False
        assert d["is_admin"] is False
        assert "offer" in d
        assert d["offer"]["regular_price"] == 4.99
        # price is 2.99 while offer active, else 4.99
        assert d["offer"]["price"] in (2.99, 4.99)
        assert "expires_at" in d["offer"]

    def test_status_unauth(self):
        r = requests.get(f"{BASE_URL}/api/billing/status", timeout=15)
        assert r.status_code == 401

    def test_admin_email_bypass(self, cleanup):
        uid, tok = _mkuser(email="rehanarif78602@gmail.com", is_admin=False)
        cleanup["users"].append(uid)
        r = requests.get(f"{BASE_URL}/api/billing/status",
                         headers={"Authorization": f"Bearer {tok}"}, timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d["is_admin"] is True, d
        assert d["entitled"] is True

    def test_pro_user_entitled(self, cleanup):
        uid, tok = _mkuser(is_pro=True)
        cleanup["users"].append(uid)
        r = requests.get(f"{BASE_URL}/api/billing/status",
                         headers={"Authorization": f"Bearer {tok}"}, timeout=15)
        assert r.status_code == 200
        assert r.json()["entitled"] is True


# ---------- /api/auth/me returns entitlement + offer ----------
class TestAuthMe:
    def test_me_has_entitlement_and_offer(self, seed_headers):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "entitled" in d and d["entitled"] is False
        assert "offer" in d
        assert d["offer"]["regular_price"] == 4.99


# ---------- PAYWALL GATE ON GOALS ----------
class TestPaywallGate:
    def test_seed_second_goal_402(self, seed_headers):
        payload = {"raw_goal": "score 800 on SAT math", "template_key": "sat",
                   "category": "exam", "target_score": "800"}
        r = requests.post(f"{BASE_URL}/api/goals", json=payload, headers=seed_headers, timeout=30)
        assert r.status_code == 402, f"expected 402 got {r.status_code}: {r.text[:200]}"

    def test_new_user_first_goal_free(self, cleanup):
        uid, tok = _mkuser()
        cleanup["users"].append(uid)
        payload = {"raw_goal": "learn python basics", "template_key": "python",
                   "category": "skill"}
        r = requests.post(f"{BASE_URL}/api/goals", json=payload,
                          headers={"Authorization": f"Bearer {tok}"}, timeout=120)
        assert r.status_code in (200, 201), r.text[:400]

    def test_pro_user_no_gate(self, cleanup):
        uid, tok = _mkuser(is_pro=True)
        cleanup["users"].append(uid)
        h = {"Authorization": f"Bearer {tok}"}
        payload = {"raw_goal": "learn python", "template_key": "python", "category": "skill"}
        r1 = requests.post(f"{BASE_URL}/api/goals", json=payload, headers=h, timeout=120)
        assert r1.status_code in (200, 201), r1.text[:300]
        r2 = requests.post(f"{BASE_URL}/api/goals", json=payload, headers=h, timeout=120)
        assert r2.status_code in (200, 201), f"pro user got gated on 2nd goal: {r2.status_code} {r2.text[:200]}"


# ---------- CHECKOUT ----------
class TestCheckout:
    def test_checkout_creates_session(self, seed_headers):
        r = requests.post(f"{BASE_URL}/api/payments/checkout",
                          json={"origin_url": BASE_URL},
                          headers=seed_headers, timeout=30)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        assert d["checkout_url"].startswith("https://checkout.stripe.com"), d
        assert d["session_id"].startswith("cs_"), d
        # tx row created
        tx = _db.payment_transactions.find_one({"session_id": d["session_id"]})
        assert tx is not None
        assert tx["payment_status"] == "pending"
        assert tx["status"] == "initiated"

        # status endpoint
        r2 = requests.get(f"{BASE_URL}/api/payments/status/{d['session_id']}", timeout=30)
        assert r2.status_code == 200
        s = r2.json()
        assert s["session_id"] == d["session_id"]
        assert s["payment_status"] in ("pending", "paid")

    def test_checkout_unauth(self):
        r = requests.post(f"{BASE_URL}/api/payments/checkout",
                          json={"origin_url": BASE_URL}, timeout=15)
        assert r.status_code == 401

    def test_status_not_found(self):
        r = requests.get(f"{BASE_URL}/api/payments/status/cs_nonexistent_xyz", timeout=15)
        assert r.status_code == 404
