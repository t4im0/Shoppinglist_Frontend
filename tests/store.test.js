import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import {
  listen, ladestatus, listenLaden, listeAnlegen, listeUmbenennen, listeLoeschen, produktHinzufuegen,
  produktErledigtSetzen, produktBearbeiten, produktLoeschen, einladungLesen, einladungAnnehmen,
  mitgliedEntfernen, binBesitzer, marktAbgleichen, listenFiltern, leererFilter, filterAktiv,
} from '../src/data/store'

vi.mock('axios', () => import('./axiosMock.js'))
vi.mock('../src/auth/okta.js', () => import('./oktaMock.js'))

const AUTH = { headers: { Authorization: 'Bearer test-token' } }

function beispielListe(werte = {}) {
  return { id: 1, name: 'Wocheneinkauf', owner: 'timo@example.com', mitglieder: [], produkte: [], ...werte }
}

beforeEach(() => {
  vi.resetAllMocks()
  listen.splice(0)
})

describe('Listen laden und verwalten', () => {
  it('lädt die Listen mit dem Okta-Token vom Backend', async () => {
    axios.get.mockResolvedValue({ data: [beispielListe(), beispielListe({ id: 2, name: 'Party' })] })

    await listenLaden()

    expect(axios.get).toHaveBeenCalledWith('http://api.test/shoppinglists', AUTH)
    expect(listen.map((l) => l.name)).toEqual(['Wocheneinkauf', 'Party'])
    expect(ladestatus.value).toBe('fertig')
  })

  it('setzt den Ladestatus auf "fehler", wenn das Backend nicht antwortet', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    axios.get.mockRejectedValue(new Error('Network Error'))

    await listenLaden()

    expect(ladestatus.value).toBe('fehler')
    expect(listen).toHaveLength(0)
  })

  it('legt eine Liste per POST an und übernimmt die Antwort', async () => {
    axios.post.mockResolvedValue({ data: beispielListe({ id: 7, name: 'Grillabend' }) })

    await listeAnlegen('Grillabend')

    expect(axios.post).toHaveBeenCalledWith('http://api.test/shoppinglists', { name: 'Grillabend' }, AUTH)
    expect(listen).toHaveLength(1)
    expect(listen[0].id).toBe(7)
  })

  it('benennt eine Liste um und löscht sie', async () => {
    listen.push(beispielListe())
    axios.put.mockResolvedValue({ data: beispielListe({ name: 'Geburtstag' }) })
    axios.delete.mockResolvedValue({})

    await listeUmbenennen(1, 'Geburtstag')
    expect(axios.put).toHaveBeenCalledWith('http://api.test/shoppinglists/1', { name: 'Geburtstag' }, AUTH)
    expect(listen[0].name).toBe('Geburtstag')

    await listeLoeschen(1)
    expect(axios.delete).toHaveBeenCalledWith('http://api.test/shoppinglists/1', AUTH)
    expect(listen).toHaveLength(0)
  })

  it('erkennt, ob die angemeldete Person Besitzer einer Liste ist', () => {
    expect(binBesitzer(beispielListe())).toBe(true)
    expect(binBesitzer(beispielListe({ owner: 'anna@example.com' }))).toBe(false)
  })
})

describe('Produkte', () => {
  it('fügt ein Produkt hinzu, bearbeitet und löscht es', async () => {
    listen.push(beispielListe())
    const neu = { name: 'Milch', menge: 2, markt: 'Rewe', notiz: '' }
    axios.post.mockResolvedValue({ data: { id: 11, ...neu, erledigt: false } })
    axios.put.mockResolvedValue({ data: { id: 11, ...neu, menge: 3, erledigt: false } })
    axios.delete.mockResolvedValue({})

    await produktHinzufuegen(1, neu)
    expect(axios.post).toHaveBeenCalledWith('http://api.test/shoppinglists/1/produkte', neu, AUTH)
    expect(listen[0].produkte[0]).toMatchObject({ id: 11, name: 'Milch' })

    await produktBearbeiten(1, listen[0].produkte[0], { ...neu, menge: 3 })
    expect(listen[0].produkte[0].menge).toBe(3)

    await produktLoeschen(1, 11)
    expect(axios.delete).toHaveBeenCalledWith('http://api.test/shoppinglists/1/produkte/11', AUTH)
    expect(listen[0].produkte).toHaveLength(0)
  })

  it('setzt den Erledigt-Status zurück, wenn das Speichern fehlschlägt', async () => {
    const produkt = { id: 3, name: 'Brot', erledigt: false }
    axios.patch.mockRejectedValue(new Error('500'))

    await expect(produktErledigtSetzen(1, produkt, true)).rejects.toThrow()

    expect(axios.patch).toHaveBeenCalledWith('http://api.test/shoppinglists/1/produkte/3', { erledigt: true }, AUTH)
    expect(produkt.erledigt).toBe(false)
  })
})

describe('Teilen', () => {
  it('liefert null, wenn es keinen gültigen Einladungslink gibt (404)', async () => {
    axios.get.mockRejectedValue({ response: { status: 404 } })
    expect(await einladungLesen(1)).toBeNull()
  })

  it('übernimmt eine angenommene Einladung genau einmal in die Listen', async () => {
    const geteilt = beispielListe({ id: 5, owner: 'tom@example.com', mitglieder: ['timo@example.com'] })
    axios.post.mockResolvedValue({ data: geteilt })

    await einladungAnnehmen('abc')
    await einladungAnnehmen('abc')

    expect(axios.post).toHaveBeenCalledWith('http://api.test/einladungen/abc/annehmen', null, AUTH)
    expect(listen).toHaveLength(1)
  })

  it('entfernt die Liste lokal, wenn man sie selbst verlässt', async () => {
    listen.push(beispielListe({ id: 5, owner: 'tom@example.com', mitglieder: ['timo@example.com'] }))
    axios.delete.mockResolvedValue({})

    await mitgliedEntfernen(5, 'timo@example.com')

    expect(axios.delete).toHaveBeenCalledWith('http://api.test/shoppinglists/5/mitglieder/timo%40example.com', AUTH)
    expect(listen).toHaveLength(0)
  })
})

describe('Suche und Märkte', () => {
  beforeEach(() => {
    listen.push(
      beispielListe({ produkte: [
        { id: 1, name: 'Milch', markt: 'Rewe', notiz: '', erledigt: true },
        { id: 2, name: 'Äpfel', markt: 'Aldi', notiz: 'Bio', erledigt: false },
      ] }),
      beispielListe({ id: 2, name: 'Party', produkte: [{ id: 3, name: 'Chips', markt: 'Rewe', notiz: '', erledigt: false }] }),
    )
  })

  it('gleicht Märkte ohne Rücksicht auf Groß- und Kleinschreibung ab', () => {
    expect(marktAbgleichen('  rewe ')).toBe('Rewe')
    expect(marktAbgleichen('Edeka')).toBe('Edeka')
  })

  it('filtert Listen nach Suchbegriff, Markt und Status', () => {
    const filter = leererFilter()
    expect(filterAktiv(filter)).toBe(false)

    filter.suche = 'bio'
    expect(listenFiltern(listen, filter).map((e) => e.treffer.map((p) => p.name))).toEqual([['Äpfel']])

    filter.suche = ''
    filter.markt = 'Rewe'
    filter.status = 'offen'
    const ergebnis = listenFiltern(listen, filter)
    expect(ergebnis.map((e) => e.liste.name)).toEqual(['Party'])
    expect(filterAktiv(filter)).toBe(true)
  })
})
