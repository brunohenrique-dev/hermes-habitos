from fastapi.testclient import TestClient

from app.security import create_access_token, decode_access_token, hash_password, verify_password
from tests.conftest import registrar


def test_registro_devolve_token_e_usuario(client: TestClient) -> None:
    r = client.post("/api/auth/register", json={"name": "  Bruno ", "email": "Bruno@Exemplo.com", "password": "123456"})
    assert r.status_code == 201
    corpo = r.json()
    assert corpo["token_type"] == "bearer"
    assert corpo["user"] == {"id": 1, "name": "Bruno", "email": "bruno@exemplo.com"}


def test_registro_duplicado(client: TestClient) -> None:
    registrar(client)
    r = client.post("/api/auth/register", json={"name": "Ana", "email": "ana@exemplo.com", "password": "outra123"})
    assert r.status_code == 409
    assert "Já existe" in r.json()["detail"]


def test_registro_valida_campos(client: TestClient) -> None:
    r = client.post("/api/auth/register", json={"name": "A", "email": "nao-e-email", "password": "123"})
    assert r.status_code == 422
    r = client.post("/api/auth/register", json={"name": "   ", "email": "x@y.com", "password": "123456"})
    assert r.status_code == 422


def test_login_e_me(client: TestClient) -> None:
    registrar(client)
    r = client.post("/api/auth/login", json={"email": "ANA@exemplo.com", "password": "segredo1"})
    assert r.status_code == 200
    token = r.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "ana@exemplo.com"


def test_login_senha_errada(client: TestClient) -> None:
    registrar(client)
    r = client.post("/api/auth/login", json={"email": "ana@exemplo.com", "password": "errada"})
    assert r.status_code == 401
    r = client.post("/api/auth/login", json={"email": "ninguem@exemplo.com", "password": "errada"})
    assert r.status_code == 401


def test_login_por_formulario_do_swagger(client: TestClient) -> None:
    registrar(client)
    r = client.post("/api/auth/token", data={"username": "ana@exemplo.com", "password": "segredo1"})
    assert r.status_code == 200


def test_rotas_protegidas_exigem_token(client: TestClient) -> None:
    assert client.get("/api/habits").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer lixo"}).status_code == 401
    token_de_ninguem = create_access_token(999)
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token_de_ninguem}"}).status_code == 401


def test_senhas_e_tokens() -> None:
    h = hash_password("abc123")
    assert h != "abc123"
    assert verify_password("abc123", h)
    assert not verify_password("outra", h)
    assert not verify_password("abc123", "hash-invalido")
    assert decode_access_token(create_access_token(7)) == 7
    assert decode_access_token(create_access_token(7, minutes=-1)) is None
