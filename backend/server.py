import os
import logging

from fastapi import FastAPI, APIRouter
from starlette.middleware.cors import CORSMiddleware

from db import client
from auth import auth_router
from goals import goals_router
from coach import coach_router
from billing import billing_router

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="NextStep API")

health_router = APIRouter(prefix="/api")


@health_router.get("/")
async def root():
    return {"message": "NextStep API", "status": "ok"}


app.include_router(health_router)
app.include_router(auth_router)
app.include_router(goals_router)
app.include_router(coach_router)
app.include_router(billing_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origin_regex=".*",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
