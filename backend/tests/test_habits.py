from datetime import timedelta

from fastapi.testclient import TestClient

from tests.conftest import HOJE, registrar

AGUA = {"name": "Beber água", "icon": "droplets", "color": "mint"}


def criar(client: TestClient, auth: dict[str, str], **extra: object) -> dict:
    r = client.post("/api/habits", json={**AGUA, **extra}, headers=auth)
    assert r.status_code == 201, r.text
    return r.json()


def test_criar_e_listar(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth, description="2 litros")
    assert h["start_date"] == HOJE.isoformat()
    assert h["streak"] == {"current": 0, "best": 0, "unit": "dias"}
    assert h["scheduled_today"] is True and h["done_today"] is False
    lista = client.get("/api/habits", headers=auth).json()
    assert [x["name"] for x in lista] == ["Beber água"]


def test_validacoes(client: TestClient, auth: dict[str, str]) -> None:
    assert client.post("/api/habits", json={"name": "  "}, headers=auth).status_code == 422
    assert client.post("/api/habits", json={"name": "X", "color": "red"}, headers=auth).status_code == 422
    assert client.post("/api/habits", json={"name": "X", "icon": "foguete"}, headers=auth).status_code == 422
    r = client.post("/api/habits", json={"name": "X", "frequency": "specific_days"}, headers=auth)
    assert r.status_code == 422
    r = client.post("/api/habits", json={"name": "X", "frequency": "specific_days", "days_of_week": [9]}, headers=auth)
    assert r.status_code == 422


def test_dias_especificos_sao_ordenados(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth, frequency="specific_days", days_of_week=[4, 0, 2, 2])
    assert h["days_of_week"] == [0, 2, 4]
    assert h["scheduled_today"] is False  # hoje é terça


def test_checkin_e_desfazer(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth, start_date=(HOJE - timedelta(days=5)).isoformat())
    for n in range(3):
        dia = (HOJE - timedelta(days=n)).isoformat()
        r = client.post(f"/api/habits/{h['id']}/checkins", json={"day": dia}, headers=auth)
        assert r.status_code == 200
    # repetir o mesmo dia não duplica
    r = client.post(f"/api/habits/{h['id']}/checkins", json={}, headers=auth)
    assert r.json()["streak"]["current"] == 3
    r = client.delete(f"/api/habits/{h['id']}/checkins/{HOJE.isoformat()}", headers=auth)
    assert r.json() == {"habit_id": h["id"], "day": HOJE.isoformat(), "done": False,
                        "streak": {"current": 2, "best": 2, "unit": "dias"}}  # fmt: skip
    detalhe = client.get(f"/api/habits/{h['id']}", headers=auth).json()
    assert detalhe["total_checkins"] == 2


def test_checkin_futuro_ou_antigo_demais(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth)
    amanha = (HOJE + timedelta(days=1)).isoformat()
    assert client.post(f"/api/habits/{h['id']}/checkins", json={"day": amanha}, headers=auth).status_code == 422
    velho = (HOJE - timedelta(days=400)).isoformat()
    assert client.post(f"/api/habits/{h['id']}/checkins", json={"day": velho}, headers=auth).status_code == 422


def test_checkin_antes_do_inicio_antecipa_o_inicio(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth)
    dia = (HOJE - timedelta(days=10)).isoformat()
    client.post(f"/api/habits/{h['id']}/checkins", json={"day": dia}, headers=auth)
    assert client.get(f"/api/habits/{h['id']}", headers=auth).json()["start_date"] == dia


def test_detalhe(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth, start_date=(HOJE - timedelta(days=60)).isoformat())
    for n in range(1, 20, 2):
        client.post(
            f"/api/habits/{h['id']}/checkins", json={"day": (HOJE - timedelta(days=n)).isoformat()}, headers=auth
        )
    d = client.get(f"/api/habits/{h['id']}", headers=auth).json()
    assert len(d["heatmap"]) == 365
    assert d["heatmap"][-1]["day"] == HOJE.isoformat()
    assert len(d["weekly"]) == 12
    assert len(d["monthly"]) == 6
    assert d["monthly"][-1]["label"] == "nov/26"
    assert len(d["weekday_rates"]) == 7
    assert all(0 <= x <= 1 for x in d["weekday_rates"])


def test_detalhe_semanal_e_dias_especificos(client: TestClient, auth: dict[str, str]) -> None:
    inicio = (HOJE - timedelta(days=30)).isoformat()
    s = criar(client, auth, frequency="weekly", times_per_week=2, start_date=inicio)
    e = criar(client, auth, frequency="specific_days", days_of_week=[0], start_date=inicio)
    for hid in (s["id"], e["id"]):
        client.post(f"/api/habits/{hid}/checkins", json={"day": "2026-11-23"}, headers=auth)
    ds = client.get(f"/api/habits/{s['id']}", headers=auth).json()
    assert ds["week_done"] == 1
    assert ds["weekday_rates"][0] == 1.0  # 100% das corridas foram na segunda
    de = client.get(f"/api/habits/{e['id']}", headers=auth).json()
    assert de["weekday_rates"][1] == 0.0  # terça não é dia previsto
    assert de["streak"]["current"] == 1


def test_editar_arquivar_e_filtrar(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth)
    r = client.patch(
        f"/api/habits/{h['id']}", json={"name": "Água 3 L", "color": "forest", "days_of_week": [1]}, headers=auth
    )
    assert r.json()["name"] == "Água 3 L" and r.json()["color"] == "forest"
    client.patch(f"/api/habits/{h['id']}", json={"archived": True}, headers=auth)
    assert client.get("/api/habits", headers=auth).json() == []
    assert len(client.get("/api/habits?include_archived=true", headers=auth).json()) == 1


def test_editar_para_dias_especificos_sem_dias(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth)
    r = client.patch(f"/api/habits/{h['id']}", json={"frequency": "specific_days"}, headers=auth)
    assert r.status_code == 422
    r = client.patch(f"/api/habits/{h['id']}", json={"days_of_week": [8]}, headers=auth)
    assert r.status_code == 422


def test_excluir_mantem_meta_como_manual(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth)
    meta = client.post("/api/goals", json={"title": "30 dias", "habit_id": h["id"], "target": 30,
                                           "deadline": "2026-12-31"}, headers=auth).json()  # fmt: skip
    assert client.delete(f"/api/habits/{h['id']}", headers=auth).status_code == 204
    assert client.get(f"/api/habits/{h['id']}", headers=auth).status_code == 404
    metas = client.get("/api/goals", headers=auth).json()
    assert metas[0]["id"] == meta["id"] and metas[0]["habit_id"] is None


def test_isolamento_entre_usuarios(client: TestClient, auth: dict[str, str]) -> None:
    h = criar(client, auth)
    outro = registrar(client, "outro@exemplo.com")
    assert client.get(f"/api/habits/{h['id']}", headers=outro).status_code == 404
    assert client.patch(f"/api/habits/{h['id']}", json={"name": "hack"}, headers=outro).status_code == 404
    assert client.delete(f"/api/habits/{h['id']}", headers=outro).status_code == 404
    assert client.post(f"/api/habits/{h['id']}/checkins", json={}, headers=outro).status_code == 404
    assert client.get("/api/habits", headers=outro).json() == []
