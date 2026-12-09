import {
  DEFAULT_FILTER,
  booksInScope,
  scopeBookIds,
  verseMatchesLength,
  type VerseFilter,
} from './filters'
import {
  DEFAULT_PREPROCESSING,
  isPreprocessingActive,
  preprocessTokens,
  type TextPreprocessing,
} from './preprocess'
import type {
  BibleIndex,
  BookData,
  Passage,
  PassageOptions,
  PassageWord,
  VerseRef,
} from './types'

const DATA_DIR = `${import.meta.env.BASE_URL}bible/sch1951/`
const FULL_BIBLE_TARGET = 900
const MAX_VERSE_VISITS = 30_000

let indexPromise: Promise<BibleIndex> | null = null
const bookCache = new Map<number, Promise<BookData>>()

export function bibleAsset(path: string): string {
  return `${DATA_DIR}${path}`
}

export async function loadIndex(): Promise<BibleIndex> {
  if (!indexPromise) {
    indexPromise = fetch(bibleAsset('index.json'))
      .then((res) => {
        if (!res.ok) throw new Error(`Bibelindex konnte nicht geladen werden (${res.status}).`)
        return res.json() as Promise<BibleIndex>
      })
      .catch((error) => {
        indexPromise = null
        throw error
      })
  }
  return indexPromise
}

export function loadBook(id: number): Promise<BookData> {
  const cached = bookCache.get(id)
  if (cached) return cached

  const file = `${String(id).padStart(2, '0')}.json`
  const request = fetch(bibleAsset(file))
    .then((res) => {
      if (!res.ok) throw new Error(`Bibeltext konnte nicht geladen werden (${res.status}).`)
      return res.json() as Promise<BookData>
    })
    .catch((error) => {
      bookCache.delete(id)
      throw error
    })

  bookCache.set(id, request)
  return request
}

function weightedPick<T>(items: T[], weight: (item: T) => number): T {
  let total = 0
  for (const item of items) total += Math.max(0, weight(item))
  if (total <= 0) return items[Math.floor(Math.random() * items.length)]

  let roll = Math.random() * total
  for (const item of items) {
    roll -= Math.max(0, weight(item))
    if (roll <= 0) return item
  }
  return items[items.length - 1]
}

function wordsOf(text: string): string[] {
  return text.split(' ').filter(Boolean)
}

function nextRefInScope(
  index: BibleIndex,
  ref: VerseRef,
  scopeIds: number[],
): VerseRef {
  const book = index.books[ref.bookId - 1]
  const chapter = book?.chapters[ref.chapter - 1]

  if (book && chapter && ref.verse < chapter.verses) {
    return { bookId: ref.bookId, chapter: ref.chapter, verse: ref.verse + 1 }
  }
  if (book && ref.chapter < book.chapters.length) {
    return { bookId: ref.bookId, chapter: ref.chapter + 1, verse: 1 }
  }

  const position = scopeIds.indexOf(ref.bookId)
  const nextBook = scopeIds[(position + 1) % scopeIds.length] ?? scopeIds[0]
  return { bookId: nextBook, chapter: 1, verse: 1 }
}

async function pickStart(
  index: BibleIndex,
  filter: VerseFilter,
  loadBookFn: (id: number) => Promise<BookData>,
  avoidPrefix?: string,
  avoidVerse?: string,
): Promise<{ ref: VerseRef; book: BookData }> {
  const books = booksInScope(index, filter.scope).filter(
    (book) =>
      filter.length === 'all' || (book.lengths?.[filter.length]?.verses ?? 0) > 0,
  )

  if (!books.length) {
    throw new Error('Für diese Filterkombination gibt es keinen Bibeltext.')
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const meta = weightedPick(books, (book) =>
      filter.length === 'all'
        ? book.words
        : (book.lengths?.[filter.length]?.words ?? book.words),
    )
    const book = await loadBookFn(meta.id)
    const candidates: { ref: VerseRef; words: number }[] = []

    for (let chapterIndex = 0; chapterIndex < book.chapters.length; chapterIndex++) {
      const chapterMeta = meta.chapters[chapterIndex]
      const verses = book.chapters[chapterIndex]
      if (!chapterMeta || !verses) continue

      for (let verseIndex = 0; verseIndex < verses.length; verseIndex++) {
        const tokens = wordsOf(verses[verseIndex])
        if (!verseMatchesLength(tokens.length, filter.length)) continue
        candidates.push({
          ref: {
            bookId: meta.id,
            chapter: chapterMeta.chapter,
            verse: verseIndex + 1,
          },
          words: tokens.length,
        })
      }
    }

    if (!candidates.length) continue

    const fresh = candidates.filter((candidate) => {
      const key = `${candidate.ref.bookId}:${candidate.ref.chapter}:${candidate.ref.verse}`
      if (avoidVerse !== undefined) return key !== avoidVerse
      if (avoidPrefix !== undefined) {
        return `${candidate.ref.bookId}:${candidate.ref.chapter}` !== avoidPrefix
      }
      return true
    })
    const pool = fresh.length ? fresh : candidates
    const chosen = weightedPick(pool, (candidate) => candidate.words)
    return { ref: chosen.ref, book }
  }

  throw new Error('Für diese Filterkombination gibt es keinen Bibeltext.')
}

/**
 * Builds a coherent passage from consecutive verses, skipping verses that do
 * not match the active filter. If the filtered pool is smaller than the test,
 * the passage wraps within the selected scope.
 */
export async function buildPassage(
  index: BibleIndex,
  options: PassageOptions & {
    avoidStartKey?: string
    filter?: VerseFilter
    preprocess?: TextPreprocessing
  },
  loadBookFn: (id: number) => Promise<BookData> = loadBook,
): Promise<Passage> {
  const filter = options.filter ?? DEFAULT_FILTER
  const preprocess = options.preprocess ?? DEFAULT_PREPROCESSING
  const scopeIds = scopeBookIds(index, filter.scope)
  if (!scopeIds.length) {
    throw new Error('Für diese Filterkombination gibt es keinen Bibeltext.')
  }

  const avoidPrefix =
    options.kind === 'verse'
      ? undefined
      : options.avoidStartKey?.split(':').slice(0, 2).join(':')
  const avoidVerse = options.kind === 'verse' ? options.avoidStartKey : undefined
  const { ref: start, book: firstBook } = await pickStart(
    index,
    filter,
    loadBookFn,
    avoidPrefix,
    avoidVerse,
  )

  if (options.kind === 'verse') {
    const verseText = firstBook.chapters[start.chapter - 1]?.[start.verse - 1]
    if (!verseText) throw new Error('Der Bibeltext ist leer.')
    const tokens = isPreprocessingActive(preprocess)
      ? preprocessTokens(verseText, preprocess)
      : wordsOf(verseText)
    if (!tokens.length) throw new Error('Der Bibeltext ist leer.')
    return {
      words: tokens.map((token) => ({ text: token, ref: { ...start } })),
      start,
      end: start,
    }
  }

  const targetWords =
    options.kind === 'time'
      ? Math.min(FULL_BIBLE_TARGET, Math.max(400, Math.round(options.seconds * 5.5)))
      : options.words

  const words: PassageWord[] = []
  let ref = start
  let book = firstBook
  let visits = 0

  while (words.length < targetWords && visits++ < MAX_VERSE_VISITS) {
    const verseText = book.chapters[ref.chapter - 1]?.[ref.verse - 1]
    if (verseText) {
      const originalTokens = wordsOf(verseText)
      if (verseMatchesLength(originalTokens.length, filter.length)) {
        const tokens = isPreprocessingActive(preprocess)
          ? preprocessTokens(verseText, preprocess)
          : originalTokens
        for (const token of tokens) {
          words.push({ text: token, ref: { ...ref } })
        }
      }
    }

    const next = nextRefInScope(index, ref, scopeIds)
    if (next.bookId !== book.id) {
      book = await loadBookFn(next.bookId)
    }
    ref = next
  }

  if (!words.length) throw new Error('Der Bibeltext ist leer.')

  const sliced = options.kind === 'words' ? words.slice(0, options.words) : words
  return {
    words: sliced,
    start: sliced[0].ref,
    end: sliced[sliced.length - 1].ref,
  }
}

/** Builds a passage from one exact, already loaded verse. */
export function buildVersePassage(
  book: BookData,
  ref: VerseRef,
  preprocess: TextPreprocessing = DEFAULT_PREPROCESSING,
): Passage {
  if (book.id !== ref.bookId) {
    throw new Error('Der Vers gehört nicht zu diesem Buch.')
  }
  const verseText = book.chapters[ref.chapter - 1]?.[ref.verse - 1]
  if (!verseText) throw new Error('Der Bibeltext ist leer.')

  const tokens = isPreprocessingActive(preprocess)
    ? preprocessTokens(verseText, preprocess)
    : wordsOf(verseText)
  if (!tokens.length) throw new Error('Der Bibeltext ist leer.')

  return {
    words: tokens.map((token) => ({ text: token, ref: { ...ref } })),
    start: { ...ref },
    end: { ...ref },
  }
}

/** Warms the cache with a random book so the next passage feels instant. */
export function prefetchRandomBook(index: BibleIndex, filter?: VerseFilter): void {
  const books = booksInScope(index, filter?.scope ?? 'all').filter(
    (book) =>
      !filter ||
      filter.length === 'all' ||
      (book.lengths?.[filter.length]?.verses ?? 0) > 0,
  )
  if (!books.length) return
  const meta = weightedPick(books, (book) => book.words)
  void loadBook(meta.id).catch(() => {
    // Prefetching is best-effort.
  })
}
