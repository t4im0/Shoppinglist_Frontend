import { ref } from 'vue'
import { vi } from 'vitest'

// Ersatz für src/auth/okta.js: kein echtes Okta, immer als timo@example.com angemeldet
export const ICH = 'timo@example.com'

export const oktaAuth = {
  token: { decode: () => ({ payload: { sub: ICH } }) },
  isAuthenticated: vi.fn(async () => true),
}
export const angemeldet = ref(true)
export const benutzer = ref({ email: ICH })
export const accessToken = () => 'test-token'
export const anmelden = vi.fn()
export const abmelden = vi.fn()
export const authStarten = vi.fn()
export const loginAbschliessen = vi.fn(async () => '/listen')
