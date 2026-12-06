import { round } from '$lib/engine/metrics'
import type { TestMode } from './settings.svelte'

export interface PersonalBest {
  wpm: number
  accuracy: number
  consistency: number
  date: string
}

type PbMap = Record<string, PersonalBest>

const STORAGE_KEY = 'scripturetype:pbs:v1'

export function pbKey(mode: TestMode, amount: number): string {
  return `${mode}:${amount}`
}

function load(): PbMap {
  if (typeof localStorage === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const result: PbMap = {}
    for (const [key, value] of Object.entries(parsed as PbMap)) {
      if (
        value &&
        typeof value.wpm === 'number' &&
        typeof value.accuracy === 'number' &&
        typeof value.consistency === 'number' &&
        typeof value.date === 'string'
      ) {
        result[key] = value
      }
    }
    return result
  } catch {
    return {}
  }
}

class PbStore {
  value = $state<PbMap>(load())

  get(mode: TestMode, amount: number): PersonalBest | undefined {
    return this.value[pbKey(mode, amount)]
  }

  submit(
    mode: TestMode,
    amount: number,
    stats: { wpm: number; accuracy: number; consistency: number },
  ): { isPb: boolean; previous: PersonalBest | null } {
    const key = pbKey(mode, amount)
    const previous = this.value[key] ?? null
    const candidate: PersonalBest = {
      wpm: round(stats.wpm, 1),
      accuracy: round(stats.accuracy, 1),
      consistency: round(stats.consistency, 1),
      date: new Date().toISOString(),
    }

    const better =
      !previous ||
      candidate.wpm > previous.wpm ||
      (candidate.wpm === previous.wpm && candidate.accuracy > previous.accuracy)

    if (better) {
      this.value = { ...this.value, [key]: candidate }
      this.persist()
    }

    return { isPb: better, previous }
  }

  private persist() {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value))
    } catch {
      // Ignore quota/availability errors.
    }
  }
}

export const pbs = new PbStore()
