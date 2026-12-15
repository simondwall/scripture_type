import { describe, expect, it } from 'vitest'
import { formatWholeBiblePercent } from './format'

describe('formatWholeBiblePercent', () => {
  it('rounds whole-Bible progress to at most seven decimal places', () => {
    expect(formatWholeBiblePercent(0)).toBe('0 %')
    expect(formatWholeBiblePercent((1 / 31_101) * 100)).toBe('0,0032153 %')
    expect(formatWholeBiblePercent((10 / 31_101) * 100)).toBe('0,0321533 %')
    expect(formatWholeBiblePercent(0.12345678)).toBe('0,1234568 %')
    expect(formatWholeBiblePercent(100)).toBe('100 %')
  })

  it('clamps out-of-range values', () => {
    expect(formatWholeBiblePercent(-1)).toBe('0 %')
    expect(formatWholeBiblePercent(100.5)).toBe('100 %')
    expect(formatWholeBiblePercent(Number.NaN)).toBe('0 %')
  })
})
