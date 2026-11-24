"""Regras de agenda, sequências (streaks) e taxa de conclusão.

Tudo aqui é função pura: recebe datas e devolve números. Não sabe nada de banco
de dados nem de HTTP, por isso é fácil de testar e de entender.
"""

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import date, timedelta

from app.models import Frequency


@dataclass(frozen=True)
class Rule:
    """Como um hábito deve ser cumprido."""

    frequency: Frequency
    start: date
    weekdays: frozenset[int] = field(default_factory=frozenset)
    times_per_week: int = 1


@dataclass(frozen=True)
class Streak:
    current: int
    best: int
    unit: str  # "dias" ou "semanas"


def week_start(d: date) -> date:
    """Segunda-feira da semana de `d`."""
    return d - timedelta(days=d.weekday())


def daterange(start: date, end: date) -> Iterable[date]:
    d = start
    while d <= end:
        yield d
        d += timedelta(days=1)


def is_scheduled(rule: Rule, d: date) -> bool:
    """O hábito estava previsto para o dia `d`? (Hábitos semanais aceitam qualquer dia.)"""
    if d < rule.start:
        return False
    if rule.frequency == Frequency.SPECIFIC_DAYS:
        return d.weekday() in rule.weekdays
    return True


def _first_day(rule: Rule, done: set[date]) -> date:
    return min([rule.start, *done]) if done else rule.start


def compute_streak(rule: Rule, done: set[date], today: date) -> Streak:
    if rule.frequency == Frequency.WEEKLY:
        return _weekly_streak(rule, done, today)
    return _daily_streak(rule, done, today)


def _daily_streak(rule: Rule, done: set[date], today: date) -> Streak:
    start = _first_day(rule, done)
    best = run = 0
    for d in daterange(start, today):
        if rule.frequency == Frequency.SPECIFIC_DAYS and d.weekday() not in rule.weekdays:
            continue  # dia de folga: não conta nem quebra a sequência
        if d in done:
            run += 1
            best = max(best, run)
        elif d != today:  # hoje ainda dá tempo, então não quebra
            run = 0
    return Streak(current=run, best=best, unit="dias")


def _weekly_streak(rule: Rule, done: set[date], today: date) -> Streak:
    target = max(rule.times_per_week, 1)
    per_week: dict[date, int] = {}
    for d in done:
        if d <= today:
            per_week[week_start(d)] = per_week.get(week_start(d), 0) + 1
    current_week = week_start(today)
    best = run = 0
    w = week_start(_first_day(rule, done))
    while w <= current_week:
        if per_week.get(w, 0) >= target:
            run += 1
            best = max(best, run)
        elif w != current_week:  # a semana atual ainda está em andamento
            run = 0
        w += timedelta(days=7)
    return Streak(current=run, best=best, unit="semanas")


def completion(rule: Rule, done: set[date], start: date, end: date, today: date) -> tuple[int, int]:
    """Quantas vezes foi feito e quantas eram esperadas no intervalo [start, end].

    O dia de hoje só entra na conta se já foi feito (para não "punir" o dia em andamento).
    """
    end = min(end, today)
    start = max(start, rule.start)
    if start > end:
        return 0, 0
    if rule.frequency == Frequency.WEEKLY:
        target = max(rule.times_per_week, 1)
        feitos = esperados = 0
        w = week_start(start)
        while w <= end:
            dias = [d for d in daterange(max(w, start), min(w + timedelta(days=6), end))]
            n = min(sum(1 for d in dias if d in done), target)
            feitos += n
            semana_em_andamento = w + timedelta(days=6) >= today
            esperados += n if semana_em_andamento else target
            w += timedelta(days=7)
        return feitos, esperados
    feitos = esperados = 0
    for d in daterange(start, end):
        if not is_scheduled(rule, d):
            continue
        if d in done:
            feitos += 1
            esperados += 1
        elif d != today:
            esperados += 1
    return feitos, esperados


def rate(feitos: int, esperados: int) -> float:
    return round(feitos / esperados, 4) if esperados else 0.0
