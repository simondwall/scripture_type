import { defaultThemeId, themes } from '$lib/themes/themes'

export type TestMode = 'time' | 'words'

export interface Settings {
  theme: string
  mode: TestMode
  time: number
  words: number
}

const STORAGE_KEY = 'scripturetype:settings:v1'
const TIME_OPTIONS = [15, 30, 60, 120]
const WORD_OPTIONS = [10, 25, 50, 100]

const defaults: Settings = {
  theme: defaultThemeId,
  mode: 'time',
  time: 30,
  words: 25,
}

function isValid(settings: Partial<Settings>): settings is Settings {
  return (
    typeof settings.theme === 'string' &&
    themes.some((theme) => theme.id === settings.theme) &&
    (settings.mode === 'time' || settings.mode === 'words') &&
    typeof settings.time === 'number' &&
    TIME_OPTIONS.includes(settings.time) &&
    typeof settings.words === 'number' &&
    WORD_OPTIONS.includes(settings.words)
  )
}

function load(): Settings {
  if (typeof localStorage === 'undefined') return { ...defaults }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaults }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return isValid(parsed) ? parsed : { ...defaults }
  } catch {
    return { ...defaults }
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
