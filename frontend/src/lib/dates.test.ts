import { addDays, formatBR, formatLong, formatShort, greeting, parseISO, percent, plural, toISO, weekdayMon0 } from './dates'

describe('datas', () => {
  it('converte ida e volta sem mudar o dia por causa do fuso', () => {
    expect(toISO(parseISO('2026-11-24'))).toBe('2026-11-24')
  })
  it('soma dias atravessando meses e anos', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('usa segunda = 0 e domingo = 6, como a API', () => {
    expect(weekdayMon0('2026-11-23')).toBe(0)
    expect(weekdayMon0('2026-11-29')).toBe(6)
  })
  it('formata em português', () => {
    expect(formatShort('2026-11-24')).toBe('24 de nov')
    expect(formatBR('2026-11-24')).toBe('24/11/2026')
    expect(formatLong('2026-11-24')).toMatch(/^Terça-feira, 24 de novembro/)
  })
  it('cumprimenta conforme a hora', () => {
    expect(greeting(3)).toBe('Boa noite')
    expect(greeting(9)).toBe('Bom dia')
    expect(greeting(15)).toBe('Boa tarde')
    expect(greeting(21)).toBe('Boa noite')
  })
  it('porcentagem e plural', () => {
    expect(percent(0.786)).toBe('79%')
    expect(plural(1, 'dia')).toBe('1 dia')
    expect(plural(3, 'dia')).toBe('3 dias')
    expect(plural(2, 'hábito ativo', 'hábitos ativos')).toBe('2 hábitos ativos')
  })
})
