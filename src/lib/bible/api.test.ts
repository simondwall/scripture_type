import { describe, expect, it } from 'vitest'
import { buildPassage } from './api'
import type { BibleIndex, BookData, PassageWord, VerseRef } from './types'

const chapters = [
  ['Und Gott sprach es werde Licht und es ward Licht.'],
  ['Und Gott nannte das Licht Tag und die Finsternis Nacht.'],
  ['Und es ward Abend und es ward Morgen der erste Tag.'],
]

const bookMeta = (id: number, osis: string, name: string) => ({
  id,
  osis,
  name,
  short: osis,
  testament: 'OT' as const,
  chapters: chapters.map((verses) => ({ chapter: 1, verses: verses.length, words: 20 })),
  verses: chapters.length,
  words: 1000,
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
  totals: { books: 2, verses: 6, words: 2000 },
  books: [
    { ...bookMeta(1, 'Gen', '1. Mose'), chapters: chapters.map((v, i) => ({ chapter: i + 1, verses: 1, words: 20 })) },
    { ...bookMeta(2, 'Exod', '2. Mose'), chapters: chapters.map((v, i) => ({ chapter: i + 1, verses: 1, words: 20 })) },
  ],
}

const data: Record<number, BookData> = {
  1: { id: 1, chapters },
  2: { id: 2, chapters },
}

const load = async (id: number): Promise<BookData> => data[id]

const makeConsecutive = (start: VerseRef): VerseRef[] => {
  const refs: VerseRef[] = []
  let book = start.bookId
  let chapter = start.chapter
  let verse = start.verse
  for (let i = 0; i < 50; i++) {
    refs.push({ bookId: book, chapter, verse })
    verse++
    if (verse > 3) {
      verse = 1
      chapter++
    }
    if (chapter > 3) {
      chapter = 1
      book = book === 1 ? 2 : 1
    }
  }
  return refs
}

describe('buildPassage', () => {
  it('returns exactly the requested number of words', async () => {
    const passage = await buildPassage(index, { kind: 'words', words: 12 }, load)
    expect(passage.words).toHaveLength(12)
    expect(passage.start).toBeDefined()
    expect(passage.end).toBeDefined()
  })

  it('uses consecutive verses', async () => {
    const passage = await buildPassage(index, { kind: 'words', words: 8 }, load)
    const refs = [...new Set(passage.words.map((word: PassageWord) => JSON.stringify(word.ref)))]
    const start = passage.start
    const expected = makeConsecutive(start).map((ref) => JSON.stringify(ref))
    expect(expected).toEqual(expect.arrayContaining(refs))
  })

  it('produces enough text for a time test', async () => {
    const passage = await buildPassage(index, { kind: 'time', seconds: 15 }, load)
    expect(passage.words.length).toBeGreaterThanOrEqual(400)
  })
})
