#!/usr/bin/env node
/**
 * Builds the bundled Elberfelder 1905 data.
 *
 * Source: midvash/bible-data (per-book JSON), which imports the public-domain
 * "Unrevised Elberfelder 1905" (deuelo) from eBible.org.
 *
 * The generated files are committed so that normal builds need no network.
 * Run `pnpm build:bible` to refresh them.
 */
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'

const SOURCE_COMMIT = '9586bd8228a747962df1ee8692730422fb7eb2ec'
const SOURCE_BASE = `https://raw.githubusercontent.com/midvash/bible-data/${SOURCE_COMMIT}`
const VERSION = 'elb1905'
const ROOT = process.cwd()
const OUT_DIR = path.join(ROOT, 'public', 'bible', VERSION)
const CACHE_DIR = path.join(ROOT, '.cache', 'bible', SOURCE_COMMIT)

const books = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'books.json'), 'utf8'))

// Keep these in sync with src/lib/bible/filters.ts.
const LENGTH_BOUNDS = { short: 17, medium: 29 }
const lengthBucket = (wordCount) =>
  wordCount <= LENGTH_BOUNDS.short
    ? 'short'
    : wordCount <= LENGTH_BOUNDS.medium
      ? 'medium'
      : 'long'

const cleanText = (text) =>
  text
    .normalize('NFC')
    // Keep the text typable on a normal German keyboard: curly quotes and
    // dashes are replaced with their ASCII equivalents.
    .replace(/[\u201c\u201d\u201e\u201f]/g, '"')
    .replace(/[\u2018\u2019\u201a\u201b]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const wordCount = (text) => text.split(' ').filter(Boolean).length

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'scripturetype-build' } })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res.json()
}

async function loadSource(book) {
  await mkdir(CACHE_DIR, { recursive: true })
  const file = path.join(CACHE_DIR, `${book.osis}.json`)
  try {
    await stat(file)
  } catch {
    const data = await fetchJson(`${SOURCE_BASE}/versions/de/${VERSION}/books/${book.osis}.json`)
    await writeFile(file, JSON.stringify(data))
  }
  return JSON.parse(await readFile(file, 'utf8'))
}

async function main() {
  const metadata = await fetchJson(`${SOURCE_BASE}/versions/de/${VERSION}/metadata.json`)
  if (metadata.license !== 'public-domain') {
    throw new Error(`Refusing to bundle non-public-domain text: ${metadata.license}`)
  }

  await mkdir(OUT_DIR, { recursive: true })

  const indexBooks = []
  let totalVerses = 0
  let totalWords = 0
  let totalBytes = 0

  for (const book of books) {
    const source = await loadSource(book)
    if (source.book !== book.osis) {
      throw new Error(`Expected ${book.osis}, got ${source.book}`)
    }
    if (source.chapters.length === 0) {
      throw new Error(`No chapters for ${book.name}`)
    }

    const chapters = []
    const chapterMeta = []
    const lengths = {
      short: { verses: 0, words: 0 },
      medium: { verses: 0, words: 0 },
      long: { verses: 0, words: 0 },
    }
    let bookWords = 0
    let bookVerses = 0

    for (const chapter of source.chapters) {
      if (!Array.isArray(chapter.verses) || chapter.verses.length === 0) {
        throw new Error(`Empty chapter ${chapter.chapter} in ${book.name}`)
      }
      const verses = chapter.verses.map((verse, i) => {
        if (verse.number !== i + 1) {
          throw new Error(
            `Verse numbering gap in ${book.name} ${chapter.chapter}: expected ${i + 1}, got ${verse.number}`,
          )
        }
        const text = cleanText(verse.text)
        if (!text) throw new Error(`Empty verse ${book.name} ${chapter.chapter}:${verse.number}`)
        const words = wordCount(text)
        const bucket = lengthBucket(words)
        lengths[bucket].verses++
        lengths[bucket].words += words
        return text
      })
      const words = verses.reduce((sum, text) => sum + wordCount(text), 0)
      chapters.push(verses)
      chapterMeta.push({ chapter: chapter.chapter, verses: verses.length, words })
      bookWords += words
      bookVerses += verses.length
    }

    const fileName = `${String(book.id).padStart(2, '0')}.json`
    const payload = { id: book.id, chapters }
    const bytes = Buffer.byteLength(JSON.stringify(payload))
    await writeFile(path.join(OUT_DIR, fileName), JSON.stringify(payload))
    totalBytes += bytes

    indexBooks.push({
      id: book.id,
      osis: book.osis,
      name: book.name,
      short: book.short,
      testament: book.testament,
      chapters: chapterMeta,
      verses: bookVerses,
      words: bookWords,
      lengths,
    })
    totalVerses += bookVerses
    totalWords += bookWords
  }

  if (indexBooks.length !== 66) throw new Error(`Expected 66 books, got ${indexBooks.length}`)

  const index = {
    id: VERSION,
    name: 'Elberfelder Bibel 1905',
    shortName: 'ELB 1905',
    language: 'de',
    license: 'public-domain',
    licenseNote: 'Gemeinfrei (unrevidierte Elberfelder Übersetzung von 1905).',
    source: {
      dataset: 'https://github.com/midvash/bible-data',
      commit: SOURCE_COMMIT,
      primary: 'https://ebible.org/find/details.php?id=deuelo',
    },
    generatedAt: new Date().toISOString(),
    totals: { books: indexBooks.length, verses: totalVerses, words: totalWords },
    books: indexBooks,
  }

  await writeFile(path.join(OUT_DIR, 'index.json'), JSON.stringify(index))
  await writeFile(
    path.join(OUT_DIR, 'LICENSE.txt'),
    [
      'Elberfelder Bibel 1905 (unrevidierte Elberfelder Übersetzung)',
      '',
      'This text is in the public domain.',
      '',
      'Source: eBible.org, edition "deuelo" — https://ebible.org/find/details.php?id=deuelo',
      'Dataset: https://github.com/midvash/bible-data',
      `Dataset commit: ${SOURCE_COMMIT}`,
      '',
      'The 1905 text was used instead of the copyrighted ELB-BK edition from',
      'bibelkommentare.de (© Verbreitung des christlichen Glaubens e.V.).',
      '',
    ].join('\n'),
  )

  console.log(
    `Bundled ${indexBooks.length} books, ${totalVerses.toLocaleString('de-DE')} verses, ` +
      `${totalWords.toLocaleString('de-DE')} words (${(totalBytes / 1024 / 1024).toFixed(2)} MiB JSON).`,
  )
}

await main()
