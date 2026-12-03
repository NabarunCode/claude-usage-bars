// Every language says everything in its own words: no English falls through
// to a Spanish or Japanese card.
import { expect, test } from 'claude-code/testing'

import { LANGUAGES } from '../hooks/lib/i18n'

// Keys that are allowed to fall back to English (symbols and units shared by all).
const SHARED = new Set(['short5h', 'resetShort'])

test('every language has every string', () => {
  const keys = Object.keys(LANGUAGES.en!).filter(k => !SHARED.has(k))
  for (const [code, strings] of Object.entries(LANGUAGES)) {
    const missing = keys.filter(k => !(k in strings))
    expect(`${code}: ${missing.join(', ')}`).toBe(`${code}: `)
  }
})

test('the headline for a busy limit is not half English', () => {
  const es = LANGUAGES.es!
  expect((es.high as (t: string, p: string) => string)('Límite semanal', '92%')).toBe('Límite semanal: 92% usado')
})
