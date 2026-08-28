"""Emergent-managed Google OAuth: session exchange, cookie session, current-user dependency."""

import uuid
import logging
from datetime import datetime, timezone, timedelta

import requests
from fastapi import APIRouter, Request, Response, HTTPException, Depends

from db import db
from models import SessionRequest

logger = logging.getLogger(__name__)
auth_router = APIRouter(prefix="/api/auth", tags=["auth"])

EMERGENT_SESSION_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"
COOKIE_NAME = "session_token"
SESSION_DAYS = 7
ADMIN_EMAIL = "rehanarif78602@gmail.com"
PRO_PRICE = 2.99
REGULAR_PRICE = 4.99
OFFER_HOURS = 24


def is_entitled(user):
    return bool(user.get("is_admin") or user.get("is_pro"))


def offer_info(user):
    try:
        start = datetime.fromisoformat(user.get("offer_started_at"))
    except Exception:
        start = datetime(2000, 1, 1, tzinfo=timezone.utc)
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    expires = start + timedelta(hours=OFFER_HOURS)
    active = datetime.now(timezone.utc) < expires
    return {"active": active, "expires_at": expires.isoformat(),
            "price": PRO_PRICE if active else REGULAR_PRICE, "regular_price": REGULAR_PRICE}


def public_user(user):
    fields = ("user_id", "email", "name", "picture", "created_at", "pro_since")
    out = {k: user.get(k) for k in fields}
    out.update({"is_admin": bool(user.get("is_admin")), "is_pro": bool(user.get("is_pro")),
                "entitled": is_entitled(user), "offer": offer_info(user)})
    return out


def _set_session_cookie(response: Response, token: str):
    response.set_cookie(
        key=COOKIE_NAME, value=token, max_age=SESSION_DAYS * 24 * 60 * 60,
        httponly=True, secure=True, samesite="none", path="/",
    )


@auth_router.post("/session")
async def create_session(body: SessionRequest, response: Response):
    try:
        r = requests.get(EMERGENT_SESSION_URL, headers={"X-Session-ID": body.session_id}, timeout=15)
    except Exception as e:
        logger.error(f"emergent auth call failed: {e}")
        raise HTTPException(status_code=502, detail="Auth service unreachable")
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session")
    data = r.json()
    email = data["email"]

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        upd = {"name": data.get("name"), "picture": data.get("picture")}
        if email == ADMIN_EMAIL and not existing.get("is_admin"):
            upd["is_admin"] = True
        await db.users.update_one({"user_id": user_id}, {"$set": upd})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id, "email": email, "name": data.get("name"),
            "picture": data.get("picture"), "created_at": datetime.now(timezone.utc).isoformat(),
            "is_admin": email == ADMIN_EMAIL, "is_pro": False,
            "offer_started_at": datetime.now(timezone.utc).isoformat(),
        })

    token = data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    await db.user_sessions.insert_one({
        "user_id": user_id, "session_token": token,
        "expires_at": expires_at.isoformat(), "created_at": datetime.now(timezone.utc).isoformat(),
    })
    _set_session_cookie(response, token)
    return {"user_id": user_id, "email": email, "name": data.get("name"), "picture": data.get("picture")}


async def get_current_user(request: Request):
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")

    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")

    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    updates = {}
    if user["email"] == ADMIN_EMAIL and not user.get("is_admin"):
        updates["is_admin"] = True
    if not user.get("offer_started_at"):
        updates["offer_started_at"] = datetime.now(timezone.utc).isoformat()
    if updates:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": updates})
        user.update(updates)
    return user


@auth_router.get("/me")
async def me(user=Depends(get_current_user)):
    return public_user(user)


@auth_router.post("/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE_NAME)
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"ok": True}
