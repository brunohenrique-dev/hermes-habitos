/** Datas sempre no formato AAAA-MM-DD, interpretadas no fuso local (sem surpresas com UTC). */

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toISO(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Dia da semana com segunda = 0 ... domingo = 6 (igual à API). */
export function weekdayMon0(iso: string): number {
  return (parseISO(iso).getDay() + 6) % 7
}

export const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const WEEKDAYS_LETTER = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
export const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function formatLong(iso: string): string {
  const s = parseISO(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function formatShort(iso: string): string {
  const d = parseISO(iso)
  return `${d.getDate()} de ${MONTHS_SHORT[d.getMonth()]}`
}

export function formatBR(iso: string): string {
  return parseISO(iso).toLocaleDateString('pt-BR')
}

export function greeting(hour: number): string {
  if (hour < 5) return 'Boa noite'
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function percent(rate: number): string {
  return `${Math.round(rate * 100)}%`
}

export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForm}`
}
