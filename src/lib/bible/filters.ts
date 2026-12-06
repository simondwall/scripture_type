import type { BibleIndex, BookMeta } from './types'

export type VerseScope = 'all' | 'ot' | 'nt' | `book:${number}`
export type VerseLength = 'all' | 'short' | 'medium' | 'long'

export interface VerseFilter {
  scope: VerseScope
  length: VerseLength
}

export interface LengthRange {
  min: number
  max: number
  label: string
  description: string
}

export const VERSE_LENGTH_RANGES: Record<Exclude<VerseLength, 'all'>, LengthRange> = {
  short: { min: 1, max: 17, label: 'Kurz', description: '1–17 Wörter' },
  medium: { min: 18, max: 29, label: 'Mittel', description: '18–29 Wörter' },
  long: { min: 30, max: Number.POSITIVE_INFINITY, label: 'Lang', description: '30+ Wörter' },
}

export const DEFAULT_FILTER: VerseFilter = { scope: 'all', length: 'all' }

const SCOPE_PATTERN = /^book:([1-9]|[1-5][0-9]|6[0-6])$/

export function isVerseScope(value: unknown): value is VerseScope {
  return value === 'all' || value === 'ot' || value === 'nt' || (typeof value === 'string' && SCOPE_PATTERN.test(value))
}

export function isVerseLength(value: unknown): value is VerseLength {
  return value === 'all' || value === 'short' || value === 'medium' || value === 'long'
}

export function isFilterActive(filter: VerseFilter): boolean {
  return filter.scope !== 'all' || filter.length !== 'all'
}

export function verseMatchesLength(wordCount: number, length: VerseLength): boolean {
  if (length === 'all') return true
  const range = VERSE_LENGTH_RANGES[length]
  return wordCount >= range.min && wordCount <= range.max
}

export function scopeBookIds(index: BibleIndex, scope: VerseScope): number[] {
  if (scope === 'all') return index.books.map((book) => book.id)
  if (scope === 'ot') return index.books.filter((book) => book.testament === 'OT').map((book) => book.id)
  if (scope === 'nt') return index.books.filter((book) => book.testament === 'NT').map((book) => book.id)
  const id = Number(scope.slice('book:'.length))
  return index.books.some((book) => book.id === id) ? [id] : []
}

export function booksInScope(index: BibleIndex, scope: VerseScope): BookMeta[] {
  const ids = new Set(scopeBookIds(index, scope))
  return index.books.filter((book) => ids.has(book.id))
}

export function matchingVerseCount(index: BibleIndex, filter: VerseFilter): number {
  return booksInScope(index, filter.scope).reduce((total, book) => {
    if (filter.length === 'all') return total + book.verses
    return total + (book.lengths?.[filter.length]?.verses ?? 0)
  }, 0)
}

export function scopeLabel(scope: VerseScope, index: BibleIndex | null): string {
  if (scope === 'all') return 'Ganze Bibel'
  if (scope === 'ot') return 'Altes Testament'
  if (scope === 'nt') return 'Neues Testament'
  const id = Number(scope.slice('book:'.length))
  return index?.books.find((book) => book.id === id)?.name ?? `Buch ${id}`
}

export function scopeCompactLabel(scope: VerseScope, index: BibleIndex | null): string {
  if (scope === 'all') return ''
  if (scope === 'ot') return 'AT'
  if (scope === 'nt') return 'NT'
  const id = Number(scope.slice('book:'.length))
  return index?.books.find((book) => book.id === id)?.short ?? `Buch ${id}`
}

export function lengthLabel(length: VerseLength): string {
  if (length === 'all') return 'Alle'
  return VERSE_LENGTH_RANGES[length].label
}

export function lengthDescription(length: VerseLength): string {
  if (length === 'all') return 'Jede Verslänge'
  const range = VERSE_LENGTH_RANGES[length]
  const label =
    length === 'short' ? 'Kurze Verse' : length === 'medium' ? 'Mittlere Verse' : 'Lange Verse'
  return `${label} (${range.description})`
}

/** Full label for results and the verse line, e.g. "Altes Testament · Lange Verse". */
export function filterDescription(filter: VerseFilter, index: BibleIndex | null): string {
  const parts: string[] = []
  if (filter.scope !== 'all') {
    parts.push(scopeLabel(filter.scope, index))
  }
  if (filter.length !== 'all') {
    parts.push(
      filter.length === 'long'
        ? 'Lange Verse'
        : filter.length === 'short'
          ? 'Kurze Verse'
          : 'Mittlere Verse',
    )
  }
  return parts.join(' · ')
}

/** Compact label for the toolbar, e.g. "AT · Lang". */
export function compactFilterLabel(filter: VerseFilter, index: BibleIndex | null): string {
  const parts: string[] = []
  const scope = scopeCompactLabel(filter.scope, index)
  if (scope) parts.push(scope)
  if (filter.length !== 'all') parts.push(lengthLabel(filter.length))
  return parts.join(' · ')
}
