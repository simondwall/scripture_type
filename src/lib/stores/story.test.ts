import { beforeEach, describe, expect, it } from 'vitest'
import { story } from './story.svelte'

describe('story progress store', () => {
  beforeEach(() => {
    story.resetAll()
  })

  it('starts empty', () => {
    expect(story.completed(1)).toBe(0)
    expect(story.totalCompleted()).toBe(0)
  })

  it('tracks completion per book and in total', () => {
    story.complete(1)
    story.complete(1)
    story.complete(19)

    expect(story.completed(1)).toBe(2)
    expect(story.completed(19)).toBe(1)
    expect(story.completed(2)).toBe(0)
    expect(story.totalCompleted()).toBe(3)
  })

  it('resets one book without touching the others', () => {
    story.complete(1)
    story.complete(2)
    story.resetBook(1)

    expect(story.completed(1)).toBe(0)
    expect(story.completed(2)).toBe(1)
    expect(story.totalCompleted()).toBe(1)
  })

  it('resets everything', () => {
    story.complete(1)
    story.complete(2)
    story.resetAll()

    expect(story.totalCompleted()).toBe(0)
  })
})
