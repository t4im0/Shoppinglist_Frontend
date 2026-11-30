import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import HomeView from '../src/views/HomeView.vue'
import { angemeldet, anmelden } from '../src/auth/okta'
import { testRouter } from './hilfen'

vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

afterEach(() => { angemeldet.value = true })

describe('HomeView', () => {
  it('zeigt abgemeldeten Personen einen Anmelde-Button', async () => {
    angemeldet.value = false
    const wrapper = mount(HomeView, { global: { plugins: [await testRouter()] } })

    expect(wrapper.text()).toContain('Listen per Einladungslink')
    expect(wrapper.text()).toContain('Okta')
    await wrapper.find('button').trigger('click')
    expect(anmelden).toHaveBeenCalled()
  })

  it('zeigt angemeldeten Personen das Hauptmenü', async () => {
    const wrapper = mount(HomeView, { global: { plugins: [await testRouter()] } })
    expect(wrapper.find('h1').text()).toBe('Hauptmenü')
    expect(wrapper.find('a[href="/listen"]').exists()).toBe(true)
  })
})
