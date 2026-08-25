"""AI layer: personalized mission copy, custom-goal roadmaps, and the contextual coach.
Uses the Emergent universal LLM key with OpenAI gpt-5.4 via emergentintegrations."""

import os
import re
import json
import logging
import urllib.parse

from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

logger = logging.getLogger(__name__)

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")
MODEL_PROVIDER = "openai"
MODEL_NAME = "gpt-5.4"


def _chat(session_id, system_message):
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model(MODEL_PROVIDER, MODEL_NAME)


def _extract_json(text):
    if not text:
        return None
    t = text.strip()
    start = t.find("{")
    end = t.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            return json.loads(t[start:end + 1])
        except Exception:
            return None
    return None


async def generate_mission_copy(goal_context):
    """Return {mission_title, mission_subtitle, coach_insight}. Falls back gracefully."""
    system = (
        "You are NextStep, an AI goal navigator that turns a learner's goal into a clear plan. "
        "You are calm, precise, and motivating without hype. Never guarantee any score or outcome. "
        "Respond with ONLY a JSON object, no prose."
    )
    prompt = (
        f"Learner context:\n{goal_context}\n\n"
        "Write concise, high-quality copy as JSON with exactly these keys:\n"
        '{"mission_title": "a punchy 3-7 word mission (e.g. \'SAT 1500+ in 4 months\')", '
        '"mission_subtitle": "one motivating sentence, max 14 words, no guarantees", '
        '"coach_insight": "2-3 sentences of specific, actionable advice for what to focus on first, '
        'grounded in the context. Reference their level/time. No guarantees."}'
    )
    try:
        chat = _chat("mission-copy", system)
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw)
        if data and data.get("mission_title"):
            return {
                "mission_title": str(data.get("mission_title"))[:90],
                "mission_subtitle": str(data.get("mission_subtitle", "Your personalized path."))[:140],
                "coach_insight": str(data.get("coach_insight", ""))[:600],
            }
    except Exception as e:
        logger.warning(f"mission copy generation failed: {e}")
    return None


async def generate_custom_roadmap(req):
    """Generate a full roadmap for a custom (non-templated) goal."""
    system = (
        "You are NextStep, an expert learning architect. You design realistic, well-sequenced "
        "learning roadmaps that prioritize high-quality FREE resources. "
        "Respond with ONLY a JSON object, no prose."
    )
    valid_keys = "cs50p, fcc_python, automate_book, python_docs, leetcode, realpython"
    prompt = (
        f"Goal: {req.raw_goal}\n"
        f"Current level/experience: {req.current_level or req.experience or 'unknown'}\n"
        f"Desired outcome: {req.desired_outcome or req.target_outcome or 'unspecified'}\n"
        f"Study time: {req.study_minutes_per_day} min/day, {req.days_per_week} days/week\n"
        f"Deadline: {req.deadline or 'flexible'}\n\n"
        "Design a roadmap of 4 phases that progress from foundation to mastery. "
        "Each phase has 1 milestone; each milestone has 2-3 topics. "
        "Return JSON exactly like:\n"
        '{"phases":[{"name":"Phase name","description":"1 sentence",'
        '"milestones":[{"title":"Milestone title","topics":['
        '{"title":"Topic","description":"1 sentence","minutes":60,"area":"core",'
        '"why":"why this matters, 1 sentence"}]}]}]}\n'
        f"Optionally add \"resource_keys\":[...] using ONLY these keys if relevant: {valid_keys}. "
        "Keep minutes between 30 and 150. No guarantees or hype."
    )
    try:
        chat = _chat("custom-roadmap", system)
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw)
        if data and data.get("phases"):
            return data
    except Exception as e:
        logger.warning(f"custom roadmap generation failed: {e}")
    return None


async def generate_smart_roadmap(req, skeleton=None):
    """Deep single reasoning pass: infer category -> outcome -> skills -> prerequisites ->
    milestones -> sequencing/time -> personalized roadmap. For supported goals a seeded
    template skeleton is provided to adapt; for others it is designed from scratch.
    Returns a rich dict (analysis + mission copy + coach insight + phases) or None."""
    system = (
        "You are NextStep, an expert learning strategist and curriculum architect. "
        "Given a learner's goal and profile, you REASON step by step: infer the goal category, "
        "the concrete desired outcome, the required knowledge/skills, the prerequisites, then "
        "organize everything into an ordered set of phases and milestones with realistic time "
        "estimates, and finally what to do first. You PERSONALIZE aggressively: put the learner's "
        "weak areas earlier and give them more time; scale total workload to their available hours "
        "and deadline; start at the right depth for their current level; aim the plan at their target. "
        "The result must feel tailor-made, never like a generic syllabus. "
        "Prioritize high-quality FREE learning. Never guarantee any score or outcome. "
        "Respond with ONLY a single JSON object, no prose."
    )
    profile = (
        f"Goal (learner's words): {req.raw_goal}\n"
        f"Detected type hint: {req.template_key} ({req.category})\n"
        f"Current level: {req.current_level or req.experience or 'unknown'}\n"
        f"Current score (if exam): {req.current_score or 'n/a'}\n"
        f"Target: {req.target_score or req.target_outcome or req.desired_outcome or 'unspecified'}\n"
        f"Deadline: {req.deadline or 'flexible'}\n"
        f"Available time: {req.study_minutes_per_day} min/day, {req.days_per_week} days/week\n"
        f"Weak areas to prioritize: {', '.join(req.weak_areas) if req.weak_areas else 'none specified'}\n"
        f"Previous preparation: {req.previous_prep or 'n/a'}\n"
        f"Preferred learning style: {req.learning_style or 'any'}\n"
    )
    if skeleton:
        guide = (
            "\nA proven, well-structured base curriculum for this goal is provided below. "
            "ADAPT it to this learner — keep the overall phase arc, but reorder and re-weight "
            "topics so weak areas come earlier, tune the minutes to fit their available hours and "
            "deadline, adjust the starting depth for their level, and rewrite each 'why' so it is "
            "specific to THIS learner. You may add or drop a topic when it clearly helps.\n"
            f"BASE CURRICULUM:\n{skeleton}\n"
        )
    else:
        guide = (
            "\nDesign the roadmap from scratch: 3-4 phases progressing foundation -> mastery, "
            "each with 1 milestone and 2-4 topics.\n"
        )
    prompt = (
        f"LEARNER PROFILE:\n{profile}{guide}\n"
        "Return JSON with EXACTLY this shape:\n"
        '{"analysis":{"category":"exam|skill|language|other","desired_outcome":"one clear sentence",'
        '"required_skills":["3-6 concrete skills"],"prerequisites":["1-4 prerequisites, may be \'none\'"],'
        '"strategy":"2 sentences on how the plan is prioritized for THIS learner, naming their weak areas, '
        'time budget and deadline"},'
        '"mission_title":"punchy 3-7 words","mission_subtitle":"one motivating sentence, no guarantees",'
        '"coach_insight":"2-3 sentences: exactly what to focus on first and why, grounded in the profile",'
        '"phases":[{"name":"Phase name","description":"1 sentence","milestones":[{"title":"Milestone",'
        '"topics":[{"title":"Topic","description":"1 sentence","minutes":60,"area":"short area label",'
        '"why":"personalized 1 sentence"}]}]}]}\n'
        "Keep each topic's minutes between 20 and 180. No hype, no guarantees."
    )
    try:
        chat = _chat("smart-roadmap", system)
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw)
        if data and data.get("phases"):
            return data
    except Exception as e:
        logger.warning(f"smart roadmap generation failed: {e}")
    return None


async def suggest_live_resources(goal_summary, topic_title, topic_desc, area=""):
    """Suggest a few fresh, real YouTube videos + articles for a topic (no live API).
    Returns a list of {type, title, source, url, why}. Links are constructed to always resolve."""
    system = (
        "You are NextStep's resource scout. You recommend genuinely useful, well-known, FREE "
        "learning content. Prefer reputable YouTube channels and respected sites. "
        "Respond with ONLY a JSON object, no prose."
    )
    prompt = (
        f"Learner mission: {goal_summary}\n"
        f"Topic: {topic_title} ({area})\nWhat it covers: {topic_desc}\n\n"
        "Suggest 3 YouTube videos and 2 articles that would genuinely help with THIS topic. "
        "For videos, give the likely video title and the real channel name. "
        "For articles, give the title and the site/source, plus a best-guess URL. "
        "Return JSON: {\"videos\":[{\"title\":\"...\",\"channel\":\"...\",\"why\":\"1 short reason\"}],"
        "\"articles\":[{\"title\":\"...\",\"source\":\"...\",\"url\":\"https://...\",\"why\":\"1 short reason\"}]}"
    )
    import urllib.parse
    out = []
    try:
        chat = _chat("live-resources", system)
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw) or {}
        for v in (data.get("videos") or [])[:3]:
            title = str(v.get("title", "")).strip()
            channel = str(v.get("channel", "")).strip()
            if not title:
                continue
            q = urllib.parse.quote_plus(f"{title} {channel}".strip())
            out.append({
                "type": "video", "title": title, "source": channel or "YouTube",
                "url": f"https://www.youtube.com/results?search_query={q}",
                "why": str(v.get("why", ""))[:160], "is_free": True,
            })
        for a in (data.get("articles") or [])[:2]:
            title = str(a.get("title", "")).strip()
            if not title:
                continue
            url = str(a.get("url", "")).strip()
            if not url.startswith("http"):
                url = f"https://www.google.com/search?q={urllib.parse.quote_plus(title)}"
            out.append({
                "type": "article", "title": title, "source": str(a.get("source", "Article")),
                "url": url, "why": str(a.get("why", ""))[:160], "is_free": True,
            })
    except Exception as e:
        logger.warning(f"live resources failed: {e}")
    return out


RESOURCE_CATEGORIES = ["course", "video", "book", "practice", "article", "tool"]


def _norm_url(item, kind):
    url = str(item.get("url", "")).strip()
    title = str(item.get("title", "")).strip()
    source = str(item.get("source", "") or item.get("channel", "")).strip()
    if kind == "video":
        vid = str(item.get("video_id", "")).strip()
        if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid):
            return f"https://www.youtube.com/watch?v={vid}"
        if "youtube.com/watch" in url or "youtu.be/" in url:
            return url
        q = urllib.parse.quote_plus(f"{title} {source}".strip())
        return f"https://www.youtube.com/results?search_query={q}"
    if url.startswith("http"):
        return url
    return f"https://www.google.com/search?q={urllib.parse.quote_plus(title)}"


async def suggest_topic_resources(goal_summary, topic_title, topic_desc, area=""):
    """Return categorized, mostly-free resources for a topic:
    {course:[...], video:[...], book:[...], practice:[...], article:[...], tool:[...]}.
    Each item: {type, title, source, url, why, is_free}."""
    system = (
        "You are NextStep's resource scout. You recommend genuinely useful, real, mostly-FREE learning "
        "content from reputable sources. Respond with ONLY a JSON object, no prose."
    )
    prompt = (
        f"Learner mission: {goal_summary}\n"
        f"Topic: {topic_title} ({area})\nWhat it covers: {topic_desc}\n\n"
        "Suggest concrete, real resources for THIS topic across six categories. Fill EVERY category with "
        "1-3 genuinely relevant items. For each item give: title, source (platform / author / YouTube channel), "
        "url, and why (one short, specific reason it was chosen). "
        "For a 'video', prefer a real YouTube lecture: include the channel in 'source' and, if you are confident, "
        "an 11-character YouTube 'video_id'; otherwise omit video_id. "
        "Return JSON exactly: {\"course\":[{\"title\":\"\",\"source\":\"\",\"url\":\"\",\"why\":\"\"}],"
        "\"video\":[{\"title\":\"\",\"source\":\"\",\"video_id\":\"\",\"url\":\"\",\"why\":\"\"}],"
        "\"book\":[{\"title\":\"\",\"source\":\"\",\"url\":\"\",\"why\":\"\"}],"
        "\"practice\":[{\"title\":\"\",\"source\":\"\",\"url\":\"\",\"why\":\"\"}],"
        "\"article\":[{\"title\":\"\",\"source\":\"\",\"url\":\"\",\"why\":\"\"}],"
        "\"tool\":[{\"title\":\"\",\"source\":\"\",\"url\":\"\",\"why\":\"\"}]}"
    )
    out = {c: [] for c in RESOURCE_CATEGORIES}
    try:
        chat = _chat("topic-resources", system)
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw) or {}
        for cat in RESOURCE_CATEGORIES:
            for it in (data.get(cat) or [])[:3]:
                title = str(it.get("title", "")).strip()
                if not title:
                    continue
                out[cat].append({
                    "type": cat, "title": title,
                    "source": str(it.get("source", "") or it.get("channel", "")).strip() or cat.title(),
                    "url": _norm_url(it, cat), "why": str(it.get("why", ""))[:200], "is_free": True,
                })
    except Exception as e:
        logger.warning(f"topic resources failed: {e}")
    return out


async def generate_practice(goal_summary, topic_title, topic_desc, area=""):
    """Return {flashcards:[{front,back}], mcqs:[{question,options[4],correct_index,key_concept,
    explanation,option_explanations[4]}]} for a topic."""
    system = (
        "You are NextStep's expert tutor. You write accurate, exam-quality study material. "
        "Respond with ONLY a JSON object, no prose."
    )
    prompt = (
        f"Learner mission: {goal_summary}\n"
        f"Topic: {topic_title} ({area})\nWhat it covers: {topic_desc}\n\n"
        "Create study material for THIS topic:\n"
        "1) 5 flashcards: {front: a term/prompt/question, back: a concise, correct answer}.\n"
        "2) 4 multiple-choice questions. Each MCQ has EXACTLY 4 options and:\n"
        "   - question\n   - options (array of 4)\n   - correct_index (0-3)\n"
        "   - key_concept: the core idea/skill the question tests (short phrase)\n"
        "   - explanation: why the correct option is correct\n"
        "   - option_explanations: array of 4 strings, ONE per option in order — for the correct option say why "
        "it is right; for each wrong option say specifically why it is wrong (the misconception).\n"
        "Return JSON: {\"flashcards\":[{\"front\":\"\",\"back\":\"\"}],"
        "\"mcqs\":[{\"question\":\"\",\"options\":[\"\",\"\",\"\",\"\"],\"correct_index\":0,"
        "\"key_concept\":\"\",\"explanation\":\"\",\"option_explanations\":[\"\",\"\",\"\",\"\"]}]}"
    )
    result = {"flashcards": [], "mcqs": []}
    try:
        chat = _chat("practice", system)
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw) or {}
        for fc in (data.get("flashcards") or [])[:6]:
            front = str(fc.get("front", "")).strip()
            back = str(fc.get("back", "")).strip()
            if front and back:
                result["flashcards"].append({"front": front, "back": back})
        for q in (data.get("mcqs") or [])[:6]:
            opts = [str(o).strip() for o in (q.get("options") or []) if str(o).strip()]
            if len(opts) < 2 or not str(q.get("question", "")).strip():
                continue
            opts = opts[:4]
            ci = q.get("correct_index", 0)
            try:
                ci = int(ci)
            except Exception:
                ci = 0
            ci = max(0, min(len(opts) - 1, ci))
            exps = [str(e) for e in (q.get("option_explanations") or [])]
            while len(exps) < len(opts):
                exps.append("")
            result["mcqs"].append({
                "question": str(q["question"]).strip(),
                "options": opts, "correct_index": ci,
                "key_concept": str(q.get("key_concept", ""))[:160],
                "explanation": str(q.get("explanation", ""))[:400],
                "option_explanations": exps[:len(opts)],
            })
    except Exception as e:
        logger.warning(f"practice generation failed: {e}")
    return result


COACH_SYSTEM = (
    "You are the NextStep AI Coach — a contextual goal navigator, NOT a generic chatbot. "
    "You have the learner's full goal, roadmap, progress, pace, and today's tasks below. "
    "Always ground answers in THIS learner's actual plan. Be specific: name their phases, topics, "
    "and numbers. Be concise (usually 2-5 short sentences or a tight list). Be encouraging but honest. "
    "Give concrete next actions. Never guarantee any score, rank, or outcome; talk in terms of "
    "likelihood, effort, and what's in their control.\n\n"
    "When asked to adjust for limited time, propose which specific tasks to do today and which to defer. "
    "When they're behind, explain why based on pace and suggest a realistic recovery focus. "
    "When they did poorly on an assessment, suggest what to review and why.\n\n"
    "=== LEARNER CONTEXT ===\n{context}\n=== END CONTEXT ===\n\n"
    "Recent conversation:\n{history}"
)


async def coach_stream(context, history_msgs, user_msg):
    hist = "\n".join(f"{m['role']}: {m['content']}" for m in history_msgs[-6:]) or "(none)"
    system = COACH_SYSTEM.format(context=context, history=hist)
    chat = _chat("coach", system)
    try:
        async for ev in chat.stream_message(UserMessage(text=user_msg)):
            if isinstance(ev, TextDelta):
                yield ev.content
            elif isinstance(ev, StreamDone):
                break
    except Exception as e:
        logger.warning(f"coach stream failed: {e}")
        yield "I hit a snag reaching the model. Try again in a moment — meanwhile, the safest move is to start the top task in Today's Mission."


async def adapt_explanation(context, adapt_type, extra=""):
    system = (
        "You are the NextStep AI Coach. Explain a plan adjustment in 2-3 supportive, specific sentences. "
        "Ground it in the learner's context. No guarantees.\n\n"
        f"=== CONTEXT ===\n{context}\n=== END ==="
    )
    prompts = {
        "less_time": f"The learner only has {extra} today. Tell them exactly which tasks to prioritize and which to defer.",
        "missed": "The learner missed recent tasks. Reassure them and give a concrete catch-up focus for today.",
        "behind": "The learner is behind pace. Explain calmly why and give one clear recovery focus.",
        "review": f"The learner scored low on an assessment ({extra}). Explain what to review and how, briefly.",
        "accelerate": "The learner is doing well and is ahead. Suggest how to use the momentum wisely.",
    }
    try:
        chat = _chat("adapt", system)
        raw = await chat.send_message(UserMessage(text=prompts.get(adapt_type, prompts["missed"])))
        if raw:
            return raw.strip()[:600]
    except Exception as e:
        logger.warning(f"adapt explanation failed: {e}")
    return "Adjusted your plan. Focus on the top tasks in Today's Mission and keep momentum — consistency matters more than any single day."
