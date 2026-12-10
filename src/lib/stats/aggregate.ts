import type { PassageWord } from '$lib/bible/types'
import type { Attempt } from '$lib/engine/metrics'

export type StatsProfileId = 'freeplay' | 'story'

export interface StatBucket {
  attempts: number
  errors: number
  timeSamples: number
  timeMs: number
}

export interface WordBucket {
  attempts: number
  characters: number
  errors: number
  timeSamples: number
  timeMs: number
}

export interface StatsProfileData {
  tests: number
  keystrokes: number
  errors: number
  typingTimeMs: number
  /** WPM of the last successfully finished tests, oldest first. */
  recentWpm: number[]
  keys: Record<string, StatBucket>
  bigrams: Record<string, StatBucket>
  shifts: Record<string, StatBucket>
  words: Record<string, WordBucket>
  confusions: Record<string, number>
  updatedAt: string
}

export interface StatsDelta {
  tests: number
  keystrokes: number
  errors: number
  typingTimeMs: number
  keys: Record<string, StatBucket>
  bigrams: Record<string, StatBucket>
  shifts: Record<string, StatBucket>
  words: Record<string, WordBucket>
  confusions: Record<string, number>
}

export interface AggregateInput {
  attempts: Attempt[]
  words: PassageWord[]
  typed: string[]
  durationMs: number
}

export interface RankedStat {
  label: string
  attempts: number
  errors: number
  errorRate: number
  averageMs: number | null
  timeSamples: number
}

export interface ConfusionEntry {
  pair: string
  count: number
}

const MIN_INTERVAL_MS = 30
const MAX_INTERVAL_MS = 2000
const MAX_WORD_MS = 30_000

export function emptyBucket(): StatBucket {
  return { attempts: 0, errors: 0, timeSamples: 0, timeMs: 0 }
}

export function emptyWordBucket(): WordBucket {
  return { attempts: 0, characters: 0, errors: 0, timeSamples: 0, timeMs: 0 }
}

export function createEmptyProfile(): StatsProfileData {
  return {
    tests: 0,
    keystrokes: 0,
    errors: 0,
    typingTimeMs: 0,
    recentWpm: [],
    keys: {},
    bigrams: {},
    shifts: {},
    words: {},
    confusions: {},
    updatedAt: '',
  }
}

/** Uppercase display label for a key, keeping punctuation and the German ß. */
export function keyLabel(char: string): string {
  if (char === ' ') return 'Leertaste'
  if (char === 'ß') return 'ß'
  const upper = char.toLocaleUpperCase('de-DE')
  return /^[A-ZÄÖÜ]$/.test(upper) ? upper : char
}

export function comboLabel(a: string, b: string): string {
  return `${a}${b}`.toLocaleLowerCase('de-DE')
}

export function normalizeWord(text: string): string {
  return text
    .toLocaleLowerCase('de-DE')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[^\p{L}\p{N}]+$/u, '')
}

function isShiftLetter(char: string): boolean {
  return /^[A-ZÄÖÜ]$/.test(char)
}

function bucketOf(map: Map<string, StatBucket>, key: string): StatBucket {
  let bucket = map.get(key)
  if (!bucket) {
    bucket = emptyBucket()
    map.set(key, bucket)
  }
  return bucket
}

function wordBucketOf(map: Map<string, WordBucket>, key: string): WordBucket {
  let bucket = map.get(key)
  if (!bucket) {
    bucket = emptyWordBucket()
    map.set(key, bucket)
  }
  return bucket
}

export function aggregateAttempts(input: AggregateInput): StatsDelta {
  const { attempts, words, typed, durationMs } = input
  const keys = new Map<string, StatBucket>()
  const bigrams = new Map<string, StatBucket>()
  const shifts = new Map<string, StatBucket>()
  const wordMap = new Map<string, WordBucket>()
  const confusions = new Map<string, number>()

  let keystrokes = 0
  let errors = 0
  let previous: Attempt | undefined

  for (const attempt of attempts) {
    keystrokes++
    if (!attempt.correct) errors++

    const expected = attempt.expected
    if (expected !== undefined && expected !== '') {
      const label = keyLabel(expected)
      const key = bucketOf(keys, label)
      key.attempts++
      // A wrong space is a word error, not a mistake on the space bar.
      if (!attempt.correct && expected !== ' ') key.errors++

      if (isShiftLetter(expected)) {
        const shift = bucketOf(shifts, `Shift+${expected}`)
        shift.attempts++
        if (!attempt.correct) shift.errors++
      }

      if (expected !== ' ' && attempt.previousExpected && attempt.previousExpected !== ' ') {
        const bigram = bucketOf(bigrams, comboLabel(attempt.previousExpected, expected))
        bigram.attempts++
        if (!attempt.correct) bigram.errors++
      }

      if (!attempt.correct && expected !== ' ' && attempt.typed && attempt.typed !== ' ') {
        const pair = `${label}→${keyLabel(attempt.typed)}`
        confusions.set(pair, (confusions.get(pair) ?? 0) + 1)
      }

      if (previous && previous.expected !== undefined && previous.correct && attempt.correct) {
        const interval = attempt.at - previous.at
        if (interval >= MIN_INTERVAL_MS && interval <= MAX_INTERVAL_MS) {
          key.timeSamples++
          key.timeMs += interval

          if (isShiftLetter(expected)) {
            const shift = bucketOf(shifts, `Shift+${expected}`)
            shift.timeSamples++
            shift.timeMs += interval
          }

          if (
            expected !== ' ' &&
            previous.expected !== ' ' &&
            attempt.wordIndex !== undefined &&
            previous.wordIndex === attempt.wordIndex &&
            attempt.charIndex !== undefined &&
            previous.charIndex === attempt.charIndex - 1
          ) {
            const bigram = bucketOf(bigrams, comboLabel(previous.expected, expected))
            bigram.timeSamples++
            bigram.timeMs += interval
          }
        }
      }
    }

    previous = attempt
  }

  const wordGroups = new Map<number, Attempt[]>()
  for (const attempt of attempts) {
    if (attempt.wordIndex === undefined) continue
    const group = wordGroups.get(attempt.wordIndex) ?? []
    group.push(attempt)
    wordGroups.set(attempt.wordIndex, group)
  }

  for (const [wordIndex, group] of wordGroups) {
    const meta = words[wordIndex]
    if (!meta) continue

    const charAttempts = group.filter((attempt) => !attempt.space && attempt.expected !== undefined)
    if (!charAttempts.length) continue

    const spaceAttempt = group.find((attempt) => attempt.space)
    const isLast = wordIndex === words.length - 1
    const complete = Boolean(spaceAttempt) || (isLast && typed[wordIndex] === meta.text)
    if (!complete) continue

    const normalized = normalizeWord(meta.text)
    if (!normalized) continue

    const times = charAttempts.map((attempt) => attempt.at)
    if (spaceAttempt) times.push(spaceAttempt.at)
    const start = Math.min(...times)
    const end = Math.max(...times)
    const wordErrors = charAttempts.reduce(
      (sum, attempt) => sum + (attempt.correct ? 0 : 1),
      0,
    )

    const bucket = wordBucketOf(wordMap, normalized)
    bucket.attempts++
    bucket.characters += meta.text.length
    bucket.errors += wordErrors

    const wordDuration = Math.max(0, end - start)
    if (wordDuration <= MAX_WORD_MS) {
      bucket.timeSamples++
      bucket.timeMs += wordDuration
    }
  }

  return {
    tests: attempts.length > 0 ? 1 : 0,
    keystrokes,
    errors,
    typingTimeMs: Math.max(0, durationMs),
    keys: Object.fromEntries(keys),
    bigrams: Object.fromEntries(bigrams),
    shifts: Object.fromEntries(shifts),
    words: Object.fromEntries(wordMap),
    confusions: Object.fromEntries(confusions),
  }
}

function mergeBuckets(
  target: Record<string, StatBucket>,
  delta: Record<string, StatBucket>,
): Record<string, StatBucket> {
  const merged = new Map(Object.entries(target))
  for (const [label, value] of Object.entries(delta)) {
    const previous = merged.get(label) ?? emptyBucket()
    merged.set(label, {
      attempts: previous.attempts + value.attempts,
      errors: previous.errors + value.errors,
      timeSamples: previous.timeSamples + value.timeSamples,
      timeMs: previous.timeMs + value.timeMs,
    })
  }
  return Object.fromEntries(merged)
}

function mergeWords(
  target: Record<string, WordBucket>,
  delta: Record<string, WordBucket>,
): Record<string, WordBucket> {
  const merged = new Map(Object.entries(target))
  for (const [word, value] of Object.entries(delta)) {
    const previous = merged.get(word) ?? emptyWordBucket()
    merged.set(word, {
      attempts: previous.attempts + value.attempts,
      characters: previous.characters + value.characters,
      errors: previous.errors + value.errors,
      timeSamples: previous.timeSamples + value.timeSamples,
      timeMs: previous.timeMs + value.timeMs,
    })
  }
  return Object.fromEntries(merged)
}

function mergeCounts(
  target: Record<string, number>,
  delta: Record<string, number>,
): Record<string, number> {
  const merged = new Map(Object.entries(target))
  for (const [label, value] of Object.entries(delta)) {
    merged.set(label, (merged.get(label) ?? 0) + value)
  }
  return Object.fromEntries(merged)
}

export function mergeDelta(profile: StatsProfileData, delta: StatsDelta): StatsProfileData {
  return {
    tests: profile.tests + delta.tests,
    keystrokes: profile.keystrokes + delta.keystrokes,
    errors: profile.errors + delta.errors,
    typingTimeMs: profile.typingTimeMs + delta.typingTimeMs,
    recentWpm: profile.recentWpm,
    keys: mergeBuckets(profile.keys, delta.keys),
    bigrams: mergeBuckets(profile.bigrams, delta.bigrams),
    shifts: mergeBuckets(profile.shifts, delta.shifts),
    words: mergeWords(profile.words, delta.words),
    confusions: mergeCounts(profile.confusions, delta.confusions),
    updatedAt: new Date().toISOString(),
  }
}

export function errorRate(bucket: StatBucket): number {
  return bucket.attempts > 0 ? bucket.errors / bucket.attempts : 0
}

export function averageMs(bucket: StatBucket): number | null {
  return bucket.timeSamples > 0 ? bucket.timeMs / bucket.timeSamples : null
}

export function rankBuckets(
  buckets: Record<string, StatBucket>,
  metric: 'errors' | 'time',
  options: {
    limit?: number
    minAttempts?: number
    minTimeSamples?: number
    includeZeroErrors?: boolean
    filter?: (label: string, bucket: StatBucket) => boolean
  } = {},
): RankedStat[] {
  const {
    limit = 8,
    minAttempts = 5,
    minTimeSamples = 5,
    includeZeroErrors = false,
    filter,
  } = options
  const entries = Object.entries(buckets)
    .filter(([label, bucket]) => !filter || filter(label, bucket))
    .map(([label, bucket]) => ({
      label,
      attempts: bucket.attempts,
      errors: bucket.errors,
      errorRate: errorRate(bucket),
      averageMs: averageMs(bucket),
      timeSamples: bucket.timeSamples,
    }))

  if (metric === 'errors') {
    return entries
      .filter(
        (entry) =>
          entry.attempts >= minAttempts && (includeZeroErrors || entry.errors > 0),
      )
      .sort(
        (a, b) =>
          b.errors - a.errors ||
          b.errorRate - a.errorRate ||
          b.attempts - a.attempts ||
          a.label.localeCompare(b.label, 'de'),
      )
      .slice(0, limit)
  }

  return entries
    .filter((entry) => entry.timeSamples >= minTimeSamples && entry.averageMs !== null)
    .sort(
      (a, b) =>
        (b.averageMs ?? 0) - (a.averageMs ?? 0) ||
        b.errors - a.errors ||
        a.label.localeCompare(b.label, 'de'),
    )
    .slice(0, limit)
}

export function rankWords(
  words: Record<string, WordBucket>,
  metric: 'errors' | 'time',
  options: { limit?: number; minAttempts?: number; minTimeSamples?: number } = {},
): RankedStat[] {
  const { limit = 8, minAttempts = 1, minTimeSamples = 1 } = options
  const entries = Object.entries(words).map(([label, bucket]) => ({
    label,
    attempts: bucket.attempts,
    errors: bucket.errors,
    errorRate: bucket.characters > 0 ? bucket.errors / bucket.characters : 0,
    averageMs: bucket.timeSamples > 0 ? bucket.timeMs / bucket.timeSamples : null,
    timeSamples: bucket.timeSamples,
  }))

  if (metric === 'errors') {
    return entries
      .filter((entry) => entry.attempts >= minAttempts && entry.errors > 0)
      .sort(
        (a, b) =>
          b.errors - a.errors ||
          b.errorRate - a.errorRate ||
          b.attempts - a.attempts ||
          a.label.localeCompare(b.label, 'de'),
      )
      .slice(0, limit)
  }

  return entries
    .filter((entry) => entry.timeSamples >= minTimeSamples && entry.averageMs !== null)
    .sort(
      (a, b) =>
        (b.averageMs ?? 0) - (a.averageMs ?? 0) ||
        b.errors - a.errors ||
        a.label.localeCompare(b.label, 'de'),
    )
    .slice(0, limit)
}

export function rankConfusions(
  confusions: Record<string, number>,
  limit = 8,
): ConfusionEntry[] {
  return Object.entries(confusions)
    .map(([pair, count]) => ({ pair, count }))
    .sort((a, b) => b.count - a.count || a.pair.localeCompare(b.pair, 'de'))
    .slice(0, limit)
}
