import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import axios from 'axios'
import TeilenDialog from '../src/components/TeilenDialog.vue'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

const AUTH = { headers: { Authorization: 'Bearer test-token' } }
const liste = { id: 1, name: 'WG-Einkauf', owner: 'timo@example.com', mitglieder: ['pia@example.com'], produkte: [] }

beforeEach(() => vi.resetAllMocks())

describe('TeilenDialog', () => {
  it('erstellt einen Einladungslink und kopiert ihn', async () => {
    axios.get.mockRejectedValue({ response: { status: 404 } })
    axios.post.mockResolvedValue({ data: { token: 'abc123', gueltigBis: '2030-01-08T00:00:00Z' } })
    const writeText = vi.fn().mockResolvedValue()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    const wrapper = mount(TeilenDialog, { props: { liste } })
    await flushPromises()
    expect(axios.get).toHaveBeenCalledWith('http://api.test/shoppinglists/1/einladung', AUTH)

    await wrapper.find('button.primaer').trigger('click') // "Einladungslink erstellen"
    await flushPromises()
    expect(axios.post).toHaveBeenCalledWith('http://api.test/shoppinglists/1/einladung', null, AUTH)
    const link = `${window.location.origin}/einladung/abc123`
    expect(wrapper.find('input').element.value).toBe(link)
    expect(wrapper.text()).toContain('Gültig bis 8.1.2030')

    await wrapper.find('button.primaer').trigger('click') // "Link kopieren"
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(link)
    expect(wrapper.text()).toContain('Kopiert ✓')
  })

  it('widerruft einen bestehenden Link', async () => {
    axios.get.mockResolvedValue({ data: { token: 'abc123', gueltigBis: '2030-01-08T00:00:00Z' } })
    axios.delete.mockResolvedValue({})
    const wrapper = mount(TeilenDialog, { props: { liste } })
    await flushPromises()

    const widerrufen = wrapper.findAll('button').find((b) => b.text() === 'Widerrufen')
    await widerrufen.trigger('click')
    await flushPromises()

    expect(axios.delete).toHaveBeenCalledWith('http://api.test/shoppinglists/1/einladung', AUTH)
    expect(wrapper.text()).toContain('Einladungslink erstellen')
  })

  it('zeigt die Mitglieder der Liste', async () => {
    axios.get.mockRejectedValue({ response: { status: 404 } })
    const wrapper = mount(TeilenDialog, { props: { liste } })
    await flushPromises()
    expect(wrapper.find('ul.mitglieder').text()).toContain('pia@example.com')
  })
})
