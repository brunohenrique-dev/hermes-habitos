import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodayPage } from './TodayPage'
import { overview, today } from '../test/fixtures'
import { loginAs, mockApi, renderApp } from '../test/utils'

describe('<TodayPage />', () => {
  beforeEach(() => loginAs())

  it('mostra o progresso do dia, os hábitos previstos e os de folga', async () => {
    mockApi({ 'GET /api/today': { body: today }, 'GET /api/stats/overview': { body: overview() } })
    renderApp(<TodayPage />)
    expect(await screen.findByText('1/2')).toBeInTheDocument()
    expect(screen.getByText('Faltam 1 hábito')).toBeInTheDocument()
    expect(screen.getByText('De folga hoje')).toBeInTheDocument()
    expect(screen.getByText('Treino de força')).toBeInTheDocument()
    expect(await screen.findByText('75%')).toBeInTheDocument()
    expect(screen.getByText('▲ 15% vs. anterior')).toBeInTheDocument()
  })

  it('marca um hábito na hora (otimista) e chama a API', async () => {
    let estado = today
    const { calls } = mockApi({
      'GET /api/today': () => estado,
      'GET /api/stats/overview': { body: overview() },
      'POST /api/habits/2/checkins': () => {
        estado = { ...today, done: 2, habits: today.habits.map((h) => (h.id === 2 ? { ...h, done: true } : h)) }
        return { habit_id: 2, day: '2026-11-24', done: true, streak: { current: 5, best: 12, unit: 'dias' } }
      },
    })
    renderApp(<TodayPage />)
    const botao = await screen.findByRole('button', { name: 'Marcar Ler 20 páginas como feito' })
    await userEvent.click(botao)
    expect(await screen.findByText('Dia perfeito!')).toBeInTheDocument()
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true))
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ day: '2026-11-24' })
    expect(await screen.findByText(/"Ler 20 páginas" feito! Sequência: 5 dias/)).toBeInTheDocument()
  })

  it('desfaz a marcação se a API falhar', async () => {
    mockApi({
      'GET /api/today': { body: today },
      'GET /api/stats/overview': { body: overview() },
      'DELETE /api/habits/1/checkins/2026-11-24': { status: 500, body: { detail: 'falhou' } },
    })
    renderApp(<TodayPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Desmarcar Beber água' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Desmarcar Beber água' })).toHaveAttribute('aria-pressed', 'true'))
  })

  it('sem hábitos, convida a criar o primeiro', async () => {
    mockApi({ 'GET /api/today': { body: { day: '2026-11-24', habits: [], done: 0, scheduled: 0 } }, 'GET /api/stats/overview': { body: overview() } })
    renderApp(<TodayPage />)
    expect(await screen.findByText('Comece pelo primeiro hábito')).toBeInTheDocument()
  })

  it('mostra erro se a API estiver fora do ar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    renderApp(<TodayPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor')
  })
})
