import { describe, expect, it } from 'vitest'
import type { PassageWord } from '$lib/bible/types'
import {
  MIN_ACCURACY_FAIL_ATTEMPTS,
  accuracyFailReached,
  accuracyFromAttempts,
  allWordsCorrect,
  consistencyFromSnapshots,
  countCharacters,
  formatDuration,
  formatTimer,
  wpmFromChars,
  type Attempt,
  type Snapshot,
} from './metrics'

const words: PassageWord[] = [
  { text: 'Und', ref: { bookId: 1, chapter: 1, verse: 1 } },
  { text: 'die', ref: { bookId: 1, chapter: 1, verse: 1 } },
  { text: 'Erde', ref: { bookId: 1, chapter: 1, verse: 1 } },
]

describe('countCharacters', () => {  it('counts matching letters and completed spaces', () => {
    const counts = countCharacters(words, ['Und', 'di', ''], 1)
    expect(counts.correct).toBe(5)
    expect(counts.incorrect).toBe(0)
    expect(counts.extra).toBe(0)
    expect(counts.missed).toBe(0)
    expect(counts.correctSpaces).toBe(1)
    expect(counts.spacesTyped).toBe(1)
    expect(counts.correctChars).toBe(6)
    expect(counts.rawChars).toBe(6)
  })

  it('counts missing and extra characters', () => {
    const counts = countCharacters(words, ['Undx', 'dX', ''], 1, true)
    expect(counts.correct).toBe(4)
    expect(counts.incorrect).toBe(1)
    expect(counts.extra).toBe(1)
    expect(counts.missed).toBe(1)
  })

  it('does not count untouched words as missed', () => {
    const counts = countCharacters(words, ['Und', ''], 1)
    expect(counts.missed).toBe(0)
  })
})

describe('wpm', () => {
  it('uses the standard five characters per word', () => {
    expect(wpmFromChars(250, 60_000)).toBeCloseTo(50, 5)
    expect(wpmFromChars(0, 60_000)).toBe(0)
  })
})

describe('accuracy', () => {
  it('counts corrections as attempts', () => {
    const attempts: Attempt[] = [
      { correct: true, at: 100, space: false },
      { correct: false, at: 200, space: false },
      { correct: true, at: 300, space: true },
    ]
    expect(accuracyFromAttempts(attempts)).toBeCloseTo(66.666, 2)
  })

  it('returns zero without attempts', () => {
    expect(accuracyFromAttempts([])).toBe(0)
  })
})

describe('accuracy fail condition', () => {
  const attemptList = (correct: number, total: number): Attempt[] =>
    Array.from({ length: total }, (_, i) => ({
      correct: i < correct,
      at: i * 100,
      space: false,
    }))

  it('does not fail before the minimum number of keystrokes', () => {
    expect(MIN_ACCURACY_FAIL_ATTEMPTS).toBe(10)
    expect(accuracyFailReached(attemptList(0, 9), 90)).toBe(false)
    expect(accuracyFailReached(attemptList(0, 10), 90)).toBe(true)
  })

  it('fails strictly below the threshold', () => {
    expect(accuracyFailReached(attemptList(9, 10), 90)).toBe(false)
    expect(accuracyFailReached(attemptList(8, 10), 90)).toBe(true)
    expect(accuracyFailReached(attemptList(18, 20), 95)).toBe(true)
    expect(accuracyFailReached(attemptList(19, 20), 95)).toBe(false)
    expect(accuracyFailReached(attemptList(20, 20), 95)).toBe(false)
  })

  it('is disabled at zero', () => {
    expect(accuracyFailReached(attemptList(0, 50), 0)).toBe(false)
  })
})

describe('consistency', () => {
  const snapshot = (rawInstant: number): Snapshot => ({
    second: 1,
    wpm: 50,
    raw: 50,
    errors: 0,
    rawInstant,
  })

  it('is 100 for perfectly even seconds', () => {
    expect(consistencyFromSnapshots([snapshot(80), snapshot(80), snapshot(80)])).toBe(100)
  })

  it('drops when a second has no keystrokes', () => {
    expect(consistencyFromSnapshots([snapshot(80), snapshot(0), snapshot(80)])).toBeLessThan(100)
  })

  it('handles short tests', () => {
    expect(consistencyFromSnapshots([])).toBe(100)
    expect(consistencyFromSnapshots([snapshot(80)])).toBe(100)
  })
})

describe('formatting', () => {
  it('formats timers and durations', () => {
    expect(formatTimer(30_000)).toBe('0:30')
    expect(formatTimer(65_000)).toBe('1:05')
    expect(formatDuration(2_500)).toBe('2,5s')
    expect(formatDuration(65_000)).toBe('1:05')
  })
})

describe('allWordsCorrect', () => {
  it('requires every word to match exactly', () => {
    expect(allWordsCorrect(words, ['Und', 'die', 'Erde'])).toBe(true)
    expect(allWordsCorrect(words, ['Und', 'die', 'Erdx'])).toBe(false)
    expect(allWordsCorrect(words, ['Und', 'dXe', 'Erde'])).toBe(false)
    expect(allWordsCorrect(words, ['Und', 'die', ''])).toBe(false)
  })

  it('treats an empty passage as incomplete', () => {
    expect(allWordsCorrect([], [])).toBe(false)
  })
})
