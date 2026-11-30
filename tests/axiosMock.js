import { vi } from 'vitest'

// Ersatz für axios: es gehen keine echten HTTP-Anfragen raus, jeder Test legt die Antworten selbst fest
export default {
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}
