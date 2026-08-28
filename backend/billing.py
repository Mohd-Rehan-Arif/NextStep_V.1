"""Stripe billing (Flow B / emergentintegrations): Pro subscription checkout, status, webhook, gating."""

import os
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

from db import db
from auth import get_current_user, is_entitled, offer_info

logger = logging.getLogger(__name__)
billing_router = APIRouter(prefix="/api", tags=["billing"])
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")


class CheckoutReq(BaseModel):
    origin_url: str


def _sc(request: Request):
    return StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{str(request.base_url)}api/webhook/stripe")


def _now():
    return datetime.now(timezone.utc).isoformat()


@billing_router.get("/billing/status")
async def billing_status(user=Depends(get_current_user)):
    return {"entitled": is_entitled(user), "is_pro": bool(user.get("is_pro")),
            "is_admin": bool(user.get("is_admin")), "offer": offer_info(user)}


@billing_router.post("/payments/checkout")
async def create_checkout(body: CheckoutReq, request: Request, user=Depends(get_current_user)):
    # Only allow same-host origins for the redirect URLs (prevents open-redirect via session).
    from urllib.parse import urlparse
    base = urlparse(str(request.base_url))
    supplied = urlparse(body.origin_url or "")
    origin = body.origin_url.rstrip("/") if supplied.netloc == base.netloc else f"{base.scheme}://{base.netloc}"
    amount = float(offer_info(user)["price"])
    sc = _sc(request)
    req = CheckoutSessionRequest(
        amount=amount, currency="usd",
        success_url=f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{origin}/payment/cancel",
        metadata={"user_id": user["user_id"], "plan": "pro_monthly"},
    )
    session = await sc.create_checkout_session(req)
    await db.payment_transactions.insert_one({
        "session_id": session.session_id, "user_id": user["user_id"], "amount": amount,
        "currency": "usd", "plan": "pro_monthly", "status": "initiated",
        "payment_status": "pending", "created_at": _now(), "updated_at": _now(),
    })
    return {"checkout_url": session.url, "session_id": session.session_id}


async def _apply_paid(session_id, user_id=None):
    tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not tx or tx.get("payment_status") == "paid":
        return
    await db.payment_transactions.update_one(
        {"session_id": session_id, "payment_status": {"$ne": "paid"}},
        {"$set": {"status": "completed", "payment_status": "paid", "updated_at": _now()}})
    uid = user_id or tx.get("user_id")
    if uid:
        await db.users.update_one({"user_id": uid}, {"$set": {"is_pro": True, "pro_since": _now()}})


@billing_router.get("/payments/status/{session_id}")
async def payment_status(session_id: str, request: Request):
    tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if tx.get("payment_status") != "paid":
        try:
            st = await _sc(request).get_checkout_status(session_id)
            if st.payment_status == "paid" or st.status == "complete":
                await _apply_paid(session_id, tx.get("user_id"))
                tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        except Exception as e:
            logger.warning(f"status check failed: {e}")
    return {"session_id": session_id, "status": tx["status"], "payment_status": tx["payment_status"]}


@billing_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature")
    try:
        resp = await _sc(request).handle_webhook(body, sig)
    except Exception as e:
        logger.warning(f"webhook error: {e}")
        raise HTTPException(status_code=400, detail="Invalid webhook")
    if getattr(resp, "payment_status", None) == "paid":
        await _apply_paid(resp.session_id, (resp.metadata or {}).get("user_id"))
    return {"status": "ok"}
