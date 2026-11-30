// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Kontrastverhältnis nach WCAG 2.x
function luminanz(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function kontrast(a, b) {
  const [hell, dunkel] = [luminanz(a), luminanz(b)].sort((x, y) => y - x)
  return (hell + 0.05) / (dunkel + 0.05)
}

const css = readFileSync('src/assets/main.css', 'utf8') // Vitest läuft im Projektordner

describe('Kontrast der Kopfzeile', () => {
  it('weiße Schrift auf der Kopfzeile erreicht WCAG AA (mindestens 4,5:1)', () => {
    const farbe = css.match(/--farbe-kopfzeile:\s*(#[0-9a-fA-F]{6})/)[1]
    expect(css).toMatch(/\.kopfzeile \{ background: var\(--farbe-kopfzeile\)/)
    expect(kontrast('#ffffff', farbe)).toBeGreaterThanOrEqual(4.5)
  })

  it('rechnet richtig: das alte HTW-Grün hätte nur etwa 2,4:1', () => {
    expect(kontrast('#ffffff', '#76B900')).toBeCloseTo(2.41, 2)
  })
})
