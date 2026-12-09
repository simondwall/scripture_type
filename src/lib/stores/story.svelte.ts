export interface StoryState {
  version: 1
  /** bookId -> number of completed verses */
  books: Record<string, number>
}

const STORAGE_KEY = 'scripturetype:story:v1'

const emptyState = (): StoryState => ({ version: 1, books: {} })

export function loadStoryState(): StoryState {
  if (typeof localStorage === 'undefined') return emptyState()

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return emptyState()

    const record = (parsed as { books?: unknown }).books
    if (!record || typeof record !== 'object') return emptyState()

    const books: Record<string, number> = {}
    for (const [key, value] of Object.entries(record as Record<string, unknown>)) {
      const id = Number(key)
      if (!Number.isInteger(id) || id < 1 || id > 66) continue
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) continue
      books[String(id)] = Math.floor(value)
    }

    return { version: 1, books }
  } catch {
    return emptyState()
  }
}

class StoryStore {
  value = $state<StoryState>(loadStoryState())

  completed(bookId: number): number {
    return this.value.books[String(bookId)] ?? 0
  }

  totalCompleted(): number {
    return Object.values(this.value.books).reduce((sum, count) => sum + count, 0)
  }

  complete(bookId: number): void {
    const key = String(bookId)
    this.value = {
      ...this.value,
      books: { ...this.value.books, [key]: this.completed(bookId) + 1 },
    }
    this.persist()
  }

  resetBook(bookId: number): void {
    const books = { ...this.value.books }
    delete books[String(bookId)]
    this.value = { ...this.value, books }
    this.persist()
  }

  resetAll(): void {
    this.value = emptyState()
    this.persist()
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value))
    } catch {
      // Storage can be unavailable or full; the app still works in-memory.
    }
  }
}

export const story = new StoryStore()
