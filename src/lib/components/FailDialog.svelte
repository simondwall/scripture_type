<script lang="ts">
  import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '$lib/components/ui/dialog'
  import { Button } from '$lib/components/ui/button'
  import { ToggleGroup, ToggleGroupItem } from '$lib/components/ui/toggle-group'
  import { MIN_ACCURACY_FAIL_ATTEMPTS } from '$lib/engine/metrics'
  import { test } from '$lib/engine/session.svelte'
  import {
    FAIL_ACCURACY_OPTIONS,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'

  let { open = $bindable(false) }: { open: boolean } = $props()

  const options = FAIL_ACCURACY_OPTIONS.map(String)
  let draft = $state('0')

  const threshold = $derived(Number(draft))

  $effect(() => {
    if (open) {
      draft = String(settings.value.failAccuracy)
    }
  })

  function reset() {
    draft = '0'
  }

  function changeDraft(value: string) {
    if (options.includes(value)) draft = value
  }

  function apply() {
    settings.set({ failAccuracy: threshold })
    void test.applyOptions({
      failAccuracy: threshold,
      preprocess: preprocessingFromSettings(settings.value),
    })
    open = false
  }
</script>

<Dialog bind:open>
  <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
    <DialogHeader>
      <DialogTitle>Abbruchbedingung</DialogTitle>
      <DialogDescription>
        {test.storyMode
          ? 'Beende einen Story-Vers automatisch, sobald deine Genauigkeit zu stark fällt.'
          : 'Beende einen Test automatisch, sobald deine Genauigkeit zu stark fällt.'}
      </DialogDescription>
    </DialogHeader>

    <div class="filter-form">
      <div class="filter-field">
        <span class="filter-label">Genauigkeit unter</span>
        <ToggleGroup
          type="single"
          value={draft}
          onValueChange={changeDraft}
          size="sm"
          class="filter-length-group fail-options"
          aria-label="Abbruch bei Genauigkeit"
        >
          {#each options as option (option)}
            <ToggleGroupItem value={option}>
              {option === '0' ? 'Aus' : `${option} %`}
            </ToggleGroupItem>
          {/each}
        </ToggleGroup>
      </div>

      <div class="filter-count" class:fail-preview={threshold > 0} aria-live="polite">
        {#if threshold > 0}
          Test endet bei Genauigkeit unter {threshold} %.
        {:else}
          Kein automatischer Abbruch – der Test läuft bis zum Ende.
        {/if}
      </div>

      <p class="filter-note">
        Geprüft wird ab {MIN_ACCURACY_FAIL_ATTEMPTS} Anschlägen, damit ein einzelner
        Tippfehler am Anfang nicht sofort abbricht.
        {test.storyMode
          ? 'Abgebrochene Verse werden nicht gezählt.'
          : 'Abgebrochene Tests werden nicht als Bestleistung gespeichert.'}
      </p>
    </div>

    <DialogFooter class="filter-actions">
      <Button variant="outline" onclick={reset}>Zurücksetzen</Button>
      <Button onclick={apply}>Übernehmen</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
