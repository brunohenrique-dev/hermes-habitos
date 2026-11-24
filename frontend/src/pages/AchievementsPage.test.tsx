import { screen } from '@testing-library/react'
import { AchievementsPage } from './AchievementsPage'
import { achievements } from '../test/fixtures'
import { loginAs, mockApi, renderApp } from '../test/utils'

describe('<AchievementsPage />', () => {
  it('separa conquistas desbloqueadas e mostra o progresso das bloqueadas', async () => {
    loginAs()
    mockApi({ 'GET /api/achievements': { body: achievements } })
    const { container } = renderApp(<AchievementsPage />)
    expect(await screen.findByText('1 de 2 desbloqueadas')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-unlocked="true"]')).toHaveLength(1)
    expect(screen.getByText('79 / 80')).toBeInTheDocument()
    expect(screen.getByLabelText('Bloqueada')).toBeInTheDocument()
  })
})
