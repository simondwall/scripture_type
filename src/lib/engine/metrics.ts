import type { PassageWord, VerseRef } from '$lib/bible/types'

export interface Attempt {
  correct: boolean
  at: number
  space: boolean
}

export interface Snapshot {
  second: number
  wpm: number
  raw: number
  errors: number
  rawInstant: number
}

export interface CharCounts {
  correct: number
  incorrect: number
  extra: number
  missed: number
  correctSpaces: number
  spacesTyped: number
  correctChars: number
  rawChars: number
}

export interface Result {
  wpm: number
  raw: number
  accuracy: number
  consistency: number
  durationMs: number
  counts: CharCounts
  snapshots: Snapshot[]
  mode: 'time' | 'words' | 'verse'
  amount: number
  startRef: VerseRef
  endRef: VerseRef
  reference: string
  finishedAt: string
  failed: boolean
  failureReason: string | null
}

export const EXTRA_CHAR_LIMIT = 8
/** Never fail a test based on a handful of keystrokes. */
export const MIN_ACCURACY_FAIL_ATTEMPTS = 10

export function countCharacters(
  words: PassageWord[],
  typed: string[],
  activeIndex: number,
  finished = false,
): CharCounts {
  let correct = 0
  let incorrect = 0
  let extra = 0
  let missed = 0
  let correctSpaces = 0

  const lastRelevant = Math.min(activeIndex, words.length - 1)
  for (let i = 0; i <= lastRelevant; i++) {
    const target = words[i].text
    const value = typed[i] ?? ''
    const compared = Math.min(target.length, value.length)

    for (let j = 0; j < compared; j++) {
      if (value[j] === target[j]) correct++
      else incorrect++
    }

    if (value.length > target.length) extra += value.length - target.length
    if ((i < activeIndex || finished) && value.length < target.length) {
      missed += target.length - value.length
    }

    // Each space that was used to advance a word counts as one character.
    if (i < activeIndex && value === target) correctSpaces++
  }

  const spacesTyped = Math.min(activeIndex, words.length - 1)
  const rawChars =
    typed.reduce((sum, value) => sum + (value?.length ?? 0), 0) + spacesTyped

  return {
    correct,
    incorrect,
    extra,
    missed,
    correctSpaces,
    spacesTyped,
    correctChars: correct + correctSpaces,
    rawChars,
  }
}

export function wpmFromChars(chars: number, durationMs: number): number {
  if (durationMs <= 0) return 0
  return (chars / 5) / (durationMs / 60_000)
}

export function rawWpm(counts: CharCounts, durationMs: number): number {
  return wpmFromChars(counts.rawChars, durationMs)
}

export function accuracyFromAttempts(attempts: Attempt[]): number {
  if (!attempts.length) return 0
  const correct = attempts.reduce((sum, attempt) => sum + (attempt.correct ? 1 : 0), 0)
  return (correct / attempts.length) * 100
}

export function accuracyFailReached(
  attempts: Attempt[],
  threshold: number,
  minAttempts = MIN_ACCURACY_FAIL_ATTEMPTS,
): boolean {
  if (threshold <= 0 || attempts.length < minAttempts) return false
  return accuracyFromAttempts(attempts) < threshold
}

export function consistencyFromSnapshots(snapshots: Snapshot[]): number {
  // Include seconds without keystrokes: pauses reduce consistency.
  const values = snapshots.map((snapshot) => snapshot.rawInstant)
  if (values.length < 2) return 100
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  if (mean <= 0) return 0
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
  const deviation = Math.sqrt(variance)
  return Math.max(0, Math.min(100, 100 * (1 - deviation / mean)))
}

export function round(value: number, digits = 0): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, ms) / 1000
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds - minutes * 60
  if (minutes === 0) return `${seconds.toFixed(seconds < 10 ? 1 : 0).replace('.', ',')}s`
  return `${minutes}:${seconds.toFixed(0).padStart(2, '0')}`
}

export function formatTimer(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
