import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import axios from 'axios'
import ListeDetailView from '../src/views/ListeDetailView.vue'
import { listen } from '../src/data/store'
import { testRouter } from './hilfen'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

const AUTH = { headers: { Authorization: 'Bearer test-token' } }
let wrapper

async function anzeigen() {
  wrapper = mount(ListeDetailView, { global: { plugins: [await testRouter('/listen/1')] } })
  return wrapper
}

beforeEach(() => {
  vi.resetAllMocks()
  listen.splice(0)
  listen.push({
    id: 1, name: 'Wocheneinkauf', owner: 'timo@example.com', mitglieder: [],
    produkte: [{ id: 5, name: 'Milch', menge: 2, markt: 'Rewe', notiz: 'laktosefrei', erledigt: false }],
  })
})

afterEach(() => wrapper?.unmount())

describe('ListeDetailView', () => {
  it('zeigt Name, Produkte mit Menge, Markt und Notiz', async () => {
    await anzeigen()
    expect(wrapper.find('h1').text()).toBe('Wocheneinkauf')
    const produkt = wrapper.find('li.produkt')
    expect(produkt.text()).toContain('2 × Milch')
    expect(produkt.text()).toContain('Rewe')
    expect(produkt.text()).toContain('laktosefrei')
  })

  it('fügt über den Dialog ein Produkt hinzu', async () => {
    axios.post.mockResolvedValue({ data: { id: 6, name: 'Brot', menge: 1, markt: '', notiz: '', erledigt: false } })
    await anzeigen()

    await wrapper.find('button.primaer').trigger('click') // "+ Produkt"
    const dialog = wrapper.find('.dialog')
    expect(dialog.text()).toContain('Produkt hinzufügen')
    await dialog.find('input').setValue('Brot')
    await dialog.trigger('submit')
    await flushPromises()

    expect(axios.post).toHaveBeenCalledWith(
      'http://api.test/shoppinglists/1/produkte',
      { name: 'Brot', menge: 1, markt: '', notiz: '' },
      AUTH,
    )
    expect(wrapper.find('.dialog').exists()).toBe(false)
    expect(wrapper.findAll('li.produkt')).toHaveLength(2)
  })

  it('beschriftet die Abhak-Checkbox für Screenreader', async () => {
    await anzeigen()
    expect(wrapper.find('input[type="checkbox"]').attributes('aria-label')).toBe('Milch als erledigt markieren')
  })

  it('hakt ein Produkt ab', async () => {
    axios.patch.mockResolvedValue({})
    await anzeigen()

    await wrapper.find('input[type="checkbox"]').setValue(true)
    await flushPromises()

    expect(axios.patch).toHaveBeenCalledWith('http://api.test/shoppinglists/1/produkte/5', { erledigt: true }, AUTH)
    expect(wrapper.find('li.produkt').classes()).toContain('erledigt')
  })

  it('löscht ein Produkt', async () => {
    axios.delete.mockResolvedValue({})
    await anzeigen()

    await wrapper.find('button[title="Produkt löschen"]').trigger('click')
    await flushPromises()

    expect(axios.delete).toHaveBeenCalledWith('http://api.test/shoppinglists/1/produkte/5', AUTH)
    expect(wrapper.text()).toContain('Noch keine Produkte in dieser Liste.')
  })

  it('öffnet für Besitzer den Teilen-Dialog', async () => {
    axios.get.mockRejectedValue({ response: { status: 404 } })
    await anzeigen()

    const teilen = wrapper.findAll('button').find((b) => b.text() === 'Teilen')
    await teilen.trigger('click')
    await flushPromises()

    expect(wrapper.find('.dialog').text()).toContain('„Wocheneinkauf“ teilen')
    expect(wrapper.text()).toContain('Einladungslink erstellen')
  })

  it('meldet eine unbekannte Liste', async () => {
    listen.splice(0)
    await anzeigen()
    expect(wrapper.text()).toContain('Diese Liste gibt es nicht.')
  })
})
