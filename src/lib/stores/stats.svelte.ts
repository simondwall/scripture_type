import {
  aggregateAttempts,
  createEmptyProfile,
  mergeDelta,
  type AggregateInput,
  type StatBucket,
  type StatsProfileData,
  type StatsProfileId,
  type WordBucket,
} from '$lib/stats/aggregate'

export interface StatsState {
  version: 1
  profiles: Record<StatsProfileId, StatsProfileData>
}

export interface StatsRecordInput extends AggregateInput {
  wpm?: number
  failed?: boolean
}

const STORAGE_KEY = 'scripturetype:stats:v1'
const MAX_ENTRIES = 25_000

export function emptyStatsState(): StatsState {
  return {
    version: 1,
    profiles: {
      freeplay: createEmptyProfile(),
      story: createEmptyProfile(),
    },
  }
}

function nonNegativeInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null
}

function nonNegativeNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

function sanitizeBucket(raw: unknown): StatBucket | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Record<string, unknown>
  const attempts = nonNegativeInt(value.attempts)
  const errors = nonNegativeInt(value.errors)
  const timeSamples = nonNegativeInt(value.timeSamples)
  const timeMs = nonNegativeNumber(value.timeMs)
  if (attempts === null || errors === null || timeSamples === null || timeMs === null) {
    return null
  }
  return { attempts, errors, timeSamples, timeMs }
}

function sanitizeBuckets(raw: unknown): Record<string, StatBucket> {
  if (!raw || typeof raw !== 'object') return {}
  const result: Record<string, StatBucket> = {}
  let count = 0
  for (const [label, value] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= MAX_ENTRIES) break
    const bucket = sanitizeBucket(value)
    if (!bucket) continue
    result[label] = bucket
    count++
  }
  return result
}

function sanitizeWordBucket(raw: unknown): WordBucket | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Record<string, unknown>
  const attempts = nonNegativeInt(value.attempts)
  const characters = nonNegativeInt(value.characters)
  const errors = nonNegativeInt(value.errors)
  const timeSamples = nonNegativeInt(value.timeSamples)
  const timeMs = nonNegativeNumber(value.timeMs)
  if (
    attempts === null ||
    characters === null ||
    errors === null ||
    timeSamples === null ||
    timeMs === null
  ) {
    return null
  }
  return { attempts, characters, errors, timeSamples, timeMs }
}

function sanitizeWords(raw: unknown): Record<string, WordBucket> {
  if (!raw || typeof raw !== 'object') return {}
  const result: Record<string, WordBucket> = {}
  let count = 0
  for (const [word, value] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= MAX_ENTRIES) break
    const bucket = sanitizeWordBucket(value)
    if (!bucket) continue
    result[word] = bucket
    count++
  }
  return result
}

function sanitizeCounts(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {}
  const result: Record<string, number> = {}
  let count = 0
  for (const [label, value] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= MAX_ENTRIES) break
    const number = nonNegativeInt(value)
    if (number === null) continue
    result[label] = number
    count++
  }
  return result
}

function sanitizeRecentWpm(raw: unknown): number[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (value): value is number =>
        typeof value === 'number' && Number.isFinite(value) && value >= 0,
    )
    .map((value) => Math.round(value * 10) / 10)
    .slice(-10)
}

function sanitizeProfile(raw: unknown): StatsProfileData {
  const empty = createEmptyProfile()
  if (!raw || typeof raw !== 'object') return empty

  const value = raw as Record<string, unknown>
  return {
    tests: nonNegativeInt(value.tests) ?? 0,
    keystrokes: nonNegativeInt(value.keystrokes) ?? 0,
    errors: nonNegativeInt(value.errors) ?? 0,
    typingTimeMs: nonNegativeNumber(value.typingTimeMs) ?? 0,
    recentWpm: sanitizeRecentWpm(value.recentWpm),
    keys: sanitizeBuckets(value.keys),
    bigrams: sanitizeBuckets(value.bigrams),
    shifts: sanitizeBuckets(value.shifts),
    words: sanitizeWords(value.words),
    confusions: sanitizeCounts(value.confusions),
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '',
  }
}

export function loadStatsState(): StatsState {
  const empty = emptyStatsState()
  if (typeof localStorage === 'undefined') return empty

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return empty

    const profiles = (parsed as { profiles?: unknown }).profiles
    if (!profiles || typeof profiles !== 'object') return empty
    const value = profiles as Record<string, unknown>

    return {
      version: 1,
      profiles: {
        freeplay: sanitizeProfile(value.freeplay),
        story: sanitizeProfile(value.story),
      },
    }
  } catch {
    return empty
  }
}

class StatsStore {
  value = $state<StatsState>(loadStatsState())

  profile(id: StatsProfileId): StatsProfileData {
    return this.value.profiles[id]
  }

  record(id: StatsProfileId, input: StatsRecordInput): void {
    const delta = aggregateAttempts(input)
    if (delta.tests === 0) return

    const current = this.value.profiles[id]
    const merged = mergeDelta(current, delta)
    const recentWpm =
      input.wpm !== undefined &&
      Number.isFinite(input.wpm) &&
      input.wpm > 0 &&
      !input.failed
        ? [...current.recentWpm, Math.round(input.wpm * 10) / 10].slice(-10)
        : current.recentWpm

    this.value = {
      ...this.value,
      profiles: {
        ...this.value.profiles,
        [id]: { ...merged, recentWpm },
      },
    }
    this.persist()
  }

  resetProfile(id: StatsProfileId): void {
    this.value = {
      ...this.value,
      profiles: { ...this.value.profiles, [id]: createEmptyProfile() },
    }
    this.persist()
  }

  resetAll(): void {
    this.value = emptyStatsState()
    this.persist()
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value))
    } catch {
      // Storage can be unavailable or full; the app still works in-memory.
    }
  }
}

export const stats = new StatsStore()
