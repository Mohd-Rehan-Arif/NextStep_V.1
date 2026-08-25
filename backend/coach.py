"""Contextual AI Coach: message history + streaming replies grounded in the user's plan."""

import uuid
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

import logic
import ai_service
from db import db
from auth import get_current_user
from models import CoachRequest

logger = logging.getLogger(__name__)
coach_router = APIRouter(prefix="/api", tags=["coach"])


async def _get_goal(goal_id, user):
    goal = await db.goals.find_one({"goal_id": goal_id, "user_id": user["user_id"]}, {"_id": 0})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    return goal


@coach_router.get("/goals/{goal_id}/coach/messages")
async def coach_messages(goal_id: str, user=Depends(get_current_user)):
    await _get_goal(goal_id, user)
    msgs = await db.coach_messages.find(
        {"goal_id": goal_id, "user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", 1).to_list(200)
    return {"messages": msgs}


@coach_router.post("/goals/{goal_id}/coach")
async def coach(goal_id: str, body: CoachRequest, user=Depends(get_current_user)):
    goal = await _get_goal(goal_id, user)
    context = logic.build_coach_context(goal)
    history = await db.coach_messages.find(
        {"goal_id": goal_id, "user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", 1).to_list(50)

    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": f"msg_{uuid.uuid4().hex[:10]}", "goal_id": goal_id, "user_id": user["user_id"],
        "role": "user", "content": body.message, "created_at": now,
    }

    async def gen():
        full = ""
        try:
            async for chunk in ai_service.coach_stream(context, history, body.message):
                full += chunk
                yield chunk
        finally:
            # Persist user + assistant together so a dropped stream never leaves orphan user messages.
            docs = [user_doc]
            docs.append({
                "id": f"msg_{uuid.uuid4().hex[:10]}", "goal_id": goal_id, "user_id": user["user_id"],
                "role": "assistant",
                "content": full.strip() or "(no response — please ask again)",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            await db.coach_messages.insert_many(docs)

    return StreamingResponse(gen(), media_type="text/plain",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
