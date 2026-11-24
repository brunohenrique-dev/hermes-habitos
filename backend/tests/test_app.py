from datetime import date

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app import seed
from app.config import Settings
from app.main import app
from app.models import CheckIn, Goal, Habit, User
from tests.conftest import HOJE


def test_health(client: TestClient) -> None:
    assert client.get("/api/health").json() == {"status": "ok"}


def test_url_do_render_vira_psycopg() -> None:
    assert Settings(database_url="postgres://u:s@h/db").sqlalchemy_url == "postgresql+psycopg://u:s@h/db"
    assert Settings(database_url="postgresql://u:s@h/db").sqlalchemy_url == "postgresql+psycopg://u:s@h/db"
    assert Settings(database_url="sqlite:///x.db").sqlalchemy_url == "sqlite:///x.db"
    assert Settings(cors_origins="https://a.com, https://b.com,").cors_list == ["https://a.com", "https://b.com"]


def test_seed_cria_demo_realista(session: Session) -> None:
    user = seed.seed_demo(session, hoje=HOJE)
    habitos = session.exec(select(Habit).where(Habit.user_id == user.id)).all()
    assert len(habitos) == 7
    assert len(session.exec(select(CheckIn)).all()) > 400
    assert len(session.exec(select(Goal)).all()) == 5
    assert all(c.day <= HOJE for c in session.exec(select(CheckIn)).all())
    # idempotente: rodar de novo não duplica
    assert seed.seed_demo(session, hoje=HOJE).id == user.id
    assert len(session.exec(select(User)).all()) == 1


def test_seed_reset_recria(session: Session) -> None:
    seed.seed_demo(session, hoje=date(2026, 1, 1))
    seed.seed_demo(session, hoje=HOJE, reset=True)
    assert len(session.exec(select(User)).all()) == 1
    assert max(c.day for c in session.exec(select(CheckIn)).all()) == HOJE


def test_login_demo_e_estatisticas_do_seed(client: TestClient, engine) -> None:  # type: ignore[no-untyped-def]
    with Session(engine) as s:
        seed.seed_demo(s, hoje=HOJE)
    r = client.post("/api/auth/login", json={"email": seed.DEMO_EMAIL, "password": seed.DEMO_PASSWORD})
    auth = {"Authorization": f"Bearer {r.json()['access_token']}"}
    habitos = client.get("/api/habits", headers=auth).json()
    estudo = next(h for h in habitos if h["name"] == "Estudar programação")
    assert estudo["streak"]["current"] == 24
    assert client.get("/api/stats/overview", headers=auth).status_code == 200


def test_lifespan_e_cli(monkeypatch, tmp_path) -> None:  # type: ignore[no-untyped-def]
    from app import database
    from app.config import get_settings

    engine = database.criar_engine(f"sqlite:///{tmp_path}/cli.db")
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr("app.main.engine", engine)
    monkeypatch.setattr("app.main.init_db", lambda: database.init_db(engine))
    monkeypatch.setattr(get_settings(), "seed_demo", True)
    with TestClient(app) as c:
        r = c.post("/api/auth/login", json={"email": seed.DEMO_EMAIL, "password": seed.DEMO_PASSWORD})
        assert r.status_code == 200
    monkeypatch.setattr("sys.argv", ["seed", "--reset"])
    seed.main()
    with Session(engine) as s:
        assert len(s.exec(select(User)).all()) == 1
