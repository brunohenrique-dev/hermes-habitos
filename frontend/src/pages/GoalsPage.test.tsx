import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GoalsPage } from './GoalsPage'
import { goals } from '../test/fixtures'
import { loginAs, mockApi, renderApp } from '../test/utils'

describe('<GoalsPage />', () => {
  beforeEach(() => loginAs())

  it('mostra metas com status, progresso e ritmo', async () => {
    mockApi({ 'GET /api/goals': { body: goals }, 'GET /api/habits': { body: [] } })
    renderApp(<GoalsPage />)
    expect(await screen.findByText('Terminar o curso de React')).toBeInTheDocument()
    expect(screen.getByText('1 de 3 concluídas')).toBeInTheDocument()
    expect(screen.getByText('Concluída')).toBeInTheDocument()
    expect(screen.getByText('Prazo encerrado')).toBeInTheDocument()
    expect(screen.getByText('Você está adiantado em relação ao prazo.')).toBeInTheDocument()
    expect(screen.getByText('Meta batida. Parabéns!')).toBeInTheDocument()
  })

  it('aumenta o progresso de uma meta manual', async () => {
    const { calls } = mockApi({
      'GET /api/goals': { body: goals },
      'GET /api/habits': { body: [] },
      'PATCH /api/goals/1': () => ({ ...goals[0], progress: 28 }),
    })
    renderApp(<GoalsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Aumentar progresso de Terminar o curso de React' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ progress: 28 }))
    expect(screen.queryByRole('button', { name: 'Aumentar progresso de Meditar 20 vezes' })).not.toBeInTheDocument()
  })

  it('cria uma meta pelo modal', async () => {
    const { calls } = mockApi({
      'GET /api/goals': { body: [] },
      'GET /api/habits': { body: [] },
      'POST /api/goals': (b) => ({ ...goals[0], ...(b as object), id: 5 }),
    })
    renderApp(<GoalsPage />)
    expect(await screen.findByText('Nenhuma meta ainda')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Nova meta/ }))
    const dialog = screen.getByRole('dialog', { name: 'Nova meta' })
    await userEvent.type(within(dialog).getByLabelText('Título'), 'Ler 12 livros')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Criar meta' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ title: 'Ler 12 livros', target: 30 }))
  })

  it('confirma antes de excluir', async () => {
    const { calls } = mockApi({ 'GET /api/goals': { body: goals }, 'GET /api/habits': { body: [] }, 'DELETE /api/goals/2': { status: 204 } })
    renderApp(<GoalsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Meditar 20 vezes' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/goals/2')).toBe(true))
  })
})
