import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREPROCESSING,
  isPreprocessingActive,
  preprocessText,
  preprocessTokens,
  preprocessingDescription,
  preprocessingSummary,
  type TextPreprocessing,
} from './preprocess'

const options = (patch: Partial<TextPreprocessing> = {}): TextPreprocessing => ({
  ...DEFAULT_PREPROCESSING,
  ...patch,
})

describe('text preprocessing', () => {
  it('keeps the original text when everything is off', () => {
    expect(preprocessTokens('Und Gott sprach: "Es werde Licht!"', options())).toEqual([
      'Und',
      'Gott',
      'sprach:',
      '"Es',
      'werde',
      'Licht!"',
    ])
  })

  it('removes punctuation and collapses the extra spaces', () => {
    expect(
      preprocessTokens('Und Gott sprach: "Es werde Licht!"', options({ stripPunctuation: true })),
    ).toEqual(['Und', 'Gott', 'sprach', 'Es', 'werde', 'Licht'])
  })

  it('drops apostrophes instead of splitting contractions', () => {
    expect(preprocessTokens("Gott geht's gut.", options({ stripPunctuation: true }))).toEqual([
      'Gott',
      'gehts',
      'gut',
    ])
  })

  it('splits hyphenated words into typable words', () => {
    expect(preprocessTokens('Eben-Ezer', options({ stripPunctuation: true }))).toEqual([
      'Eben',
      'Ezer',
    ])
  })

  it('lowercases with German locale rules', () => {
    expect(preprocessTokens('Über DEN Wassern', options({ lowercase: true }))).toEqual([
      'über',
      'den',
      'wassern',
    ])
  })

  it('spells out umlauts and ß', () => {
    expect(
      preprocessTokens('Über die Wörter, daß es schön sei', options({ simplifyUmlauts: true })),
    ).toEqual(['Ueber', 'die', 'Woerter,', 'dass', 'es', 'schoen', 'sei'])
  })

  it('combines all options', () => {
    expect(
      preprocessText('Über die Wörter: "Schön!"', {
        stripPunctuation: true,
        lowercase: true,
        simplifyUmlauts: true,
      }),
    ).toBe('ueber die woerter schoen')
  })

  it('describes active options', () => {
    const active = options({ stripPunctuation: true, lowercase: true })
    expect(isPreprocessingActive(options())).toBe(false)
    expect(isPreprocessingActive(active)).toBe(true)
    expect(preprocessingDescription(active)).toBe('ohne Satzzeichen · Kleinschreibung')
    expect(preprocessingSummary(active)).toBe('Ohne Satz · Klein')
  })
})
