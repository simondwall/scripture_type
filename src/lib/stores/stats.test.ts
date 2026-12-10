import { beforeEach, describe, expect, it } from 'vitest'
import type { PassageWord } from '$lib/bible/types'
import type { Attempt } from '$lib/engine/metrics'
import { stats } from './stats.svelte'

const word: PassageWord = {
  text: 'ab',
  ref: { bookId: 1, chapter: 1, verse: 1 },
}

const attempts: Attempt[] = [
  {
    correct: true,
    at: 0,
    space: false,
    expected: 'a',
    typed: 'a',
    wordIndex: 0,
    charIndex: 0,
  },
  {
    correct: true,
    at: 100,
    space: false,
    expected: 'b',
    typed: 'b',
    wordIndex: 0,
    charIndex: 1,
    previousExpected: 'a',
  },
  {
    correct: true,
    at: 200,
    space: true,
    expected: ' ',
    typed: ' ',
    wordIndex: 0,
    charIndex: 2,
    previousExpected: 'b',
  },
]

const input = { attempts, words: [word], typed: ['ab'], durationMs: 200 }

describe('stats store', () => {
  beforeEach(() => {
    stats.resetAll()
  })

  it('starts empty', () => {
    expect(stats.profile('freeplay').tests).toBe(0)
    expect(stats.profile('story').tests).toBe(0)
  })

  it('keeps freeplay and story profiles separate', () => {
    stats.record('freeplay', input)
    expect(stats.profile('freeplay').tests).toBe(1)
    expect(stats.profile('freeplay').keys.A.attempts).toBe(1)
    expect(stats.profile('story').tests).toBe(0)

    stats.record('story', input)
    expect(stats.profile('freeplay').tests).toBe(1)
    expect(stats.profile('story').tests).toBe(1)
  })

  it('resets one profile without touching the other', () => {
    stats.record('freeplay', input)
    stats.record('story', input)

    stats.resetProfile('freeplay')
    expect(stats.profile('freeplay').tests).toBe(0)
    expect(stats.profile('story').tests).toBe(1)
  })

  it('resets both profiles', () => {
    stats.record('freeplay', input)
    stats.record('story', input)
    stats.resetAll()

    expect(stats.profile('freeplay').tests).toBe(0)
    expect(stats.profile('story').tests).toBe(0)
  })

  it('ignores tests without keystrokes', () => {
    stats.record('freeplay', { attempts: [], words: [], typed: [], durationMs: 1000 })
    expect(stats.profile('freeplay').tests).toBe(0)
  })

  it('keeps the last ten successful WPM values per profile', () => {
    for (let index = 1; index <= 11; index++) {
      stats.record('freeplay', { ...input, wpm: index * 10 })
    }

    expect(stats.profile('freeplay').recentWpm).toEqual([
      20, 30, 40, 50, 60, 70, 80, 90, 100, 110,
    ])
    expect(stats.profile('story').recentWpm).toEqual([])

    stats.record('story', { ...input, wpm: 55 })
    expect(stats.profile('story').recentWpm).toEqual([55])
  })

  it('does not add failed or empty tests to the recent average', () => {
    stats.record('freeplay', { ...input, wpm: 60 })
    stats.record('freeplay', { ...input, wpm: 30, failed: true })
    stats.record('freeplay', { ...input, wpm: 0 })

    expect(stats.profile('freeplay').recentWpm).toEqual([60])
  })
})
