from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routers import (
    analytics,
    assessments,
    auth,
    chat,
    courses,
    dashboard,
    health,
    knowledge_graph,
    resources,
)
from app.services.db import get_session_factory, init_db
from app.services.seed import seed_initial_data

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    session_factory = get_session_factory()
    db = session_factory()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(courses.router)
app.include_router(chat.router)
app.include_router(assessments.router)
app.include_router(knowledge_graph.router)
app.include_router(analytics.router)
app.include_router(resources.router)
