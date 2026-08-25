"""Iteration 3 tests: Mission archive/reopen soft-delete flow.

- POST /api/goals/{id}/archive -> soft archive, reassign focus if focused
- POST /api/goals/{id}/reopen -> restore + focus
- GET /api/goals?status=active|archived list filtering + status field
- Archive-all edge case: focused becomes null; reopen restores focus
- Delete hard removes and reassigns focus
"""
import os
import uuid
import subprocess
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://roadmap-hub-49.preview.emergentagent.com").rstrip("/")


def _mongo(js):
    return subprocess.check_output(["mongosh", "--quiet", "--eval", js], text=True, timeout=15)


@pytest.fixture(scope="class")
def user_ctx(request):
    uid = f"test-user-{uuid.uuid4().hex[:8]}"
    tok = f"test_session_{uuid.uuid4().hex[:12]}"
    _mongo(f"""
    use('test_database');
    db.users.insertOne({{user_id:'{uid}', email:'{uid}@x.com', name:'A', picture:'', created_at:new Date().toISOString()}});
    db.user_sessions.insertOne({{user_id:'{uid}', session_token:'{tok}', expires_at:new Date(Date.now()+7*24*3600*1000).toISOString(), created_at:new Date().toISOString()}});
    """)
    ctx = {"uid": uid, "headers": {"Authorization": f"Bearer {tok}"}}
    request.cls.ctx = ctx
    yield ctx
    try:
        _mongo(f"""
        use('test_database');
        db.goals.deleteMany({{user_id:'{uid}'}});
        db.user_sessions.deleteMany({{user_id:'{uid}'}});
        db.users.deleteMany({{user_id:'{uid}'}});
        db.coach_messages.deleteMany({{user_id:'{uid}'}});
        """)
    except Exception:
        pass


def _create_goal(headers, raw="learn python fundamentals in 2 months", template="python", cat="skill"):
    payload = {
        "raw_goal": raw, "template_key": template, "category": cat,
        "study_minutes_per_day": 30, "days_per_week": 5,
    }
    r = requests.post(f"{BASE}/api/goals", json=payload, headers=headers, timeout=180)
    assert r.status_code == 200, r.text
    return r.json()["goal"]["id"]


@pytest.mark.usefixtures("user_ctx")
class TestArchiveReopen:
    gid_a: str = ""
    gid_b: str = ""

    def test_01_create_two_goals(self):
        h = self.ctx["headers"]
        type(self).gid_a = _create_goal(h, "learn python in 2 months", "python", "skill")
        type(self).gid_b = _create_goal(h, "learn spanish conversation basics in 3 months", "custom", "skill")
        # after creating b, b should be focused
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == self.gid_b

    def test_02_list_default_active_and_status_field(self):
        h = self.ctx["headers"]
        r = requests.get(f"{BASE}/api/goals", headers=h, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert len(data["goals"]) == 2
        for g in data["goals"]:
            assert g["status"] == "active", f"expected active status, got {g}"

    def test_03_archive_focused_reassigns(self):
        h = self.ctx["headers"]
        # gid_b is focused; archive it -> focus should go to gid_a
        r = requests.post(f"{BASE}/api/goals/{self.gid_b}/archive", headers=h, timeout=15)
        assert r.status_code == 200, r.text
        assert r.json() == {"ok": True}

        # active list no longer contains gid_b
        active = requests.get(f"{BASE}/api/goals?status=active", headers=h, timeout=15).json()["goals"]
        active_ids = [g["id"] for g in active]
        assert self.gid_b not in active_ids
        assert self.gid_a in active_ids

        # archived list contains gid_b with status 'archived'
        arch = requests.get(f"{BASE}/api/goals?status=archived", headers=h, timeout=15).json()["goals"]
        arch_ids = [g["id"] for g in arch]
        assert self.gid_b in arch_ids
        b_entry = next(g for g in arch if g["id"] == self.gid_b)
        assert b_entry["status"] == "archived"

        # focused reassigned to gid_a
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == self.gid_a

    def test_04_reopen_restores_and_focuses(self):
        h = self.ctx["headers"]
        r = requests.post(f"{BASE}/api/goals/{self.gid_b}/reopen", headers=h, timeout=15)
        assert r.status_code == 200, r.text
        s = r.json()
        assert s["goal"]["id"] == self.gid_b
        # appears in active list
        active_ids = [g["id"] for g in requests.get(f"{BASE}/api/goals", headers=h, timeout=15).json()["goals"]]
        assert self.gid_b in active_ids
        # /active returns it (focused)
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == self.gid_b
        # not in archived
        arch_ids = [g["id"] for g in requests.get(f"{BASE}/api/goals?status=archived", headers=h, timeout=15).json()["goals"]]
        assert self.gid_b not in arch_ids

    def test_05_archive_all_edge_case(self):
        h = self.ctx["headers"]
        # archive both -> focus null
        requests.post(f"{BASE}/api/goals/{self.gid_a}/archive", headers=h, timeout=15)
        requests.post(f"{BASE}/api/goals/{self.gid_b}/archive", headers=h, timeout=15)
        active = requests.get(f"{BASE}/api/goals", headers=h, timeout=15).json()
        assert active["goals"] == []
        assert active["focused_goal_id"] is None
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act == {"goal": None}

        # reopen one -> restored as focused
        r = requests.post(f"{BASE}/api/goals/{self.gid_a}/reopen", headers=h, timeout=15)
        assert r.status_code == 200
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == self.gid_a

    def test_06_delete_hard_reassigns_focus(self):
        h = self.ctx["headers"]
        # reopen b too
        requests.post(f"{BASE}/api/goals/{self.gid_b}/reopen", headers=h, timeout=15)
        # focus should now be gid_b
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == self.gid_b
        # delete focused -> focus should reassign to gid_a
        r = requests.delete(f"{BASE}/api/goals/{self.gid_b}", headers=h, timeout=15)
        assert r.status_code == 200
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == self.gid_a
        # gid_b truly gone from both lists
        all_ids = [g["id"] for g in requests.get(f"{BASE}/api/goals?status=active", headers=h, timeout=15).json()["goals"]]
        all_ids += [g["id"] for g in requests.get(f"{BASE}/api/goals?status=archived", headers=h, timeout=15).json()["goals"]]
        assert self.gid_b not in all_ids

    def test_07_archive_nonexistent_returns_404(self):
        h = self.ctx["headers"]
        r = requests.post(f"{BASE}/api/goals/does-not-exist/archive", headers=h, timeout=15)
        assert r.status_code == 404
        r = requests.post(f"{BASE}/api/goals/does-not-exist/reopen", headers=h, timeout=15)
        assert r.status_code == 404
