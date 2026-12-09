import { describe, expect, it } from 'vitest'
import { buildPassage, buildVersePassage } from './api'
import type { BibleIndex, BookData, VerseRef } from './types'

const shortText = 'Eins, zwei: drei vier fünf!'
const mediumText = `Über ${Array.from({ length: 19 }, (_, i) => `wort${i}`).join(' ')}`
const longText = Array.from({ length: 35 }, (_, i) => `lang${i}`).join(' ')

const chapters = [[shortText, mediumText], [longText], [shortText]]
const chapterMeta = [
  { chapter: 1, verses: 2, words: 25 },
  { chapter: 2, verses: 1, words: 35 },
  { chapter: 3, verses: 1, words: 5 },
]
const lengths = {
  short: { verses: 2, words: 10 },
  medium: { verses: 1, words: 20 },
  long: { verses: 1, words: 35 },
}

const bookMeta = (
  id: number,
  osis: string,
  name: string,
  testament: 'OT' | 'NT',
) => ({
  id,
  osis,
  name,
  short: osis,
  testament,
  chapters: chapterMeta,
  verses: 4,
  words: 65,
  lengths,
})

const index: BibleIndex = {
  id: 'test',
  name: 'Test',
  shortName: 'T',
  language: 'de',
  license: 'public-domain',
  licenseNote: '',
  source: { dataset: '', commit: '', primary: '' },
  generatedAt: '',
  totals: { books: 2, verses: 8, words: 130 },
  books: [bookMeta(1, 'Gen', '1. Mose', 'OT'), bookMeta(2, 'Matt', 'Matthäus', 'NT')],
}

const data: Record<number, BookData> = {
  1: { id: 1, chapters },
  2: { id: 2, chapters },
}

const load = async (id: number): Promise<BookData> => data[id]

const verseWords = (ref: VerseRef): number =>
  data[ref.bookId].chapters[ref.chapter - 1][ref.verse - 1].split(' ').length

const allRefs = (): VerseRef[] => {
  const refs: VerseRef[] = []
  for (const book of index.books) {
    for (const chapter of book.chapters) {
      for (let verse = 1; verse <= chapter.verses; verse++) {
        refs.push({ bookId: book.id, chapter: chapter.chapter, verse })
      }
    }
  }
  return refs
}

const uniqueRefs = (words: { ref: VerseRef }[]): VerseRef[] => {
  const seen = new Set<string>()
  const refs: VerseRef[] = []
  for (const word of words) {
    const key = `${word.ref.bookId}:${word.ref.chapter}:${word.ref.verse}`
    if (seen.has(key)) continue
    seen.add(key)
    refs.push(word.ref)
  }
  return refs
}

describe('buildPassage', () => {
  it('returns exactly the requested number of words', async () => {
    const passage = await buildPassage(index, { kind: 'words', words: 12 }, load)
    expect(passage.words).toHaveLength(12)
  })

  it('uses consecutive verses without a filter', async () => {
    const passage = await buildPassage(index, { kind: 'words', words: 8 }, load)
    const flat = allRefs()
    const start = flat.findIndex(
      (ref) =>
        ref.bookId === passage.start.bookId &&
        ref.chapter === passage.start.chapter &&
        ref.verse === passage.start.verse,
    )
    expect(start).toBeGreaterThanOrEqual(0)
    const refs = uniqueRefs(passage.words)
    // The passage wraps at the end of the selected scope, so compare against
    // the wrapped sequence rather than a plain slice.
    const expected = Array.from(
      { length: refs.length },
      (_, index) => flat[(start + index) % flat.length],
    )
    expect(refs).toEqual(expected)
  })

  it('restricts the scope to the New Testament', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'words', words: 10, filter: { scope: 'nt', length: 'all' } },
      load,
    )
    expect(passage.words.every((word) => word.ref.bookId === 2)).toBe(true)
  })

  it('restricts the scope to a single book', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'words', words: 10, filter: { scope: 'book:1', length: 'all' } },
      load,
    )
    expect(passage.words.every((word) => word.ref.bookId === 1)).toBe(true)
  })

  it('only includes short verses when filtering by length', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'words', words: 12, filter: { scope: 'all', length: 'short' } },
      load,
    )
    expect(passage.words).toHaveLength(12)
    expect(passage.words.every((word) => verseWords(word.ref) === 5)).toBe(true)
  })

  it('only includes medium verses when filtering by length', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'words', words: 10, filter: { scope: 'all', length: 'medium' } },
      load,
    )
    expect(passage.words.every((word) => verseWords(word.ref) === 20)).toBe(true)
  })

  it('only includes long verses when filtering by length', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'words', words: 20, filter: { scope: 'all', length: 'long' } },
      load,
    )
    expect(passage.words.every((word) => verseWords(word.ref) === 35)).toBe(true)
  })

  it('applies text preprocessing before counting words', async () => {
    const passage = await buildPassage(
      index,
      {
        kind: 'words',
        words: 5,
        filter: { scope: 'all', length: 'short' },
        preprocess: { stripPunctuation: true, lowercase: true, simplifyUmlauts: false },
      },
      load,
    )
    expect(passage.words.map((word) => word.text)).toEqual([
      'eins',
      'zwei',
      'drei',
      'vier',
      'fünf',
    ])
  })

  it('can replace umlauts in the passage', async () => {
    const passage = await buildPassage(
      index,
      {
        kind: 'words',
        words: 3,
        filter: { scope: 'all', length: 'medium' },
        preprocess: { stripPunctuation: false, lowercase: false, simplifyUmlauts: true },
      },
      load,
    )
    expect(passage.words[0].text).toBe('Ueber')
  })

  it('returns one complete verse in verse mode', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'verse', filter: { scope: 'nt', length: 'short' } },
      load,
    )
    expect(passage.words).toHaveLength(5)
    expect(passage.start).toEqual(passage.end)
    expect(passage.words.every((word) => word.ref.bookId === 2)).toBe(true)
    expect(new Set(passage.words.map((word) => word.ref.verse)).size).toBe(1)
  })

  it('preprocesses the complete verse', async () => {
    const passage = await buildPassage(
      index,
      {
        kind: 'verse',
        filter: { scope: 'all', length: 'short' },
        preprocess: { stripPunctuation: true, lowercase: true, simplifyUmlauts: false },
      },
      load,
    )
    expect(passage.words.map((word) => word.text)).toEqual([
      'eins',
      'zwei',
      'drei',
      'vier',
      'fünf',
    ])
  })

  it('fills a time test by wrapping a small filtered pool', async () => {
    const passage = await buildPassage(
      index,
      { kind: 'time', seconds: 15, filter: { scope: 'all', length: 'long' } },
      load,
    )
    expect(passage.words.length).toBeGreaterThanOrEqual(400)
  })

  it('produces enough text for a normal time test', async () => {
    const passage = await buildPassage(index, { kind: 'time', seconds: 15 }, load)
    expect(passage.words.length).toBeGreaterThanOrEqual(400)
  })
})

describe('buildVersePassage', () => {
  it('builds exactly one requested verse', () => {
    const passage = buildVersePassage(data[1], { bookId: 1, chapter: 1, verse: 1 })
    expect(passage.start).toEqual({ bookId: 1, chapter: 1, verse: 1 })
    expect(passage.end).toEqual(passage.start)
    expect(passage.words.map((word) => word.text)).toEqual([
      'Eins,',
      'zwei:',
      'drei',
      'vier',
      'fünf!',
    ])
  })

  it('applies preprocessing to the verse', () => {
    const passage = buildVersePassage(
      data[1],
      { bookId: 1, chapter: 1, verse: 1 },
      { stripPunctuation: true, lowercase: true, simplifyUmlauts: false },
    )
    expect(passage.words.map((word) => word.text)).toEqual([
      'eins',
      'zwei',
      'drei',
      'vier',
      'fünf',
    ])
  })

  it('rejects empty and mismatched verses', () => {
    expect(() =>
      buildVersePassage({ id: 1, chapters: [['']] }, { bookId: 1, chapter: 1, verse: 1 }),
    ).toThrow('Der Bibeltext ist leer.')
    expect(() =>
      buildVersePassage(data[1], { bookId: 2, chapter: 1, verse: 1 }),
    ).toThrow('Der Vers gehört nicht zu diesem Buch.')
  })
})
