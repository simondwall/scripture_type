export type PersistenceStatus = 'checking' | 'persistent' | 'best-effort' | 'unsupported'

export function isStandaloneWebApp(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  const standaloneDisplay = window.matchMedia?.('(display-mode: standalone)').matches ?? false
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return standaloneDisplay || iosStandalone
}

class PersistenceStore {
  status = $state<PersistenceStatus>('checking')
  error = $state('')

  get canRequest(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.storage?.persist === 'function'
    )
  }

  async refresh(): Promise<void> {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.storage?.persisted !== 'function'
    ) {
      this.status = 'unsupported'
      return
    }

    try {
      const persistent = await navigator.storage.persisted()
      this.status = persistent ? 'persistent' : 'best-effort'
    } catch {
      this.status = 'unsupported'
    }
  }

  async request(): Promise<boolean> {
    if (!this.canRequest) {
      this.status = 'unsupported'
      return false
    }

    this.error = ''
    try {
      const granted = await navigator.storage.persist()
      this.status = granted ? 'persistent' : 'best-effort'
      if (!granted) {
        this.error = 'Der Browser hat dauerhaften Speicher nicht gewährt.'
      }
      return granted
    } catch {
      this.status = 'best-effort'
      this.error = 'Dauerhafter Speicher konnte nicht angefordert werden.'
      return false
    }
  }
}

export const persistence = new PersistenceStore()
