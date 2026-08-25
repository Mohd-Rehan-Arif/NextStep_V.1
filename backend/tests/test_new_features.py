"""Iteration 2 tests: smart-roadmap deep reasoning, multiple goals + focus switch,
daily streak / completed_today, burn-down, live resources, delete reassign focus.

NOTE: All tests grouped into ONE class so pytest-xdist loadscope pins them to a single
worker, allowing shared state (goal_ids on class attrs) across tests.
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
    db.users.insertOne({{user_id:'{uid}', email:'{uid}@x.com', name:'F', picture:'', created_at:new Date().toISOString()}});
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


@pytest.mark.usefixtures("user_ctx")
class TestIter2NewFeatures:
    # class-level shared state
    sat_gid: str = ""
    watercolor_gid: str = ""

    # ---------- 1) Smart SAT: analysis + phases + reading surfaces early ----------
    def test_01_smart_sat_analysis_and_reading(self):
        h = self.ctx["headers"]
        payload = {
            "raw_goal": "Score 1500+ on SAT in 4 months, focus on reading",
            "template_key": "sat", "category": "exam",
            "target_score": "1500", "current_score": "1180",
            "weak_areas": ["reading"],
            "study_minutes_per_day": 150, "days_per_week": 6,
        }
        r = requests.post(f"{BASE}/api/goals", json=payload, headers=h, timeout=180)
        assert r.status_code == 200, r.text
        s = r.json()
        analysis = s.get("analysis")
        assert analysis, f"missing analysis: {list(s.keys())}"
        for k in ("category", "desired_outcome", "required_skills", "prerequisites", "strategy"):
            assert k in analysis, f"missing analysis.{k}"
        assert isinstance(analysis["required_skills"], list) and len(analysis["required_skills"]) >= 1
        assert s["goal"]["mission_title"]
        names = [p["name"].lower() for p in s["progress"]["phase_stats"]]
        for e in ("foundation", "weak", "timed", "mock"):
            assert any(e in n for n in names), f"missing phase {e}: {names}"
        # Reading should surface in today's or the near-term tasks — check today's tasks fully
        all_today_titles = " ".join(
            (t.get("title", "") + " " + t.get("topic", "") + " " + t.get("phase", "")).lower()
            for t in s["today"]["tasks"]
        )
        assert any(k in all_today_titles for k in ("reading", "passage", "writing", "vocab")), \
            f"reading (weak area) not in today's tasks: {all_today_titles}"
        type(self).sat_gid = s["goal"]["id"]

    # ---------- 2) Smart custom (watercolor) roadmap ----------
    def test_02_smart_custom_watercolor(self):
        h = self.ctx["headers"]
        payload = {
            "raw_goal": "learn watercolor painting in 3 months",
            "template_key": "custom", "category": "skill",
            "study_minutes_per_day": 45, "days_per_week": 5,
        }
        r = requests.post(f"{BASE}/api/goals", json=payload, headers=h, timeout=180)
        assert r.status_code == 200, r.text
        s = r.json()
        phases = s["progress"]["phase_stats"]
        assert len(phases) >= 3, f"expected >=3 phases, got {len(phases)}"
        assert s.get("analysis"), "analysis missing on custom goal"
        goal_id = s["goal"]["id"]
        full = requests.get(f"{BASE}/api/goals/{goal_id}", headers=h, timeout=15).json()
        all_titles = []
        for ph in full["phases"]:
            for ms in ph["milestones"]:
                for tp in ms["topics"]:
                    all_titles.append(tp["title"].lower())
        joined = " | ".join(all_titles)
        assert "map the skill" not in joined, f"generic fallback used: {joined}"
        watercolor_terms = ["water", "paint", "brush", "color", "wash", "pigment",
                            "landscape", "wet", "sketch", "palette", "pigment", "layer"]
        assert any(t in joined for t in watercolor_terms), f"topics not watercolor-specific: {joined}"
        type(self).watercolor_gid = goal_id

    # ---------- 3) List goals + focus switch ----------
    def test_03_list_and_focus_switch(self):
        h = self.ctx["headers"]
        r = requests.get(f"{BASE}/api/goals", headers=h, timeout=15)
        assert r.status_code == 200
        data = r.json()
        goals = data["goals"]
        assert len(goals) >= 2, f"expected multiple goals, got {len(goals)}: {goals}"
        for g in goals:
            for k in ("id", "mission_title", "percent", "days_remaining", "streak", "is_focused"):
                assert k in g, f"missing {k}"
        focused = [g for g in goals if g["is_focused"]]
        assert len(focused) == 1, f"expected exactly one focused, got {len(focused)}"
        non_focused = next(g for g in goals if not g["is_focused"])
        r2 = requests.post(f"{BASE}/api/goals/{non_focused['id']}/focus", headers=h, timeout=15)
        assert r2.status_code == 200
        assert r2.json()["goal"]["id"] == non_focused["id"]
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act["goal"]["id"] == non_focused["id"]

    # ---------- 4) Streak + completed_today on complete/uncomplete ----------
    def test_04_streak_and_completed_today(self):
        h = self.ctx["headers"]
        # focus SAT for consistency
        requests.post(f"{BASE}/api/goals/{self.sat_gid}/focus", headers=h, timeout=15)
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        gid = act["goal"]["id"]
        initial_pct = act["progress"]["percent"]
        aid = act["today"]["tasks"][0]["id"]
        r = requests.post(f"{BASE}/api/goals/{gid}/activities/{aid}/complete",
                          json={"done": True}, headers=h, timeout=15)
        assert r.status_code == 200
        s = r.json()
        assert s["streak"] >= 1, f"streak not >=1: {s['streak']}"
        assert len(s["completed_today"]) >= 1
        assert s["progress"]["percent"] >= initial_pct
        # uncomplete
        r2 = requests.post(f"{BASE}/api/goals/{gid}/activities/{aid}/complete",
                           json={"done": False}, headers=h, timeout=15)
        assert r2.status_code == 200
        s2 = r2.json()
        assert len(s2["completed_today"]) == len(s["completed_today"]) - 1

    # ---------- 5) Burn-down + streak on progress ----------
    def test_05_burndown_progress(self):
        h = self.ctx["headers"]
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        gid = act["goal"]["id"]
        aid = act["today"]["tasks"][0]["id"]
        requests.post(f"{BASE}/api/goals/{gid}/activities/{aid}/complete",
                      json={"done": True}, headers=h, timeout=15)
        r = requests.get(f"{BASE}/api/goals/{gid}/progress", headers=h, timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert isinstance(d.get("burndown"), list) and len(d["burndown"]) >= 1
        row = d["burndown"][0]
        for k in ("date", "completed", "remaining", "cumulative"):
            assert k in row, f"missing {k}: {row}"
        assert d.get("streak", 0) >= 1
        assert d.get("completed_today", 0) >= 1

    # ---------- 6) Live resources ----------
    def test_06_live_resources_cache_and_refresh(self):
        h = self.ctx["headers"]
        gid = self.sat_gid
        full = requests.get(f"{BASE}/api/goals/{gid}", headers=h, timeout=15).json()
        tid = full["phases"][0]["milestones"][0]["topics"][0]["id"]
        r1 = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/resources", headers=h, timeout=90)
        assert r1.status_code == 200, r1.text
        d1 = r1.json()
        assert d1.get("cached") is False
        res = d1["resources"]
        # Categorized shape: {course, video, book, practice, article, tool} -> lists.
        assert isinstance(res, dict)
        cats = ("course", "video", "book", "practice", "article", "tool")
        assert all(c in res for c in cats)
        total = 0
        for c in cats:
            for item in res[c]:
                total += 1
                for k in ("type", "title", "source", "url", "why"):
                    assert k in item, f"missing {k}: {item}"
                assert item["url"].startswith("http")
                if item["type"] == "video":
                    assert "youtube.com" in item["url"]
        assert total >= 1
        r2 = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/resources", headers=h, timeout=15)
        assert r2.status_code == 200
        assert r2.json().get("cached") is True
        r3 = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/resources?refresh=true",
                          headers=h, timeout=90)
        assert r3.status_code == 200
        assert r3.json().get("cached") is False

    # ---------- 7) Delete focused reassigns ----------
    def test_07_delete_reassigns_focus(self):
        h = self.ctx["headers"]
        gid = self.sat_gid
        requests.post(f"{BASE}/api/goals/{gid}/focus", headers=h, timeout=15)
        goals = requests.get(f"{BASE}/api/goals", headers=h, timeout=15).json()["goals"]
        assert len(goals) >= 2
        r = requests.delete(f"{BASE}/api/goals/{gid}", headers=h, timeout=15)
        assert r.status_code == 200
        act = requests.get(f"{BASE}/api/goals/active", headers=h, timeout=15).json()
        assert act.get("goal"), "no goal after delete despite others existing"
        assert act["goal"]["id"] != gid
