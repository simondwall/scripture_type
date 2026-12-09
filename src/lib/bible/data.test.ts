/// <reference types="node" />
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { BibleIndex, BookData } from './types'

const dataDir = path.resolve('public/bible/sch1951')
const index = JSON.parse(readFileSync(path.join(dataDir, 'index.json'), 'utf8')) as BibleIndex
const orthography = JSON.parse(
  readFileSync(path.resolve('scripts/orthography.json'), 'utf8'),
) as { replace: Record<string, string> }

const books = index.books.map((meta) => {
  const file = path.join(dataDir, `${String(meta.id).padStart(2, '0')}.json`)
  return { meta, data: JSON.parse(readFileSync(file, 'utf8')) as BookData }
})

const allVerses = books.flatMap(({ data }) => data.chapters.flat())
const allText = allVerses.join(' ')

describe('bundled Schlachter 1951 data', () => {
  it('contains all 66 books and the expected totals', () => {
    expect(index.id).toBe('sch1951')
    expect(index.shortName).toBe('SCH 1951')
    expect(index.license).toBe('CC-BY-4.0')
    expect(index.books).toHaveLength(66)
    expect(index.totals.books).toBe(66)
    expect(index.totals.verses).toBe(31_101)
    expect(index.totals.words).toBeGreaterThan(700_000)
  })

  it('keeps the book order and file structure consistent', () => {
    for (const [position, { meta, data }] of books.entries()) {
      expect(meta.id).toBe(position + 1)
      expect(data.id).toBe(meta.id)
      expect(data.chapters).toHaveLength(meta.chapters.length)
    }
  })

  it('counts every non-empty verse exactly once', () => {
    let totalVerses = 0
    let totalWords = 0

    for (const { meta, data } of books) {
      let bookVerses = 0
      let bookWords = 0
      let emptyVerses = 0

      for (let chapterIndex = 0; chapterIndex < data.chapters.length; chapterIndex++) {
        const versesOfChapter = data.chapters[chapterIndex]
        const chapterMeta = meta.chapters[chapterIndex]
        expect(chapterMeta.chapter).toBe(chapterIndex + 1)
        expect(versesOfChapter).toHaveLength(chapterMeta.verses)

        for (const verse of versesOfChapter) {
          if (!verse) {
            emptyVerses++
            continue
          }
          bookVerses++
          const count = verse.split(' ').filter(Boolean).length
          bookWords += count
        }
      }

      expect(bookWords).toBe(meta.words)
      expect(bookVerses + emptyVerses).toBe(
        meta.chapters.reduce((sum, chapter) => sum + chapter.verses, 0),
      )
      expect(meta.verses).toBe(bookVerses)

      totalVerses += bookVerses
      totalWords += bookWords
    }

    expect(totalVerses).toBe(index.totals.verses)
    expect(totalWords).toBe(index.totals.words)
  })

  it('keeps only the known empty verse for Matthew 21:44', () => {
    const empties: string[] = []
    for (const { meta, data } of books) {
      data.chapters.forEach((verses, chapterIndex) => {
        verses.forEach((verse, verseIndex) => {
          if (!verse) empties.push(`${meta.name} ${chapterIndex + 1}:${verseIndex + 1}`)
        })
      })
    }
    expect(empties).toEqual(['Matthäus 21:44'])
  })

  it('contains no leftover pre-reform spellings or editorial marks', () => {
    const vocabulary = new Set(allText.match(/[A-Za-zÄÖÜäöüß]+/g) ?? [])
    const remaining = Object.keys(orthography.replace).filter((word) => vocabulary.has(word))
    expect(remaining).toEqual([])
    expect(allText).not.toMatch(/[\[\]«»`]/)
    expect(allText).toMatch(/\bdass\b/)
  })
})
