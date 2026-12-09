#!/usr/bin/env node
/**
 * Builds the bundled Schlachter 1951 data (SCH 1951).
 *
 * Source: eBible.org, edition "deu1951" (USFX zip).
 * Copyright © 1951 Genfer Bibelgesellschaft, licensed under CC BY 4.0.
 *
 * The generated files are committed so that normal builds need no network.
 * Run `pnpm build:bible` to refresh them.
 *
 * Changes made for ScriptureType are documented in the generated
 * MODIFICATIONS.md and LICENSE.txt files. Only orthography and typography are
 * modernised; wording, grammar and proper names are left untouched.
 */
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { inflateRawSync } from 'node:zlib'
import path from 'node:path'

const VERSION = 'sch1951'
const SOURCE_URL = 'https://eBible.org/Scriptures/deu1951_usfx.zip'
const SOURCE_ENTRY = 'deu1951_usfx.xml'
const SOURCE_PAGE = 'https://ebible.org/deu1951/'
const SOURCE_COPYRIGHT = 'https://ebible.org/deu1951/copyright.htm'
const ROOT = process.cwd()
const OUT_DIR = path.join(ROOT, 'public', 'bible', VERSION)
const CACHE_DIR = path.join(ROOT, '.cache', 'bible')
const CACHE_ZIP = path.join(CACHE_DIR, `${VERSION}.zip`)

const books = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'books.json'), 'utf8'))
const orthography = JSON.parse(
  await readFile(path.join(ROOT, 'scripts', 'orthography.json'), 'utf8'),
)

// Keep these in sync with src/lib/bible/filters.ts.
const LENGTH_BOUNDS = { short: 17, medium: 29 }
const lengthBucket = (wordCount) =>
  wordCount <= LENGTH_BOUNDS.short
    ? 'short'
    : wordCount <= LENGTH_BOUNDS.medium
      ? 'medium'
      : 'long'

/** Reads one entry from a ZIP archive without external dependencies. */
async function readZipEntry(zipPath, entryName) {
  const buf = await readFile(zipPath)
  const EOCD = 0x06054b50
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === EOCD) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('ZIP: end of central directory not found')

  const entries = buf.readUInt16LE(eocd + 10)
  let offset = buf.readUInt32LE(eocd + 16)

  for (let i = 0; i < entries; i++) {
    if (buf.readUInt32LE(offset) !== 0x02014b50) throw new Error('ZIP: bad directory entry')
    const method = buf.readUInt16LE(offset + 10)
    const compressedSize = buf.readUInt32LE(offset + 20)
    const nameLength = buf.readUInt16LE(offset + 28)
    const extraLength = buf.readUInt16LE(offset + 30)
    const commentLength = buf.readUInt16LE(offset + 32)
    const localOffset = buf.readUInt32LE(offset + 42)
    const name = buf.toString('utf8', offset + 46, offset + 46 + nameLength)

    if (name === entryName) {
      if (buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('ZIP: bad local header')
      const localNameLength = buf.readUInt16LE(localOffset + 26)
      const localExtraLength = buf.readUInt16LE(localOffset + 28)
      const start = localOffset + 30 + localNameLength + localExtraLength
      const data = buf.subarray(start, start + compressedSize)
      if (method === 0) return data.toString('utf8')
      if (method === 8) return inflateRawSync(data).toString('utf8')
      throw new Error(`ZIP: unsupported compression method ${method}`)
    }

    offset += 46 + nameLength + extraLength + commentLength
  }

  throw new Error(`ZIP: entry "${entryName}" not found`)
}

async function loadSourceXml() {
  await mkdir(CACHE_DIR, { recursive: true })
  try {
    await stat(CACHE_ZIP)
  } catch {
    const res = await fetch(SOURCE_URL, { headers: { 'User-Agent': 'scripturetype-build' } })
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${SOURCE_URL}`)
    await writeFile(CACHE_ZIP, Buffer.from(await res.arrayBuffer()))
  }
  return readZipEntry(CACHE_ZIP, SOURCE_ENTRY)
}

function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

const stats = {
  verseNumberNotes: 0,
  bracketPairs: 0,
  quotes: 0,
  backticks: 0,
  orthography: 0,
  emptyVerses: [],
  orthographyCounts: new Map(),
}

/**
 * Converts one USFX verse into typable text.
 *
 * Only editorial/typographic noise is removed:
 * - the leading `(059-11)` style alternate verse numbers
 * - supplied-word brackets (the words themselves are kept)
 * - guillemets, curly quotes, backticks and dashes that a German keyboard
 *   cannot type directly
 */
function cleanText(raw) {
  let text = decodeEntities(raw)

  // Alternate verse numbering such as "(059-11)" or "(064-1b)" at the start.
  const note = /^\s*\(\d{1,4}-\d{1,4}[a-z]?\)\s*/
  if (note.test(text)) {
    stats.verseNumberNotes++
    text = text.replace(note, '')
  }

  // Remove any remaining USFX markup.
  text = text.replace(/<[^>]+>/g, ' ')

  stats.bracketPairs += Math.min(
    (text.match(/\[/g) ?? []).length,
    (text.match(/\]/g) ?? []).length,
  )
  stats.backticks += (text.match(/`/g) ?? []).length

  text = text
    .normalize('NFC')
    // Editorial supplied-word markers are not part of the running text.
    .replace(/[[\]]/g, '')
    // Guillemets, curly quotes and backtick-like marks.
    .replace(/[«»“”„‟]/g, '"')
    .replace(/[‘’‚‛´`]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  stats.quotes += (text.match(/"/g) ?? []).length

  // Conservative orthography pass: whole words only.
  text = text.replace(/[A-Za-zÄÖÜäöüß]+/g, (word) => {
    const replacement = orthography.replace[word]
    if (!replacement) return word
    stats.orthography++
    stats.orthographyCounts.set(word, (stats.orthographyCounts.get(word) ?? 0) + 1)
    return replacement
  })

  return text.replace(/\s+/g, ' ').trim()
}

const wordCount = (text) => text.split(' ').filter(Boolean).length

function parseUsfx(xml) {
  const parsed = []
  const bookPattern = /<book id="([^"]+)">([\s\S]*?)<\/book>/g
  let match

  while ((match = bookPattern.exec(xml))) {
    const [, usfm, body] = match
    const chapterPattern = /<c id="(\d+)"\s*\/>/g
    const chapterMatches = [...body.matchAll(chapterPattern)]
    const chapters = []

    for (let i = 0; i < chapterMatches.length; i++) {
      const chapterId = Number(chapterMatches[i][1])
      const from = chapterMatches[i].index + chapterMatches[i][0].length
      const to = i + 1 < chapterMatches.length ? chapterMatches[i + 1].index : body.length
      const chapterBody = body.slice(from, to)
      const verses = new Map()

      const versePattern = /<v\b[^>]*\bid="(\d+)"[^>]*\/>([\s\S]*?)<ve\s*\/>/g
      let verseMatch
      while ((verseMatch = versePattern.exec(chapterBody))) {
        const verseId = Number(verseMatch[1])
        if (verses.has(verseId)) {
          throw new Error(`Duplicate verse ${usfm} ${chapterId}:${verseId}`)
        }
        verses.set(verseId, verseMatch[2])
      }

      if (!verses.size) throw new Error(`No verses in ${usfm} ${chapterId}`)
      chapters.push({ chapter: chapterId, verses })
    }

    if (!chapters.length) throw new Error(`No chapters in ${usfm}`)
    parsed.push({ usfm, chapters })
  }

  return parsed
}

async function main() {
  const xml = await loadSourceXml()
  const sourceBooks = parseUsfx(xml)

  if (sourceBooks.length !== books.length) {
    throw new Error(`Expected ${books.length} books, parsed ${sourceBooks.length}`)
  }

  await mkdir(OUT_DIR, { recursive: true })

  const indexBooks = []
  let totalVerses = 0
  let totalWords = 0
  let totalBytes = 0
  let skippedEmptyVerses = 0

  for (let bookIndex = 0; bookIndex < books.length; bookIndex++) {
    const book = books[bookIndex]
    const source = sourceBooks[bookIndex]
    if (source.usfm !== book.usfm) {
      throw new Error(`Expected ${book.usfm} at position ${book.id}, got ${source.usfm}`)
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

    for (let chapterIndex = 0; chapterIndex < source.chapters.length; chapterIndex++) {
      const chapter = source.chapters[chapterIndex]
      if (chapter.chapter !== chapterIndex + 1) {
        throw new Error(
          `Chapter numbering gap in ${book.name}: expected ${chapterIndex + 1}, got ${chapter.chapter}`,
        )
      }

      const maxVerse = Math.max(...chapter.verses.keys())
      const verses = []
      for (let verseId = 1; verseId <= maxVerse; verseId++) {
        const raw = chapter.verses.get(verseId)
        if (raw === undefined) {
          throw new Error(`Missing verse ${book.name} ${chapter.chapter}:${verseId}`)
        }
        const text = cleanText(raw)
        if (!text) {
          // Schlachter 1951 omits Matthew 21:44. Keep the empty slot so the
          // following verse references stay accurate.
          skippedEmptyVerses++
          stats.emptyVerses.push(`${book.name} ${chapter.chapter}:${verseId}`)
        } else {
          const words = wordCount(text)
          lengths[lengthBucket(words)].verses++
          lengths[lengthBucket(words)].words += words
          bookWords += words
          bookVerses++
        }
        verses.push(text)
      }

      chapters.push(verses)
      chapterMeta.push({
        chapter: chapter.chapter,
        verses: verses.length,
        words: verses.reduce((sum, text) => sum + wordCount(text), 0),
      })
    }

    const fileName = `${String(book.id).padStart(2, '0')}.json`
    const payload = { id: book.id, chapters }
    const bytes = Buffer.byteLength(JSON.stringify(payload))
    await writeFile(path.join(OUT_DIR, fileName), JSON.stringify(payload))
    totalBytes += bytes

    indexBooks.push({
      id: book.id,
      osis: book.osis,
      usfm: book.usfm,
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
  if (totalVerses !== 31101) {
    throw new Error(`Expected 31101 non-empty verses, got ${totalVerses}`)
  }

  const index = {
    id: VERSION,
    name: 'Schlachter-Bibel 1951',
    shortName: 'SCH 1951',
    language: 'de',
    license: 'CC-BY-4.0',
    licenseNote:
      '© 1951 Genfer Bibelgesellschaft. Lizenz CC BY 4.0. Die Rechtschreibung wurde für ScriptureType modernisiert; der ursprüngliche Lizenzgeber unterstützt diese Änderungen nicht.',
    source: {
      dataset: SOURCE_URL,
      primary: SOURCE_PAGE,
      retrieved: new Date().toISOString().slice(0, 10),
    },
    generatedAt: new Date().toISOString(),
    totals: { books: indexBooks.length, verses: totalVerses, words: totalWords },
    books: indexBooks,
  }

  await writeFile(path.join(OUT_DIR, 'index.json'), JSON.stringify(index))

  const license = [
    'Schlachter-Bibel 1951',
    '',
    'Die Heilige Schrift des Alten und Neuen Testaments nach dem Urtext,',
    'übersetzt von Franz Eugen Schlachter, neue Überarbeitung 1951 durch die',
    'Genfer Bibelgesellschaft.',
    '',
    'Copyright © 1951 Genfer Bibelgesellschaft',
    '',
    'Lizenz: Creative Commons Attribution 4.0 (CC BY 4.0)',
    'https://creativecommons.org/licenses/by/4.0/',
    '',
    'Quelle: eBible.org, Edition "deu1951"',
    `- ${SOURCE_PAGE}`,
    `- ${SOURCE_COPYRIGHT}`,
    `- ${SOURCE_URL}`,
    '',
    'Sie dürfen diesen Text in jedem Format teilen und weitergeben, sofern Sie',
    'die Copyright- und Quellenangaben beibehalten und Änderungen kenntlich',
    'machen. Die vollständigen Bedingungen stehen unter der oben genannten',
    'CC-BY-4.0-Lizenz.',
    '',
    'Änderungen für ScriptureType:',
    '- Die Rechtschreibung wurde behutsam an die heutige deutsche Orthographie',
    '  angepasst (vor allem ß → ss nach kurzem Vokal, z. B. daß → dass).',
    '  Wortlaut, Grammatik, Eigennamen und theologische Schreibweisen bleiben',
    '  unverändert.',
    '- Anführungszeichen, Gedankenstriche und ähnliche Satzzeichen wurden für',
    '  die Tastatureingabe auf ASCII-Zeichen vereinfacht.',
    '- Redaktionelle Verseinzählungen wie "(059-11)" sowie die Klammern um',
    '  ergänzte Wörter wurden entfernt; die Wörter selbst bleiben erhalten.',
    '- Leerraum wurde normalisiert.',
    '',
    'Diese Änderungen werden im Sinne der CC-BY-4.0-Lizenz kenntlich gemacht.',
    'Der ursprüngliche Lizenzgeber unterstützt diese Änderungen nicht und ist',
    'für sie nicht verantwortlich.',
    '',
    'Eine detaillierte Änderungsliste steht in MODIFICATIONS.md.',
    '',
  ].join('\n')
  await writeFile(path.join(OUT_DIR, 'LICENSE.txt'), license)

  const replacements = [...stats.orthographyCounts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de'),
  )
  const generatedDate = new Date().toISOString().slice(0, 10)
  const modifications = [
    '# Änderungen an der Schlachter-Bibel 1951',
    '',
    `Quelle: [eBible.org, Edition deu1951](${SOURCE_PAGE})`,
    '',
    `Stand der Datenerzeugung: ${generatedDate}`,
    '',
    'Der Text wurde für ScriptureType ausschließlich in Rechtschreibung und',
    'Typographie angepasst. Wortlaut, Grammatik und Eigennamen sind unverändert.',
    '',
    '## Zusammenfassung',
    '',
    `- Ersetzte Wörter (Rechtschreibung): ${stats.orthography.toLocaleString('de-DE')}`,
    `- Entfernte redaktionelle Versnummern: ${stats.verseNumberNotes.toLocaleString('de-DE')}`,
    `- Entfernte Klammerpaare um ergänzte Wörter: ${stats.bracketPairs.toLocaleString('de-DE')}`,
    `- Vereinheitlichte Anführungszeichen: ${stats.quotes.toLocaleString('de-DE')}`,
    `- Entfernte Backticks: ${stats.backticks.toLocaleString('de-DE')}`,
    `- Leere Verse (beibehalten für die Verszählung): ${skippedEmptyVerses}`,
    ...(stats.emptyVerses.length ? ['', `  - ${stats.emptyVerses.join(', ')}`] : []),
    '',
    '## Rechtschreibung',
    '',
    'Die folgenden ganzen Wörter wurden ersetzt. Die Liste ist vollständig und',
    'wird aus `scripts/orthography.json` erzeugt.',
    '',
    '| Alt | Neu | Vorkommen |',
    '| --- | --- | ---: |',
    ...replacements.map(([from, count]) => `| ${from} | ${orthography.replace[from]} | ${count} |`),
    '',
    '## Typographie',
    '',
    '- « » und typografische Anführungszeichen → `"`',
    '- ‘ ’ ‚ ‛ ´ ` → `\'`',
    '- Halbgeviert- und Geviertstrich → `-`',
    '- Auslassungspunkte → `...`',
    '- Geschützte und schmale Leerzeichen → normales Leerzeichen',
    '- Eckige Klammern um ergänzte Wörter entfernt, Wörter beibehalten',
    '- Führende redaktionelle Versnummern wie `(059-11)` entfernt',
    '',
  ].join('\n')
  await writeFile(path.join(OUT_DIR, 'MODIFICATIONS.md'), modifications)

  console.log(
    `Bundled ${indexBooks.length} books, ${totalVerses.toLocaleString('de-DE')} verses, ` +
      `${totalWords.toLocaleString('de-DE')} words (${(totalBytes / 1024 / 1024).toFixed(2)} MiB JSON).`,
  )
  console.log(
    `Orthography: ${stats.orthography.toLocaleString('de-DE')} replacements, ` +
      `${stats.verseNumberNotes} verse-number notes, ${stats.bracketPairs} bracket pairs removed.`,
  )
  if (skippedEmptyVerses) console.log(`Empty verse slots kept: ${stats.emptyVerses.join(', ')}`)
}

await main()
