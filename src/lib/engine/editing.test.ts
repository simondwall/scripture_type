import { describe, expect, it } from 'vitest'
import { backspaceEdit, deleteWordEdit } from './editing'

describe('backspaceEdit', () => {
  it('removes one character from the current word', () => {
    expect(backspaceEdit({ typed: ['Und', 'di'], activeIndex: 1 })).toEqual({
      typed: ['Und', 'd'],
      activeIndex: 1,
    })
  })

  it('steps back over the space without deleting the previous letter', () => {
    expect(backspaceEdit({ typed: ['Und', ''], activeIndex: 1 })).toEqual({
      typed: ['Und', ''],
      activeIndex: 0,
    })
  })

  it('does nothing at the very beginning', () => {
    expect(backspaceEdit({ typed: ['', ''], activeIndex: 0 })).toEqual({
      typed: ['', ''],
      activeIndex: 0,
    })
  })
})

describe('deleteWordEdit', () => {
  it('clears the current word while staying on it', () => {
    expect(deleteWordEdit({ typed: ['Und', 'die'], activeIndex: 1 })).toEqual({
      typed: ['Und', ''],
      activeIndex: 1,
    })
  })

  it('steps back and clears the previous word at a word boundary', () => {
    expect(deleteWordEdit({ typed: ['Und', ''], activeIndex: 1 })).toEqual({
      typed: ['', ''],
      activeIndex: 0,
    })
  })

  it('does nothing at the very beginning', () => {
    expect(deleteWordEdit({ typed: ['', ''], activeIndex: 0 })).toEqual({
      typed: ['', ''],
      activeIndex: 0,
    })
  })
})
