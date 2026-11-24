"""Tabelas do banco de dados (SQLModel = SQLAlchemy + Pydantic)."""

from datetime import UTC, date, datetime
from enum import StrEnum

from sqlalchemy import UniqueConstraint
from sqlmodel import Field, Relationship, SQLModel


def agora() -> datetime:
    return datetime.now(UTC)


class Frequency(StrEnum):
    DAILY = "daily"  # todos os dias
    WEEKLY = "weekly"  # N vezes por semana, em qualquer dia
    SPECIFIC_DAYS = "specific_days"  # só em dias escolhidos (ex.: seg, qua, sex)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(max_length=80)
    email: str = Field(index=True, unique=True, max_length=254)
    password_hash: str
    created_at: datetime = Field(default_factory=agora)

    habits: list["Habit"] = Relationship(back_populates="user", cascade_delete=True)
    goals: list["Goal"] = Relationship(back_populates="user", cascade_delete=True)


class Habit(SQLModel, table=True):
    __tablename__ = "habits"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True, ondelete="CASCADE")
    name: str = Field(max_length=60)
    description: str = Field(default="", max_length=280)
    icon: str = Field(default="sparkles", max_length=30)
    color: str = Field(default="emerald", max_length=20)
    frequency: Frequency = Field(default=Frequency.DAILY)
    times_per_week: int = Field(default=1)
    days_of_week: str = Field(default="")  # "0,2,4" -> segunda=0 ... domingo=6
    start_date: date
    archived: bool = Field(default=False)
    created_at: datetime = Field(default_factory=agora)

    user: User = Relationship(back_populates="habits")
    checkins: list["CheckIn"] = Relationship(back_populates="habit", cascade_delete=True)

    @property
    def weekdays(self) -> frozenset[int]:
        return frozenset(int(d) for d in self.days_of_week.split(",") if d.strip() != "")


class CheckIn(SQLModel, table=True):
    __tablename__ = "checkins"
    __table_args__ = (UniqueConstraint("habit_id", "day", name="uq_checkin_habit_day"),)

    id: int | None = Field(default=None, primary_key=True)
    habit_id: int = Field(foreign_key="habits.id", index=True, ondelete="CASCADE")
    day: date = Field(index=True)
    created_at: datetime = Field(default_factory=agora)

    habit: Habit = Relationship(back_populates="checkins")


class Goal(SQLModel, table=True):
    __tablename__ = "goals"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True, ondelete="CASCADE")
    habit_id: int | None = Field(default=None, foreign_key="habits.id", ondelete="SET NULL")
    title: str = Field(max_length=80)
    description: str = Field(default="", max_length=280)
    target: int
    progress: int = Field(default=0)  # usado só quando a meta não está ligada a um hábito
    unit: str = Field(default="vezes", max_length=20)
    start_date: date
    deadline: date
    created_at: datetime = Field(default_factory=agora)

    user: User = Relationship(back_populates="goals")
