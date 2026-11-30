import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginCallbackView from '../src/views/LoginCallbackView.vue'
import { loginAbschliessen } from '../src/auth/okta'

vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

async function routerAuf(pfad) {
  const leer = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: leer },
      { path: '/login/callback', component: LoginCallbackView },
      { path: '/listen', component: leer },
      { path: '/listen/:id', component: leer },
    ],
  })
  router.push(pfad)
  await router.isReady()
  return router
}

describe('LoginCallbackView', () => {
  it('leitet nach dem Login zur ursprünglich angeforderten Seite weiter', async () => {
    loginAbschliessen.mockResolvedValueOnce('/listen/5')
    const router = await routerAuf('/login/callback?code=abc&state=xyz')
    mount(LoginCallbackView, { global: { plugins: [router] } })
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/listen/5')
  })

  it('leitet ohne bestimmte Zielseite ins Hauptmenü', async () => {
    loginAbschliessen.mockResolvedValueOnce('/')
    const router = await routerAuf('/login/callback?code=abc&state=xyz')
    mount(LoginCallbackView, { global: { plugins: [router] } })
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/')
  })

  it('zeigt einen Fehler, wenn die Anmeldung fehlschlägt', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    loginAbschliessen.mockRejectedValueOnce(new Error('state mismatch'))
    const router = await routerAuf('/login/callback')
    const wrapper = mount(LoginCallbackView, { global: { plugins: [router] } })
    await flushPromises()
    expect(wrapper.text()).toContain('Anmeldung fehlgeschlagen: state mismatch')
    expect(router.currentRoute.value.path).toBe('/login/callback')
  })
})
