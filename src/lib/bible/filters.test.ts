import { describe, expect, it } from 'vitest'
import {
  booksInScope,
  compactFilterLabel,
  filterDescription,
  isFilterActive,
  isVerseLength,
  isVerseScope,
  lengthDescription,
  matchingVerseCount,
  scopeBookIds,
  verseMatchesLength,
} from './filters'
import type { BibleIndex } from './types'

const index = {
  id: 'test',
  name: 'Test',
  shortName: 'T',
  language: 'de',
  license: 'public-domain',
  licenseNote: '',
  source: { dataset: '', commit: '', primary: '' },
  generatedAt: '',
  totals: { books: 2, verses: 150, words: 3000 },
  books: [
    {
      id: 1,
      osis: 'Gen',
      name: '1. Mose',
      short: '1Mo',
      testament: 'OT',
      chapters: [],
      verses: 100,
      words: 2000,
      lengths: {
        short: { verses: 30, words: 300 },
        medium: { verses: 40, words: 800 },
        long: { verses: 30, words: 900 },
      },
    },
    {
      id: 40,
      osis: 'Matt',
      name: 'Matthäus',
      short: 'Mt',
      testament: 'NT',
      chapters: [],
      verses: 50,
      words: 1000,
      lengths: {
        short: { verses: 10, words: 100 },
        medium: { verses: 20, words: 400 },
        long: { verses: 20, words: 500 },
      },
    },
  ],
} as BibleIndex

describe('verse length filters', () => {
  it('matches the configured word ranges', () => {
    expect(verseMatchesLength(1, 'short')).toBe(true)
    expect(verseMatchesLength(17, 'short')).toBe(true)
    expect(verseMatchesLength(18, 'short')).toBe(false)
    expect(verseMatchesLength(18, 'medium')).toBe(true)
    expect(verseMatchesLength(29, 'medium')).toBe(true)
    expect(verseMatchesLength(30, 'medium')).toBe(false)
    expect(verseMatchesLength(30, 'long')).toBe(true)
    expect(verseMatchesLength(80, 'long')).toBe(true)
    expect(verseMatchesLength(1, 'all')).toBe(true)
  })

  it('formats length descriptions', () => {
    expect(lengthDescription('all')).toBe('Jede Verslänge')
    expect(lengthDescription('short')).toBe('Kurze Verse (1–17 Wörter)')
    expect(lengthDescription('long')).toBe('Lange Verse (30+ Wörter)')
  })
})

describe('scope filters', () => {
  it('selects books by testament or single book', () => {
    expect(scopeBookIds(index, 'all')).toEqual([1, 40])
    expect(scopeBookIds(index, 'ot')).toEqual([1])
    expect(scopeBookIds(index, 'nt')).toEqual([40])
    expect(scopeBookIds(index, 'book:40')).toEqual([40])
    expect(booksInScope(index, 'nt').map((book) => book.id)).toEqual([40])
  })

  it('counts matching verses', () => {
    expect(matchingVerseCount(index, { scope: 'all', length: 'all' })).toBe(150)
    expect(matchingVerseCount(index, { scope: 'ot', length: 'long' })).toBe(30)
    expect(matchingVerseCount(index, { scope: 'nt', length: 'short' })).toBe(10)
  })

  it('formats labels', () => {
    expect(isFilterActive({ scope: 'all', length: 'all' })).toBe(false)
    expect(isFilterActive({ scope: 'nt', length: 'all' })).toBe(true)
    expect(compactFilterLabel({ scope: 'nt', length: 'long' }, index)).toBe('NT · Lang')
    expect(compactFilterLabel({ scope: 'book:1', length: 'short' }, index)).toBe('1Mo · Kurz')
    expect(filterDescription({ scope: 'book:1', length: 'medium' }, index)).toBe(
      '1. Mose · Mittlere Verse',
    )
    expect(compactFilterLabel({ scope: 'all', length: 'all' }, index)).toBe('')
  })

  it('validates stored values', () => {
    expect(isVerseScope('all')).toBe(true)
    expect(isVerseScope('book:66')).toBe(true)
    expect(isVerseScope('book:67')).toBe(false)
    expect(isVerseScope('book:0')).toBe(false)
    expect(isVerseScope('psalms')).toBe(false)
    expect(isVerseLength('short')).toBe(true)
    expect(isVerseLength('huge')).toBe(false)
  })
})
