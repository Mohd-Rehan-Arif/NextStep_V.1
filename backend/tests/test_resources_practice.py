"""Iteration 4 tests: categorized resources + practice (flashcards/mcqs).

Reuses the seed user which has an SAT focused goal (goal_4d284243a4).
"""
import os
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://roadmap-hub-49.preview.emergentagent.com").rstrip("/")
TOKEN = "test_session_seed"
HEADERS = {"Authorization": f"Bearer {TOKEN}"}
CATS = ["course", "video", "book", "practice", "article", "tool"]


@pytest.fixture(scope="module")
def goal_and_topic():
    r = requests.get(f"{BASE}/api/goals/active", headers=HEADERS, timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    goal = data.get("goal")
    if not goal:
        # fallback: pick first goal
        gl = requests.get(f"{BASE}/api/goals", headers=HEADERS, timeout=15).json()["goals"]
        assert gl, "no goals for seed user"
        gid = gl[0]["id"]
    else:
        gid = goal["id"]
    full = requests.get(f"{BASE}/api/goals/{gid}", headers=HEADERS, timeout=15).json()
    tid = full["phases"][0]["milestones"][0]["topics"][0]["id"]
    return gid, tid


# --- resources ---
class TestResources:
    def test_auth_required(self, goal_and_topic):
        gid, tid = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/resources", timeout=15)
        assert r.status_code in (401, 403), r.status_code

    def test_resources_categorized_and_populated(self, goal_and_topic):
        gid, tid = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/resources?refresh=true",
                         headers=HEADERS, timeout=90)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("cached") is False
        res = d["resources"]
        assert isinstance(res, dict)
        for c in CATS:
            assert c in res, f"missing category {c}"
            assert isinstance(res[c], list) and len(res[c]) >= 1, f"empty category {c}: {res[c]}"
            for it in res[c]:
                for k in ("type", "title", "source", "url", "why", "is_free"):
                    assert k in it, f"{c}: missing {k}: {it}"
                assert it["url"].startswith("http"), f"{c}: bad url {it['url']}"
                assert it["why"], f"{c}: empty why"
        # video url must be youtube
        for v in res["video"]:
            assert "youtube.com" in v["url"], f"non-youtube video url: {v['url']}"

    def test_resources_cached_on_repeat(self, goal_and_topic):
        gid, tid = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/resources",
                         headers=HEADERS, timeout=15)
        assert r.status_code == 200
        assert r.json().get("cached") is True

    def test_resources_unknown_topic_404(self, goal_and_topic):
        gid, _ = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/does-not-exist/resources",
                         headers=HEADERS, timeout=15)
        assert r.status_code == 404


# --- practice ---
class TestPractice:
    def test_auth_required(self, goal_and_topic):
        gid, tid = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/practice", timeout=15)
        assert r.status_code in (401, 403)

    def test_practice_flashcards_and_mcqs(self, goal_and_topic):
        gid, tid = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/practice?refresh=true",
                         headers=HEADERS, timeout=90)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("cached") is False
        p = d["practice"]
        fcs = p.get("flashcards") or []
        mcqs = p.get("mcqs") or []
        assert len(fcs) >= 1
        for fc in fcs:
            assert fc.get("front") and fc.get("back")
        assert len(mcqs) >= 1
        for m in mcqs:
            assert m.get("question")
            opts = m.get("options") or []
            assert len(opts) == 4, f"expected 4 options, got {len(opts)}"
            ci = m.get("correct_index")
            assert isinstance(ci, int) and 0 <= ci <= 3
            assert m.get("key_concept")
            assert m.get("explanation")
            oe = m.get("option_explanations") or []
            assert len(oe) == 4, f"expected 4 option_explanations, got {len(oe)}"
            for e in oe:
                assert e and isinstance(e, str)

    def test_practice_cached(self, goal_and_topic):
        gid, tid = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/{tid}/practice",
                         headers=HEADERS, timeout=15)
        assert r.status_code == 200
        assert r.json().get("cached") is True

    def test_practice_unknown_topic_404(self, goal_and_topic):
        gid, _ = goal_and_topic
        r = requests.get(f"{BASE}/api/goals/{gid}/topics/nope/practice",
                         headers=HEADERS, timeout=15)
        assert r.status_code == 404
