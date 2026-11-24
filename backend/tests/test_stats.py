from datetime import timedelta

from fastapi.testclient import TestClient

from tests.conftest import HOJE


def preparar(client: TestClient, auth: dict[str, str]) -> tuple[int, int, int]:
    inicio = (HOJE - timedelta(days=40)).isoformat()
    a = client.post("/api/habits", json={"name": "Água", "start_date": inicio}, headers=auth).json()["id"]
    b = client.post("/api/habits", json={"name": "Treino", "frequency": "specific_days", "days_of_week": [0, 2, 4],
                                         "start_date": inicio}, headers=auth).json()["id"]  # fmt: skip
    c = client.post("/api/habits", json={"name": "Correr", "frequency": "weekly", "times_per_week": 2,
                                         "start_date": inicio}, headers=auth).json()["id"]  # fmt: skip
    for n in range(0, 10):
        client.post(f"/api/habits/{a}/checkins", json={"day": (HOJE - timedelta(days=n)).isoformat()}, headers=auth)
    for dia in ("2026-11-23", "2026-11-20", "2026-11-18"):
        client.post(f"/api/habits/{b}/checkins", json={"day": dia}, headers=auth)
    client.post(f"/api/habits/{c}/checkins", json={"day": "2026-11-23"}, headers=auth)
    return a, b, c


def test_hoje(client: TestClient, auth: dict[str, str]) -> None:
    a, b, c = preparar(client, auth)
    r = client.get("/api/today", headers=auth).json()
    assert r["day"] == HOJE.isoformat()
    por_id = {h["id"]: h for h in r["habits"]}
    assert por_id[a]["done"] and por_id[a]["scheduled"]
    assert not por_id[b]["scheduled"]  # terça é folga do treino
    assert por_id[c]["week_done"] == 1
    assert (r["done"], r["scheduled"]) == (1, 2)


def test_visao_semanal(client: TestClient, auth: dict[str, str]) -> None:
    preparar(client, auth)
    o = client.get("/api/stats/overview?period=week", headers=auth).json()
    assert o["start"] == "2026-11-23" and o["end"] == "2026-11-29"
    assert len(o["days"]) == 7
    assert o["days"][-1]["scheduled"] == 0  # dia futuro
    assert o["perfect_days"] == 2  # seg e ter
    assert o["checkins"] == 4
    assert o["active_habits"] == 3
    assert o["best_current_streak"] == 10
    assert 0 < o["rate"] <= 1
    assert len(o["habits"]) == 3 and len(o["months"]) == 6
    assert o["habits"][0]["rate"] >= o["habits"][-1]["rate"]


def test_visao_mensal(client: TestClient, auth: dict[str, str]) -> None:
    preparar(client, auth)
    o = client.get("/api/stats/overview?period=month", headers=auth).json()
    assert o["start"] == "2026-11-01" and o["end"] == "2026-11-30"
    assert o["months"][-1]["label"] == "nov/26"
    assert o["previous_rate"] >= 0
    assert client.get("/api/stats/overview?period=year", headers=auth).status_code == 422


def test_heatmap_geral(client: TestClient, auth: dict[str, str]) -> None:
    preparar(client, auth)
    hm = client.get("/api/stats/heatmap?days=30", headers=auth).json()
    assert len(hm) == 30
    assert hm[-1] == {"day": HOJE.isoformat(), "done": 1, "scheduled": 1}
    segunda = next(d for d in hm if d["day"] == "2026-11-23")
    assert segunda == {"day": "2026-11-23", "done": 3, "scheduled": 2}  # corrida semanal soma em "feitos"
    assert client.get("/api/stats/heatmap?days=3", headers=auth).status_code == 422


def test_conquistas(client: TestClient, auth: dict[str, str]) -> None:
    vazio = client.get("/api/achievements", headers=auth).json()
    assert len(vazio) == 10 and not any(a["unlocked"] for a in vazio)
    preparar(client, auth)
    client.post(
        "/api/goals", json={"title": "Feita", "target": 1, "progress": 1, "deadline": "2026-12-01"}, headers=auth
    )
    c = {a["code"]: a for a in client.get("/api/achievements", headers=auth).json()}
    assert c["primeiro-passo"]["unlocked"]
    assert c["semana-de-fogo"]["unlocked"]
    assert c["dia-perfeito"]["unlocked"]
    assert c["meta-batida"]["unlocked"]
    assert not c["mes-imparavel"]["unlocked"] and c["mes-imparavel"]["progress"] == 10
    assert c["colecionador"]["progress"] == 3
