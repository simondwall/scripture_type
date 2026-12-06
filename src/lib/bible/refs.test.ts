import { describe, expect, it } from 'vitest'
import { formatRange, isSameRef, refKey, refLabel } from './refs'
import type { BibleIndex, VerseRef } from './types'

const index = {
  books: [
    {
      id: 1,
      osis: 'Gen',
      name: '1. Mose',
      short: '1Mo',
      testament: 'OT',
      chapters: [
        { chapter: 1, verses: 31, words: 400 },
        { chapter: 2, verses: 25, words: 300 },
      ],
      verses: 56,
      words: 700,
      lengths: {
        short: { verses: 20, words: 200 },
        medium: { verses: 25, words: 350 },
        long: { verses: 11, words: 150 },
      },
    },
    {
      id: 2,
      osis: 'Exod',
      name: '2. Mose',
      short: '2Mo',
      testament: 'OT',
      chapters: [{ chapter: 1, verses: 22, words: 300 }],
      verses: 22,
      words: 300,
      lengths: {
        short: { verses: 8, words: 80 },
        medium: { verses: 10, words: 140 },
        long: { verses: 4, words: 80 },
      },
    },
  ],
} as BibleIndex

const ref = (bookId: number, chapter: number, verse: number): VerseRef => ({
  bookId,
  chapter,
  verse,
})

describe('references', () => {
  it('formats keys and labels', () => {
    expect(refKey(ref(1, 2, 3))).toBe('1:2:3')
    expect(refLabel(ref(1, 1, 1), index)).toBe('1. Mose 1,1')
    expect(isSameRef(ref(1, 1, 1), ref(1, 1, 1))).toBe(true)
    expect(isSameRef(ref(1, 1, 1), ref(1, 1, 2))).toBe(false)
  })

  it('formats ranges like German Bible references', () => {
    expect(formatRange(ref(1, 1, 1), ref(1, 1, 1), index)).toBe('1. Mose 1,1')
    expect(formatRange(ref(1, 1, 1), ref(1, 1, 5), index)).toBe('1. Mose 1,1–5')
    expect(formatRange(ref(1, 1, 31), ref(1, 2, 2), index)).toBe('1. Mose 1,31–2,2')
    expect(formatRange(ref(1, 2, 25), ref(2, 1, 1), index)).toBe('1. Mose 2,25–2. Mose 1,1')
  })
})
