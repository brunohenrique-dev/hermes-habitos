import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { achievements, goals, habit, heatmap, overview, today } from './test/fixtures'
import { loginAs, mockApi, renderApp } from './test/utils'

const API = {
  'GET /api/today': { body: today },
  'GET /api/stats/overview?period=week': { body: overview('week') },
  'GET /api/stats/overview?period=month': { body: { ...overview('month'), start: '2026-11-01', end: '2026-11-30' } },
  'GET /api/stats/heatmap': { body: heatmap(60) },
  'GET /api/habits': { body: [habit(), habit({ id: 2, name: 'Correr', frequency: 'weekly', times_per_week: 2, icon: 'footprints',
    streak: { current: 1, best: 4, unit: 'semanas' } })] },
  'GET /api/goals': { body: goals },
  'GET /api/achievements': { body: achievements },
}

describe('<App /> (rotas)', () => {
  it('sem login, manda para a tela de entrar', () => {
    mockApi({})
    renderApp(<App />, '/metas')
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('logado, a tela de login volta para o início', async () => {
    loginAs()
    mockApi(API)
    renderApp(<App />, '/login')
    expect(await screen.findByText(/Bruno!/)).toBeInTheDocument()
  })

  it('navega pelo menu e sai da conta', async () => {
    loginAs()
    mockApi(API)
    renderApp(<App />, '/')
    expect(await screen.findByText('Faltam 1 hábito')).toBeInTheDocument()
    const menu = screen.getByRole('navigation', { name: 'Principal' })
    await userEvent.click(within(menu).getByRole('link', { name: 'Conquistas' }))
    expect(await screen.findByText('1 de 2 desbloqueadas')).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('link', { name: 'Estatísticas' }))
    expect(await screen.findByText('Ranking dos hábitos')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Sair' })[0])
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(localStorage.getItem('hermes.token')).toBeNull()
  })

  it('rota desconhecida mostra 404', async () => {
    loginAs()
    mockApi(API)
    renderApp(<App />, '/nao-existe')
    expect(await screen.findByText('Página não encontrada')).toBeInTheDocument()
  })
})

import { within } from '@testing-library/react'
