import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ProduktDialog from '../src/components/ProduktDialog.vue'
import { listen } from '../src/data/store'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

beforeEach(() => {
  listen.splice(0)
  listen.push({ id: 1, name: 'L', owner: 'timo@example.com', produkte: [{ id: 1, name: 'Milch', markt: 'Rewe' }] })
})

describe('ProduktDialog', () => {
  it('deaktiviert "Hinzufügen", solange der Name fehlt', async () => {
    const wrapper = mount(ProduktDialog)
    const knopf = wrapper.find('button[type="submit"]')
    expect(knopf.attributes('disabled')).toBeDefined()

    await wrapper.find('input').setValue('Käse')
    expect(knopf.attributes('disabled')).toBeUndefined()
  })

  it('lehnt eine Menge kleiner 1 ab', async () => {
    const wrapper = mount(ProduktDialog)
    await wrapper.find('input').setValue('Käse')
    await wrapper.find('input[type="number"]').setValue(0)
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('hinzufuegen')).toBeUndefined()
  })

  it('schickt die Eingaben und gleicht den Markt mit bekannten Märkten ab', async () => {
    const wrapper = mount(ProduktDialog)
    const felder = wrapper.findAll('input')
    await felder[0].setValue(' Käse ')
    await felder[1].setValue(3)
    await felder[2].setValue('rewe')
    expect(wrapper.text()).toContain('Bekannter Markt')
    await wrapper.find('textarea').setValue('Gouda')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('hinzufuegen')[0][0]).toEqual({ name: 'Käse', menge: 3, markt: 'Rewe', notiz: 'Gouda' })
  })

  it('füllt beim Bearbeiten die Felder vor', () => {
    const produkt = { id: 5, name: 'Brot', menge: 2, markt: 'Bäcker', notiz: 'Vollkorn' }
    const wrapper = mount(ProduktDialog, { props: { produkt } })
    expect(wrapper.find('h2').text()).toBe('Produkt bearbeiten')
    expect(wrapper.find('input').element.value).toBe('Brot')
    expect(wrapper.find('button[type="submit"]').text()).toBe('Speichern')
  })

  it('meldet "verwerfen" beim Abbrechen', async () => {
    const wrapper = mount(ProduktDialog)
    await wrapper.find('button[type="button"]').trigger('click')
    expect(wrapper.emitted('verwerfen')).toHaveLength(1)
  })
})
