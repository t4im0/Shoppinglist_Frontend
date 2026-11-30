import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import axios from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import MarktAnsichtView from '../src/views/MarktAnsichtView.vue'
import { listen } from '../src/data/store'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

let wrapper

async function anzeigen() {
  const leer = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/maerkte', component: leer }, { path: '/maerkte/:id', component: leer }],
  })
  router.push('/maerkte/1')
  await router.isReady()
  wrapper = mount(MarktAnsichtView, { global: { plugins: [router] } })
}

beforeEach(() => {
  vi.resetAllMocks()
  listen.splice(0)
  listen.push({
    id: 1, name: 'Wocheneinkauf', owner: 'timo@example.com', mitglieder: [],
    produkte: [
      { id: 1, name: 'Brot', menge: 1, markt: '', notiz: '', erledigt: false },
      { id: 2, name: 'Milch', menge: 2, markt: 'Rewe', notiz: '', erledigt: false },
      { id: 3, name: 'Äpfel', menge: 6, markt: 'Aldi', notiz: '', erledigt: false },
    ],
  })
})

afterEach(() => wrapper?.unmount())

describe('MarktAnsichtView', () => {
  it('gruppiert die Produkte nach Markt, "Ohne Markt" am Ende', async () => {
    await anzeigen()
    expect(wrapper.findAll('h2').map((h) => h.text())).toEqual(['Aldi (1)', 'Rewe (1)', 'Ohne Markt (1)'])
  })

  it('beschriftet alle Abhak-Checkboxen für Screenreader', async () => {
    await anzeigen()
    expect(wrapper.findAll('input[type="checkbox"]').map((c) => c.attributes('aria-label'))).toEqual([
      'Äpfel als erledigt markieren', 'Milch als erledigt markieren', 'Brot als erledigt markieren',
    ])
  })

  it('speichert das Abhaken im Backend', async () => {
    axios.patch.mockResolvedValue({})
    await anzeigen()

    await wrapper.findAll('input[type="checkbox"]')[0].setValue(true) // Äpfel bei Aldi
    await flushPromises()

    expect(axios.patch).toHaveBeenCalledWith(
      'http://api.test/shoppinglists/1/produkte/3', { erledigt: true }, { headers: { Authorization: 'Bearer test-token' } },
    )
  })
})
