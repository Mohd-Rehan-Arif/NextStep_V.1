"""AI layer: personalized mission copy, custom-goal roadmaps, and the contextual coach.
Uses the Emergent universal LLM key with OpenAI gpt-5.4 via emergentintegrations."""

import os
import re
import json
import logging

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
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    raw = m.group(1) if m else None
    if raw is None:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            raw = text[start:end + 1]
    if raw is None:
        return None
    try:
        return json.loads(raw)
    except Exception:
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
