import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { HabitDetailPage } from './HabitDetailPage'
import { habit, heatmap } from '../test/fixtures'
import { loginAs, mockApi, renderApp } from '../test/utils'
import type { HabitDetail } from '../lib/types'

const detalhe: HabitDetail = {
  ...habit({ id: 3, name: 'Estudar programação' }),
  heatmap: heatmap(30).map((d, i) => ({ ...d, done: i % 2, scheduled: 1 })),
  weekly: [{ label: '16/11', start: '2026-11-16', rate: 1, done: 7, expected: 7 }],
  monthly: [{ label: 'nov/26', start: '2026-11-01', rate: 0.9, done: 20, expected: 22 }],
  weekday_rates: [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4],
}

describe('<HabitDetailPage />', () => {
  it('mostra os números do hábito e marca um dia antigo no heatmap', async () => {
    loginAs()
    const { calls } = mockApi({
      'GET /api/habits/3': { body: detalhe },
      'POST /api/habits/3/checkins': (b) => ({ habit_id: 3, day: (b as { day: string }).day, done: true, streak: detalhe.streak }),
    })
    renderApp(<Routes><Route path="/habitos/:id" element={<HabitDetailPage />} /></Routes>, '/habitos/3')
    expect(await screen.findByRole('heading', { name: 'Estudar programação' })).toBeInTheDocument()
    expect(screen.getByText('Todos os dias')).toBeInTheDocument()
    expect(screen.getByText('50')).toBeInTheDocument()
    await userEvent.click(screen.getByLabelText('26 de out: não feito'))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ day: '2026-10-26' }))
    expect(await screen.findByText('26 de out marcado.')).toBeInTheDocument()
  })
})
