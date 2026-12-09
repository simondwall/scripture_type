export interface ChapterMeta {
  chapter: number
  verses: number
  words: number
}

export interface LengthBucket {
  verses: number
  words: number
}

export interface BookMeta {
  id: number
  osis: string
  usfm?: string
  name: string
  short: string
  testament: 'OT' | 'NT'
  chapters: ChapterMeta[]
  verses: number
  words: number
  lengths: Record<'short' | 'medium' | 'long', LengthBucket>
}

export interface BibleIndex {
  id: string
  name: string
  shortName: string
  language: string
  license: string
  licenseNote: string
  source: {
    dataset: string
    commit?: string
    primary: string
    retrieved?: string
  }
  generatedAt: string
  totals: {
    books: number
    verses: number
    words: number
  }
  books: BookMeta[]
}

export interface BookData {
  id: number
  /** One array per chapter; one string per verse. */
  chapters: string[][]
}

export interface VerseRef {
  bookId: number
  chapter: number
  verse: number
}

export interface PassageWord {
  text: string
  ref: VerseRef
}

export interface Passage {
  words: PassageWord[]
  start: VerseRef
  end: VerseRef
}

export type PassageOptions =
  | { kind: 'time'; seconds: number }
  | { kind: 'words'; words: number }
  | { kind: 'verse' }
