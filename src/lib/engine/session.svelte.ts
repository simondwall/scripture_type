import { buildPassage, buildVersePassage, loadBook, loadIndex, prefetchRandomBook } from '$lib/bible/api'
import {
  DEFAULT_FILTER,
  compactFilterLabel,
  filterDescription as describeFilter,
  isFilterActive,
  type VerseFilter,
} from '$lib/bible/filters'
import {
  DEFAULT_PREPROCESSING,
  isPreprocessingActive,
  preprocessingDescription,
  preprocessingSummary,
  type TextPreprocessing,
} from '$lib/bible/preprocess'
import { formatRange, refKey } from '$lib/bible/refs'
import { verseAt } from '$lib/bible/story'
import type { BibleIndex, PassageWord, VerseRef } from '$lib/bible/types'
import { pbs, type PersonalBest } from '$lib/stores/pbs.svelte'
import { stats } from '$lib/stores/stats.svelte'
import { story } from '$lib/stores/story.svelte'
import type { TestMode } from '$lib/stores/settings.svelte'
import { backspaceEdit, deleteWordEdit } from './editing'
import {
  EXTRA_CHAR_LIMIT,
  accuracyFailReached,
  accuracyFromAttempts,
  allWordsCorrect,
  consistencyFromSnapshots,
  countCharacters,
  wpmFromChars,
  type Attempt,
  type CharCounts,
  type Result,
  type StoryResultInfo,
  type Snapshot,
} from './metrics'

type Status = 'loading' | 'ready' | 'running' | 'finished' | 'failed' | 'error'

interface PbInfo {
  isPb: boolean
  previous: PersonalBest | null
  current: PersonalBest
}

export interface SessionStartOptions {
  filter?: VerseFilter
  failAccuracy?: number
  preprocess?: TextPreprocessing
}

export interface StoryContext {
  bookId: number
  bookName: string
  /** Verses completed before the verse currently being typed. */
  bookCompleted: number
  bookVerses: number
  overallCompleted: number
  overallVerses: number
  bibleComplete: boolean
}

class TypingSession {
  status = $state<Status>('loading')
  error = $state('')
  words = $state<PassageWord[]>([])
  typed = $state<string[]>([])
  activeIndex = $state(0)
  elapsedMs = $state(0)
  snapshots = $state<Snapshot[]>([])
  result = $state<Result | null>(null)
  pbInfo = $state<PbInfo | null>(null)
  generation = $state(0)
  mode = $state<TestMode>('time')
  amount = $state(30)
  filter = $state<VerseFilter>({ ...DEFAULT_FILTER })
  /** Accuracy percentage at which the test is aborted; 0 disables it. */
  failAccuracy = $state(0)
  preprocess = $state<TextPreprocessing>({ ...DEFAULT_PREPROCESSING })

  storyMode = $state(false)
  storyBookId = $state(1)
  storyRef = $state<VerseRef | null>(null)
  storyContext = $state<StoryContext | null>(null)

  index = $state<BibleIndex | null>(null)

  #startedAt = 0
  #timer: ReturnType<typeof setInterval> | null = null
  #attempts: Attempt[] = []
  #attemptCursor = 0
  #lastSecond = 0
  #previousRawChars = 0
  #lastStartKey = ''
  #storyRefCompleted = false
  #token = 0

  get currentWord(): PassageWord | undefined {
    return this.words[this.activeIndex]
  }

  get currentTyped(): string {
    return this.typed[this.activeIndex] ?? ''
  }

  get reference(): string {
    if (!this.index || !this.words.length) return ''
    const start = this.words[0].ref
    const end = this.words[Math.min(this.activeIndex, this.words.length - 1)].ref
    return formatRange(start, end, this.index)
  }

  get filterActive(): boolean {
    return isFilterActive(this.filter)
  }

  get filterSummary(): string {
    return compactFilterLabel(this.filter, this.index)
  }

  get filterDescription(): string {
    return describeFilter(this.filter, this.index)
  }

  get preprocessActive(): boolean {
    return isPreprocessingActive(this.preprocess)
  }

  get preprocessSummary(): string {
    return preprocessingSummary(this.preprocess)
  }

  get preprocessDescription(): string {
    return preprocessingDescription(this.preprocess)
  }

  get remainingMs(): number {
    if (this.mode === 'time') return Math.max(0, this.amount * 1000 - this.elapsedMs)
    return this.elapsedMs
  }

  get live() {
    const counts = countCharacters(
      this.words,
      this.typed,
      this.activeIndex,
      this.status === 'finished' || this.status === 'failed',
    )
    // Avoid absurd WPM spikes during the first few keystrokes.
    const duration = this.status === 'running' ? Math.max(this.elapsedMs, 1000) : 0
    return {
      wpm: duration ? wpmFromChars(counts.correctChars, duration) : 0,
      raw: duration ? wpmFromChars(counts.rawChars, duration) : 0,
      accuracy: this.#attempts.length ? accuracyFromAttempts(this.#attempts) : 100,
    }
  }

  async start(
    mode: TestMode,
    amount: number,
    options: SessionStartOptions = {},
  ): Promise<void> {
    const token = ++this.#token
    this.#resetSession()
    this.storyMode = false
    this.storyRef = null
    this.storyContext = null
    this.#storyRefCompleted = false
    this.mode = mode
    this.amount = amount
    this.filter = { ...(options.filter ?? this.filter) }
    this.failAccuracy = options.failAccuracy ?? this.failAccuracy
    this.preprocess = { ...(options.preprocess ?? this.preprocess) }

    try {
      this.index ??= await loadIndex()
      const passage = await buildPassage(
        this.index,
        mode === 'time'
          ? {
              kind: 'time',
              seconds: amount,
              avoidStartKey: this.#lastStartKey,
              filter: this.filter,
              preprocess: this.preprocess,
            }
          : mode === 'words'
            ? {
                kind: 'words',
                words: amount,
                avoidStartKey: this.#lastStartKey,
                filter: this.filter,
                preprocess: this.preprocess,
              }
            : {
                kind: 'verse',
                avoidStartKey: this.#lastStartKey,
                filter: this.filter,
                preprocess: this.preprocess,
              },
      )
      if (token !== this.#token) return

      this.words = passage.words
      this.typed = passage.words.map(() => '')
      this.activeIndex = 0
      this.#lastStartKey = refKey(passage.start)
      this.status = 'ready'
      this.generation++
      prefetchRandomBook(this.index, this.filter)
    } catch (error) {
      if (token !== this.#token) return
      this.#setError(error)
    }
  }

  /** Starts (or resumes) the next uncompleted verse of a book. */
  async startStory(bookId: number, options: SessionStartOptions = {}): Promise<void> {
    const token = ++this.#token
    const requested = Math.min(66, Math.max(1, Math.trunc(bookId)))
    this.#resetSession()
    this.storyMode = true
    this.mode = 'verse'
    this.amount = 1
    this.filter = { ...DEFAULT_FILTER }
    this.failAccuracy = options.failAccuracy ?? this.failAccuracy
    this.preprocess = { ...(options.preprocess ?? this.preprocess) }
    this.storyBookId = requested
    this.storyRef = null
    this.storyContext = null
    this.#storyRefCompleted = false

    try {
      this.index ??= await loadIndex()
      if (token !== this.#token) return

      const targetId = this.#nextStoryBook(requested)

      if (targetId === null) {
        this.storyBookId = requested
        this.storyContext = this.#buildStoryContext(requested, true)
        this.status = 'ready'
        this.generation++
        return
      }

      const book = await loadBook(targetId)
      if (token !== this.#token) return

      const completed = story.completed(targetId)
      const ref = verseAt(book, completed)
      if (!ref) throw new Error('Der Story-Fortschritt passt nicht zum Bibeltext.')

      const passage = buildVersePassage(book, ref, this.preprocess)
      this.storyBookId = targetId
      this.storyRef = ref
      this.words = passage.words
      this.typed = passage.words.map(() => '')
      this.activeIndex = 0
      this.storyContext = this.#buildStoryContext(targetId, false)
      this.status = 'ready'
      this.generation++
    } catch (error) {
      if (token !== this.#token) return
      this.#setError(error)
    }
  }

  /** Advances to the next uncompleted story verse, or the next book. */
  nextStoryVerse(): Promise<void> {
    if (!this.storyMode) return this.restart()
    return this.startStory(this.storyBookId)
  }

  /**
   * Applies new text/abort options. Freeplay starts a new passage; story mode
   * rebuilds the exact verse that is currently on screen.
   */
  applyOptions(options: SessionStartOptions = {}): Promise<void> {
    if (this.storyMode) {
      if (this.storyRef) return this.#startStoryAt(this.storyRef, options)
      return Promise.resolve()
    }
    return this.start(this.mode, this.amount, options)
  }

  restart(): Promise<void> {
    if (this.storyMode) return this.startStory(this.storyBookId)
    return this.start(this.mode, this.amount)
  }

  #startStoryAt(ref: VerseRef, options: SessionStartOptions = {}): Promise<void> {
    const token = ++this.#token
    const alreadyCompleted = this.#storyRefCompleted
    this.#resetSession()
    this.storyMode = true
    this.mode = 'verse'
    this.amount = 1
    this.filter = { ...DEFAULT_FILTER }
    this.failAccuracy = options.failAccuracy ?? this.failAccuracy
    this.preprocess = { ...(options.preprocess ?? this.preprocess) }
    this.storyRef = ref
    this.#storyRefCompleted = alreadyCompleted
    this.storyContext = null

    return (async () => {
      try {
        this.index ??= await loadIndex()
        if (token !== this.#token) return
        const book = await loadBook(ref.bookId)
        if (token !== this.#token) return

        const passage = buildVersePassage(book, ref, this.preprocess)
        this.storyBookId = ref.bookId
        this.words = passage.words
        this.typed = passage.words.map(() => '')
        this.activeIndex = 0
        this.storyContext = this.#buildStoryContext(ref.bookId, false)
        this.status = 'ready'
        this.generation++
      } catch (error) {
        if (token !== this.#token) return
        this.#setError(error)
      }
    })()
  }

  #nextStoryBook(fromId: number): number | null {
    if (!this.index) return null
    const total = this.index.books.length
    for (let offset = 0; offset < total; offset++) {
      const id = ((fromId - 1 + offset) % total) + 1
      const meta = this.index.books[id - 1]
      if (meta && story.completed(id) < meta.verses) return id
    }
    return null
  }

  #buildStoryContext(bookId: number, bibleComplete: boolean): StoryContext {
    const meta = this.index?.books[bookId - 1]
    return {
      bookId,
      bookName: meta?.name ?? '',
      bookCompleted: story.completed(bookId),
      bookVerses: meta?.verses ?? 0,
      overallCompleted: story.totalCompleted(),
      overallVerses: this.index?.totals.verses ?? 0,
      bibleComplete,
    }
  }

  #resetSession(): void {
    this.#stopTimer()
    this.status = 'loading'
    this.error = ''
    this.result = null
    this.pbInfo = null
    this.words = []
    this.typed = []
    this.activeIndex = 0
    this.elapsedMs = 0
    this.snapshots = []
    this.#attempts = []
    this.#attemptCursor = 0
    this.#lastSecond = 0
    this.#previousRawChars = 0
    this.#startedAt = 0
  }

  #setError(error: unknown): void {
    this.status = 'error'
    this.error = error instanceof Error ? error.message : 'Der Bibeltext konnte nicht geladen werden.'
  }

  /** Repeats the current passage without loading new verses. */
  retrySame(): void {
    if (!this.words.length) return
    this.#stopTimer()
    this.typed = this.words.map(() => '')
    this.activeIndex = 0
    this.elapsedMs = 0
    this.snapshots = []
    this.result = null
    this.pbInfo = null
    this.#attempts = []
    this.#attemptCursor = 0
    this.#lastSecond = 0
    this.#previousRawChars = 0
    this.#startedAt = 0
    this.status = 'ready'
    if (this.storyMode) {
      this.storyContext = this.#buildStoryContext(this.storyBookId, false)
    }
    this.generation++
  }

  insert(text: string): void {
    if (
      this.status === 'finished' ||
      this.status === 'failed' ||
      this.status === 'loading' ||
      this.status === 'error'
    ) {
      return
    }
    if (this.mode === 'time' && this.status === 'running' && this.elapsedMs >= this.amount * 1000) {
      this.#finish()
      return
    }

    for (const char of Array.from(text)) {
      if (char === ' ' || char === '\n' || char === '\r' || char === '\t') {
        this.#typeSpace()
      } else if (char.length === 1 && !char.match(/[\u0000-\u001f\u007f]/)) {
        this.#typeChar(char)
      }
      if ((this.status as string) === 'finished' || (this.status as string) === 'failed') return
    }
  }

  backspace(): void {
    if (this.status !== 'running' && this.status !== 'ready') return
    const next = backspaceEdit({ typed: this.typed, activeIndex: this.activeIndex })
    this.typed = next.typed
    this.activeIndex = next.activeIndex
  }

  deleteWord(): void {
    if (this.status !== 'running' && this.status !== 'ready') return
    const next = deleteWordEdit({ typed: this.typed, activeIndex: this.activeIndex })
    this.typed = next.typed
    this.activeIndex = next.activeIndex
  }

  #typeChar(char: string): void {
    const word = this.words[this.activeIndex]
    if (!word) return
    if (this.status === 'ready') this.#begin()

    const value = this.typed[this.activeIndex] ?? ''
    if (value.length >= word.text.length + EXTRA_CHAR_LIMIT) return

    const charIndex = value.length
    const expected = word.text[charIndex]
    this.#attempts.push({
      correct: expected === char,
      at: Math.max(0, performance.now() - this.#startedAt),
      space: false,
      expected,
      typed: char,
      wordIndex: this.activeIndex,
      charIndex,
      previousExpected: charIndex > 0 ? word.text[charIndex - 1] : undefined,
    })
    this.typed[this.activeIndex] = value + char

    if (this.#checkAccuracyFail()) return

    if (
      this.activeIndex === this.words.length - 1 &&
      this.typed[this.activeIndex] === word.text
    ) {
      this.#finish()
    }
  }

  #typeSpace(): void {
    const value = this.typed[this.activeIndex] ?? ''
    if (!value) return
    if (this.status === 'ready') this.#begin()

    const word = this.words[this.activeIndex]
    this.#attempts.push({
      correct: value === word.text,
      at: Math.max(0, performance.now() - this.#startedAt),
      space: true,
      expected: ' ',
      typed: ' ',
      wordIndex: this.activeIndex,
      charIndex: word.text.length,
      previousExpected: word.text.length > 0 ? word.text[word.text.length - 1] : undefined,
    })

    if (this.#checkAccuracyFail()) return

    if (this.activeIndex >= this.words.length - 1) {
      this.#finish()
      return
    }
    this.activeIndex++
  }

  #begin(): void {
    this.status = 'running'
    this.#startedAt = performance.now()
    this.#timer = setInterval(() => this.#tick(), 100)
  }

  #tick(): void {
    if (this.status !== 'running') return
    this.elapsedMs = Math.max(0, performance.now() - this.#startedAt)

    const wholeSeconds = Math.floor(this.elapsedMs / 1000)
    while (this.#lastSecond < wholeSeconds && this.#lastSecond < 3600) {
      this.#lastSecond++
      this.#recordSnapshot(this.#lastSecond * 1000, false)
    }

    if (this.mode === 'time' && this.elapsedMs >= this.amount * 1000) {
      this.#finish()
    }
  }

  #recordSnapshot(atMs: number, final: boolean, finalCounts?: CharCounts): void {
    const counts =
      finalCounts ?? countCharacters(this.words, this.typed, this.activeIndex, false)
    const wpm = wpmFromChars(counts.correctChars, atMs)
    const raw = wpmFromChars(counts.rawChars, atMs)
    const rawInstant = Math.max(0, ((counts.rawChars - this.#previousRawChars) / 5) * 60)
    this.#previousRawChars = counts.rawChars

    let errors = 0
    while (
      this.#attemptCursor < this.#attempts.length &&
      this.#attempts[this.#attemptCursor].at <= atMs
    ) {
      if (!this.#attempts[this.#attemptCursor].correct) errors++
      this.#attemptCursor++
    }

    this.snapshots.push({
      second: atMs / 1000,
      wpm,
      raw,
      errors,
      rawInstant: final ? 0 : rawInstant,
    })
  }

  #checkAccuracyFail(): boolean {
    if (this.failAccuracy <= 0) return false
    if (!accuracyFailReached(this.#attempts, this.failAccuracy)) return false
    this.#finish(`Genauigkeit unter ${this.failAccuracy} %`)
    return true
  }

  #finish(failureReason: string | null = null): void {
    if (this.status === 'finished' || this.status === 'failed') return
    const failed = failureReason !== null
    const now = performance.now()
    this.elapsedMs = Math.max(0, now - this.#startedAt)
    this.#stopTimer()
    this.status = failed ? 'failed' : 'finished'

    const durationMs = failed
      ? Math.max(1, this.elapsedMs)
      : this.mode === 'time'
        ? this.amount * 1000
        : Math.max(1, this.elapsedMs)
    const counts = countCharacters(this.words, this.typed, this.activeIndex, true)
    const wpm = wpmFromChars(counts.correctChars, durationMs)
    const raw = wpmFromChars(counts.rawChars, durationMs)
    const accuracy = accuracyFromAttempts(this.#attempts)
    const consistency = consistencyFromSnapshots(this.snapshots)

    const endIndex = Math.min(this.activeIndex, this.words.length - 1)
    const startRef = this.words[0].ref
    const endRef = this.words[endIndex].ref
    const durationSeconds = durationMs / 1000

    if (
      !this.snapshots.length ||
      durationSeconds - this.snapshots[this.snapshots.length - 1].second > 0.05
    ) {
      this.snapshots.push({
        second: durationSeconds,
        wpm,
        raw,
        errors: 0,
        rawInstant: 0,
      })
    }

    const finalCorrect = allWordsCorrect(this.words, this.typed)
    let storyResult: StoryResultInfo | undefined
    if (this.storyMode && this.index) {
      const meta = this.index.books[this.storyBookId - 1]
      if (meta) {
        const alreadyCompleted = this.#storyRefCompleted
        const counted =
          !failed &&
          finalCorrect &&
          !alreadyCompleted &&
          story.completed(this.storyBookId) < meta.verses

        if (counted) {
          story.complete(this.storyBookId)
          this.#storyRefCompleted = true
        }

        const bookCompleted = story.completed(this.storyBookId)
        const bookFinished = bookCompleted >= meta.verses
        const overallCompleted = story.totalCompleted()
        const bibleFinished = overallCompleted >= this.index.totals.verses
        const nextBookId = bookFinished ? this.#nextStoryBook(this.storyBookId) : null

        storyResult = {
          bookId: this.storyBookId,
          bookName: meta.name,
          bookCompleted,
          bookVerses: meta.verses,
          overallCompleted,
          overallVerses: this.index.totals.verses,
          counted,
          alreadyCompleted,
          bookFinished,
          bibleFinished,
          nextBookId,
          nextBookName: nextBookId ? (this.index.books[nextBookId - 1]?.name ?? null) : null,
        }
      }
    }

    const result: Result = {
      wpm,
      raw,
      accuracy,
      consistency,
      durationMs,
      counts,
      snapshots: [...this.snapshots],
      mode: this.mode,
      amount: this.amount,
      startRef,
      endRef,
      reference: this.index ? formatRange(startRef, endRef, this.index) : '',
      finishedAt: new Date().toISOString(),
      failed,
      failureReason,
      story: storyResult,
    }

    this.result = result

    try {
      stats.record(this.storyMode ? 'story' : 'freeplay', {
        attempts: this.#attempts,
        words: this.words,
        typed: this.typed,
        durationMs,
        wpm,
        failed,
      })
    } catch {
      // Statistics must never break a finished test.
    }

    if (failed || this.storyMode) {
      this.pbInfo = null
    } else {
      const submitted = pbs.submit(this.mode, this.amount, result)
      this.pbInfo = {
        ...submitted,
        current: pbs.get(this.mode, this.amount)!,
      }
    }
    this.elapsedMs = durationMs
  }

  #stopTimer(): void {
    if (this.#timer !== null) {
      clearInterval(this.#timer)
      this.#timer = null
    }
  }
}

export const test = new TypingSession()
