import type {
  BibleIndex,
  BookData,
  Passage,
  PassageOptions,
  PassageWord,
  VerseRef,
} from './types'

const DATA_DIR = `${import.meta.env.BASE_URL}bible/elb1905/`
const FULL_BIBLE_TARGET = 900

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

function advanceRef(index: BibleIndex, ref: VerseRef): VerseRef {
  const book = index.books[ref.bookId - 1]
  const chapter = book.chapters[ref.chapter - 1]

  if (ref.verse < chapter.verses) {
    return { bookId: ref.bookId, chapter: ref.chapter, verse: ref.verse + 1 }
  }
  if (ref.chapter < book.chapters.length) {
    return { bookId: ref.bookId, chapter: ref.chapter + 1, verse: 1 }
  }
  if (ref.bookId < index.books.length) {
    return { bookId: ref.bookId + 1, chapter: 1, verse: 1 }
  }
  return { bookId: 1, chapter: 1, verse: 1 }
}

function wordsOf(text: string): string[] {
  return text.split(' ').filter(Boolean)
}

async function pickStart(
  index: BibleIndex,
  loadBookFn: (id: number) => Promise<BookData>,
  avoidPrefix?: string,
): Promise<{ ref: VerseRef; book: BookData }> {
  let fallback: { ref: VerseRef; book: BookData } | null = null

  for (let attempt = 0; attempt < 8; attempt++) {
    const meta = weightedPick(index.books, (book) => book.words)
    const book = await loadBookFn(meta.id)
    const chapterChoice = weightedPick(
      meta.chapters.map((chapter, i) => ({ chapter, i })),
      (entry) => entry.chapter.words,
    )
    const verses = book.chapters[chapterChoice.i]
    if (!verses?.length) continue

    const candidate = Math.floor(Math.random() * verses.length)
    // Prefer a verse long enough to make a satisfying start, but fall back to
    // whatever is available in very short chapters.
    let verseIndex = candidate
    for (let offset = 0; offset < verses.length; offset++) {
      const i = (candidate + offset) % verses.length
      if (verses[i].length >= 24) {
        verseIndex = i
        break
      }
    }
    const ref: VerseRef = {
      bookId: meta.id,
      chapter: chapterChoice.chapter.chapter,
      verse: verseIndex + 1,
    }
    const result = { ref, book }
    fallback ??= result

    const prefix = `${ref.bookId}:${ref.chapter}`
    if (!avoidPrefix || prefix !== avoidPrefix) return result
  }

  if (!fallback) throw new Error('Kein passender Bibeltext gefunden.')
  return fallback
}

/**
 * Builds a coherent passage from consecutive verses, starting at a random
 * place in the Bible. Loaded books are cached by the caller (see loadBook).
 */
export async function buildPassage(
  index: BibleIndex,
  options: PassageOptions & { avoidStartKey?: string },
  loadBookFn: (id: number) => Promise<BookData> = loadBook,
): Promise<Passage> {
  const avoidPrefix = options.avoidStartKey?.split(':').slice(0, 2).join(':')
  const { ref: start, book: firstBook } = await pickStart(index, loadBookFn, avoidPrefix)

  const targetWords =
    options.kind === 'time'
      ? Math.min(FULL_BIBLE_TARGET, Math.max(400, Math.round(options.seconds * 5.5)))
      : options.words

  const words: PassageWord[] = []
  let ref = start
  let book = firstBook
  let guard = 0

  while (words.length < targetWords && guard++ < 5000) {
    const verseText = book.chapters[ref.chapter - 1]?.[ref.verse - 1]
    if (verseText) {
      for (const token of wordsOf(verseText)) {
        words.push({ text: token, ref: { ...ref } })
      }
    }

    ref = advanceRef(index, ref)
    if (ref.bookId !== book.id) {
      book = await loadBookFn(ref.bookId)
    }
  }

  if (!words.length) throw new Error('Der Bibeltext ist leer.')

  const sliced = options.kind === 'words' ? words.slice(0, options.words) : words
  return {
    words: sliced,
    start: sliced[0].ref,
    end: sliced[sliced.length - 1].ref,
  }
}

/** Warms the cache with a random book so the next passage feels instant. */
export function prefetchRandomBook(index: BibleIndex): void {
  const meta = weightedPick(index.books, (book) => book.words)
  void loadBook(meta.id).catch(() => {
    // Prefetching is best-effort.
  })
}
