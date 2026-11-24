"""Formatos de entrada e saída da API (validados pelo Pydantic)."""

from datetime import date
from typing import Literal, Self, get_args

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.models import Frequency

# Paleta do Hermes: só tons de verde.
Color = Literal["mint", "green", "emerald", "jade", "forest"]
Icon = Literal[
    "sparkles", "droplets", "book-open", "dumbbell", "code", "brain", "moon", "footprints",
    "apple", "pen-line", "music", "bike", "sun", "heart-pulse", "languages", "leaf",
]  # fmt: skip

COLORS: tuple[str, ...] = get_args(Color)
ICONS: tuple[str, ...] = get_args(Icon)


# ---------- autenticação ----------
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)

    @field_validator("name")
    @classmethod
    def _strip(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Informe um nome com pelo menos 2 letras.")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- hábitos ----------
class HabitBase(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    description: str = Field(default="", max_length=280)
    icon: Icon = "sparkles"
    color: Color = "emerald"
    frequency: Frequency = Frequency.DAILY
    times_per_week: int = Field(default=1, ge=1, le=7)
    days_of_week: list[int] = Field(default_factory=list)

    @field_validator("name")
    @classmethod
    def _nome(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("O nome do hábito não pode ficar vazio.")
        return v

    @field_validator("days_of_week")
    @classmethod
    def _dias(cls, v: list[int]) -> list[int]:
        if any(d < 0 or d > 6 for d in v):
            raise ValueError("Dias da semana vão de 0 (segunda) a 6 (domingo).")
        return sorted(set(v))

    @model_validator(mode="after")
    def _regras(self) -> Self:
        if self.frequency == Frequency.SPECIFIC_DAYS and not self.days_of_week:
            raise ValueError("Escolha pelo menos um dia da semana.")
        return self


class HabitCreate(HabitBase):
    start_date: date | None = None


class HabitUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=60)
    description: str | None = Field(default=None, max_length=280)
    icon: Icon | None = None
    color: Color | None = None
    frequency: Frequency | None = None
    times_per_week: int | None = Field(default=None, ge=1, le=7)
    days_of_week: list[int] | None = None
    archived: bool | None = None

    @field_validator("days_of_week")
    @classmethod
    def _dias(cls, v: list[int] | None) -> list[int] | None:
        if v is not None and any(d < 0 or d > 6 for d in v):
            raise ValueError("Dias da semana vão de 0 (segunda) a 6 (domingo).")
        return sorted(set(v)) if v is not None else None


class StreakOut(BaseModel):
    current: int
    best: int
    unit: str


class HabitOut(BaseModel):
    id: int
    name: str
    description: str
    icon: str
    color: str
    frequency: Frequency
    times_per_week: int
    days_of_week: list[int]
    start_date: date
    archived: bool
    streak: StreakOut
    rate_30d: float
    total_checkins: int
    done_today: bool
    scheduled_today: bool
    week_done: int


class HeatmapDay(BaseModel):
    day: date
    done: int
    scheduled: int


class RatePoint(BaseModel):
    label: str
    start: date
    rate: float
    done: int
    expected: int


class HabitDetail(HabitOut):
    heatmap: list[HeatmapDay]
    weekly: list[RatePoint]
    monthly: list[RatePoint]
    weekday_rates: list[float]


class CheckInIn(BaseModel):
    day: date | None = None


class CheckInOut(BaseModel):
    habit_id: int
    day: date
    done: bool
    streak: StreakOut


# ---------- metas ----------
class GoalBase(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=280)
    habit_id: int | None = None
    target: int = Field(ge=1, le=100_000)
    unit: str = Field(default="vezes", min_length=1, max_length=20)
    deadline: date


class GoalCreate(GoalBase):
    start_date: date | None = None
    progress: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def _datas(self) -> Self:
        if self.start_date and self.deadline < self.start_date:
            raise ValueError("O prazo precisa ser depois da data de início.")
        return self


class GoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=80)
    description: str | None = Field(default=None, max_length=280)
    target: int | None = Field(default=None, ge=1, le=100_000)
    unit: str | None = Field(default=None, min_length=1, max_length=20)
    deadline: date | None = None
    progress: int | None = Field(default=None, ge=0)


GoalStatus = Literal["em_andamento", "concluida", "atrasada"]


class GoalOut(BaseModel):
    id: int
    title: str
    description: str
    habit_id: int | None
    habit_name: str | None
    target: int
    progress: int
    unit: str
    start_date: date
    deadline: date
    percent: float
    expected_percent: float
    days_left: int
    status: GoalStatus


# ---------- estatísticas e conquistas ----------
class TodayHabit(BaseModel):
    id: int
    name: str
    icon: str
    color: str
    frequency: Frequency
    times_per_week: int
    done: bool
    scheduled: bool
    week_done: int
    streak: StreakOut


class TodayOut(BaseModel):
    day: date
    habits: list[TodayHabit]
    done: int
    scheduled: int


class HabitRate(BaseModel):
    id: int
    name: str
    icon: str
    color: str
    rate: float
    done: int
    expected: int


class DayPoint(BaseModel):
    day: date
    done: int
    scheduled: int
    rate: float


class OverviewOut(BaseModel):
    period: Literal["week", "month"]
    start: date
    end: date
    rate: float
    previous_rate: float
    checkins: int
    perfect_days: int
    active_habits: int
    best_current_streak: int
    days: list[DayPoint]
    habits: list[HabitRate]
    months: list[RatePoint]


class AchievementOut(BaseModel):
    code: str
    title: str
    description: str
    icon: str
    unlocked: bool
    progress: int
    target: int
