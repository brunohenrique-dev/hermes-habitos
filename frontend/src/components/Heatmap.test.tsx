import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Heatmap } from './Heatmap'
import { heatmap } from '../test/fixtures'

describe('<Heatmap />', () => {
  it('desenha um quadrado por dia com o nível certo', () => {
    const { container } = render(<Heatmap days={heatmap(30)} />)
    const cells = container.querySelectorAll('rect[data-level]')
    expect(cells).toHaveLength(30)
    expect(cells[0].getAttribute('data-level')).toBe('0')
    expect(cells[2].getAttribute('data-level')).toBe('4')
    expect(screen.getByText('30 check-ins no período')).toBeInTheDocument()
    expect(screen.getByLabelText('27 de out: 1 de 2 hábitos')).toBeInTheDocument()
  })

  it('permite clicar (e usar o teclado) para marcar dias no modo hábito', async () => {
    const onDayClick = vi.fn()
    render(<Heatmap mode="habito" onDayClick={onDayClick}
      days={[{ day: '2026-11-23', done: 1, scheduled: 1 }, { day: '2026-11-24', done: 0, scheduled: 1 }, { day: '2026-11-25', done: 0, scheduled: 0 }]} />)
    await userEvent.click(screen.getByLabelText('24 de nov: não feito'))
    expect(onDayClick).toHaveBeenCalledWith({ day: '2026-11-24', done: 0, scheduled: 1 })
    screen.getByLabelText('23 de nov: feito').focus()
    await userEvent.keyboard('{Enter}')
    expect(onDayClick).toHaveBeenCalledTimes(2)
    expect(screen.getByLabelText('25 de nov: dia de folga')).toBeInTheDocument()
  })

  it('não renderiza nada sem dados', () => {
    const { container } = render(<Heatmap days={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
