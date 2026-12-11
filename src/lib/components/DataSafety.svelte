<script lang="ts">
  import { onMount } from 'svelte'
  import {
    Check,
    Download,
    HardDrive,
    Upload,
  } from '@lucide/svelte'
  import { Button } from '$lib/components/ui/button'
  import { isStandaloneWebApp, persistence } from '$lib/stores/persistence.svelte'

  const STORAGE_KEYS = [
    'scripturetype:settings:v1',
    'scripturetype:pbs:v1',
    'scripturetype:story:v1',
    'scripturetype:stats:v1',
  ] as const
  type StorageKey = (typeof STORAGE_KEYS)[number]

  interface BackupPayload {
    app: string
    version: number
    exportedAt?: string
    data: Record<string, unknown>
  }

  interface PendingImport {
    fileName: string
    exportedAt: string
    entries: Partial<Record<StorageKey, string>>
  }

  let fileInput = $state<HTMLInputElement | null>(null)
  let exportMessage = $state('')
  let importError = $state('')
  let pendingImport = $state<PendingImport | null>(null)

  const installed = isStandaloneWebApp()
  const statusLabel = $derived(
    persistence.status === 'persistent'
      ? 'Dauerhaft'
      : persistence.status === 'best-effort'
        ? 'Best effort'
        : persistence.status === 'unsupported'
          ? 'Nicht unterstützt'
          : 'Wird geprüft …',
  )
  const importDate = $derived(
    pendingImport?.exportedAt
      ? new Date(pendingImport.exportedAt).toLocaleString('de-DE')
      : '',
  )

  onMount(() => {
    void persistence.refresh()
  })

  function exportData() {
    const data: Partial<Record<StorageKey, string>> = {}
    for (const key of STORAGE_KEYS) {
      const value = localStorage.getItem(key)
      if (value !== null) data[key] = value
    }

    if (!Object.keys(data).length) {
      exportMessage = 'Noch keine Daten zum Exportieren.'
      return
    }

    const payload: BackupPayload = {
      app: 'scripturetype',
      version: 1,
      exportedAt: new Date().toISOString(),
      data,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `scripturetype-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
    exportMessage = 'Backup wurde heruntergeladen.'
    importError = ''
  }

  function openImport() {
    exportMessage = ''
    importError = ''
    pendingImport = null
    fileInput?.click()
  }

  function readBackup(value: unknown): { exportedAt: string; entries: Partial<Record<StorageKey, string>> } {
    if (!value || typeof value !== 'object') {
      throw new Error('Die Datei ist kein gültiges ScriptureType-Backup.')
    }
    const payload = value as Record<string, unknown>
    if (payload.app !== 'scripturetype' || payload.version !== 1) {
      throw new Error('Die Backup-Version wird nicht unterstützt.')
    }
    if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
      throw new Error('Die Backup-Datei enthält keine gültigen Daten.')
    }

    const data = payload.data as Record<string, unknown>
    const entries: Partial<Record<StorageKey, string>> = {}
    for (const key of STORAGE_KEYS) {
      const raw = data[key]
      if (raw === undefined) continue
      if (typeof raw !== 'string') {
        throw new Error(`Der Bereich „${key}“ ist beschädigt.`)
      }
      try {
        JSON.parse(raw)
      } catch {
        throw new Error(`Der Bereich „${key}“ ist beschädigt.`)
      }
      entries[key] = raw
    }

    if (!Object.keys(entries).length) {
      throw new Error('Die Backup-Datei enthält keine ScriptureType-Daten.')
    }

    return {
      exportedAt: typeof payload.exportedAt === 'string' ? payload.exportedAt : '',
      entries,
    }
  }

  async function handleFile(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    importError = ''
    exportMessage = ''
    pendingImport = null

    try {
      const parsed = JSON.parse(await file.text()) as unknown
      const backup = readBackup(parsed)
      pendingImport = { fileName: file.name, ...backup }
    } catch (error) {
      importError =
        error instanceof Error
          ? error.message
          : 'Die Backup-Datei konnte nicht gelesen werden.'
    }
  }

  function confirmImport() {
    if (!pendingImport) return

    const previous = new Map<StorageKey, string | null>()
    for (const key of STORAGE_KEYS) previous.set(key, localStorage.getItem(key))

    try {
      for (const key of STORAGE_KEYS) localStorage.removeItem(key)
      for (const [key, value] of Object.entries(pendingImport.entries)) {
        if (value !== undefined) localStorage.setItem(key, value)
      }
      location.reload()
    } catch {
      for (const [key, value] of previous) {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      }
      importError =
        'Das Backup konnte nicht geschrieben werden. Deine bisherigen Daten wurden wiederhergestellt.'
      pendingImport = null
    }
  }

  function cancelImport() {
    pendingImport = null
    importError = ''
  }
</script>

<section>
  <h3><HardDrive size={16} /> Deine Daten</h3>
  <p>
    Farbschema, Testart, Bestleistungen, Story-Fortschritt und Tipp-Statistik
    liegen ausschließlich im <code>localStorage</code> deines Browsers. Es gibt
    keine Konten, keine Analyse und keine Übertragung an Dritte.
  </p>

  <div
    class="data-status"
    class:persistent={persistence.status === 'persistent'}
    class:warning={persistence.status === 'best-effort' ||
      persistence.status === 'unsupported'}
  >
    <span class="data-status-dot" aria-hidden="true"></span>
    <span class="data-status-label">Browser-Speicher</span>
    <strong>{statusLabel}</strong>
  </div>

  <p class="about-note">
    Safari kann Website-Daten nach 7 Tagen Safari-Nutzung ohne Interaktion
    löschen. Dauerhafter Speicher schützt davor nicht zuverlässig. Installiere
    ScriptureType als Web-App, um die Daten dauerhaft in einem eigenen
    App-Speicher zu halten.
  </p>

  {#if persistence.status === 'best-effort' && persistence.canRequest}
    <div class="data-actions">
      <Button variant="outline" size="sm" onclick={() => persistence.request()}>
        Dauerhaft speichern
      </Button>
    </div>
  {/if}
  {#if persistence.error}
    <p class="data-message error">{persistence.error}</p>
  {/if}

  <div class="data-subsection">
    <h4>Als Web-App installieren</h4>
    {#if installed}
      <p class="data-success">
        <Check size={15} strokeWidth={2.1} />
        ScriptureType läuft als installierte Web-App.
      </p>
    {:else}
      <ul class="data-instructions">
        <li><strong>iPhone/iPad:</strong> Teilen → Zum Home-Bildschirm</li>
        <li><strong>Mac:</strong> Datei → Zum Dock hinzufügen</li>
      </ul>
      <p class="about-note">
        Die installierte App kann einen eigenen Speicher verwenden. Exportiere
        vor der Installation deine Daten und importiere sie danach in der
        installierten App.
      </p>
    {/if}
  </div>

  <div class="data-subsection">
    <h4>Daten sichern oder übertragen</h4>
    <p>
      Das Backup enthält Einstellungen, Bestleistungen, Story-Fortschritt und
      Tipp-Statistik.
    </p>
    <div class="data-actions">
      <Button variant="outline" size="sm" onclick={exportData}>
        <Download size={15} />
        Daten exportieren
      </Button>
      <Button variant="outline" size="sm" onclick={openImport}>
        <Upload size={15} />
        Daten importieren
      </Button>
      <input
        bind:this={fileInput}
        class="data-file-input"
        type="file"
        accept=".json,application/json"
        onchange={handleFile}
      />
    </div>

    {#if exportMessage}
      <p class="data-message success" aria-live="polite">{exportMessage}</p>
    {/if}
    {#if importError}
      <p class="data-message error" aria-live="polite">{importError}</p>
    {/if}

    {#if pendingImport}
      <div class="data-import-confirm">
        <p>
          <strong>{pendingImport.fileName}</strong>{importDate
            ? ` vom ${importDate}`
            : ''} enthält ScriptureType-Daten.
        </p>
        <p>
          Beim Ersetzen werden deine aktuellen Einstellungen, Bestleistungen,
          Story- und Statistikdaten überschrieben.
        </p>
        <div class="data-actions">
          <Button variant="destructive" size="sm" onclick={confirmImport}>
            Daten ersetzen
          </Button>
          <Button variant="outline" size="sm" onclick={cancelImport}>
            Abbrechen
          </Button>
        </div>
      </div>
    {/if}
  </div>
</section>
