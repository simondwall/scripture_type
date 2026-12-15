<script lang="ts">
  import { Check, RotateCcw, Search, Trash2 } from '@lucide/svelte'
  import { tick } from 'svelte'
  import { Button } from '$lib/components/ui/button'
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '$lib/components/ui/dialog'
  import { ToggleGroup, ToggleGroupItem } from '$lib/components/ui/toggle-group'
  import { test } from '$lib/engine/session.svelte'
  import { formatWholeBiblePercent } from '$lib/format'
  import { preprocessingFromSettings, settings } from '$lib/stores/settings.svelte'
  import { story } from '$lib/stores/story.svelte'

  let { open = $bindable(false) }: { open: boolean } = $props()

  const nf = new Intl.NumberFormat('de-DE')
  const nfPercent = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  let confirmReset = $state<'book' | 'all' | null>(null)
  let pendingBook = $state<number | null>(null)
  let query = $state('')
  let testament = $state<'all' | 'OT' | 'NT'>('all')
  let searchEl = $state<HTMLInputElement | null>(null)

  const books = $derived(test.index?.books ?? [])
  const currentId = $derived(test.storyMode ? test.storyBookId : settings.value.storyBookId)
  const currentCompleted = $derived(story.completed(currentId))
  const overallCompleted = $derived(story.totalCompleted())
  const overallTotal = $derived(test.index?.totals.verses ?? 0)
  const overallPercent = $derived(
    overallTotal ? Math.min(100, (overallCompleted / overallTotal) * 100) : 0,
  )
  const booksCompleted = $derived(
    books.filter((book) => story.completed(book.id) >= book.verses).length,
  )
  const filteredBooks = $derived.by(() => {
    const search = query.trim().toLocaleLowerCase('de-DE')
    return books.filter((book) => {
      if (testament !== 'all' && book.testament !== testament) return false
      if (!search) return true
      return (
        book.name.toLocaleLowerCase('de-DE').includes(search) ||
        book.short.toLocaleLowerCase('de-DE').includes(search)
      )
    })
  })

  function options() {
    return {
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    }
  }

  function percentLabel(value: number): string {
    if (value <= 0) return '0 %'
    if (value < 1) return '<1 %'
    return `${nfPercent.format(value)} %`
  }

  function setTestament(value: string) {
    if (value === 'all' || value === 'OT' || value === 'NT') testament = value
  }

  function selectBook(bookId: number) {
    settings.set({ storyBookId: bookId })
    open = false
    void test.startStory(bookId, options())
  }

  function resetBook() {
    const bookId = pendingBook ?? currentId
    story.resetBook(bookId)
    pendingBook = null
    confirmReset = null
    if (bookId === test.storyBookId) {
      settings.set({ storyBookId: bookId })
      open = false
      void test.startStory(bookId, options())
    }
  }

  function resetAll() {
    story.resetAll()
    pendingBook = null
    settings.set({ storyBookId: 1 })
    confirmReset = null
    open = false
    void test.startStory(1, options())
  }

  function requestResetBook(bookId: number) {
    pendingBook = bookId
    confirmReset = 'book'
  }

  $effect(() => {
    if (!open) {
      confirmReset = null
      pendingBook = null
      query = ''
      testament = 'all'
    }
  })

  $effect(() => {
    if (open) {
      tick().then(() => searchEl?.focus())
    }
  })
</script>

<Dialog bind:open>
  <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
    <DialogHeader>
      <DialogTitle>Buch auswählen</DialogTitle>
      <DialogDescription>
        Wähle ein Buch, um dort weiterzutippen. Dein Fortschritt bleibt ausschließlich
        in diesem Browser gespeichert.
      </DialogDescription>
    </DialogHeader>

    <div class="story-overview">
      <div class="story-overview-summary">
        <div class="story-overview-summary-head">
          <span class="filter-label">Ganze Bibel</span>
          <span class="story-count">
            {nf.format(overallCompleted)} / {nf.format(overallTotal)} Verse
          </span>
        </div>
        <div
          class="story-meter"
          role="progressbar"
          aria-label={`Ganze Bibel: ${overallCompleted} von ${overallTotal} Versen`}
          aria-valuemin="0"
          aria-valuemax={overallTotal}
          aria-valuenow={overallCompleted}
        >
          <span style:width={`${overallPercent}%`}></span>
        </div>
        <div class="story-overview-facts">
          <span>{formatWholeBiblePercent(overallPercent)}</span>
          <span>{nf.format(booksCompleted)} von 66 Büchern abgeschlossen</span>
        </div>
      </div>

      <div class="story-picker-toolbar">
        <label class="story-picker-search">
          <Search size={15} strokeWidth={1.9} />
          <input
            bind:this={searchEl}
            bind:value={query}
            type="search"
            placeholder="Buch suchen …"
            aria-label="Buch suchen"
          />
        </label>
        <ToggleGroup
          type="single"
          value={testament}
          onValueChange={setTestament}
          size="sm"
          class="config-group story-picker-filter"
          aria-label="Testament filtern"
        >
          <ToggleGroupItem value="all">Alle</ToggleGroupItem>
          <ToggleGroupItem value="OT">AT</ToggleGroupItem>
          <ToggleGroupItem value="NT">NT</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div class="story-book-grid">
        {#each filteredBooks as book (book.id)}
          {@const completed = story.completed(book.id)}
          {@const percent = book.verses ? Math.min(100, (completed / book.verses) * 100) : 0}
          {@const complete = completed >= book.verses}
          <div class="story-book-card" class:current={book.id === currentId} class:complete>
            <button
              type="button"
              class="story-book-card-main"
              onclick={() => selectBook(book.id)}
              title={`${book.name}: ${nf.format(completed)} von ${nf.format(book.verses)} Versen`}
            >
              <span class="story-book-card-top">
                <span class="story-book-name">{book.name}</span>
                {#if book.id === currentId}
                  <span class="story-book-current">Aktuell</span>
                {/if}
              </span>
              <div class="story-meter" aria-hidden="true">
                <span style:width={`${percent}%`}></span>
              </div>
              <span class="story-book-card-bottom">
                <span class="story-book-count">
                  {nf.format(completed)} / {nf.format(book.verses)} Verse
                </span>
                <span class="story-book-card-status">
                  {#if complete}<Check size={13} strokeWidth={2.2} />{/if}
                  <span class="story-book-percent">{percentLabel(percent)}</span>
                </span>
              </span>
            </button>
            <button
              type="button"
              class="story-book-reset"
              disabled={completed === 0}
              onclick={() => requestResetBook(book.id)}
              title={`${book.name} zurücksetzen`}
              aria-label={`${book.name} zurücksetzen`}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        {/each}
      </div>

      {#if filteredBooks.length === 0}
        <p class="story-picker-empty">Kein Buch gefunden.</p>
      {/if}
    </div>

    <DialogFooter class="story-overview-actions">
      {#if confirmReset === 'book'}
        <span class="story-reset-question">
          „{books[(pendingBook ?? currentId) - 1]?.name ?? 'Dieses Buch'}“ wirklich
          zurücksetzen?
        </span>
        <Button variant="outline" onclick={() => (confirmReset = null)}>Abbrechen</Button>
        <Button variant="destructive" onclick={resetBook}>Zurücksetzen</Button>
      {:else if confirmReset === 'all'}
        <span class="story-reset-question">Gesamten Story-Fortschritt löschen?</span>
        <Button variant="outline" onclick={() => (confirmReset = null)}>Abbrechen</Button>
        <Button variant="destructive" onclick={resetAll}>Alles löschen</Button>
      {:else}
        <Button
          variant="outline"
          disabled={currentCompleted === 0}
          onclick={() => {
            pendingBook = null
            confirmReset = 'book'
          }}
        >
          <RotateCcw size={14} />
          Buch zurücksetzen
        </Button>
        <Button
          variant="outline"
          disabled={overallCompleted === 0}
          onclick={() => (confirmReset = 'all')}
        >
          <Trash2 size={14} />
          Alles zurücksetzen
        </Button>
      {/if}
    </DialogFooter>
  </DialogContent>
</Dialog>
