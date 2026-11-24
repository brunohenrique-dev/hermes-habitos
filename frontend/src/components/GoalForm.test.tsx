import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GoalForm } from './GoalForm'
import { goals, habit } from '../test/fixtures'

describe('<GoalForm />', () => {
  it('valida título e alvo', async () => {
    const onSubmit = vi.fn()
    render(<GoalForm habits={[]} onSubmit={onSubmit} onCancel={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Criar meta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Dê um título')
    await userEvent.type(screen.getByLabelText('Título'), 'Correr')
    await userEvent.clear(screen.getByLabelText('Alvo'))
    await userEvent.type(screen.getByLabelText('Alvo'), '0')
    await userEvent.click(screen.getByRole('button', { name: 'Criar meta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('maior que zero')
    fireEvent.change(screen.getByLabelText('Alvo'), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('Prazo'), { target: { value: '' } })
    await userEvent.click(screen.getByRole('button', { name: 'Criar meta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha um prazo')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('cria meta ligada a um hábito', async () => {
    const onSubmit = vi.fn()
    render(<GoalForm habits={[habit({ id: 7, name: 'Correr' })]} onSubmit={onSubmit} onCancel={() => {}} />)
    await userEvent.type(screen.getByLabelText('Título'), 'Correr 30 vezes')
    await userEvent.selectOptions(screen.getByLabelText('Ligar a um hábito'), '7')
    fireEvent.change(screen.getByLabelText('Alvo'), { target: { value: '30' } })
    fireEvent.change(screen.getByLabelText('Unidade'), { target: { value: 'corridas' } })
    fireEvent.change(screen.getByLabelText('Prazo'), { target: { value: '2027-03-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Criar meta' }))
    expect(onSubmit).toHaveBeenCalledWith({ title: 'Correr 30 vezes', description: '', habit_id: 7, target: 30, unit: 'corridas', deadline: '2027-03-01' })
  })

  it('na edição não permite trocar o hábito', () => {
    render(<GoalForm goal={goals[0]} habits={[]} onSubmit={() => {}} onCancel={() => {}} />)
    expect(screen.getByLabelText('Título')).toHaveValue('Terminar o curso de React')
    expect(screen.queryByLabelText('Ligar a um hábito')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar meta' })).toBeInTheDocument()
  })
})
