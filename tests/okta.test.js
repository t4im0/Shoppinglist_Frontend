import { beforeEach, describe, expect, it, vi } from 'vitest'

// Ersatz für das Okta-SDK: merkt sich die Optionen und simuliert den Login-Rücksprung
const sdk = vi.hoisted(() => ({ optionen: null, originalUri: '/listen/5', aufrufe: [] }))
vi.mock('@okta/okta-auth-js', () => ({
  OktaAuth: class {
    constructor(optionen) {
      sdk.optionen = optionen
      this.options = optionen
      this.authStateManager = { subscribe: () => {} }
    }
    async handleLoginRedirect(...args) {
      sdk.aufrufe.push(args)
      const originalUri = args[1] || sdk.originalUri
      // so macht es das echte SDK: restoreOriginalUri aus den Optionen, sonst window.location.replace
      if (this.options.restoreOriginalUri) await this.options.restoreOriginalUri(this, originalUri)
      else window.location.replace(originalUri)
    }
  },
}))

const { loginAbschliessen, sicheresZiel } = await import('../src/auth/okta.js')

beforeEach(() => {
  sdk.aufrufe = []
  sdk.originalUri = '/listen/5'
})

describe('Login-Rücksprung von Okta', () => {
  it('übergibt keine Funktion als Pfad an handleLoginRedirect', async () => {
    await loginAbschliessen()
    expect(sdk.aufrufe).toHaveLength(1)
    for (const argument of sdk.aufrufe[0]) expect(typeof argument).not.toBe('function')
    expect(typeof sdk.optionen.restoreOriginalUri).toBe('function')
  })

  it('liefert die ursprünglich angeforderte Seite', async () => {
    expect(await loginAbschliessen()).toBe('/listen/5')
  })

  it('geht ohne gespeicherte Seite zur Listenübersicht', async () => {
    sdk.originalUri = undefined
    expect(await loginAbschliessen()).toBe('/listen')
  })

  it('lässt nur Pfade innerhalb der App zu', () => {
    expect(sicheresZiel('/einladung/abc')).toBe('/einladung/abc')
    expect(sicheresZiel('https://boese.example.com')).toBe('/listen')
    expect(sicheresZiel('//boese.example.com')).toBe('/listen')
    expect(sicheresZiel('(e,n)=>{t.replace(n||`/listen`)}')).toBe('/listen')
    expect(sicheresZiel(() => {})).toBe('/listen')
  })
})
