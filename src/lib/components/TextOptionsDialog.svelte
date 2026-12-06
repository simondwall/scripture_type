<script lang="ts">
  import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '$lib/components/ui/dialog'
  import { Button } from '$lib/components/ui/button'
  import { Switch } from '$lib/components/ui/switch'
  import {
    DEFAULT_PREPROCESSING,
    isPreprocessingActive,
    preprocessText,
    preprocessingDescription,
    type TextPreprocessing,
  } from '$lib/bible/preprocess'
  import { test } from '$lib/engine/session.svelte'
  import {
    filterFromSettings,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'

  let { open = $bindable(false) }: { open: boolean } = $props()

  let draft = $state<TextPreprocessing>({ ...DEFAULT_PREPROCESSING })

  const sample = 'Und Gott sprach: "Es werde Licht!", und es ward Licht. Über den Wassern schwebte der Geist.'
  const preview = $derived(preprocessText(sample, draft))
  const active = $derived(isPreprocessingActive(draft))
  const description = $derived(preprocessingDescription(draft))

  $effect(() => {
    if (open) draft = preprocessingFromSettings(settings.value)
  })

  function reset() {
    draft = { ...DEFAULT_PREPROCESSING }
  }

  function apply() {
    settings.set({
      stripPunctuation: draft.stripPunctuation,
      lowercaseText: draft.lowercase,
      simplifyUmlauts: draft.simplifyUmlauts,
    })
    const mode = settings.value.mode
    const amount = mode === 'time' ? settings.value.time : settings.value.words
    void test.start(mode, amount, {
      filter: filterFromSettings(settings.value),
      failAccuracy: settings.value.failAccuracy,
      preprocess: draft,
    })
    open = false
  }
</script>

<Dialog bind:open>
  <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
    <DialogHeader>
      <DialogTitle>Textaufbereitung</DialogTitle>
      <DialogDescription>
        Bereite die Bibelverse für den Test auf. Änderungen starten einen neuen Abschnitt.
      </DialogDescription>
    </DialogHeader>

    <div class="filter-form">
      <div class="preprocess-options">
        <div class="preprocess-option">
          <div class="preprocess-copy">
            <span class="preprocess-title">Satzzeichen entfernen</span>
            <span class="preprocess-desc">
              Kommas, Punkte, Anführungszeichen, Klammern und Gedankenstriche werden entfernt.
            </span>
          </div>
          <Switch bind:checked={draft.stripPunctuation} aria-label="Satzzeichen entfernen" />
        </div>

        <div class="preprocess-option">
          <div class="preprocess-copy">
            <span class="preprocess-title">Kleinschreibung</span>
            <span class="preprocess-desc">
              Alle Buchstaben werden klein geschrieben, auch Satzanfänge und Namen.
            </span>
          </div>
          <Switch bind:checked={draft.lowercase} aria-label="Kleinschreibung" />
        </div>

        <div class="preprocess-option">
          <div class="preprocess-copy">
            <span class="preprocess-title">Umlaute ausschreiben</span>
            <span class="preprocess-desc">
              ä → ae, ö → oe, ü → ue, ß → ss. Praktisch für Tastaturen ohne deutsche Zeichen.
            </span>
          </div>
          <Switch bind:checked={draft.simplifyUmlauts} aria-label="Umlaute ausschreiben" />
        </div>
      </div>

      <div class="preprocess-preview">
        <span class="filter-label">Vorschau</span>
        <p>{preview}</p>
      </div>

      <div class="filter-count">
        {active ? description : 'Keine Aufbereitung – der Originaltext wird getippt.'}
      </div>

      <p class="filter-note">
        Die Aufbereitung verändert den getippten Text, nicht die Versauswahl. Bestleistungen
        werden weiterhin pro Modus und Testlänge gespeichert.
      </p>
    </div>

    <DialogFooter class="filter-actions">
      <Button variant="outline" onclick={reset}>Zurücksetzen</Button>
      <Button onclick={apply}>Übernehmen</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
