from datetime import date, timedelta

import pytest

from app.models import Frequency
from app.services.streaks import Rule, completion, compute_streak, is_scheduled, rate, week_start

HOJE = date(2026, 11, 24)  # terça
D = Frequency.DAILY


def dias(*atras: int) -> set[date]:
    return {HOJE - timedelta(days=n) for n in atras}


def test_week_start_e_segunda() -> None:
    assert week_start(HOJE) == date(2026, 11, 23)
    assert week_start(date(2026, 11, 29)) == date(2026, 11, 23)  # domingo


def test_streak_diario_conta_dias_seguidos_ate_hoje() -> None:
    r = Rule(D, HOJE - timedelta(days=30))
    assert compute_streak(r, dias(0, 1, 2, 3, 5), HOJE).current == 4


def test_hoje_pendente_nao_quebra_a_sequencia() -> None:
    r = Rule(D, HOJE - timedelta(days=30))
    s = compute_streak(r, dias(1, 2, 3), HOJE)
    assert s.current == 3 and s.unit == "dias"


def test_dia_perdido_zera_sequencia_atual_mas_guarda_recorde() -> None:
    r = Rule(D, HOJE - timedelta(days=30))
    s = compute_streak(r, dias(2, 3, 4, 5, 6, 7), HOJE)
    assert s.current == 0
    assert s.best == 6


def test_sem_checkins() -> None:
    s = compute_streak(Rule(D, HOJE), set(), HOJE)
    assert (s.current, s.best) == (0, 0)


def test_dias_especificos_ignoram_dias_de_folga() -> None:
    # seg(0), qua(2), sex(4). Hoje é terça (folga).
    r = Rule(Frequency.SPECIFIC_DAYS, HOJE - timedelta(days=30), frozenset({0, 2, 4}))
    feitos = {date(2026, 11, 23), date(2026, 11, 20), date(2026, 11, 18), date(2026, 11, 16)}
    s = compute_streak(r, feitos, HOJE)
    assert s.current == 4
    assert not is_scheduled(r, HOJE)
    assert is_scheduled(r, date(2026, 11, 23))


def test_dias_especificos_quebram_quando_falta_um_dia_previsto() -> None:
    r = Rule(Frequency.SPECIFIC_DAYS, HOJE - timedelta(days=30), frozenset({0, 2, 4}))
    feitos = {date(2026, 11, 23), date(2026, 11, 18)}  # faltou sex 20
    assert compute_streak(r, feitos, HOJE).current == 1


def test_semanal_conta_semanas_que_bateram_a_meta() -> None:
    r = Rule(Frequency.WEEKLY, date(2026, 10, 1), times_per_week=2)
    feitos = {
        date(2026, 11, 17), date(2026, 11, 19),  # semana passada: 2 ✔
        date(2026, 11, 10), date(2026, 11, 14),  # 2 ✔
        date(2026, 11, 4),  # só 1 ✘
        date(2026, 10, 26), date(2026, 10, 27), date(2026, 10, 28),  # 3 ✔
    }  # fmt: skip
    s = compute_streak(r, feitos, HOJE)
    assert s.unit == "semanas"
    assert s.current == 2  # semana atual ainda em andamento não quebra
    assert s.best == 2


def test_semanal_semana_atual_conta_quando_ja_bateu() -> None:
    r = Rule(Frequency.WEEKLY, date(2026, 11, 1), times_per_week=1)
    s = compute_streak(r, {date(2026, 11, 23), date(2026, 11, 18)}, HOJE)
    assert s.current == 2


def test_completion_diario_nao_pune_hoje() -> None:
    r = Rule(D, HOJE - timedelta(days=9))
    assert completion(r, dias(1, 2, 3, 4, 5), HOJE - timedelta(days=9), HOJE, HOJE) == (5, 9)
    assert completion(r, dias(0, 1), HOJE - timedelta(days=9), HOJE, HOJE) == (2, 10)


def test_completion_respeita_inicio_do_habito() -> None:
    r = Rule(D, HOJE - timedelta(days=2))
    assert completion(r, dias(1, 2), HOJE - timedelta(days=30), HOJE, HOJE) == (2, 2)
    assert completion(r, set(), HOJE + timedelta(days=1), HOJE + timedelta(days=5), HOJE) == (0, 0)


def test_completion_semanal() -> None:
    r = Rule(Frequency.WEEKLY, date(2026, 11, 2), times_per_week=2)
    feitos = {date(2026, 11, 3), date(2026, 11, 4), date(2026, 11, 5), date(2026, 11, 12), date(2026, 11, 23)}
    # semanas de 2, 9 e 16/11 completas (esperado 2 cada) + semana atual (só conta o que foi feito)
    assert completion(r, feitos, date(2026, 11, 2), HOJE, HOJE) == (2 + 1 + 0 + 1, 2 + 2 + 2 + 1)


@pytest.mark.parametrize(("f", "e", "esperado"), [(0, 0, 0.0), (1, 2, 0.5), (2, 3, 0.6667)])
def test_rate(f: int, e: int, esperado: float) -> None:
    assert rate(f, e) == esperado
