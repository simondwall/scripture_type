import type { BookData, VerseRef } from './types'

/** Number of non-empty verses in a book. */
export function nonEmptyVerseCount(book: BookData): number {
  let count = 0
  for (const verses of book.chapters) {
    for (const text of verses) {
      if (text) count++
    }
  }
  return count
}

/**
 * Returns the verse at a zero-based position among the non-empty verses of a
 * book, or null when the position is past the end. Empty verse slots (such as
 * Matthew 21:44 in Schlachter 1951) are skipped.
 */
export function verseAt(book: BookData, position: number): VerseRef | null {
  if (!Number.isInteger(position) || position < 0) return null

  let seen = 0
  for (let chapterIndex = 0; chapterIndex < book.chapters.length; chapterIndex++) {
    const verses = book.chapters[chapterIndex]
    for (let verseIndex = 0; verseIndex < verses.length; verseIndex++) {
      if (!verses[verseIndex]) continue
      if (seen === position) {
        return { bookId: book.id, chapter: chapterIndex + 1, verse: verseIndex + 1 }
      }
      seen++
    }
  }

  return null
}
