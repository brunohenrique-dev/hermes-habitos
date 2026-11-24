import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { ToastProvider } from '../components/Toast'
import { AuthProvider } from '../lib/auth'
import type { User } from '../lib/types'

export const USER: User = { id: 1, name: 'Bruno Henrique', email: 'bruno@exemplo.com' }

export function loginAs(user: User = USER) {
  localStorage.setItem('hermes.token', 'token-de-teste')
  localStorage.setItem('hermes.user', JSON.stringify(user))
}

type Handler = (body: unknown, url: URL) => unknown
type Route = { status?: number; body?: unknown } | Handler

/** Substitui o fetch por respostas falsas: { 'GET /api/today': {...}, 'POST /api/habits': fn }. */
export function mockApi(routes: Record<string, Route>) {
  const calls: { method: string; path: string; body: unknown; headers: Headers }[] = []
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost')
    const method = (init.method ?? 'GET').toUpperCase()
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, path: url.pathname + url.search, body, headers: new Headers(init.headers) })
    const full = `${method} ${url.pathname}${url.search}`
    // primeiro a rota exata (com ?parâmetros); se não houver, só o caminho
    const key = full in routes ? full : `${method} ${url.pathname}` in routes ? `${method} ${url.pathname}` : undefined
    if (!key) return new Response(JSON.stringify({ detail: `rota não mockada: ${method} ${url.pathname}` }), { status: 404 })
    const route = routes[key]
    if (typeof route === 'function') return new Response(JSON.stringify(route(body, url)), { status: 200 })
    if (route.status === 204) return new Response(null, { status: 204 })
    return new Response(JSON.stringify(route.body ?? {}), { status: route.status ?? 200 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return { calls, fetchMock }
}

export function renderApp(ui: ReactElement, route = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <ToastProvider>{ui}</ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
