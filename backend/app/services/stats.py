"""Estatísticas gerais: hoje, visão semanal/mensal, heatmap geral e conquistas."""

from dataclasses import dataclass
from datetime import date, timedelta

from app import schemas
from app.models import Frequency, Habit
from app.services.habits import MESES, done_days, rule_of, week_done
from app.services.streaks import Rule, completion, compute_streak, daterange, is_scheduled, rate, week_start


@dataclass
class _H:
    """Um hábito já "mastigado": regra + dias feitos (evita recalcular)."""

    habit: Habit
    rule: Rule
    done: set[date]


def _prep(habits: list[Habit]) -> list[_H]:
    return [_H(h, rule_of(h), done_days(h)) for h in habits]


def _day_counts(items: list[_H], d: date) -> tuple[int, int]:
    """(feitos, previstos) em um dia, considerando só hábitos diários/dias específicos.

    Hábitos semanais contam como "feitos" no dia em que foram marcados, mas não como previstos.
    """
    feitos = previstos = 0
    for it in items:
        if it.rule.frequency == Frequency.WEEKLY:
            feitos += int(d in it.done)
            continue
        if is_scheduled(it.rule, d):
            previstos += 1
            feitos += int(d in it.done)
    return feitos, previstos


def today(habits: list[Habit], hoje: date) -> schemas.TodayOut:
    itens = []
    for it in _prep(habits):
        s = compute_streak(it.rule, it.done, hoje)
        assert it.habit.id is not None
        itens.append(
            schemas.TodayHabit(
                id=it.habit.id,
                name=it.habit.name,
                icon=it.habit.icon,
                color=it.habit.color,
                frequency=it.habit.frequency,
                times_per_week=it.habit.times_per_week,
                done=hoje in it.done,
                scheduled=is_scheduled(it.rule, hoje),
                week_done=week_done(it.habit, it.done, hoje),
                streak=schemas.StreakOut(current=s.current, best=s.best, unit=s.unit),
            )
        )
    previstos = [i for i in itens if i.scheduled]
    return schemas.TodayOut(day=hoje, habits=itens, done=sum(1 for i in previstos if i.done), scheduled=len(previstos))


def _period_rate(items: list[_H], inicio: date, fim: date, hoje: date) -> tuple[float, int, int]:
    feitos = esperados = 0
    for it in items:
        f, e = completion(it.rule, it.done, inicio, fim, hoje)
        feitos += f
        esperados += e
    return rate(feitos, esperados), feitos, esperados


def _bounds(period: str, hoje: date) -> tuple[date, date, date, date]:
    if period == "week":
        inicio = week_start(hoje)
        return inicio, inicio + timedelta(days=6), inicio - timedelta(days=7), inicio - timedelta(days=1)
    inicio = hoje.replace(day=1)
    prox = date(inicio.year + (inicio.month == 12), inicio.month % 12 + 1, 1)
    ant_fim = inicio - timedelta(days=1)
    return inicio, prox - timedelta(days=1), ant_fim.replace(day=1), ant_fim


def perfect(items: list[_H], d: date) -> bool:
    """Dia perfeito: todos os hábitos diários/de dias específicos previstos foram feitos."""
    previstos = [it for it in items if it.rule.frequency != Frequency.WEEKLY and is_scheduled(it.rule, d)]
    return bool(previstos) and all(d in it.done for it in previstos)


def overview(habits: list[Habit], period: str, hoje: date) -> schemas.OverviewOut:
    items = _prep(habits)
    inicio, fim, ant_inicio, ant_fim = _bounds(period, hoje)
    taxa, _, _ = _period_rate(items, inicio, fim, hoje)
    taxa_ant, _, _ = _period_rate(items, ant_inicio, ant_fim, hoje)
    dias = []
    for d in daterange(inicio, fim):
        if d > hoje:
            dias.append(schemas.DayPoint(day=d, done=0, scheduled=0, rate=0))
            continue
        f, p = _day_counts(items, d)
        dias.append(schemas.DayPoint(day=d, done=f, scheduled=p, rate=min(rate(f, p), 1.0) if p else 0.0))
    por_habito = []
    for it in items:
        f, e = completion(it.rule, it.done, inicio, fim, hoje)
        assert it.habit.id is not None
        por_habito.append(
            schemas.HabitRate(
                id=it.habit.id,
                name=it.habit.name,
                icon=it.habit.icon,
                color=it.habit.color,
                rate=rate(f, e),
                done=f,
                expected=e,
            )
        )
    por_habito.sort(key=lambda h: h.rate, reverse=True)
    meses = []
    ano, mes = hoje.year, hoje.month
    for _ in range(6):
        m_inicio = date(ano, mes, 1)
        prox = date(ano + (mes == 12), mes % 12 + 1, 1)
        t, f, e = _period_rate(items, m_inicio, prox - timedelta(days=1), hoje)
        meses.append(
            schemas.RatePoint(label=f"{MESES[mes - 1]}/{str(ano)[2:]}", start=m_inicio, rate=t, done=f, expected=e)
        )
        ano, mes = (ano - 1, 12) if mes == 1 else (ano, mes - 1)
    meses.reverse()
    return schemas.OverviewOut(
        period="week" if period == "week" else "month",
        start=inicio,
        end=fim,
        rate=taxa,
        previous_rate=taxa_ant,
        checkins=sum(1 for it in items for d in it.done if inicio <= d <= min(fim, hoje)),
        perfect_days=sum(1 for d in daterange(inicio, min(fim, hoje)) if perfect(items, d)),
        active_habits=len(items),
        best_current_streak=max((compute_streak(it.rule, it.done, hoje).current for it in items), default=0),
        days=dias,
        habits=por_habito,
        months=meses,
    )


def heatmap(habits: list[Habit], hoje: date, days: int = 365) -> list[schemas.HeatmapDay]:
    items = _prep(habits)
    saida = []
    for d in daterange(hoje - timedelta(days=days - 1), hoje):
        f, p = _day_counts(items, d)
        saida.append(schemas.HeatmapDay(day=d, done=f, scheduled=p))
    return saida


# ---------- conquistas ----------
CONQUISTAS = [
    ("primeiro-passo", "Primeiro passo", "Faça seu primeiro check-in.", "footprints", "checkins", 1),
    ("colecionador", "Colecionador", "Tenha 5 hábitos ativos ao mesmo tempo.", "layers", "habits", 5),
    ("semana-de-fogo", "Semana de fogo", "Chegue a uma sequência de 7 dias em um hábito.", "flame", "streak", 7),
    ("mes-imparavel", "Mês imparável", "Chegue a uma sequência de 30 dias em um hábito.", "zap", "streak", 30),
    ("dia-perfeito", "Dia perfeito", "Cumpra todos os hábitos previstos em um dia.", "star", "perfect_days", 1),
    ("semana-perfeita", "Semana perfeita", "Tenha 7 dias perfeitos seguidos.", "crown", "perfect_run", 7),
    ("centuriao", "Centurião", "Some 100 check-ins.", "medal", "checkins", 100),
    ("meio-milhar", "Meio milhar", "Some 500 check-ins.", "trophy", "checkins", 500),
    ("constancia", "Constância", "Mantenha 80% de conclusão nos últimos 30 dias.", "target", "rate30", 80),
    ("meta-batida", "Meta batida", "Conclua sua primeira meta.", "flag", "goals", 1),
]


def achievements(habits: list[Habit], goals_done: int, hoje: date) -> list[schemas.AchievementOut]:
    items = _prep(habits)
    total = sum(len(it.done) for it in items)
    melhor = max((compute_streak(it.rule, it.done, hoje).best for it in items), default=0)
    perfeitos = run = melhor_run = 0
    if items:
        inicio = min(min([it.rule.start, *it.done]) for it in items)
        for d in daterange(inicio, hoje):
            if perfect(items, d):
                perfeitos += 1
                run += 1
                melhor_run = max(melhor_run, run)
            elif d != hoje:
                run = 0
    taxa30, _, _ = _period_rate(items, hoje - timedelta(days=29), hoje, hoje)
    valores = {
        "checkins": total,
        "habits": len(items),
        "streak": melhor,
        "perfect_days": perfeitos,
        "perfect_run": melhor_run,
        "rate30": round(taxa30 * 100),
        "goals": goals_done,
    }
    return [
        schemas.AchievementOut(
            code=code,
            title=titulo,
            description=desc,
            icon=icone,
            unlocked=valores[chave] >= alvo,
            progress=min(valores[chave], alvo),
            target=alvo,
        )
        for code, titulo, desc, icone, chave, alvo in CONQUISTAS
    ]
