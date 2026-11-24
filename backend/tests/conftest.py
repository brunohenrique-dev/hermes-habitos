import os
import tempfile
from collections.abc import Iterator
from datetime import date

# Antes de importar o app: banco temporário e sem dados demo automáticos.
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.gettempdir()}/hermes-test-{os.getpid()}.db"
os.environ["SEED_DEMO"] = "false"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel

from app.database import criar_engine, get_session, init_db
from app.deps import get_today
from app.main import app

HOJE = date(2026, 11, 24)  # uma terça-feira


@pytest.fixture
def engine():  # type: ignore[no-untyped-def]
    eng = criar_engine("sqlite://", poolclass=StaticPool)
    init_db(eng)
    yield eng
    SQLModel.metadata.drop_all(eng)


@pytest.fixture
def session(engine) -> Iterator[Session]:  # type: ignore[no-untyped-def]
    with Session(engine) as s:
        yield s


@pytest.fixture
def client(engine) -> Iterator[TestClient]:  # type: ignore[no-untyped-def]
    def _session() -> Iterator[Session]:
        with Session(engine) as s:
            yield s

    app.dependency_overrides[get_session] = _session
    app.dependency_overrides[get_today] = lambda: HOJE
    yield TestClient(app)
    app.dependency_overrides.clear()


def registrar(client: TestClient, email: str = "ana@exemplo.com") -> dict[str, str]:
    r = client.post("/api/auth/register", json={"name": "Ana", "email": email, "password": "segredo1"})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def auth(client: TestClient) -> dict[str, str]:
    return registrar(client)
