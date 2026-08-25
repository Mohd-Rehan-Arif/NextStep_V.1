"""NextStep backend API tests — auth, goals, roadmap, today's tasks, progress,
resources, assessments, adaptation, coach streaming."""
import os
import time
import uuid
import json
import subprocess
import pytest
import requests

BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else "https://roadmap-hub-49.preview.emergentagent.com"
SEED_TOKEN = "test_session_seed"
SEED_USER = "test-user-seed"


def _mongo(js):
    return subprocess.check_output(
        ["mongosh", "--quiet", "--eval", js], text=True, timeout=15
    )


@pytest.fixture(scope="session")
def seed_headers():
    return {"Authorization": f"Bearer {SEED_TOKEN}"}


@pytest.fixture(scope="session")
def fresh_user():
    """Create a fresh user + session in Mongo. Used for onboarding/create-goal tests."""
    uid = f"test-user-{uuid.uuid4().hex[:8]}"
    tok = f"test_session_{uuid.uuid4().hex[:12]}"
    js = f"""
    use('test_database');
    db.users.insertOne({{user_id:'{uid}', email:'{uid}@example.com', name:'Fresh User', picture:'', created_at:new Date().toISOString()}});
    db.user_sessions.insertOne({{user_id:'{uid}', session_token:'{tok}', expires_at:new Date(Date.now()+7*24*3600*1000).toISOString(), created_at:new Date().toISOString()}});
    """
    _mongo(js)
    yield {"user_id": uid, "token": tok, "headers": {"Authorization": f"Bearer {tok}"}}
    # cleanup
    cleanup = f"""
    use('test_database');
    db.goals.deleteMany({{user_id:'{uid}'}});
    db.user_sessions.deleteMany({{user_id:'{uid}'}});
    db.users.deleteMany({{user_id:'{uid}'}});
    db.coach_messages.deleteMany({{user_id:'{uid}'}});
    """
    try: _mongo(cleanup)
    except Exception: pass


# -------------------- Auth --------------------
class TestAuth:
    def test_me_with_seed_bearer(self, seed_headers):
        r = requests.get(f"{BASE}/api/auth/me", headers=seed_headers, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user_id"] == SEED_USER

    def test_me_unauthenticated(self):
        r = requests.get(f"{BASE}/api/auth/me", timeout=10)
        assert r.status_code == 401


# -------------------- Goal creation (SAT template with weak areas) --------------------
class TestGoalCreationSAT:
    def test_create_sat_goal(self, fresh_user):
        payload = {
            "raw_goal": "I want to score 1500+ on the SAT in 4 months.",
            "template_key": "sat", "category": "exam",
            "target_score": "1500", "current_score": "1100",
            "weak_areas": ["math"],
            "study_minutes_per_day": 180, "days_per_week": 6,
        }
        r = requests.post(f"{BASE}/api/goals", json=payload, headers=fresh_user["headers"], timeout=90)
        assert r.status_code == 200, r.text
        s = r.json()
        assert s["goal"]["mission_title"]
        phases = s["progress"]["phase_stats"]
        names = [p["name"] for p in phases]
        assert len(names) == 4, names
        # Expect canonical SAT phases
        expected = ["Foundation", "Weak-Area Improvement", "Timed Practice", "Full Mock Tests"]
        for e in expected:
            assert any(e.lower() in n.lower() for n in names), f"Missing phase {e}: {names}"
        tasks = s["today"]["tasks"]
        assert len(tasks) > 0
        # today packed to ~180 min budget
        assert s["today"]["budget_minutes"] == 180
        assert s["today"]["total_minutes"] >= 150
        # weak area 'math' → Heart of Algebra should be first topic within Foundation
        # Fetch full goal
        goal_id = s["goal"]["id"]
        full = requests.get(f"{BASE}/api/goals/{goal_id}", headers=fresh_user["headers"], timeout=15).json()
        foundation = next(p for p in full["phases"] if "foundation" in p["name"].lower())
        first_ms_topics = foundation["milestones"][0]["topics"]
        first_title = first_ms_topics[0]["title"].lower()
        assert "heart of algebra" in first_title or "algebra" in first_title, first_title
        fresh_user["sat_goal_id"] = goal_id


class TestGoalCreationPython:
    def test_create_python_goal(self, fresh_user):
        # Archives SAT goal
        payload = {"raw_goal": "Learn Python for data analysis in 8 weeks.",
                   "template_key": "python", "category": "skill",
                   "study_minutes_per_day": 90, "days_per_week": 5}
        r = requests.post(f"{BASE}/api/goals", json=payload, headers=fresh_user["headers"], timeout=90)
        assert r.status_code == 200, r.text
        s = r.json()
        assert len(s["progress"]["phase_stats"]) >= 1


class TestGoalCreationCustom:
    def test_create_custom_ai_or_fallback(self, fresh_user):
        payload = {"raw_goal": "Become proficient at watercolor landscape painting in 3 months.",
                   "template_key": "custom", "category": "skill",
                   "study_minutes_per_day": 60, "days_per_week": 5}
        r = requests.post(f"{BASE}/api/goals", json=payload, headers=fresh_user["headers"], timeout=120)
        assert r.status_code == 200, r.text
        s = r.json()
        assert len(s["progress"]["phase_stats"]) >= 1


# -------------------- Active/full goal, today, progress, resources (uses SEED goal) --------------------
class TestSeedGoalReads:
    def test_active_goal(self, seed_headers):
        r = requests.get(f"{BASE}/api/goals/active", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["goal"]["template_key"] == "sat"
        TestSeedGoalReads.goal_id = data["goal"]["id"]

    def test_get_full_goal(self, seed_headers):
        gid = TestSeedGoalReads.goal_id
        r = requests.get(f"{BASE}/api/goals/{gid}", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        g = r.json()
        assert "phases" in g and len(g["phases"]) == 4
        ms = g["phases"][0]["milestones"]
        assert len(ms) >= 1 and "topics" in ms[0] and "activities" in ms[0]["topics"][0]
        assert "resources" in g and "completed_activities" in g

    def test_today_smaller(self, seed_headers):
        gid = TestSeedGoalReads.goal_id
        r = requests.get(f"{BASE}/api/goals/{gid}/today?minutes=60", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["today"]["budget_minutes"] == 60

    def test_resources_free_flag(self, seed_headers):
        gid = TestSeedGoalReads.goal_id
        r = requests.get(f"{BASE}/api/goals/{gid}/resources", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        res = r.json()["resources"]
        assert len(res) >= 3
        assert all("is_free" in x for x in res)
        free = sum(1 for x in res if x["is_free"])
        assert free / len(res) >= 0.5

    def test_progress(self, seed_headers):
        gid = TestSeedGoalReads.goal_id
        r = requests.get(f"{BASE}/api/goals/{gid}/progress", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "progress" in d and "pace" in d
        assert d["pace"]["status"] in ("on_track", "behind", "ahead")


# -------------------- Activity complete + Assessment + Adapt (single class → single xdist worker) --------------------
class TestActivityComplete:
    def test_complete_and_uncomplete(self, fresh_user):
        # Use a fresh SAT goal on a NEW user to avoid mutating seed.
        uid = f"test-user-{uuid.uuid4().hex[:8]}"
        tok = f"test_session_{uuid.uuid4().hex[:12]}"
        _mongo(f"""
        use('test_database');
        db.users.insertOne({{user_id:'{uid}', email:'{uid}@example.com', name:'X', picture:'', created_at:new Date().toISOString()}});
        db.user_sessions.insertOne({{user_id:'{uid}', session_token:'{tok}', expires_at:new Date(Date.now()+7*24*3600*1000).toISOString(), created_at:new Date().toISOString()}});
        """)
        h = {"Authorization": f"Bearer {tok}"}
        payload = {"raw_goal": "SAT 1500", "template_key": "sat", "category": "exam",
                   "target_score": "1500", "current_score": "1100",
                   "weak_areas": ["math"], "study_minutes_per_day": 60, "days_per_week": 5}
        s = requests.post(f"{BASE}/api/goals", json=payload, headers=h, timeout=90).json()
        gid = s["goal"]["id"]
        first_task = s["today"]["tasks"][0]
        aid = first_task["id"]
        initial_pct = s["progress"]["percent"]
        r = requests.post(f"{BASE}/api/goals/{gid}/activities/{aid}/complete", json={"done": True}, headers=h, timeout=15)
        assert r.status_code == 200
        s2 = r.json()
        assert s2["progress"]["percent"] >= initial_pct
        # activity should be gone from today's tasks
        assert not any(t["id"] == aid for t in s2["today"]["tasks"])
        # revert
        r2 = requests.post(f"{BASE}/api/goals/{gid}/activities/{aid}/complete", json={"done": False}, headers=h, timeout=15)
        assert r2.status_code == 200
        s3 = r2.json()
        assert s3["progress"]["percent"] == initial_pct
        TestActivityComplete.gid = gid
        TestActivityComplete.headers = h
        TestActivityComplete.uid = uid

    # Merged into same class so xdist loadscope keeps them on one worker
    def test_low_score_review(self):
        gid = TestActivityComplete.gid
        h = TestActivityComplete.headers
        g = requests.get(f"{BASE}/api/goals/{gid}", headers=h, timeout=15).json()
        topic_id = g["phases"][0]["milestones"][0]["topics"][0]["id"]
        r = requests.post(f"{BASE}/api/goals/{gid}/assessments",
                          json={"topic_id": topic_id, "score": 8, "max_score": 20},
                          headers=h, timeout=60)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["action"] == "review"
        assert isinstance(d.get("coach_note"), str) and len(d["coach_note"]) > 0

    def test_high_score_accelerate(self):
        gid = TestActivityComplete.gid
        h = TestActivityComplete.headers
        g = requests.get(f"{BASE}/api/goals/{gid}", headers=h, timeout=15).json()
        topic_id = g["phases"][0]["milestones"][0]["topics"][0]["id"]
        r = requests.post(f"{BASE}/api/goals/{gid}/assessments",
                          json={"topic_id": topic_id, "score": 18, "max_score": 20},
                          headers=h, timeout=60)
        assert r.status_code == 200
        assert r.json()["action"] == "accelerate"

    def test_less_time_trims(self):
        gid = TestActivityComplete.gid
        h = TestActivityComplete.headers
        r = requests.post(f"{BASE}/api/goals/{gid}/adapt",
                          json={"type": "less_time", "minutes": 60}, headers=h, timeout=60)
        assert r.status_code == 200
        d = r.json()
        assert d.get("coach_note")
        assert d["summary"]["today"]["budget_minutes"] == 60

    def test_behind(self):
        gid = TestActivityComplete.gid
        h = TestActivityComplete.headers
        r = requests.post(f"{BASE}/api/goals/{gid}/adapt",
                          json={"type": "behind"}, headers=h, timeout=60)
        assert r.status_code == 200
        assert r.json().get("coach_note")


class _RemovedAssessment:
    pass


class _RemovedAdapt:
    pass


# -------------------- Coach --------------------
class TestCoach:
    def test_history(self, seed_headers):
        gid = TestSeedGoalReads.goal_id
        r = requests.get(f"{BASE}/api/goals/{gid}/coach/messages", headers=seed_headers, timeout=15)
        assert r.status_code == 200
        assert "messages" in r.json()

    def test_streaming_contextual(self, seed_headers):
        gid = TestSeedGoalReads.goal_id
        with requests.post(f"{BASE}/api/goals/{gid}/coach",
                           json={"message": "I only have 2 hours today. What should I focus on?"},
                           headers=seed_headers, stream=True, timeout=90) as r:
            assert r.status_code == 200
            assert "text/plain" in r.headers.get("content-type", "")
            body = ""
            for chunk in r.iter_content(chunk_size=None, decode_unicode=True):
                if chunk:
                    body += chunk if isinstance(chunk, str) else chunk.decode()
                if len(body) > 400: break
            assert len(body) > 20, f"Empty stream: {body!r}"


# cleanup for TestActivityComplete's extra user
def teardown_module(module):
    try:
        _mongo(f"""
        use('test_database');
        db.goals.deleteMany({{user_id:'{TestActivityComplete.uid}'}});
        db.user_sessions.deleteMany({{user_id:'{TestActivityComplete.uid}'}});
        db.users.deleteMany({{user_id:'{TestActivityComplete.uid}'}});
        db.coach_messages.deleteMany({{user_id:'{TestActivityComplete.uid}'}});
        """)
    except Exception:
        pass
