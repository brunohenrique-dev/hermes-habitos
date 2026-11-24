"""Metas com prazo: progresso manual ou calculado a partir dos check-ins de um hábito."""

from datetime import date

from fastapi import HTTPException, status
from sqlmodel import Session, col, select

from app import schemas
from app.models import CheckIn, Goal, Habit, User


def progress_of(session: Session, goal: Goal) -> int:
    if goal.habit_id is None:
        return goal.progress
    consulta = select(CheckIn).where(
        CheckIn.habit_id == goal.habit_id,
        col(CheckIn.day) >= goal.start_date,
        col(CheckIn.day) <= goal.deadline,
    )
    return len(session.exec(consulta).all())


def to_out(session: Session, goal: Goal, hoje: date) -> schemas.GoalOut:
    progresso = progress_of(session, goal)
    percent = min(progresso / goal.target, 1.0)
    total_dias = max((goal.deadline - goal.start_date).days, 1)
    decorridos = min(max((hoje - goal.start_date).days, 0), total_dias)
    if progresso >= goal.target:
        situacao: schemas.GoalStatus = "concluida"
    elif hoje > goal.deadline:
        situacao = "atrasada"
    else:
        situacao = "em_andamento"
    habito = session.get(Habit, goal.habit_id) if goal.habit_id else None
    assert goal.id is not None
    return schemas.GoalOut(
        id=goal.id,
        title=goal.title,
        description=goal.description,
        habit_id=goal.habit_id,
        habit_name=habito.name if habito else None,
        target=goal.target,
        progress=progresso,
        unit=goal.unit,
        start_date=goal.start_date,
        deadline=goal.deadline,
        percent=round(percent, 4),
        expected_percent=round(decorridos / total_dias, 4),
        days_left=(goal.deadline - hoje).days,
        status=situacao,
    )


def list_goals(session: Session, user: User) -> list[Goal]:
    consulta = select(Goal).where(Goal.user_id == user.id).order_by(col(Goal.deadline), col(Goal.id))
    return list(session.exec(consulta).all())


def get_goal(session: Session, user: User, goal_id: int) -> Goal:
    goal = session.get(Goal, goal_id)
    if goal is None or goal.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Meta não encontrada.")
    return goal


def _check_habit(session: Session, user: User, habit_id: int | None) -> None:
    if habit_id is None:
        return
    habit = session.get(Habit, habit_id)
    if habit is None or habit.user_id != user.id:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "O hábito escolhido não existe.")


def create_goal(session: Session, user: User, data: schemas.GoalCreate, hoje: date) -> Goal:
    _check_habit(session, user, data.habit_id)
    inicio = data.start_date or hoje
    if data.deadline < inicio:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "O prazo precisa ser depois da data de início.")
    assert user.id is not None
    goal = Goal(
        user_id=user.id,
        habit_id=data.habit_id,
        title=data.title.strip(),
        description=data.description,
        target=data.target,
        progress=data.progress,
        unit=data.unit,
        start_date=inicio,
        deadline=data.deadline,
    )
    session.add(goal)
    session.commit()
    session.refresh(goal)
    return goal


def update_goal(session: Session, goal: Goal, data: schemas.GoalUpdate) -> Goal:
    for campo, valor in data.model_dump(exclude_unset=True).items():
        if valor is not None:
            setattr(goal, campo, valor)
    if goal.deadline < goal.start_date:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "O prazo precisa ser depois da data de início.")
    session.add(goal)
    session.commit()
    session.refresh(goal)
    return goal


def completed_count(session: Session, user: User, hoje: date) -> int:
    return sum(1 for g in list_goals(session, user) if to_out(session, g, hoje).status == "concluida")
