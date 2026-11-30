import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import axios from 'axios'
import ListenView from '../src/views/ListenView.vue'
import { listen } from '../src/data/store'
import { testRouter } from './hilfen'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

const AUTH = { headers: { Authorization: 'Bearer test-token' } }

async function anzeigen() {
  return mount(ListenView, { global: { plugins: [await testRouter('/listen')] } })
}

beforeEach(() => {
  vi.resetAllMocks()
  listen.splice(0)
})

describe('ListenView', () => {
  it('zeigt einen Hinweis, wenn noch keine Listen vorhanden sind', async () => {
    const wrapper = await anzeigen()
    expect(wrapper.text()).toContain('Noch keine Einkaufslisten vorhanden.')
  })

  it('zeigt eigene und geteilte Listen mit Anzahl der Produkte', async () => {
    listen.push(
      { id: 1, name: 'Wocheneinkauf', owner: 'timo@example.com', mitglieder: [], produkte: [{ id: 1, name: 'Milch' }] },
      { id: 2, name: 'WG-Einkauf', owner: 'tom@example.com', mitglieder: ['timo@example.com'], produkte: [] },
    )
    const wrapper = await anzeigen()

    const karten = wrapper.findAll('li.karte')
    expect(karten).toHaveLength(2)
    expect(karten[0].text()).toContain('Wocheneinkauf')
    expect(karten[0].text()).toContain('1 Produkt')
    expect(karten[0].text()).not.toContain('1 Produkte')
    expect(karten[0].find('a').attributes('href')).toBe('/listen/1')
    // Eigene Listen kann man löschen, geteilte nur verlassen
    expect(karten[0].text()).toContain('Löschen')
    expect(karten[1].text()).toContain('Geteilt von tom@example.com')
    expect(karten[1].text()).toContain('Verlassen')
  })

  it('legt eine neue Liste über das Backend an', async () => {
    axios.post.mockResolvedValue({ data: { id: 9, name: 'Grillabend', owner: 'timo@example.com', mitglieder: [], produkte: [] } })
    const wrapper = await anzeigen()

    await wrapper.find('input[placeholder="Name der neuen Liste"]').setValue('  Grillabend ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(axios.post).toHaveBeenCalledWith('http://api.test/shoppinglists', { name: 'Grillabend' }, AUTH)
    expect(wrapper.find('li.karte').text()).toContain('Grillabend')
    expect(wrapper.find('input[placeholder="Name der neuen Liste"]').element.value).toBe('')
  })

  it('beschriftet die Eingabefelder für Screenreader', async () => {
    listen.push({ id: 1, name: 'Party', owner: 'timo@example.com', mitglieder: [], produkte: [] })
    const wrapper = await anzeigen()
    expect(wrapper.find('form input').attributes('aria-label')).toBe('Name der neuen Liste')

    await wrapper.findAll('button').find((b) => b.text() === 'Umbenennen').trigger('click')
    expect(wrapper.find('li.karte form input').attributes('aria-label')).toBe('Neuer Name für Party')
  })

  it('schickt keine Anfrage, wenn der Name leer ist', async () => {
    const wrapper = await anzeigen()
    await wrapper.find('input').setValue('   ')
    await wrapper.find('form').trigger('submit')
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('löscht eine Liste nach Bestätigung', async () => {
    listen.push({ id: 1, name: 'Alt', owner: 'timo@example.com', mitglieder: [], produkte: [] })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    axios.delete.mockResolvedValue({})
    const wrapper = await anzeigen()

    await wrapper.find('button.gefahr').trigger('click')
    await flushPromises()

    expect(axios.delete).toHaveBeenCalledWith('http://api.test/shoppinglists/1', AUTH)
    expect(wrapper.findAll('li.karte')).toHaveLength(0)
  })
})
