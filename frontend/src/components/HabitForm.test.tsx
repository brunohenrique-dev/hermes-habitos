import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HabitForm } from './HabitForm'
import { habit } from '../test/fixtures'

describe('<HabitForm />', () => {
  it('exige um nome', async () => {
    const onSubmit = vi.fn()
    render(<HabitForm onSubmit={onSubmit} onCancel={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Criar hábito' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Dê um nome para o hábito.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('cria um hábito diário com ícone e tom de verde', async () => {
    const onSubmit = vi.fn()
    render(<HabitForm onSubmit={onSubmit} onCancel={() => {}} />)
    await userEvent.type(screen.getByLabelText('Nome'), '  Beber água ')
    await userEvent.click(screen.getByRole('button', { name: 'Água' }))
    await userEvent.click(screen.getByRole('button', { name: 'Menta' }))
    await userEvent.click(screen.getByRole('button', { name: 'Criar hábito' }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Beber água', description: '', icon: 'droplets', color: 'mint', frequency: 'daily', times_per_week: 1, days_of_week: [],
    })
  })

  it('dias fixos: escolhe dias e não deixa salvar sem nenhum', async () => {
    const onSubmit = vi.fn()
    render(<HabitForm onSubmit={onSubmit} onCancel={() => {}} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'Treino')
    await userEvent.click(screen.getByRole('button', { name: /Dias fixos/ }))
    for (const d of ['Seg', 'Qua', 'Sex']) await userEvent.click(screen.getByRole('button', { name: d }))
    await userEvent.click(screen.getByRole('button', { name: 'Criar hábito' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha pelo menos um dia.')
    await userEvent.click(screen.getByRole('button', { name: 'Ter' }))
    await userEvent.click(screen.getByRole('button', { name: 'Qui' }))
    await userEvent.click(screen.getByRole('button', { name: 'Criar hábito' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ frequency: 'specific_days', days_of_week: [1, 3] }))
  })

  it('semanal: usa o número de vezes por semana', async () => {
    const onSubmit = vi.fn()
    render(<HabitForm onSubmit={onSubmit} onCancel={() => {}} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'Correr')
    await userEvent.click(screen.getByRole('button', { name: /Semanal/ }))
    expect(screen.getByText('3x')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Criar hábito' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ frequency: 'weekly', times_per_week: 3, days_of_week: [] }))
  })

  it('edita um hábito existente e mostra erro da API', async () => {
    const onSubmit = vi.fn()
    const onCancel = vi.fn()
    render(<HabitForm habit={habit()} error="Nome já usado" onSubmit={onSubmit} onCancel={onCancel} />)
    expect(screen.getByLabelText('Nome')).toHaveValue('Ler 20 páginas')
    expect(screen.getByRole('alert')).toHaveTextContent('Nome já usado')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ler 20 páginas', icon: 'book-open' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalled()
  })
})
