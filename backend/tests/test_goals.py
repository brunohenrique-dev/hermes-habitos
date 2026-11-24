from datetime import timedelta

from fastapi.testclient import TestClient

from tests.conftest import HOJE, registrar


def test_meta_manual(client: TestClient, auth: dict[str, str]) -> None:
    r = client.post("/api/goals", json={"title": "Ler 6 livros", "target": 6, "unit": "livros", "progress": 3,
                                        "start_date": "2026-11-01", "deadline": "2026-12-31"}, headers=auth)  # fmt: skip
    assert r.status_code == 201
    g = r.json()
    assert g["percent"] == 0.5
    assert g["status"] == "em_andamento"
    assert g["days_left"] == 37
    assert 0 < g["expected_percent"] < 1
    g = client.patch(f"/api/goals/{g['id']}", json={"progress": 6}, headers=auth).json()
    assert g["status"] == "concluida" and g["percent"] == 1.0


def test_meta_ligada_a_habito_conta_checkins(client: TestClient, auth: dict[str, str]) -> None:
    h = client.post("/api/habits", json={"name": "Correr", "start_date": "2026-10-01"}, headers=auth).json()
    for n in (1, 2, 3, 40):  # 40 dias atrás fica fora do período da meta
        client.post(
            f"/api/habits/{h['id']}/checkins", json={"day": (HOJE - timedelta(days=n)).isoformat()}, headers=auth
        )
    g = client.post("/api/goals", json={"title": "Correr 10x", "habit_id": h["id"], "target": 10,
                                        "start_date": "2026-11-01", "deadline": "2026-12-01"}, headers=auth).json()  # fmt: skip
    assert g["progress"] == 3
    assert g["habit_name"] == "Correr"


def test_meta_atrasada(client: TestClient, auth: dict[str, str]) -> None:
    g = client.post("/api/goals", json={"title": "Velha", "target": 5, "start_date": "2026-10-01",
                                        "deadline": "2026-11-01"}, headers=auth).json()  # fmt: skip
    assert g["status"] == "atrasada"
    assert g["days_left"] < 0
    assert g["expected_percent"] == 1.0


def test_validacoes_de_meta(client: TestClient, auth: dict[str, str]) -> None:
    base = {"title": "X", "target": 5}
    r = client.post("/api/goals", json={**base, "start_date": "2026-12-10", "deadline": "2026-12-01"}, headers=auth)
    assert r.status_code == 422
    r = client.post("/api/goals", json={**base, "deadline": "2026-11-01"}, headers=auth)  # início = hoje
    assert r.status_code == 422
    r = client.post("/api/goals", json={**base, "target": 0, "deadline": "2026-12-01"}, headers=auth)
    assert r.status_code == 422
    r = client.post("/api/goals", json={**base, "habit_id": 999, "deadline": "2026-12-01"}, headers=auth)
    assert r.status_code == 422
    g = client.post("/api/goals", json={**base, "deadline": "2026-12-01"}, headers=auth).json()
    r = client.patch(f"/api/goals/{g['id']}", json={"deadline": "2026-01-01"}, headers=auth)
    assert r.status_code == 422


def test_editar_excluir_e_isolamento(client: TestClient, auth: dict[str, str]) -> None:
    g = client.post("/api/goals", json={"title": "Meta", "target": 5, "deadline": "2026-12-01"}, headers=auth).json()
    outro = registrar(client, "b@exemplo.com")
    assert client.patch(f"/api/goals/{g['id']}", json={"title": "hack"}, headers=outro).status_code == 404
    h_outro = client.post("/api/habits", json={"name": "Do outro"}, headers=outro).json()
    r = client.post("/api/goals", json={"title": "M", "target": 1, "habit_id": h_outro["id"],
                                        "deadline": "2026-12-01"}, headers=auth)  # fmt: skip
    assert r.status_code == 422
    r = client.patch(f"/api/goals/{g['id']}", json={"title": "Meta nova", "target": 8}, headers=auth)
    assert r.json()["title"] == "Meta nova" and r.json()["target"] == 8
    assert client.delete(f"/api/goals/{g['id']}", headers=auth).status_code == 204
    assert client.get("/api/goals", headers=auth).json() == []
