import {
  isVerseLength,
  isVerseScope,
  type VerseFilter,
  type VerseLength,
  type VerseScope,
} from '$lib/bible/filters'
import type { TextPreprocessing } from '$lib/bible/preprocess'
import { defaultThemeId, migrateThemeId, themes } from '$lib/themes/themes'

export type TestMode = 'time' | 'words' | 'verse'
export type PlayMode = 'freeplay' | 'story'

export interface Settings {
  theme: string
  playMode: PlayMode
  /** Book selected in story mode. */
  storyBookId: number
  mode: TestMode
  time: number
  words: number
  scope: VerseScope
  verseLength: VerseLength
  /** Abort when accuracy falls below this percentage. 0 = disabled. */
  failAccuracy: number
  stripPunctuation: boolean
  lowercaseText: boolean
  simplifyUmlauts: boolean
}

const STORAGE_KEY = 'scripturetype:settings:v1'
const TIME_OPTIONS = [15, 30, 60, 120]
const WORD_OPTIONS = [10, 25, 50, 100]
export const FAIL_ACCURACY_OPTIONS = [0, 80, 85, 90, 95] as const

const defaults: Settings = {
  theme: defaultThemeId,
  playMode: 'freeplay',
  storyBookId: 1,
  mode: 'time',
  time: 30,
  words: 25,
  scope: 'all',
  verseLength: 'all',
  failAccuracy: 0,
  stripPunctuation: false,
  lowercaseText: false,
  simplifyUmlauts: false,
}

function load(): Settings {
  const settings = { ...defaults }
  if (typeof localStorage === 'undefined') return settings

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return settings
    const parsed = JSON.parse(raw) as Partial<Settings> | null
    if (!parsed || typeof parsed !== 'object') return settings

    if (typeof parsed.theme === 'string') {
      const theme = migrateThemeId(parsed.theme)
      if (themes.some((entry) => entry.id === theme)) settings.theme = theme
    }
    if (parsed.playMode === 'freeplay' || parsed.playMode === 'story') {
      settings.playMode = parsed.playMode
    }
    if (
      typeof parsed.storyBookId === 'number' &&
      Number.isInteger(parsed.storyBookId) &&
      parsed.storyBookId >= 1 &&
      parsed.storyBookId <= 66
    ) {
      settings.storyBookId = parsed.storyBookId
    }
    if (parsed.mode === 'time' || parsed.mode === 'words' || parsed.mode === 'verse') {
      settings.mode = parsed.mode
    }
    if (typeof parsed.time === 'number' && TIME_OPTIONS.includes(parsed.time)) {
      settings.time = parsed.time
    }
    if (typeof parsed.words === 'number' && WORD_OPTIONS.includes(parsed.words)) {
      settings.words = parsed.words
    }
    if (isVerseScope(parsed.scope)) {
      settings.scope = parsed.scope
    }
    if (isVerseLength(parsed.verseLength)) {
      settings.verseLength = parsed.verseLength
    }
    if (
      typeof parsed.failAccuracy === 'number' &&
      (FAIL_ACCURACY_OPTIONS as readonly number[]).includes(parsed.failAccuracy)
    ) {
      settings.failAccuracy = parsed.failAccuracy
    }
    if (typeof parsed.stripPunctuation === 'boolean') {
      settings.stripPunctuation = parsed.stripPunctuation
    }
    if (typeof parsed.lowercaseText === 'boolean') {
      settings.lowercaseText = parsed.lowercaseText
    }
    if (typeof parsed.simplifyUmlauts === 'boolean') {
      settings.simplifyUmlauts = parsed.simplifyUmlauts
    }
  } catch {
    // Fall back to defaults for malformed or unavailable storage.
  }

  return settings
}

export function filterFromSettings(settings: Settings): VerseFilter {
  return { scope: settings.scope, length: settings.verseLength }
}

export function amountForSettings(settings: Settings): number {
  if (settings.mode === 'time') return settings.time
  if (settings.mode === 'words') return settings.words
  return 1
}

export function preprocessingFromSettings(settings: Settings): TextPreprocessing {
  return {
    stripPunctuation: settings.stripPunctuation,
    lowercase: settings.lowercaseText,
    simplifyUmlauts: settings.simplifyUmlauts,
  }
}

class SettingsStore {
  value = $state<Settings>(load())

  set(patch: Partial<Settings>) {
    this.value = { ...this.value, ...patch }
    this.persist()
  }

  setTheme(theme: string) {
    this.set({ theme })
  }

  private persist() {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value))
    } catch {
      // Storage can be unavailable or full; the app still works in-memory.
    }
  }
}

export const settings = new SettingsStore()
export { TIME_OPTIONS, WORD_OPTIONS }
