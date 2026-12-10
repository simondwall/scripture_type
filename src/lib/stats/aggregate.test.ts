import { describe, expect, it } from 'vitest'
import type { PassageWord } from '$lib/bible/types'
import type { Attempt } from '$lib/engine/metrics'
import {
  aggregateAttempts,
  averageMs,
  comboLabel,
  keyLabel,
  mergeDelta,
  normalizeWord,
  rankBuckets,
  rankConfusions,
  rankWords,
  type StatBucket,
} from './aggregate'

const word = (text: string): PassageWord => ({
  text,
  ref: { bookId: 1, chapter: 1, verse: 1 },
})

const attempt = (value: Partial<Attempt> & Pick<Attempt, 'correct' | 'at' | 'space'>): Attempt =>
  value

const bucket = (attempts: number, errors: number, timeSamples = 0, timeMs = 0): StatBucket => ({
  attempts,
  errors,
  timeSamples,
  timeMs,
})

describe('stat helpers', () => {
  it('normalizes key and combo labels', () => {
    expect(keyLabel('a')).toBe('A')
    expect(keyLabel('ä')).toBe('Ä')
    expect(keyLabel('ß')).toBe('ß')
    expect(keyLabel(' ')).toBe('Leertaste')
    expect(keyLabel(',')).toBe(',')
    expect(comboLabel('C', 'H')).toBe('ch')
  })

  it('normalizes words without stripping internal punctuation', () => {
    expect(normalizeWord('Erde.')).toBe('erde')
    expect(normalizeWord('„Amen!“')).toBe('amen')
    expect(normalizeWord("sich's")).toBe("sich's")
    expect(normalizeWord('...')).toBe('')
  })

  it('computes errors, bigrams, shifts, confusions and words', () => {
    const delta = aggregateAttempts({
      words: [word('Ab')],
      typed: ['Ax'],
      durationMs: 500,
      attempts: [
        attempt({
          correct: true,
          at: 100,
          space: false,
          expected: 'A',
          typed: 'A',
          wordIndex: 0,
          charIndex: 0,
        }),
        attempt({
          correct: false,
          at: 200,
          space: false,
          expected: 'b',
          typed: 'x',
          wordIndex: 0,
          charIndex: 1,
          previousExpected: 'A',
        }),
        attempt({
          correct: false,
          at: 300,
          space: true,
          expected: ' ',
          typed: ' ',
          wordIndex: 0,
          charIndex: 2,
          previousExpected: 'b',
        }),
      ],
    })

    expect(delta.tests).toBe(1)
    expect(delta.keystrokes).toBe(3)
    expect(delta.errors).toBe(2)
    expect(delta.keys.A).toMatchObject({ attempts: 1, errors: 0 })
    expect(delta.keys.B).toMatchObject({ attempts: 1, errors: 1 })
    expect(delta.keys.Leertaste).toMatchObject({ attempts: 1, errors: 0 })
    expect(delta.shifts['Shift+A']).toMatchObject({ attempts: 1, errors: 0 })
    expect(delta.bigrams.ab).toMatchObject({ attempts: 1, errors: 1 })
    expect(delta.confusions['B→X']).toBe(1)
    expect(delta.words.ab).toMatchObject({
      attempts: 1,
      characters: 2,
      errors: 1,
      timeSamples: 1,
      timeMs: 200,
    })
  })

  it('only records timing for correct, adjacent keystrokes in range', () => {
    const delta = aggregateAttempts({
      words: [word('cd')],
      typed: ['cd'],
      durationMs: 300,
      attempts: [
        attempt({
          correct: true,
          at: 100,
          space: false,
          expected: 'c',
          typed: 'c',
          wordIndex: 0,
          charIndex: 0,
        }),
        attempt({
          correct: true,
          at: 200,
          space: false,
          expected: 'd',
          typed: 'd',
          wordIndex: 0,
          charIndex: 1,
          previousExpected: 'c',
        }),
        attempt({
          correct: true,
          at: 500,
          space: true,
          expected: ' ',
          typed: ' ',
          wordIndex: 0,
          charIndex: 2,
          previousExpected: 'd',
        }),
        attempt({
          correct: true,
          at: 5500,
          space: false,
          expected: 'e',
          typed: 'e',
          wordIndex: 0,
          charIndex: 2,
          previousExpected: 'd',
        }),
      ],
    })

    expect(delta.keys.C.timeSamples).toBe(0)
    expect(delta.keys.D).toMatchObject({ timeSamples: 1, timeMs: 100 })
    expect(delta.keys.Leertaste).toMatchObject({ timeSamples: 1, timeMs: 300 })
    expect(delta.bigrams.cd).toMatchObject({ timeSamples: 1, timeMs: 100 })
    expect(delta.keys.E.timeSamples).toBe(0)
  })

  it('includes completed last words and skips partial ones', () => {
    const complete = aggregateAttempts({
      words: [word('Amen.')],
      typed: ['Amen.'],
      durationMs: 100,
      attempts: [
        attempt({ correct: true, at: 0, space: false, expected: 'A', typed: 'A', wordIndex: 0, charIndex: 0 }),
        attempt({ correct: true, at: 50, space: false, expected: 'm', typed: 'm', wordIndex: 0, charIndex: 1, previousExpected: 'A' }),
        attempt({ correct: true, at: 80, space: false, expected: 'e', typed: 'e', wordIndex: 0, charIndex: 2, previousExpected: 'm' }),
        attempt({ correct: true, at: 90, space: false, expected: 'n', typed: 'n', wordIndex: 0, charIndex: 3, previousExpected: 'e' }),
        attempt({ correct: true, at: 100, space: false, expected: '.', typed: '.', wordIndex: 0, charIndex: 4, previousExpected: 'n' }),
      ],
    })
    expect(complete.words.amen).toMatchObject({ attempts: 1, characters: 5, errors: 0 })

    const partial = aggregateAttempts({
      words: [word('Amen.')],
      typed: ['Ame'],
      durationMs: 100,
      attempts: [
        attempt({ correct: true, at: 0, space: false, expected: 'A', typed: 'A', wordIndex: 0, charIndex: 0 }),
        attempt({ correct: true, at: 50, space: false, expected: 'm', typed: 'm', wordIndex: 0, charIndex: 1, previousExpected: 'A' }),
        attempt({ correct: true, at: 80, space: false, expected: 'e', typed: 'e', wordIndex: 0, charIndex: 2, previousExpected: 'm' }),
      ],
    })
    expect(partial.words).toEqual({})
  })
})

describe('ranking', () => {
  it('ranks by errors and by time', () => {
    const buckets: Record<string, StatBucket> = {
      A: bucket(10, 3, 10, 1000),
      B: bucket(10, 1, 10, 5000),
      C: bucket(2, 2, 2, 100),
    }

    expect(rankBuckets(buckets, 'errors', { minAttempts: 5 })[0].label).toBe('A')
    expect(rankBuckets(buckets, 'time', { minTimeSamples: 5 })[0].label).toBe('B')
    expect(rankBuckets(buckets, 'errors', { minAttempts: 1 })[0].label).toBe('A')
  })

  it('hides zero-error entries unless requested', () => {
    const clean: Record<string, StatBucket> = { Z: bucket(10, 0) }
    expect(rankBuckets(clean, 'errors', { minAttempts: 1 })).toEqual([])
    expect(
      rankBuckets(clean, 'errors', { minAttempts: 1, includeZeroErrors: true }),
    ).toHaveLength(1)
  })

  it('ranks words by character error rate and average time', () => {
    const words = {
      kurz: { attempts: 2, characters: 8, errors: 2, timeSamples: 2, timeMs: 400 },
      lang: { attempts: 2, characters: 20, errors: 2, timeSamples: 2, timeMs: 2000 },
    }
    expect(rankWords(words, 'errors')[0].label).toBe('kurz')
    expect(rankWords(words, 'time')[0].label).toBe('lang')
  })

  it('ranks confusions by count', () => {
    expect(rankConfusions({ 'A→S': 3, 'B→V': 5 })[0]).toEqual({ pair: 'B→V', count: 5 })
  })
})

describe('mergeDelta', () => {
  it('merges counts and maps', () => {
    const delta = aggregateAttempts({
      words: [word('ab')],
      typed: ['ab'],
      durationMs: 200,
      attempts: [
        attempt({ correct: true, at: 0, space: false, expected: 'a', typed: 'a', wordIndex: 0, charIndex: 0 }),
        attempt({ correct: true, at: 100, space: false, expected: 'b', typed: 'b', wordIndex: 0, charIndex: 1, previousExpected: 'a' }),
        attempt({ correct: true, at: 200, space: true, expected: ' ', typed: ' ', wordIndex: 0, charIndex: 2, previousExpected: 'b' }),
      ],
    })
    const profile = {
      tests: 1,
      keystrokes: 3,
      errors: 0,
      typingTimeMs: 200,
      recentWpm: [60],
      keys: { A: bucket(1, 0) },
      bigrams: {},
      shifts: {},
      words: {},
      confusions: {},
      updatedAt: '',
    }
    const merged = mergeDelta(profile, delta)
    expect(merged.tests).toBe(2)
    expect(merged.keystrokes).toBe(6)
    expect(merged.keys.A.attempts).toBe(2)
    expect(merged.keys.B.attempts).toBe(1)
    expect(merged.words.ab.attempts).toBe(1)
    expect(merged.recentWpm).toEqual([60])
    expect(merged.updatedAt).not.toBe('')
  })
})

describe('bucket maths', () => {
  it('computes averages', () => {
    expect(averageMs(bucket(1, 0, 2, 100))).toBe(50)
    expect(averageMs(bucket(1, 0, 0, 0))).toBeNull()
  })
})
