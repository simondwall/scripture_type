<script lang="ts">
  import {
    isVerseLength,
    lengthDescription,
    matchingVerseCount,
    type VerseLength,
    type VerseScope,
  } from '$lib/bible/filters'
  import { test } from '$lib/engine/session.svelte'
  import {
    amountForSettings,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '$lib/components/ui/dialog'
  import { Button } from '$lib/components/ui/button'
  import { ToggleGroup, ToggleGroupItem } from '$lib/components/ui/toggle-group'

  let { open = $bindable(false) }: { open: boolean } = $props()

  let draftScope = $state<VerseScope>('all')
  let draftLength = $state<VerseLength>('all')

  const nf = new Intl.NumberFormat('de-DE')
  const index = $derived(test.index)
  const oldTestament = $derived(index?.books.filter((book) => book.testament === 'OT') ?? [])
  const newTestament = $derived(index?.books.filter((book) => book.testament === 'NT') ?? [])

  const count = $derived.by(() => {
    if (!index) return null
    return matchingVerseCount(index, { scope: draftScope, length: draftLength })
  })
  const canApply = $derived(count === null || count > 0)

  const countText = $derived(
    count === null
      ? 'Bibeltext wird geladen …'
      : count === 0
        ? 'Keine passenden Verse'
        : `${nf.format(count)} passende Verse`,
  )

  $effect(() => {
    if (open) {
      draftScope = settings.value.scope
      draftLength = settings.value.verseLength
    }
  })

  function changeScope(event: Event) {
    draftScope = (event.currentTarget as HTMLSelectElement).value as VerseScope
  }

  function changeLength(value: string) {
    if (isVerseLength(value)) draftLength = value
  }

  function reset() {
    draftScope = 'all'
    draftLength = 'all'
  }

  function apply() {
    if (!canApply) return
    settings.set({ scope: draftScope, verseLength: draftLength })
    const mode = settings.value.mode
    const amount = amountForSettings(settings.value)
    void test.start(mode, amount, {
      filter: { scope: draftScope, length: draftLength },
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
    open = false
  }
</script>

<Dialog bind:open>
  <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
    <DialogHeader>
      <DialogTitle>Verse filtern</DialogTitle>
      <DialogDescription>
        Wähle, aus welchem Bereich und in welcher Länge die Verse für neue Tests kommen.
      </DialogDescription>
    </DialogHeader>

    <div class="filter-form">
      <label class="filter-field">
        <span class="filter-label">Bereich</span>
        <select class="filter-select" value={draftScope} onchange={changeScope}>
          <option value="all">Ganze Bibel</option>
          <option value="ot">Nur Altes Testament</option>
          <option value="nt">Nur Neues Testament</option>
          <optgroup label="Altes Testament">
            {#each oldTestament as book (book.id)}
              <option value={`book:${book.id}`}>{book.name}</option>
            {/each}
          </optgroup>
          <optgroup label="Neues Testament">
            {#each newTestament as book (book.id)}
              <option value={`book:${book.id}`}>{book.name}</option>
            {/each}
          </optgroup>
        </select>
      </label>

      <div class="filter-field">
        <span class="filter-label">Verslänge</span>
        <ToggleGroup
          type="single"
          value={draftLength}
          onValueChange={changeLength}
          size="sm"
          class="filter-length-group"
          aria-label="Verslänge"
        >
          <ToggleGroupItem value="all">Alle</ToggleGroupItem>
          <ToggleGroupItem value="short">Kurz</ToggleGroupItem>
          <ToggleGroupItem value="medium">Mittel</ToggleGroupItem>
          <ToggleGroupItem value="long">Lang</ToggleGroupItem>
        </ToggleGroup>
        <span class="filter-hint">{lengthDescription(draftLength)}</span>
      </div>

      <div class="filter-count" class:empty={count === 0} aria-live="polite">
        {countText}
      </div>

      <p class="filter-note">
        Die Filter gelten für alle Verse im Test. Beim Übernehmen wird ein neuer Abschnitt
        geladen. Bestleistungen werden weiterhin pro Modus und Testlänge gespeichert.
      </p>
    </div>

    <DialogFooter class="filter-actions">
      <Button variant="outline" onclick={reset}>Zurücksetzen</Button>
      <Button onclick={apply} disabled={!canApply}>Übernehmen</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
