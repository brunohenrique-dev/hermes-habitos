"""Dados de demonstração: um usuário demo com ~5 meses de histórico realista.

Uso:  python -m app.seed            (cria o demo se ainda não existir)
      python -m app.seed --reset    (apaga e recria o demo, com datas atualizadas)
"""

import argparse
import random
from datetime import date, timedelta

from sqlmodel import Session, select

from app.deps import get_today
from app.models import CheckIn, Frequency, Goal, Habit, User
from app.security import hash_password
from app.services.habits import rule_of
from app.services.streaks import daterange, is_scheduled

DEMO_EMAIL = "demo@hermes.dev"
DEMO_PASSWORD = "hermes123"
DIAS_DE_HISTORICO = 150

# nome, descrição, ícone, cor, frequência, vezes/semana, dias, chance base, sequência final, feito hoje
HABITOS = [
    ("Beber 2 L de água", "Garrafa sempre por perto.", "droplets", "mint", Frequency.DAILY, 1, "", 0.86, 9, True),
    ("Estudar programação", "1 hora de React ou Python.", "code", "emerald", Frequency.DAILY, 1, "", 0.72, 23, True),
    ("Ler 20 páginas", "Antes de dormir, sem celular.", "book-open", "green", Frequency.DAILY, 1, "", 0.66, 4, False),
    ("Treino de força", "Academia: seg, qua e sex.", "dumbbell", "jade", Frequency.SPECIFIC_DAYS, 1, "0,2,4", 0.8, 6, False),
    ("Meditar 10 minutos", "App de respiração pela manhã.", "brain", "forest", Frequency.DAILY, 1, "", 0.5, 2, False),
    ("Correr 5 km", "Duas corridas por semana no parque.", "footprints", "emerald", Frequency.WEEKLY, 2, "", 0.32, 0, False),
    ("Dormir antes das 23h", "Desligar telas às 22h30.", "moon", "jade", Frequency.DAILY, 1, "", 0.58, 0, True),
]  # fmt: skip


def _criar_checkins(
    rng: random.Random, habit: Habit, hoje: date, base: float, seq: int, feito_hoje: bool
) -> list[date]:
    regra = rule_of(habit)
    dias: list[date] = []
    total = (hoje - habit.start_date).days or 1
    for d in daterange(habit.start_date, hoje - timedelta(days=1)):
        if not is_scheduled(regra, d):
            continue
        progresso = (d - habit.start_date).days / total
        chance = base + 0.15 * progresso  # a pessoa melhora com o tempo
        if d.weekday() >= 5 and habit.frequency == Frequency.DAILY:
            chance -= 0.12  # fins de semana são mais difíceis
        if rng.random() < min(chance, 0.97):
            dias.append(d)
    # garante uma sequência atual bonita nos dias previstos mais recentes
    if seq:
        previstos = [d for d in daterange(habit.start_date, hoje - timedelta(days=1)) if is_scheduled(regra, d)]
        recentes = previstos[-seq:]
        dias = sorted(set(dias) | set(recentes))
        if len(previstos) > seq:
            quebra = previstos[-seq - 1]
            dias = [d for d in dias if d != quebra]
    if feito_hoje:
        dias.append(hoje)
    return dias


def seed_demo(session: Session, hoje: date | None = None, reset: bool = False) -> User:
    hoje = hoje or get_today()
    existente = session.exec(select(User).where(User.email == DEMO_EMAIL)).first()
    if existente and not reset:
        return existente
    if existente:
        session.delete(existente)
        session.commit()

    rng = random.Random(42)
    user = User(name="Visitante", email=DEMO_EMAIL, password_hash=hash_password(DEMO_PASSWORD))
    session.add(user)
    session.commit()
    session.refresh(user)
    assert user.id is not None

    inicio = hoje - timedelta(days=DIAS_DE_HISTORICO)
    criados: dict[str, Habit] = {}
    for i, (nome, desc, icone, cor, freq, vezes, dias, base, seq, feito_hoje) in enumerate(HABITOS):
        habit = Habit(
            user_id=user.id,
            name=nome,
            description=desc,
            icon=icone,
            color=cor,
            frequency=freq,
            times_per_week=vezes,
            days_of_week=dias,
            start_date=inicio + timedelta(days=i * 6),  # hábitos foram sendo adotados aos poucos
        )
        session.add(habit)
        session.commit()
        session.refresh(habit)
        assert habit.id is not None
        for d in _criar_checkins(rng, habit, hoje, base, seq, feito_hoje):
            session.add(CheckIn(habit_id=habit.id, day=d))
        criados[nome] = habit
    session.commit()

    metas = [
        Goal(user_id=user.id, habit_id=criados["Estudar programação"].id, title="90 dias estudando programação",
             description="Rumo ao primeiro emprego na área.", target=90, unit="dias",
             start_date=hoje - timedelta(days=75), deadline=hoje + timedelta(days=20)),
        Goal(user_id=user.id, habit_id=criados["Correr 5 km"].id, title="Correr 50 vezes",
             description="Preparação para a primeira prova de 10 km.", target=50, unit="corridas",
             start_date=hoje - timedelta(days=100), deadline=hoje + timedelta(days=45)),
        Goal(user_id=user.id, title="Terminar o curso de React", description="Plataforma de cursos online.",
             target=40, progress=27, unit="aulas", start_date=hoje - timedelta(days=50),
             deadline=hoje + timedelta(days=35)),
        Goal(user_id=user.id, habit_id=criados["Meditar 10 minutos"].id, title="Meditar 20 vezes",
             description="Primeiro desafio de meditação.", target=20, unit="sessões",
             start_date=hoje - timedelta(days=120), deadline=hoje - timedelta(days=60)),
        Goal(user_id=user.id, title="Ler 6 livros no semestre", description="Ficção e tecnologia.",
             target=6, progress=4, unit="livros", start_date=hoje - timedelta(days=140),
             deadline=hoje + timedelta(days=40)),
    ]  # fmt: skip
    session.add_all(metas)
    session.commit()
    return user


def main() -> None:
    from app.database import engine, init_db

    parser = argparse.ArgumentParser(description="Cria os dados de demonstração do Hermes.")
    parser.add_argument("--reset", action="store_true", help="apaga e recria o usuário demo")
    args = parser.parse_args()
    init_db()
    with Session(engine) as session:
        seed_demo(session, reset=args.reset)
    print(f"Pronto! Entre com {DEMO_EMAIL} / {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
