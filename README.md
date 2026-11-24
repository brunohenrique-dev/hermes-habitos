<p align="center">
  <img src="docs/assets/logo.svg" alt="Hermes" width="300">
</p>

<p align="center">
  <b>Rastreador de hábitos e metas</b><br>
  Marque seus hábitos todos os dias, veja suas sequências crescerem e acompanhe suas metas com prazo.
</p>

<p align="center">
  <a href="../../actions/workflows/ci.yml"><img src="../../actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/React-19-22c55e?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-6-22c55e?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/FastAPI-Python%203.12%2B-22c55e?logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/testes-100%20passando-22c55e" alt="100 testes">
  <img src="https://img.shields.io/badge/licença-MIT-22c55e" alt="MIT">
</p>

> English summary [at the end](#english).

![Tela Hoje do Hermes](docs/screenshots/02-hoje.png)

## O que é

O **Hermes** (nome do mensageiro dos deuses gregos, o mais rápido do Olimpo) é um aplicativo web para
criar hábitos e cumprir metas. Você cadastra hábitos diários, semanais ou para dias fixos da semana,
marca o que fez a cada dia e o Hermes calcula **sequências (streaks)**, **taxa de conclusão**, mostra
um **heatmap estilo GitHub**, **gráficos** e **conquistas**.

É um projeto **full stack**: um front-end em **React + TypeScript** conversa com uma **API REST em
Python (FastAPI)**, com login por **JWT**, banco de dados **SQLite** (ou **Postgres**), **100 testes
automatizados**, **Docker** e **integração contínua** no GitHub Actions.

> Os dados da conta demo são **fictícios** e gerados automaticamente.

## Funcionalidades

| | |
|---|---|
| **Hábitos flexíveis** | Diário, *X vezes por semana* ou *dias fixos* (ex.: seg, qua, sex). Ícone e tom de verde para cada um. Editar, arquivar e excluir. |
| **Check-in em um toque** | A tela **Hoje** mostra só o que está previsto para o dia. A marcação aparece na hora (atualização otimista) e é desfeita se a API falhar. |
| **Sequências e recorde** | Sequência atual e recorde por hábito. Dias de folga não quebram a sequência, e o dia de hoje só conta quando você marca. |
| **Heatmap** | Calendário do último ano no estilo GitHub, geral e por hábito. No hábito, clique em um dia para marcar o que esqueceu de registrar. |
| **Gráficos** | Conclusão por dia, por semana (12 semanas), por mês (6 meses), ranking dos hábitos e melhores dias da semana. |
| **Metas com prazo** | Ligadas a um hábito (avançam sozinhas com os check-ins) ou manuais (botões + e −). Mostra se você está adiantado ou atrasado em relação ao prazo. |
| **Conquistas** | 10 conquistas com barra de progresso: *Semana de fogo*, *Mês imparável*, *Centurião*, *Dia perfeito*... |
| **Estatísticas** | Visão semanal e mensal com comparação com o período anterior e dias perfeitos. |
| **Contas** | Cadastro e login com senha criptografada (bcrypt) e token JWT. Cada usuário só vê os próprios dados. |
| **Visual** | Tema escuro em preto e verde, responsivo (celular e computador), tudo em português. |

## Telas

| Hábitos | Novo hábito |
|---|---|
| ![Hábitos](docs/screenshots/03-habitos.png) | ![Novo hábito](docs/screenshots/04-novo-habito.png) |
| **Detalhe do hábito** | **Metas** |
| ![Detalhe](docs/screenshots/05-detalhe-habito.png) | ![Metas](docs/screenshots/06-metas.png) |
| **Estatísticas do mês** | **Conquistas** |
| ![Estatísticas](docs/screenshots/08-estatisticas-mes.png) | ![Conquistas](docs/screenshots/09-conquistas.png) |
| **Login** | **Celular** |
| ![Login](docs/screenshots/01-login.png) | <img src="docs/screenshots/10-mobile-hoje.png" width="260"> |

## Como rodar

Pré-requisitos: **Python 3.12+** ([python.org](https://www.python.org/downloads/)) e **Node.js 22+**
([nodejs.org](https://nodejs.org/)).

**Atalho no Windows:** dê dois cliques em `iniciar-windows.bat`. Ele instala tudo na primeira vez e
abre a API e o site.

**Passo a passo** (dois terminais):

```bash
# Terminal 1: API (http://localhost:8000/docs)
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements-dev.txt
uvicorn app.main:app --reload

# Terminal 2: site (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173** e clique em **Explorar com a conta demo**
(`demo@hermes.dev` / `hermes123`).

Para recriar a conta demo com datas atualizadas: `python -m app.seed --reset` (dentro de `backend`).

### Com Docker

```bash
docker compose up --build        # site em http://localhost:8080 e API em http://localhost:8000
```

## Testes e qualidade

```bash
# API
cd backend
ruff check . && ruff format --check .   # estilo
mypy                                      # tipos (modo estrito)
pytest --cov                              # 51 testes, ~99% de cobertura

# Front
cd frontend
npm run lint && npm run typecheck
npm test                                  # 49 testes (Vitest + Testing Library)
npm run build
```

O GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) roda tudo isso a cada push,
audita as dependências (`pip-audit` e `npm audit`) e compila as imagens Docker.

## Arquitetura

```
hermes/
├── backend/                 API REST em Python
│   ├── app/
│   │   ├── main.py          cria o FastAPI, CORS e rotas
│   │   ├── models.py        tabelas (SQLModel): User, Habit, CheckIn, Goal
│   │   ├── schemas.py       entrada e saída validadas (Pydantic)
│   │   ├── security.py      bcrypt + JWT
│   │   ├── routers/         auth, habits, goals, stats
│   │   ├── services/
│   │   │   ├── streaks.py   regras puras: agenda, sequências e taxa de conclusão
│   │   │   ├── habits.py    casos de uso de hábitos e check-ins
│   │   │   ├── goals.py     metas e progresso
│   │   │   └── stats.py     hoje, visão semanal/mensal, heatmap e conquistas
│   │   └── seed.py          conta demo com ~5 meses de histórico
│   └── tests/               pytest
├── frontend/                React + TypeScript + Vite + Tailwind
│   └── src/
│       ├── pages/           Hoje, Hábitos, Detalhe, Metas, Estatísticas, Conquistas, Login
│       ├── components/      Heatmap (SVG), gráficos (Recharts), formulários, layout
│       ├── hooks/queries.ts TanStack Query: cache, recarga e atualização otimista
│       └── lib/             cliente da API, login, datas e estilos
├── docker-compose.yml
└── render.yaml              deploy da API no Render
```

**Principais rotas da API** (documentação interativa em `/docs`):

| Método | Rota | O que faz |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | Cria conta / entra (devolve o token JWT) |
| GET/POST | `/api/habits` | Lista / cria hábitos |
| GET/PATCH/DELETE | `/api/habits/{id}` | Detalhe com heatmap e gráficos / edita / exclui |
| POST/DELETE | `/api/habits/{id}/checkins` | Marca / desmarca um dia |
| GET | `/api/today` | Hábitos de hoje com status e sequência |
| GET | `/api/stats/overview?period=week\|month` | Estatísticas da semana ou do mês |
| GET | `/api/stats/heatmap` | Heatmap geral |
| GET | `/api/achievements` | Conquistas e progresso |
| GET/POST/PATCH/DELETE | `/api/goals` | Metas |

## Colocar online de graça

- **API no [Render](https://render.com)** (plano gratuito): *New > Blueprint* e aponte para o repositório;
  o `render.yaml` já tem tudo. Depois ajuste `CORS_ORIGINS` com o endereço do site.
- **Site na [Vercel](https://vercel.com)** ou **[Netlify](https://netlify.com)**: pasta raiz `frontend`,
  comando `npm run build`, pasta de saída `dist` e a variável `VITE_API_URL` com o endereço da API.

> No plano gratuito do Render a API "dorme" após 15 minutos sem uso (o primeiro acesso demora ~1 min)
> e o SQLite é apagado a cada novo deploy. A conta demo é recriada sozinha; para guardar dados de
> verdade use um Postgres gratuito (Neon, Supabase ou Render) em `DATABASE_URL`.

## Tecnologias

**Front:** React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Router, Recharts,
lucide-react, Vitest, Testing Library, ESLint.
**API:** Python 3.12+, FastAPI, SQLModel (SQLAlchemy + Pydantic), SQLite/Postgres, PyJWT, bcrypt,
pytest, ruff, mypy.
**Infra:** Docker, Docker Compose, Nginx, GitHub Actions, Render, Vercel/Netlify.

## Licença

[MIT](LICENSE) © 2026 Bruno Henrique. Projeto de portfólio desenvolvido com ajuda de IA.

---

## English

**Hermes** is a full-stack habit and goal tracker. React 19 + TypeScript + Tailwind front end, Python
FastAPI + SQLModel REST API with JWT auth, SQLite or Postgres. Features: daily, weekly and fixed-day
habits, one-tap check-ins with optimistic updates, current and best streaks, a GitHub-style heatmap,
completion charts, goals with deadlines (linked to a habit or manual), achievements, and weekly or
monthly stats. Includes 100 automated tests (pytest + Vitest), strict typing, linting, Docker Compose,
GitHub Actions CI and free deployment configs (Render + Vercel/Netlify). Demo login:
`demo@hermes.dev` / `hermes123`.
