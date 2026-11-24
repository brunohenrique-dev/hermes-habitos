import { ApiError, api, errorMessage, tokenStore } from './api'
import { mockApi } from '../test/utils'

describe('cliente da API', () => {
  it('traduz o "detail" do FastAPI em mensagem legível', () => {
    expect(errorMessage('E-mail ou senha incorretos.')).toBe('E-mail ou senha incorretos.')
    expect(errorMessage([{ msg: 'Value error, Escolha pelo menos um dia da semana.' }])).toBe('Escolha pelo menos um dia da semana.')
    expect(errorMessage([{}])).toBe('Dados inválidos.')
    expect(errorMessage(undefined)).toMatch(/Algo deu errado/)
  })

  it('envia o token e o JSON', async () => {
    tokenStore.set('abc')
    const { calls } = mockApi({ 'POST /api/habits': () => ({ id: 1 }) })
    await api.createHabit({ name: 'X', description: '', icon: 'sparkles', color: 'mint', frequency: 'daily', times_per_week: 1, days_of_week: [] })
    expect(calls[0].headers.get('Authorization')).toBe('Bearer abc')
    expect(calls[0].headers.get('Content-Type')).toBe('application/json')
    expect(calls[0].body).toMatchObject({ name: 'X' })
  })

  it('apaga o token e avisa o app quando a sessão expira', async () => {
    tokenStore.set('velho')
    const ouvinte = vi.fn()
    window.addEventListener('hermes:logout', ouvinte)
    mockApi({ 'GET /api/today': { status: 401, body: { detail: 'Sessão inválida' } } })
    await expect(api.today()).rejects.toMatchObject({ status: 401, message: 'Sessão inválida' })
    expect(tokenStore.get()).toBeNull()
    expect(ouvinte).toHaveBeenCalled()
    window.removeEventListener('hermes:logout', ouvinte)
  })

  it('trata 204 e erro de rede', async () => {
    mockApi({ 'DELETE /api/goals/1': { status: 204 } })
    await expect(api.deleteGoal(1)).resolves.toBeUndefined()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')))
    const erro = await api.goals().catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ApiError)
    expect((erro as ApiError).message).toMatch(/servidor/)
  })

  it('monta as URLs com parâmetros', async () => {
    const { calls } = mockApi({ 'GET /api/habits': () => [], 'GET /api/stats/overview': () => ({}), 'GET /api/stats/heatmap': () => [],
      'DELETE /api/habits/3/checkins/2026-11-20': () => ({}), 'POST /api/habits/3/checkins': () => ({}) })
    await api.habits(true)
    await api.overview('month')
    await api.heatmap(90)
    await api.undoCheckIn(3, '2026-11-20')
    await api.checkIn(3)
    expect(calls.map((c) => c.path)).toEqual([
      '/api/habits?include_archived=true', '/api/stats/overview?period=month', '/api/stats/heatmap?days=90',
      '/api/habits/3/checkins/2026-11-20', '/api/habits/3/checkins',
    ])
    expect(calls[4].body).toEqual({})
  })
})
