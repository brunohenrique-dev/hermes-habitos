from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import select

from app import schemas
from app.deps import CurrentUser, SessionDep
from app.models import User
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Autenticação"])


def _token(user: User) -> schemas.TokenOut:
    assert user.id is not None
    return schemas.TokenOut(access_token=create_access_token(user.id), user=schemas.UserOut.model_validate(user))


def _autenticar(session: SessionDep, email: str, password: str) -> User:
    user = session.exec(select(User).where(User.email == email.lower())).first()
    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    return user


@router.post("/register", response_model=schemas.TokenOut, status_code=status.HTTP_201_CREATED)
def register(data: schemas.RegisterIn, session: SessionDep) -> schemas.TokenOut:
    email = data.email.lower()
    if session.exec(select(User).where(User.email == email)).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Já existe uma conta com este e-mail.")
    user = User(name=data.name, email=email, password_hash=hash_password(data.password))
    session.add(user)
    session.commit()
    session.refresh(user)
    return _token(user)


@router.post("/login", response_model=schemas.TokenOut)
def login(data: schemas.LoginIn, session: SessionDep) -> schemas.TokenOut:
    return _token(_autenticar(session, data.email, data.password))


@router.post("/token", response_model=schemas.TokenOut, include_in_schema=False)
def token_form(form: Annotated[OAuth2PasswordRequestForm, Depends()], session: SessionDep) -> schemas.TokenOut:
    """Mesmo login, no formato de formulário usado pelo botão "Authorize" do /docs."""
    return _token(_autenticar(session, form.username, form.password))


@router.get("/me", response_model=schemas.UserOut)
def me(user: CurrentUser) -> User:
    return user
