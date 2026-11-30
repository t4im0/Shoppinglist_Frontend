import { beforeEach, describe, expect, it, vi } from 'vitest'
import router from '../src/router'
import { anmelden, oktaAuth } from '../src/auth/okta'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

beforeEach(() => vi.clearAllMocks())

describe('Router: geschützte Seiten', () => {
  it('schickt Abgemeldete zum Login und merkt sich den Einladungslink als Ziel', async () => {
    oktaAuth.isAuthenticated.mockResolvedValueOnce(false)
    await router.push('/einladung/abc')
    expect(anmelden).toHaveBeenCalledWith('/einladung/abc')
  })

  it('lässt die Startseite (Hauptmenü) ohne Login zu', async () => {
    await router.push('/')
    expect(anmelden).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/')
  })
})
