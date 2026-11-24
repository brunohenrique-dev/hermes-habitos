from typing import Literal

from fastapi import APIRouter, Query

from app import schemas
from app.deps import CurrentUser, SessionDep, TodayDep
from app.services import goals as goals_svc
from app.services import habits as habits_svc
from app.services import stats as svc

router = APIRouter(prefix="/api", tags=["Estatísticas"])


@router.get("/today", response_model=schemas.TodayOut)
def today(session: SessionDep, user: CurrentUser, hoje: TodayDep) -> schemas.TodayOut:
    return svc.today(habits_svc.list_habits(session, user), hoje)


@router.get("/stats/overview", response_model=schemas.OverviewOut)
def overview(
    session: SessionDep, user: CurrentUser, hoje: TodayDep, period: Literal["week", "month"] = "week"
) -> schemas.OverviewOut:
    return svc.overview(habits_svc.list_habits(session, user), period, hoje)


@router.get("/stats/heatmap", response_model=list[schemas.HeatmapDay])
def heatmap(
    session: SessionDep, user: CurrentUser, hoje: TodayDep, days: int = Query(default=365, ge=7, le=730)
) -> list[schemas.HeatmapDay]:
    return svc.heatmap(habits_svc.list_habits(session, user), hoje, days)


@router.get("/achievements", response_model=list[schemas.AchievementOut])
def achievements(session: SessionDep, user: CurrentUser, hoje: TodayDep) -> list[schemas.AchievementOut]:
    habitos = habits_svc.list_habits(session, user)
    return svc.achievements(habitos, goals_svc.completed_count(session, user, hoje), hoje)
