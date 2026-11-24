"""Casos de uso de hábitos: junta o banco de dados com as regras puras de `streaks`."""

from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlmodel import Session, col, select

from app import schemas
from app.models import CheckIn, Frequency, Habit, User
from app.services.streaks import Rule, completion, compute_streak, daterange, is_scheduled, rate, week_start

MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]


def rule_of(habit: Habit) -> Rule:
    return Rule(
        frequency=habit.frequency,
        start=habit.start_date,
        weekdays=habit.weekdays,
        times_per_week=habit.times_per_week,
    )


def done_days(habit: Habit) -> set[date]:
    return {c.day for c in habit.checkins}


def list_habits(session: Session, user: User, include_archived: bool = False) -> list[Habit]:
    query = select(Habit).where(Habit.user_id == user.id)
    if not include_archived:
        query = query.where(col(Habit.archived).is_(False))
    return list(session.exec(query.order_by(col(Habit.created_at), col(Habit.id))).all())


def get_habit(session: Session, user: User, habit_id: int) -> Habit:
    habit = session.get(Habit, habit_id)
    if habit is None or habit.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Hábito não encontrado.")
    return habit


def week_done(habit: Habit, done: set[date], today: date) -> int:
    inicio = week_start(today)
    return sum(1 for d in done if inicio <= d <= today)


def summary(habit: Habit, today: date) -> schemas.HabitOut:
    done = done_days(habit)
    rule = rule_of(habit)
    streak = compute_streak(rule, done, today)
    feitos, esperados = completion(rule, done, today - timedelta(days=29), today, today)
    assert habit.id is not None
    return schemas.HabitOut(
        id=habit.id,
        name=habit.name,
        description=habit.description,
        icon=habit.icon,
        color=habit.color,
        frequency=habit.frequency,
        times_per_week=habit.times_per_week,
        days_of_week=sorted(habit.weekdays),
        start_date=habit.start_date,
        archived=habit.archived,
        streak=schemas.StreakOut(current=streak.current, best=streak.best, unit=streak.unit),
        rate_30d=rate(feitos, esperados),
        total_checkins=len(done),
        done_today=today in done,
        scheduled_today=is_scheduled(rule, today),
        week_done=week_done(habit, done, today),
    )


def month_points(rule: Rule, done: set[date], today: date, n: int = 6) -> list[schemas.RatePoint]:
    pontos = []
    ano, mes = today.year, today.month
    inicios = []
    for _ in range(n):
        inicios.append(date(ano, mes, 1))
        ano, mes = (ano - 1, 12) if mes == 1 else (ano, mes - 1)
    for inicio in reversed(inicios):
        prox = date(inicio.year + (inicio.month == 12), inicio.month % 12 + 1, 1)
        feitos, esperados = completion(rule, done, inicio, prox - timedelta(days=1), today)
        pontos.append(
            schemas.RatePoint(
                label=f"{MESES[inicio.month - 1]}/{str(inicio.year)[2:]}",
                start=inicio,
                rate=rate(feitos, esperados),
                done=feitos,
                expected=esperados,
            )
        )
    return pontos


def detail(habit: Habit, today: date) -> schemas.HabitDetail:
    base = summary(habit, today)
    done = done_days(habit)
    rule = rule_of(habit)
    inicio = today - timedelta(days=364)
    heatmap = [
        schemas.HeatmapDay(day=d, done=int(d in done), scheduled=int(is_scheduled(rule, d)))
        for d in daterange(inicio, today)
    ]
    semanas = []
    w = week_start(today) - timedelta(weeks=11)
    while w <= today:
        feitos, esperados = completion(rule, done, w, w + timedelta(days=6), today)
        semanas.append(
            schemas.RatePoint(
                label=w.strftime("%d/%m"), start=w, rate=rate(feitos, esperados), done=feitos, expected=esperados
            )
        )
        w += timedelta(days=7)
    # Taxa por dia da semana nos últimos 90 dias (em qual dia você mais falha?)
    por_dia = [[0, 0] for _ in range(7)]
    for d in daterange(max(today - timedelta(days=89), habit.start_date), today):
        if rule.frequency == Frequency.WEEKLY or not is_scheduled(rule, d):
            if rule.frequency == Frequency.WEEKLY and d in done:
                por_dia[d.weekday()][0] += 1
            continue
        if d in done:
            por_dia[d.weekday()][0] += 1
            por_dia[d.weekday()][1] += 1
        elif d != today:
            por_dia[d.weekday()][1] += 1
    if rule.frequency == Frequency.WEEKLY:
        total = sum(p[0] for p in por_dia) or 1
        weekday_rates = [round(p[0] / total, 4) for p in por_dia]
    else:
        weekday_rates = [rate(p[0], p[1]) for p in por_dia]
    return schemas.HabitDetail(
        **base.model_dump(),
        heatmap=heatmap,
        weekly=semanas,
        monthly=month_points(rule, done, today),
        weekday_rates=weekday_rates,
    )


def create_habit(session: Session, user: User, data: schemas.HabitCreate, today: date) -> Habit:
    assert user.id is not None
    habit = Habit(
        user_id=user.id,
        name=data.name,
        description=data.description,
        icon=data.icon,
        color=data.color,
        frequency=data.frequency,
        times_per_week=data.times_per_week,
        days_of_week=",".join(str(d) for d in data.days_of_week),
        start_date=data.start_date or today,
    )
    session.add(habit)
    session.commit()
    session.refresh(habit)
    return habit


def update_habit(session: Session, habit: Habit, data: schemas.HabitUpdate) -> Habit:
    valores = data.model_dump(exclude_unset=True)
    if "days_of_week" in valores and valores["days_of_week"] is not None:
        valores["days_of_week"] = ",".join(str(d) for d in valores["days_of_week"])
    for campo, valor in valores.items():
        if valor is not None:
            setattr(habit, campo, valor)
    if habit.frequency == Frequency.SPECIFIC_DAYS and not habit.weekdays:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Escolha pelo menos um dia da semana.")
    session.add(habit)
    session.commit()
    session.refresh(habit)
    return habit


def set_checkin(session: Session, habit: Habit, day: date, today: date, done: bool) -> schemas.CheckInOut:
    if day > today:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Não dá para marcar um dia que ainda não chegou.")
    if day < today - timedelta(days=365):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Só é possível editar o último ano.")
    existente = session.exec(select(CheckIn).where(CheckIn.habit_id == habit.id, CheckIn.day == day)).first()
    if done and existente is None:
        assert habit.id is not None
        session.add(CheckIn(habit_id=habit.id, day=day))
        if day < habit.start_date:
            habit.start_date = day
            session.add(habit)
    elif not done and existente is not None:
        session.delete(existente)
    session.commit()
    session.refresh(habit)
    streak = compute_streak(rule_of(habit), done_days(habit), today)
    assert habit.id is not None
    return schemas.CheckInOut(
        habit_id=habit.id,
        day=day,
        done=done,
        streak=schemas.StreakOut(current=streak.current, best=streak.best, unit=streak.unit),
    )
