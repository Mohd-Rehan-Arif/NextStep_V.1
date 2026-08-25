"""Business logic: build goals from templates, expand daily activities,
compute progress, produce the 'today' plan, and apply rule-based adaptation."""

import uuid
from datetime import datetime, timezone, date, timedelta
from math import ceil

from templates import TEMPLATES, RESOURCES, GENERIC_SKILL_TEMPLATE


def _uid(prefix):
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def _round5(n):
    return max(10, int(round(n / 5.0)) * 5)


def detect_template(text):
    t = (text or "").lower()
    if any(k in t for k in ["neet", "medical", "mbbs"]):
        return "neet", "exam"
    if any(k in t for k in ["jee", "iit", "engineering entrance"]):
        return "jee", "exam"
    if "sat" in t:
        return "sat", "exam"
    if "python" in t:
        return "python", "skill"
    return "custom", "skill"


# ---------------------------------------------------------------------------
# Activity expansion
# ---------------------------------------------------------------------------
def _build_activities(topic, is_last_in_milestone):
    m = topic["minutes"]
    title = topic["title"]
    acts = []
    learn = _round5(m * 0.4)
    acts.append({"id": _uid("act"), "type": "learn",
                 "title": f"Learn the concept: {title}", "minutes": learn})

    video_key = next((k for k in topic.get("resource_keys", [])
                      if RESOURCES.get(k, {}).get("type") == "video"), None)
    watch = _round5(m * 0.3)
    if video_key:
        acts.append({"id": _uid("act"), "type": "watch",
                     "title": f"Watch: {RESOURCES[video_key]['title']}",
                     "minutes": watch, "resource_key": video_key})
    else:
        acts.append({"id": _uid("act"), "type": "read",
                     "title": f"Study notes & worked examples: {title}", "minutes": watch})

    practice = max(10, m - learn - watch)
    qn = max(8, int(round(practice / 2.0)))
    acts.append({"id": _uid("act"), "type": "practice",
                 "title": f"Practice {qn} questions on {title}", "minutes": practice})

    if is_last_in_milestone:
        acts.append({"id": _uid("act"), "type": "assess",
                     "title": f"Mini assessment: {title}", "minutes": 15})
    return acts


def _build_phases(tpl, weak_areas):
    weak = {w.lower() for w in (weak_areas or [])}
    phases = []
    for p_i, phase in enumerate(tpl["phases"]):
        milestones = []
        for ms in phase["milestones"]:
            topics_src = list(ms["topics"])
            # Prioritize weak areas earlier within the milestone.
            if weak:
                topics_src.sort(key=lambda t: 0 if t.get("area", "").lower() in weak
                                or any(w in t["title"].lower() for w in weak) else 1)
            topics = []
            for t_i, t in enumerate(topics_src):
                is_last = t_i == len(topics_src) - 1
                topics.append({
                    "id": _uid("topic"),
                    "title": t["title"],
                    "description": t["description"],
                    "estimated_minutes": t["minutes"],
                    "area": t.get("area", "general"),
                    "why": t["why"],
                    "prerequisites": t.get("prereq", []),
                    "resource_keys": t.get("resource_keys", []),
                    "activities": _build_activities(t, is_last),
                })
            milestones.append({
                "id": _uid("ms"), "title": ms["title"], "topics": topics,
            })
        phases.append({
            "id": _uid("phase"), "name": phase["name"],
            "description": phase["description"], "order": p_i, "milestones": milestones,
        })
    return phases


def _collect_resources(phases):
    keys = []
    for ph in phases:
        for ms in ph["milestones"]:
            for tp in ms["topics"]:
                for k in tp.get("resource_keys", []):
                    if k not in keys:
                        keys.append(k)
    out = []
    for k in keys:
        if k in RESOURCES:
            out.append({"id": k, **RESOURCES[k]})
    return out


def iter_topics(goal):
    for ph in goal["phases"]:
        for ms in ph["milestones"]:
            for tp in ms["topics"]:
                yield ph, ms, tp


def _all_activity_ids(goal):
    ids = []
    for _, _, tp in iter_topics(goal):
        ids += [a["id"] for a in tp["activities"]]
    return ids


def _topic_done(topic, completed):
    return all(a["id"] in completed for a in topic["activities"])


# ---------------------------------------------------------------------------
# Goal construction
# ---------------------------------------------------------------------------
def build_from_template(user_id, req):
    tpl = TEMPLATES[req.template_key]
    phases = _build_phases(tpl, req.weak_areas)
    return _assemble_goal(user_id, req, tpl["category"], phases)


def build_from_ai(user_id, req, ai_roadmap):
    """ai_roadmap: {phases:[{name,description,milestones:[{title,topics:[{title,description,minutes,why,resource_keys?}]}]}]}"""
    phases = []
    try:
        for p_i, phase in enumerate(ai_roadmap["phases"]):
            milestones = []
            for ms in phase.get("milestones", []):
                topics_src = ms.get("topics", [])
                topics = []
                for t_i, t in enumerate(topics_src):
                    keys = [k for k in t.get("resource_keys", []) if k in RESOURCES]
                    if not keys:
                        keys = ["fcc_python", "realpython"]
                    topic = {
                        "title": t["title"],
                        "description": t.get("description", ""),
                        "minutes": int(t.get("minutes", 60)),
                        "area": t.get("area", "core"),
                        "why": t.get("why", "A key step toward your goal."),
                        "prereq": [],
                        "resource_keys": keys,
                    }
                    is_last = t_i == len(topics_src) - 1
                    topics.append({
                        "id": _uid("topic"), "title": topic["title"],
                        "description": topic["description"],
                        "estimated_minutes": topic["minutes"], "area": topic["area"],
                        "why": topic["why"], "prerequisites": [],
                        "resource_keys": keys,
                        "activities": _build_activities(topic, is_last),
                    })
                milestones.append({"id": _uid("ms"), "title": ms.get("title", "Milestone"), "topics": topics})
            phases.append({"id": _uid("phase"), "name": phase.get("name", f"Phase {p_i+1}"),
                           "description": phase.get("description", ""), "order": p_i,
                           "milestones": milestones})
        if not phases:
            raise ValueError("empty")
    except Exception:
        phases = _build_phases(GENERIC_SKILL_TEMPLATE, req.weak_areas)
    return _assemble_goal(user_id, req, "skill", phases)


def build_generic(user_id, req):
    phases = _build_phases(GENERIC_SKILL_TEMPLATE, req.weak_areas)
    return _assemble_goal(user_id, req, "skill", phases)


def build_skeleton(template_key):
    """Compact base-curriculum text handed to the AI to personalize (supported goals only)."""
    tpl = TEMPLATES.get(template_key)
    if not tpl:
        return None
    lines = []
    for ph in tpl["phases"]:
        lines.append(f"Phase: {ph['name']} — {ph['description']}")
        for ms in ph["milestones"]:
            lines.append(f"  Milestone: {ms['title']}")
            for t in ms["topics"]:
                lines.append(f"    Topic: {t['title']} [{t.get('area','general')}, ~{t['minutes']}m] — {t['description']}")
    return "\n".join(lines)


def area_resource_map(template_key):
    """area -> ordered resource_keys, plus a '_all' fallback, from a seeded template."""
    tpl = TEMPLATES.get(template_key)
    amap, all_keys = {}, []
    if not tpl:
        return amap, all_keys
    for ph in tpl["phases"]:
        for ms in ph["milestones"]:
            for t in ms["topics"]:
                area = t.get("area", "general").lower()
                for k in t.get("resource_keys", []):
                    amap.setdefault(area, [])
                    if k not in amap[area]:
                        amap[area].append(k)
                    if k not in all_keys:
                        all_keys.append(k)
    return amap, all_keys


def build_from_smart(user_id, req, ai_json, template_key):
    """Assemble a goal from the AI deep-reasoning roadmap, attaching curated resources by area
    (for supported goals) and generating daily activities. Raises on malformed input."""
    amap, all_keys = area_resource_map(template_key)
    phases = []
    for p_i, phase in enumerate(ai_json["phases"]):
        milestones = []
        for ms in phase.get("milestones", []):
            topics_src = ms.get("topics", [])
            topics = []
            for t_i, t in enumerate(topics_src):
                area = str(t.get("area", "core")).lower()
                keys = list(amap.get(area, []))
                if not keys and all_keys:
                    keys = all_keys[:2]
                keys = [k for k in keys if k in RESOURCES]
                topic = {
                    "title": t["title"],
                    "description": t.get("description", ""),
                    "minutes": max(20, min(180, int(t.get("minutes", 60)))),
                    "area": area,
                    "why": t.get("why", "A key step toward your goal."),
                    "prereq": [],
                    "resource_keys": keys,
                }
                is_last = t_i == len(topics_src) - 1
                topics.append({
                    "id": _uid("topic"), "title": topic["title"], "description": topic["description"],
                    "estimated_minutes": topic["minutes"], "area": area, "why": topic["why"],
                    "prerequisites": [], "resource_keys": keys,
                    "activities": _build_activities(topic, is_last),
                })
            if topics:
                milestones.append({"id": _uid("ms"), "title": ms.get("title", "Milestone"), "topics": topics})
        if milestones:
            phases.append({"id": _uid("phase"), "name": phase.get("name", f"Phase {p_i+1}"),
                           "description": phase.get("description", ""), "order": p_i, "milestones": milestones})
    if not phases:
        raise ValueError("empty roadmap")
    category = TEMPLATES.get(template_key, {}).get("category", req.category or "skill")
    goal = _assemble_goal(user_id, req, category, phases)
    analysis = ai_json.get("analysis") or {}
    if analysis:
        goal["analysis"] = analysis
    if ai_json.get("mission_title"):
        goal["mission_title"] = str(ai_json["mission_title"])[:90]
    if ai_json.get("mission_subtitle"):
        goal["mission_subtitle"] = str(ai_json["mission_subtitle"])[:140]
    if ai_json.get("coach_insight"):
        goal["coach_insight"] = str(ai_json["coach_insight"])[:600]
    return goal


def _assemble_goal(user_id, req, category, phases):
    now = datetime.now(timezone.utc)
    resources = _collect_resources(phases)
    goal = {
        "goal_id": _uid("goal"),
        "user_id": user_id,
        "raw_goal": req.raw_goal,
        "template_key": req.template_key,
        "category": category,
        "target_outcome": req.target_outcome,
        "deadline": req.deadline,
        "current_level": req.current_level,
        "study_minutes_per_day": req.study_minutes_per_day,
        "days_per_week": req.days_per_week,
        "current_score": req.current_score,
        "target_score": req.target_score,
        "weak_areas": req.weak_areas,
        "previous_prep": req.previous_prep,
        "experience": req.experience,
        "desired_outcome": req.desired_outcome,
        "learning_style": req.learning_style,
        "phases": phases,
        "resources": resources,
        "completed_activities": [],
        "completions": [],
        "live_resources": {},
        "analysis": None,
        "assessments": [],
        "adaptations": [],
        "mission_title": req.raw_goal[:80],
        "mission_subtitle": "Your personalized path.",
        "coach_insight": "Start with the first task in Today's Mission — small, consistent steps compound fast.",
        "status": "active",
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
    }
    return goal


# ---------------------------------------------------------------------------
# Time / progress helpers
# ---------------------------------------------------------------------------
def _total_minutes(goal):
    return sum(a["minutes"] for _, _, tp in iter_topics(goal) for a in tp["activities"])


def compute_days(goal):
    created = datetime.fromisoformat(goal["created_at"]).date()
    today = date.today()
    total_min = _total_minutes(goal)
    per_day = max(15, goal["study_minutes_per_day"])
    dpw = max(1, min(7, goal["days_per_week"]))
    est_days = max(1, ceil(total_min / (per_day * (dpw / 7.0)))) if per_day and total_min else 30
    if goal.get("deadline"):
        try:
            dl = datetime.fromisoformat(goal["deadline"]).date()
            total_days = max(1, (dl - created).days)
            days_remaining = (dl - today).days
            return total_days, days_remaining
        except Exception:
            pass
    return est_days, max(0, est_days - (today - created).days)


def progress(goal):
    completed = set(goal["completed_activities"])
    all_ids = _all_activity_ids(goal)
    total = len(all_ids)
    done = len([i for i in all_ids if i in completed])
    percent = int(round(done / total * 100)) if total else 0

    current_phase = current_milestone = current_topic = None
    for ph, ms, tp in iter_topics(goal):
        if not _topic_done(tp, completed):
            current_phase, current_milestone, current_topic = ph["name"], ms["title"], tp["title"]
            break

    # per-phase completion
    phase_stats = []
    for ph in goal["phases"]:
        p_ids, p_done = 0, 0
        for ms in ph["milestones"]:
            for tp in ms["topics"]:
                for a in tp["activities"]:
                    p_ids += 1
                    if a["id"] in completed:
                        p_done += 1
        phase_stats.append({
            "name": ph["name"],
            "percent": int(round(p_done / p_ids * 100)) if p_ids else 0,
            "done": p_done, "total": p_ids,
        })

    return {
        "percent": percent, "done_activities": done, "total_activities": total,
        "current_phase": current_phase, "current_milestone": current_milestone,
        "current_topic": current_topic, "phase_stats": phase_stats,
        "completed_topics": sum(1 for _, _, tp in iter_topics(goal) if _topic_done(tp, completed)),
        "total_topics": sum(1 for _ in iter_topics(goal)),
    }


def today_plan(goal, minutes_override=None):
    budget = minutes_override or goal["study_minutes_per_day"]
    completed = set(goal["completed_activities"])
    plan = []
    total = 0
    for ph, ms, tp in iter_topics(goal):
        if _topic_done(tp, completed):
            continue
        res = None
        if tp.get("resource_keys"):
            rk = tp["resource_keys"][0]
            res = {"id": rk, **RESOURCES[rk]} if rk in RESOURCES else None
        for a in tp["activities"]:
            if a["id"] in completed:
                continue
            item = {
                "id": a["id"], "type": a["type"], "title": a["title"],
                "minutes": a["minutes"], "topic_id": tp["id"], "topic_title": tp["title"],
                "topic_why": tp["why"], "phase": ph["name"], "milestone": ms["title"],
                "area": tp["area"], "resource": None,
            }
            if a.get("resource_key") and a["resource_key"] in RESOURCES:
                item["resource"] = {"id": a["resource_key"], **RESOURCES[a["resource_key"]]}
            elif a["type"] in ("learn", "practice") and res:
                item["resource"] = res
            plan.append(item)
            total += a["minutes"]
        if total >= budget and plan:
            break
    return {"budget_minutes": budget, "total_minutes": total, "tasks": plan}


def find_activity(goal, activity_id):
    for ph, ms, tp in iter_topics(goal):
        for a in tp["activities"]:
            if a["id"] == activity_id:
                return ph, ms, tp, a
    return None, None, None, None


def record_completion(goal, activity_id):
    goal.setdefault("completions", [])
    if any(c["activity_id"] == activity_id for c in goal["completions"]):
        return
    _, _, tp, a = find_activity(goal, activity_id)
    if not a:
        return
    now = datetime.now(timezone.utc)
    goal["completions"].append({
        "activity_id": activity_id, "date": now.date().isoformat(), "ts": now.isoformat(),
        "minutes": a["minutes"], "type": a["type"], "title": a["title"],
        "topic_title": tp["title"] if tp else "",
    })


def remove_completion(goal, activity_id):
    goal["completions"] = [c for c in goal.get("completions", []) if c["activity_id"] != activity_id]


def compute_streak(goal):
    dates = {c["date"] for c in goal.get("completions", [])}
    if not dates:
        return 0
    today = date.today()
    # Streak counts back from today; a completion yesterday (but not today) still keeps it alive.
    if today.isoformat() not in dates and (today - timedelta(days=1)).isoformat() not in dates:
        return 0
    streak = 0
    cursor = today if today.isoformat() in dates else today - timedelta(days=1)
    while cursor.isoformat() in dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def completed_today_list(goal):
    today = date.today().isoformat()
    return [c for c in goal.get("completions", []) if c["date"] == today]


def burndown_history(goal):
    total = len(_all_activity_ids(goal))
    comps = sorted(goal.get("completions", []), key=lambda c: c["date"])
    by_day = {}
    for c in comps:
        by_day[c["date"]] = by_day.get(c["date"], 0) + 1
    created = datetime.fromisoformat(goal["created_at"]).date().isoformat()
    series = [{"date": created, "completed": 0, "remaining": total, "cumulative": 0}]
    cum = 0
    for d in sorted(by_day.keys()):
        cum += by_day[d]
        series.append({"date": d, "completed": by_day[d], "remaining": max(0, total - cum), "cumulative": cum})
    today = date.today().isoformat()
    if series[-1]["date"] != today:
        series.append({"date": today, "completed": by_day.get(today, 0), "remaining": max(0, total - cum), "cumulative": cum})
    return series


def summary(goal, minutes_override=None):
    total_days, days_remaining = compute_days(goal)
    prog = progress(goal)
    plan = today_plan(goal, minutes_override)
    return {
        "goal": {
            "id": goal["goal_id"],
            "raw_goal": goal["raw_goal"],
            "mission_title": goal["mission_title"],
            "mission_subtitle": goal["mission_subtitle"],
            "category": goal["category"],
            "template_key": goal["template_key"],
            "target_outcome": goal.get("target_outcome"),
            "current_level": goal.get("current_level"),
            "current_score": goal.get("current_score"),
            "target_score": goal.get("target_score"),
            "deadline": goal.get("deadline"),
            "study_minutes_per_day": goal["study_minutes_per_day"],
            "days_per_week": goal["days_per_week"],
            "total_days": total_days,
            "days_remaining": days_remaining,
        },
        "progress": prog,
        "today": plan,
        "today_date": date.today().isoformat(),
        "streak": compute_streak(goal),
        "completed_today": completed_today_list(goal),
        "analysis": goal.get("analysis"),
        "coach_insight": goal.get("coach_insight"),
    }


# ---------------------------------------------------------------------------
# Rule-based adaptation
# ---------------------------------------------------------------------------
def apply_assessment(goal, topic_id, score, max_score):
    ratio = (score / max_score) if max_score else 0
    note = {"id": _uid("assess"), "topic_id": topic_id, "score": score,
            "max_score": max_score, "ratio": round(ratio, 2),
            "date": datetime.now(timezone.utc).isoformat()}
    goal["assessments"].append(note)

    action = "steady"
    if ratio < 0.6:
        # Re-open the topic's practice/assess activities for review.
        completed = set(goal["completed_activities"])
        for _, _, tp in iter_topics(goal):
            if tp["id"] == topic_id:
                for a in tp["activities"]:
                    if a["type"] in ("practice", "assess") and a["id"] in completed:
                        completed.discard(a["id"])
                break
        goal["completed_activities"] = list(completed)
        action = "review"
    elif ratio >= 0.85:
        action = "accelerate"
    return note, action


def compute_pace(goal):
    """Are we on track vs. an even burn-down of activities over remaining days?"""
    total_days, days_remaining = compute_days(goal)
    prog = progress(goal)
    elapsed = max(0, total_days - max(0, days_remaining))
    expected_pct = int(round(elapsed / total_days * 100)) if total_days else 0
    status = "on_track"
    if prog["percent"] < expected_pct - 12:
        status = "behind"
    elif prog["percent"] > expected_pct + 10:
        status = "ahead"
    return {"expected_percent": expected_pct, "actual_percent": prog["percent"], "status": status}


# ---------------------------------------------------------------------------
# Coach context
# ---------------------------------------------------------------------------
def build_coach_context(goal):
    total_days, days_remaining = compute_days(goal)
    prog = progress(goal)
    pace = compute_pace(goal)
    plan = today_plan(goal)
    lines = []
    lines.append(f"GOAL: {goal['raw_goal']}")
    lines.append(f"Mission: {goal['mission_title']}")
    lines.append(f"Category: {goal['category']} | Target: {goal.get('target_outcome') or goal.get('target_score') or 'n/a'}")
    if goal.get("current_score"):
        lines.append(f"Current score/level: {goal.get('current_score')}")
    elif goal.get("current_level"):
        lines.append(f"Current level: {goal.get('current_level')}")
    lines.append(f"Study time: {goal['study_minutes_per_day']} min/day, {goal['days_per_week']} days/week")
    lines.append(f"Days remaining: {days_remaining} of {total_days}")
    lines.append(f"Progress: {prog['percent']}% ({prog['done_activities']}/{prog['total_activities']} tasks, {prog['completed_topics']}/{prog['total_topics']} topics)")
    lines.append(f"Pace: {pace['status']} (expected ~{pace['expected_percent']}%, actual {pace['actual_percent']}%)")
    lines.append(f"Current streak: {compute_streak(goal)} day(s); tasks done today: {len(completed_today_list(goal))}")
    if goal.get("analysis") and goal["analysis"].get("strategy"):
        lines.append(f"Plan strategy: {goal['analysis']['strategy']}")
    if prog["current_topic"]:
        lines.append(f"Current focus: {prog['current_phase']} > {prog['current_milestone']} > {prog['current_topic']}")
    lines.append("Roadmap phases: " + " | ".join(
        f"{ps['name']} ({ps['percent']}%)" for ps in prog["phase_stats"]))
    if plan["tasks"]:
        lines.append("Today's suggested tasks: " + "; ".join(
            f"{t['title']} ({t['minutes']}m)" for t in plan["tasks"][:5]))
    if goal["assessments"]:
        recent = goal["assessments"][-3:]
        lines.append("Recent assessments: " + "; ".join(
            f"{round(a['ratio']*100)}%" for a in recent))
    return "\n".join(lines)
