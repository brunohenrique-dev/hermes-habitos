import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="py-24 text-center">
      <p className="text-6xl font-bold text-brand-500">404</p>
      <h1 className="mt-4 text-xl font-semibold">Página não encontrada</h1>
      <Link to="/" className="btn-primary mt-6">Voltar para hoje</Link>
    </div>
  )
}
