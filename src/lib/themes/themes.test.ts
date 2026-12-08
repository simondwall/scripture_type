import { describe, expect, it } from 'vitest'
import {
  THEME_ID_MIGRATIONS,
  defaultThemeId,
  migrateThemeId,
  themeById,
  themes,
} from './themes'

describe('themes', () => {
  it('has unique ids and a valid default', () => {
    const ids = themes.map((theme) => theme.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(defaultThemeId)
  })

  it('migrates old theme ids to existing themes', () => {
    expect(migrateThemeId('serika-dark')).toBe('amber-dark')
    expect(migrateThemeId('dracula')).toBe('aubergine')
    expect(migrateThemeId('scriptorium')).toBe('scriptorium')

    for (const target of Object.values(THEME_ID_MIGRATIONS)) {
      expect(themes.some((theme) => theme.id === target)).toBe(true)
    }
  })

  it('falls back to the first theme for unknown ids', () => {
    expect(themeById('missing').id).toBe(themes[0].id)
  })
})
