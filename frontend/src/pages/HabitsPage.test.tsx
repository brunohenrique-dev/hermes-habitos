import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HabitsPage } from './HabitsPage'
import { habit } from '../test/fixtures'
import { loginAs, mockApi, renderApp } from '../test/utils'

describe('<HabitsPage />', () => {
  beforeEach(() => loginAs())

  it('lista os hábitos com sequência, recorde e conclusão', async () => {
    mockApi({ 'GET /api/habits': { body: [habit()] } })
    renderApp(<HabitsPage />)
    expect(await screen.findByText('Ler 20 páginas')).toBeInTheDocument()
    expect(screen.getByText('1 hábito ativo')).toBeInTheDocument()
    expect(screen.getByText('4 dias')).toBeInTheDocument()
    expect(screen.getByText('12 dias')).toBeInTheDocument()
    expect(screen.getByText('80%')).toBeInTheDocument()
  })

  it('cria um hábito pelo modal', async () => {
    const { calls } = mockApi({ 'GET /api/habits': { body: [] }, 'POST /api/habits': (b) => habit({ id: 9, ...(b as object) }) })
    renderApp(<HabitsPage />)
    expect(await screen.findByText('Nenhum hábito ainda')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Novo hábito/ }))
    const dialog = screen.getByRole('dialog', { name: 'Novo hábito' })
    await userEvent.type(within(dialog).getByLabelText('Nome'), 'Meditar')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Criar hábito' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ name: 'Meditar', frequency: 'daily' })
    expect(await screen.findByText('Hábito criado! Bora começar.')).toBeInTheDocument()
  })

  it('arquiva, mostra arquivados e exclui com confirmação', async () => {
    const { calls } = mockApi({
      'GET /api/habits': { body: [habit()] },
      'GET /api/habits?include_archived=true': { body: [habit(), habit({ id: 2, name: 'Antigo', archived: true })] },
      'PATCH /api/habits/1': (b) => habit(b as object),
      'DELETE /api/habits/1': { status: 204 },
    })
    renderApp(<HabitsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Arquivar Ler 20 páginas' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ archived: true }))
    await userEvent.click(screen.getByLabelText('Mostrar arquivados'))
    expect(await screen.findByText('Antigo')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Excluir Ler 20 páginas' })[0])
    const dialog = screen.getByRole('dialog', { name: 'Excluir hábito?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE')).toBe(true))
  })

  it('edita um hábito', async () => {
    const { calls } = mockApi({ 'GET /api/habits': { body: [habit()] }, 'PATCH /api/habits/1': (b) => habit(b as object) })
    renderApp(<HabitsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Ler 20 páginas' }))
    const nome = within(screen.getByRole('dialog')).getByLabelText('Nome')
    await userEvent.clear(nome)
    await userEvent.type(nome, 'Ler 30 páginas')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toMatchObject({ name: 'Ler 30 páginas' }))
  })
})
