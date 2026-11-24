import { Sparkles } from 'lucide-react'
import { HABIT_COLORS, colorHex, frequencyLabel, heatLevel, iconFor } from './habitStyle'

describe('estilo dos hábitos', () => {
  it('só usa tons de verde', () => {
    for (const { hex } of Object.values(HABIT_COLORS)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      expect(g).toBeGreaterThan(r)
      expect(g).toBeGreaterThan(b)
    }
  })
  it('tem valores padrão para ícone e cor desconhecidos', () => {
    expect(iconFor('nao-existe')).toBe(Sparkles)
    expect(colorHex('roxo')).toBe(HABIT_COLORS.emerald.hex)
  })
  it('descreve a frequência', () => {
    expect(frequencyLabel('daily', 1, [])).toBe('Todos os dias')
    expect(frequencyLabel('weekly', 3, [])).toBe('3x por semana')
    expect(frequencyLabel('specific_days', 1, [0, 2, 4])).toBe('Seg, Qua, Sex')
    expect(frequencyLabel('specific_days', 1, [0, 1, 2, 3, 4])).toBe('Dias úteis')
  })
  it('calcula o nível do heatmap', () => {
    expect(heatLevel(0, 5)).toBe(0)
    expect(heatLevel(1, 5)).toBe(1)
    expect(heatLevel(2, 5)).toBe(2)
    expect(heatLevel(4, 5)).toBe(3)
    expect(heatLevel(5, 5)).toBe(4)
    expect(heatLevel(1, 0)).toBe(4) // hábito semanal feito num dia sem previstos
  })
})
