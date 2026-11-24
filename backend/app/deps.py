"""Dependências injetadas nas rotas: sessão do banco, usuário logado e a data de hoje."""

from datetime import date, datetime
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session

from app.config import get_settings
from app.database import get_session
from app.models import User
from app.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token", auto_error=False)

SessionDep = Annotated[Session, Depends(get_session)]


def get_today() -> date:
    """ "Hoje" no fuso configurado (padrão: America/Sao_Paulo), não no fuso do servidor."""
    return datetime.now(ZoneInfo(get_settings().timezone)).date()


TodayDep = Annotated[date, Depends(get_today)]


def get_current_user(session: SessionDep, token: Annotated[str | None, Depends(oauth2_scheme)]) -> User:
    erro = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sessão inválida ou expirada. Faça login novamente.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not token:
        raise erro
    user_id = decode_access_token(token)
    user = session.get(User, user_id) if user_id is not None else None
    if user is None:
        raise erro
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
