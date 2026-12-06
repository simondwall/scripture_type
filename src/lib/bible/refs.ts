import type { BibleIndex, VerseRef } from './types'

export function refKey(ref: VerseRef): string {
  return `${ref.bookId}:${ref.chapter}:${ref.verse}`
}

export function isSameRef(a: VerseRef, b: VerseRef): boolean {
  return a.bookId === b.bookId && a.chapter === b.chapter && a.verse === b.verse
}

/** e.g. "1. Mose 1,1" */
export function refLabel(ref: VerseRef, index: BibleIndex): string {
  const book = index.books[ref.bookId - 1]
  if (!book) return ''
  return `${book.name} ${ref.chapter},${ref.verse}`
}

/**
 * Format a passage reference in German style:
 * "Psalm 23,1", "Psalm 23,1–6", "Römer 8,38–9,2", "Judas 1,1–Offenbarung 1,1"
 */
export function formatRange(start: VerseRef, end: VerseRef, index: BibleIndex): string {
  if (isSameRef(start, end)) return refLabel(start, index)

  const startBook = index.books[start.bookId - 1]
  const endBook = index.books[end.bookId - 1]
  if (!startBook || !endBook) return ''

  if (start.bookId === end.bookId) {
    if (start.chapter === end.chapter) {
      return `${startBook.name} ${start.chapter},${start.verse}–${end.verse}`
    }
    return `${startBook.name} ${start.chapter},${start.verse}–${end.chapter},${end.verse}`
  }

  return `${refLabel(start, index)}–${refLabel(end, index)}`
}

