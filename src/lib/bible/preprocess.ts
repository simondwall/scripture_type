export interface TextPreprocessing {
  stripPunctuation: boolean
  lowercase: boolean
  simplifyUmlauts: boolean
}

export const DEFAULT_PREPROCESSING: TextPreprocessing = {
  stripPunctuation: false,
  lowercase: false,
  simplifyUmlauts: false,
}

const UMLAUTS: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
  Ä: 'Ae',
  Ö: 'Oe',
  Ü: 'Ue',
}

/**
 * Turns a verse into typable tokens. Punctuation is removed rather than
 * replaced inside words, and apostrophes are dropped so contractions stay
 * together ("geht's" -> "gehts").
 */
export function preprocessTokens(text: string, options: TextPreprocessing): string[] {
  let value = text

  if (options.simplifyUmlauts) {
    value = value.replace(/[äöüßÄÖÜ]/g, (char) => UMLAUTS[char] ?? char)
  }
  if (options.lowercase) {
    value = value.toLocaleLowerCase('de-DE')
  }
  if (options.stripPunctuation) {
    value = value.replace(/['’`´]/gu, '').replace(/\p{P}/gu, ' ')
  }

  return value.split(/\s+/).filter(Boolean)
}

export function preprocessText(text: string, options: TextPreprocessing): string {
  return preprocessTokens(text, options).join(' ')
}

export function isPreprocessingActive(options: TextPreprocessing): boolean {
  return options.stripPunctuation || options.lowercase || options.simplifyUmlauts
}

export function preprocessingDescription(options: TextPreprocessing): string {
  const parts: string[] = []
  if (options.stripPunctuation) parts.push('ohne Satzzeichen')
  if (options.lowercase) parts.push('Kleinschreibung')
  if (options.simplifyUmlauts) parts.push('Umlaute ersetzt')
  return parts.join(' · ')
}

export function preprocessingSummary(options: TextPreprocessing): string {
  const parts: string[] = []
  if (options.stripPunctuation) parts.push('Ohne Satz')
  if (options.lowercase) parts.push('Klein')
  if (options.simplifyUmlauts) parts.push('Umlaute')
  return parts.join(' · ')
}
