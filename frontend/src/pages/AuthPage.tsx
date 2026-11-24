import { Flame, LineChart, Target, Trophy } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ErrorBox, Logo } from '../components/ui'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { DEMO } from '../lib/demo'


const DESTAQUES = [
  { icon: Flame, text: 'Sequências que motivam a não quebrar a corrente' },
  { icon: LineChart, text: 'Heatmap e gráficos da sua constância' },
  { icon: Target, text: 'Metas com prazo que avançam sozinhas' },
  { icon: Trophy, text: 'Conquistas para comemorar cada marco' },
]

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      navigate('/', { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'register') {
      if (name.trim().length < 2) return setError('Informe seu nome.')
      if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.')
      return run(() => register(name.trim(), email, password))
    }
    return run(() => login(email, password))
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -top-32 -right-32 size-[32rem] rounded-full bg-brand-500/10 blur-3xl" />
        <div className="flex items-center gap-3">
          <Logo size={44} />
          <span className="text-2xl font-bold tracking-tight">Hermes</span>
        </div>
        <div className="relative">
          <h1 className="text-5xl leading-[1.05] font-bold tracking-tight">
            Pequenos passos,<br />
            <span className="text-brand-400">todos os dias.</span>
          </h1>
          <p className="mt-5 max-w-md text-muted">
            Como o mensageiro dos deuses, o Hermes leva você mais longe com constância: acompanhe hábitos, veja sua
            evolução e bata suas metas.
          </p>
          <ul className="mt-8 space-y-3">
            {DESTAQUES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand-500/10 text-brand-400">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-faint">Projeto de portfólio · React + TypeScript + FastAPI</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo size={40} />
            <span className="text-2xl font-bold">Hermes</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{mode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login' ? 'Que bom te ver de novo.' : 'Leva menos de um minuto.'}
          </p>
          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            {mode === 'register' && (
              <div>
                <label className="label" htmlFor="name">Nome</label>
                <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">E-mail</label>
              <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="password">Senha</label>
              <input id="password" className="input" type="password" value={password}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <ErrorBox message={error} />}
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          </form>
          {mode === 'login' && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs text-faint">
                <span className="h-px flex-1 bg-line" /> ou <span className="h-px flex-1 bg-line" />
              </div>
              <button className="btn-ghost w-full" disabled={busy} onClick={() => run(() => login(DEMO.email, DEMO.password))}>
                Explorar com a conta demo
              </button>
              <p className="mt-2 text-center text-xs text-faint">{DEMO.email} · {DEMO.password}</p>
            </>
          )}
          <p className="mt-8 text-center text-sm text-muted">
            {mode === 'login' ? (
              <>Ainda não tem conta? <Link className="font-semibold text-brand-400 hover:underline" to="/cadastro">Cadastre-se</Link></>
            ) : (
              <>Já tem conta? <Link className="font-semibold text-brand-400 hover:underline" to="/login">Entrar</Link></>
            )}
          </p>
        </div>
      </section>
    </div>
  )
}
