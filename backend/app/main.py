"""Ponto de entrada da API do Hermes."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session

from app.config import get_settings
from app.database import engine, init_db
from app.routers import auth, goals, habits, stats
from app.seed import seed_demo


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_db()
    if get_settings().seed_demo:
        with Session(engine) as session:
            seed_demo(session)
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Hermes API",
        description="API do Hermes, rastreador de hábitos e metas. Faça login com demo@hermes.dev / hermes123.",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().cors_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    for router in (auth.router, habits.router, goals.router, stats.router):
        app.include_router(router)

    @app.get("/api/health", tags=["Sistema"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
