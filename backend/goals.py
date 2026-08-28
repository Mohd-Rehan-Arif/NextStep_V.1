"""Goal, roadmap, today's-tasks, progress, assessment and adaptation routes."""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

import logic
import ai_service
from db import db
from auth import get_current_user, is_entitled
from models import OnboardingRequest, CompleteActivityRequest, AssessmentRequest, AdaptRequest

logger = logging.getLogger(__name__)
goals_router = APIRouter(prefix="/api", tags=["goals"])


async def _get_goal_or_404(goal_id, user):
    goal = await db.goals.find_one({"goal_id": goal_id, "user_id": user["user_id"]}, {"_id": 0})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    return goal


async def _save(goal):
    goal["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.goals.update_one({"goal_id": goal["goal_id"]}, {"$set": goal})


@goals_router.post("/goals")
async def create_goal(req: OnboardingRequest, user=Depends(get_current_user)):
    from templates import TEMPLATES
    # First mission is free; additional missions require Pro (admins/pro exempt).
    if not is_entitled(user):
        existing = await db.goals.count_documents({"user_id": user["user_id"]})
        if existing >= 1:
            raise HTTPException(status_code=402, detail="Upgrade to Pro to run more than one mission.")
    template_key = req.template_key if req.template_key in TEMPLATES else None
    skeleton = logic.build_skeleton(template_key) if template_key else None

    # Deep single reasoning pass (category -> outcome -> skills -> prereqs -> milestones -> time -> tasks).
    ai_json = await ai_service.generate_smart_roadmap(req, skeleton)
    goal = None
    if ai_json:
        try:
            goal = logic.build_from_smart(user["user_id"], req, ai_json, template_key or req.template_key)
        except Exception as e:
            logger.warning(f"smart assemble failed, falling back: {e}")
            goal = None

    if goal is None:
        # Reliable deterministic fallback.
        goal = logic.build_from_template(user["user_id"], req) if template_key \
            else logic.build_generic(user["user_id"], req)
        ctx = logic.build_coach_context(goal)
        copy = await ai_service.generate_mission_copy(ctx)
        if copy:
            goal["mission_title"] = copy["mission_title"]
            goal["mission_subtitle"] = copy["mission_subtitle"]
            if copy.get("coach_insight"):
                goal["coach_insight"] = copy["coach_insight"]

    await db.goals.insert_one({**goal})
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"focused_goal_id": goal["goal_id"]}})
    return logic.summary(goal)


@goals_router.get("/goals")
async def list_goals(status: str = "active", user=Depends(get_current_user)):
    q = {"user_id": user["user_id"]}
    if status in ("active", "archived"):
        q["status"] = status
    goals = await db.goals.find(q, {"_id": 0}).sort("created_at", -1).to_list(100)
    focused = user.get("focused_goal_id")
    out = []
    for g in goals:
        prog = logic.progress(g)
        _, days_remaining = logic.compute_days(g)
        out.append({
            "id": g["goal_id"], "mission_title": g["mission_title"], "category": g["category"],
            "template_key": g["template_key"], "raw_goal": g["raw_goal"],
            "target": g.get("target_score") or g.get("target_outcome"),
            "percent": prog["percent"], "days_remaining": days_remaining,
            "streak": logic.compute_streak(g), "is_focused": g["goal_id"] == focused,
            "status": g.get("status", "active"),
        })
    return {"goals": out, "focused_goal_id": focused}


async def _reassign_focus_if_needed(user, goal_id):
    if user.get("focused_goal_id") == goal_id:
        nxt = await db.goals.find_one(
            {"user_id": user["user_id"], "status": "active"}, {"_id": 0}, sort=[("created_at", -1)])
        await db.users.update_one(
            {"user_id": user["user_id"]}, {"$set": {"focused_goal_id": nxt["goal_id"] if nxt else None}})


@goals_router.post("/goals/{goal_id}/archive")
async def archive_goal(goal_id: str, user=Depends(get_current_user)):
    await _get_goal_or_404(goal_id, user)
    await db.goals.update_one(
        {"goal_id": goal_id, "user_id": user["user_id"]},
        {"$set": {"status": "archived", "updated_at": datetime.now(timezone.utc).isoformat()}})
    await _reassign_focus_if_needed(user, goal_id)
    return {"ok": True}


@goals_router.post("/goals/{goal_id}/reopen")
async def reopen_goal(goal_id: str, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    await db.goals.update_one(
        {"goal_id": goal_id, "user_id": user["user_id"]},
        {"$set": {"status": "active", "updated_at": datetime.now(timezone.utc).isoformat()}})
    # Reopening focuses the mission so the learner lands right back in it.
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"focused_goal_id": goal_id}})
    goal["status"] = "active"
    return logic.summary(goal)


@goals_router.get("/goals/active")
async def active_goal(user=Depends(get_current_user)):
    focused_id = user.get("focused_goal_id")
    goal = None
    if focused_id:
        goal = await db.goals.find_one({"goal_id": focused_id, "user_id": user["user_id"], "status": "active"}, {"_id": 0})
    if not goal:
        goal = await db.goals.find_one(
            {"user_id": user["user_id"], "status": "active"}, {"_id": 0}, sort=[("created_at", -1)])
        if goal:
            await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"focused_goal_id": goal["goal_id"]}})
    if not goal:
        return {"goal": None}
    return logic.summary(goal)


@goals_router.post("/goals/{goal_id}/focus")
async def focus_goal(goal_id: str, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"focused_goal_id": goal_id}})
    return logic.summary(goal)


@goals_router.get("/goals/{goal_id}")
async def get_goal(goal_id: str, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    return goal


@goals_router.get("/goals/{goal_id}/summary")
async def goal_summary(goal_id: str, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    return logic.summary(goal)


@goals_router.get("/goals/{goal_id}/today")
async def get_today(goal_id: str, minutes: int | None = None, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    return logic.summary(goal, minutes_override=minutes)


@goals_router.get("/goals/{goal_id}/progress")
async def get_progress(goal_id: str, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    prog = logic.progress(goal)
    total_days, days_remaining = logic.compute_days(goal)
    pace = logic.compute_pace(goal)
    return {
        "progress": prog, "pace": pace,
        "total_days": total_days, "days_remaining": days_remaining,
        "assessments": goal.get("assessments", []),
        "study_minutes_per_day": goal["study_minutes_per_day"],
        "created_at": goal["created_at"],
        "burndown": logic.burndown_history(goal),
        "streak": logic.compute_streak(goal),
        "completed_today": len(logic.completed_today_list(goal)),
    }


@goals_router.get("/goals/{goal_id}/resources")
async def get_resources(goal_id: str, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    completed = set(goal["completed_activities"])
    # attach which topics each resource supports + whether related topic is active
    topic_map = {}
    for ph, ms, tp in logic.iter_topics(goal):
        for k in tp.get("resource_keys", []):
            topic_map.setdefault(k, []).append({"phase": ph["name"], "topic": tp["title"]})
    resources = []
    for r in goal["resources"]:
        resources.append({**r, "used_in": topic_map.get(r["id"], [])})
    return {"resources": resources}


@goals_router.post("/goals/{goal_id}/activities/{activity_id}/complete")
async def complete_activity(goal_id: str, activity_id: str,
                            req: CompleteActivityRequest, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    # validate activity exists
    valid = any(a["id"] == activity_id for _, _, tp in logic.iter_topics(goal) for a in tp["activities"])
    if not valid:
        raise HTTPException(status_code=404, detail="Activity not found")
    completed = set(goal["completed_activities"])
    if req.done:
        completed.add(activity_id)
        logic.record_completion(goal, activity_id)
    else:
        completed.discard(activity_id)
        logic.remove_completion(goal, activity_id)
    goal["completed_activities"] = list(completed)
    await _save(goal)
    return logic.summary(goal)


@goals_router.get("/goals/{goal_id}/topics/{topic_id}/resources")
async def topic_resources(goal_id: str, topic_id: str, refresh: bool = False,
                          user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    topic = None
    for _, _, tp in logic.iter_topics(goal):
        if tp["id"] == topic_id:
            topic = tp
            break
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    cache = goal.get("live_resources") or {}
    live = cache.get(topic_id)
    was_cached = (not refresh) and isinstance(live, dict) and any(live.get(c) for c in ai_service.RESOURCE_CATEGORIES)
    if not was_cached:
        ctx = f"{goal['mission_title']} — {goal['raw_goal']}"
        live = await ai_service.suggest_topic_resources(ctx, topic["title"], topic.get("description", ""), topic.get("area", ""))
        cache[topic_id] = live
        goal["live_resources"] = cache
        await _save(goal)

    # Merge curated resources attached to this topic, bucketed by type.
    curated = {c: [] for c in ai_service.RESOURCE_CATEGORIES}
    for rk in topic.get("resource_keys", []):
        r = next((x for x in goal.get("resources", []) if x["id"] == rk), None)
        if r and r.get("type") in curated:
            curated[r["type"]].append({**r, "curated": True})

    combined = {}
    for c in ai_service.RESOURCE_CATEGORIES:
        combined[c] = curated.get(c, []) + [{**it, "curated": False} for it in (live.get(c) or [])]

    return {
        "topic": {"id": topic["id"], "title": topic["title"], "area": topic.get("area")},
        "resources": combined, "cached": was_cached,
    }


@goals_router.get("/goals/{goal_id}/topics/{topic_id}/practice")
async def topic_practice(goal_id: str, topic_id: str, refresh: bool = False,
                         user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    topic = None
    for _, _, tp in logic.iter_topics(goal):
        if tp["id"] == topic_id:
            topic = tp
            break
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    cache = goal.get("practice_sets") or {}
    pset = cache.get(topic_id)
    ok = isinstance(pset, dict) and bool(pset.get("flashcards") or pset.get("mcqs"))
    was_cached = (not refresh) and ok
    if not was_cached:
        ctx = f"{goal['mission_title']} — {goal['raw_goal']}"
        pset = await ai_service.generate_practice(ctx, topic["title"], topic.get("description", ""), topic.get("area", ""))
        cache[topic_id] = pset
        goal["practice_sets"] = cache
        await _save(goal)

    return {
        "topic": {"id": topic["id"], "title": topic["title"], "area": topic.get("area")},
        "practice": pset, "cached": was_cached,
    }


@goals_router.post("/goals/{goal_id}/assessments")
async def submit_assessment(goal_id: str, req: AssessmentRequest, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    note, action = logic.apply_assessment(goal, req.topic_id, req.score, req.max_score)
    await _save(goal)
    ctx = logic.build_coach_context(goal)
    pct = round(note["ratio"] * 100)
    explain = await ai_service.adapt_explanation(
        ctx, "review" if action == "review" else ("accelerate" if action == "accelerate" else "missed"),
        extra=f"{pct}%")
    goal["coach_insight"] = explain
    await _save(goal)
    return {"assessment": note, "action": action, "coach_note": explain, "summary": logic.summary(goal)}


@goals_router.post("/goals/{goal_id}/adapt")
async def adapt(goal_id: str, req: AdaptRequest, user=Depends(get_current_user)):
    goal = await _get_goal_or_404(goal_id, user)
    ctx = logic.build_coach_context(goal)
    extra = str(req.minutes) + " minutes" if req.minutes else (req.note or "")
    explain = await ai_service.adapt_explanation(ctx, req.type, extra=extra)
    goal["adaptations"].append({
        "type": req.type, "minutes": req.minutes, "note": explain,
        "date": datetime.now(timezone.utc).isoformat(),
    })
    goal["coach_insight"] = explain
    await _save(goal)
    result = logic.summary(goal, minutes_override=req.minutes if req.type == "less_time" else None)
    return {"coach_note": explain, "summary": result}


@goals_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str, user=Depends(get_current_user)):
    await db.goals.delete_one({"goal_id": goal_id, "user_id": user["user_id"]})
    await db.coach_messages.delete_many({"goal_id": goal_id})
    if user.get("focused_goal_id") == goal_id:
        nxt = await db.goals.find_one(
            {"user_id": user["user_id"], "status": "active"}, {"_id": 0}, sort=[("created_at", -1)])
        await db.users.update_one(
            {"user_id": user["user_id"]}, {"$set": {"focused_goal_id": nxt["goal_id"] if nxt else None}})
    return {"ok": True}
