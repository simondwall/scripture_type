import { describe, expect, it } from 'vitest'
import type { BookData } from './types'
import { nonEmptyVerseCount, verseAt } from './story'

const book: BookData = {
  id: 40,
  chapters: [
    ['Erster Vers.', '', 'Dritter Vers.'],
    ['Vierter Vers.'],
  ],
}

describe('story verse helpers', () => {
  it('counts only non-empty verses', () => {
    expect(nonEmptyVerseCount(book)).toBe(3)
  })

  it('skips empty verse slots', () => {
    expect(verseAt(book, 0)).toEqual({ bookId: 40, chapter: 1, verse: 1 })
    expect(verseAt(book, 1)).toEqual({ bookId: 40, chapter: 1, verse: 3 })
    expect(verseAt(book, 2)).toEqual({ bookId: 40, chapter: 2, verse: 1 })
  })

  it('returns null beyond the end or for invalid positions', () => {
    expect(verseAt(book, 3)).toBeNull()
    expect(verseAt(book, -1)).toBeNull()
    expect(verseAt(book, 1.5)).toBeNull()
  })
})
