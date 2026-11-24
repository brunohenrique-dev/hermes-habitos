import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { AuthPage } from './AuthPage'
import { USER, mockApi, renderApp } from '../test/utils'

const telas = (
  <Routes>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/cadastro" element={<AuthPage mode="register" />} />
    <Route path="/" element={<p>Página inicial</p>} />
  </Routes>
)

describe('<AuthPage />', () => {
  it('entra com a conta demo e guarda o token', async () => {
    const { calls } = mockApi({ 'POST /api/auth/login': () => ({ access_token: 'tok', token_type: 'bearer', user: USER }) })
    renderApp(telas, '/login')
    await userEvent.click(screen.getByRole('button', { name: 'Explorar com a conta demo' }))
    expect(await screen.findByText('Página inicial')).toBeInTheDocument()
    expect(calls[0].body).toEqual({ email: 'demo@hermes.dev', password: 'hermes123' })
    expect(localStorage.getItem('hermes.token')).toBe('tok')
  })

  it('mostra o erro da API quando a senha está errada', async () => {
    mockApi({ 'POST /api/auth/login': { status: 401, body: { detail: 'E-mail ou senha incorretos.' } } })
    renderApp(telas, '/login')
    await userEvent.type(screen.getByLabelText('E-mail'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'errada')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('cadastro valida nome e senha antes de chamar a API', async () => {
    const { calls } = mockApi({ 'POST /api/auth/register': () => ({ access_token: 't', token_type: 'bearer', user: USER }) })
    renderApp(telas, '/cadastro')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Informe seu nome.')
    await userEvent.type(screen.getByLabelText('Nome'), 'Bruno')
    await userEvent.type(screen.getByLabelText('E-mail'), 'bruno@exemplo.com')
    await userEvent.type(screen.getByLabelText('Senha'), '123')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('pelo menos 6')
    await userEvent.type(screen.getByLabelText('Senha'), '456')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(await screen.findByText('Página inicial')).toBeInTheDocument()
    expect(calls[0].body).toEqual({ name: 'Bruno', email: 'bruno@exemplo.com', password: '123456' })
  })
})
