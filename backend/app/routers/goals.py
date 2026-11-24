from fastapi import APIRouter, Response, status

from app import schemas
from app.deps import CurrentUser, SessionDep, TodayDep
from app.services import goals as svc

router = APIRouter(prefix="/api/goals", tags=["Metas"])


@router.get("", response_model=list[schemas.GoalOut])
def list_goals(session: SessionDep, user: CurrentUser, today: TodayDep) -> list[schemas.GoalOut]:
    return [svc.to_out(session, g, today) for g in svc.list_goals(session, user)]


@router.post("", response_model=schemas.GoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(data: schemas.GoalCreate, session: SessionDep, user: CurrentUser, today: TodayDep) -> schemas.GoalOut:
    return svc.to_out(session, svc.create_goal(session, user, data, today), today)


@router.patch("/{goal_id}", response_model=schemas.GoalOut)
def update_goal(
    goal_id: int, data: schemas.GoalUpdate, session: SessionDep, user: CurrentUser, today: TodayDep
) -> schemas.GoalOut:
    goal = svc.update_goal(session, svc.get_goal(session, user, goal_id), data)
    return svc.to_out(session, goal, today)


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(goal_id: int, session: SessionDep, user: CurrentUser) -> Response:
    session.delete(svc.get_goal(session, user, goal_id))
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
