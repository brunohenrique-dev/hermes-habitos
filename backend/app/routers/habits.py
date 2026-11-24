from datetime import date

from fastapi import APIRouter, Response, status
from sqlmodel import col, select

from app import schemas
from app.deps import CurrentUser, SessionDep, TodayDep
from app.models import Goal
from app.services import habits as svc

router = APIRouter(prefix="/api/habits", tags=["Hábitos"])


@router.get("", response_model=list[schemas.HabitOut])
def list_habits(
    session: SessionDep, user: CurrentUser, today: TodayDep, include_archived: bool = False
) -> list[schemas.HabitOut]:
    return [svc.summary(h, today) for h in svc.list_habits(session, user, include_archived)]


@router.post("", response_model=schemas.HabitOut, status_code=status.HTTP_201_CREATED)
def create_habit(
    data: schemas.HabitCreate, session: SessionDep, user: CurrentUser, today: TodayDep
) -> schemas.HabitOut:
    return svc.summary(svc.create_habit(session, user, data, today), today)


@router.get("/{habit_id}", response_model=schemas.HabitDetail)
def get_habit(habit_id: int, session: SessionDep, user: CurrentUser, today: TodayDep) -> schemas.HabitDetail:
    return svc.detail(svc.get_habit(session, user, habit_id), today)


@router.patch("/{habit_id}", response_model=schemas.HabitOut)
def update_habit(
    habit_id: int, data: schemas.HabitUpdate, session: SessionDep, user: CurrentUser, today: TodayDep
) -> schemas.HabitOut:
    habit = svc.update_habit(session, svc.get_habit(session, user, habit_id), data)
    return svc.summary(habit, today)


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(habit_id: int, session: SessionDep, user: CurrentUser) -> Response:
    habit = svc.get_habit(session, user, habit_id)
    # Metas ligadas a este hábito continuam existindo, mas passam a ser manuais.
    for goal in session.exec(select(Goal).where(col(Goal.habit_id) == habit_id)).all():
        goal.habit_id = None
        session.add(goal)
    session.delete(habit)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{habit_id}/checkins", response_model=schemas.CheckInOut)
def check_in(
    habit_id: int, data: schemas.CheckInIn, session: SessionDep, user: CurrentUser, today: TodayDep
) -> schemas.CheckInOut:
    habit = svc.get_habit(session, user, habit_id)
    return svc.set_checkin(session, habit, data.day or today, today, done=True)


@router.delete("/{habit_id}/checkins/{day}", response_model=schemas.CheckInOut)
def undo_check_in(
    habit_id: int, day: date, session: SessionDep, user: CurrentUser, today: TodayDep
) -> schemas.CheckInOut:
    habit = svc.get_habit(session, user, habit_id)
    return svc.set_checkin(session, habit, day, today, done=False)
