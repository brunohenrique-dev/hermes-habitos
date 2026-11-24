import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StatsPage } from './StatsPage'
import { heatmap, overview } from '../test/fixtures'
import { loginAs, mockApi, renderApp } from '../test/utils'

describe('<StatsPage />', () => {
  it('alterna entre mês e semana', async () => {
    loginAs()
    mockApi({
      'GET /api/stats/overview?period=month': { body: { ...overview('month'), rate: 0.79, start: '2026-11-01', end: '2026-11-30' } },
      'GET /api/stats/overview?period=week': { body: overview('week') },
      'GET /api/stats/heatmap': { body: heatmap(30) },
    })
    renderApp(<StatsPage />)
    expect(await screen.findByText('79%')).toBeInTheDocument()
    expect(screen.getByText('1 de nov a 30 de nov')).toBeInTheDocument()
    expect(screen.getByText('Semana em andamento')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(await screen.findByText('30 check-ins no período')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Semana' }))
    expect(await screen.findByText('23 de nov a 29 de nov')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Semana' })).toHaveAttribute('aria-selected', 'true')
  })
})
