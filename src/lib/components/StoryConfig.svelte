<script lang="ts">
  import { CaseSensitive, Map, TriangleAlert } from '@lucide/svelte'
  import { preprocessingFromSettings, settings } from '$lib/stores/settings.svelte'
  import { story } from '$lib/stores/story.svelte'
  import { test } from '$lib/engine/session.svelte'
  import FailDialog from './FailDialog.svelte'
  import StoryOverview from './StoryOverview.svelte'
  import TextOptionsDialog from './TextOptionsDialog.svelte'

  const nf = new Intl.NumberFormat('de-DE')

  let overviewOpen = $state(false)
  let textOpen = $state(false)
  let failOpen = $state(false)

  const index = $derived(test.index)
  const currentId = $derived(test.storyMode ? test.storyBookId : settings.value.storyBookId)
  const currentMeta = $derived(index?.books[currentId - 1])
  const oldTestament = $derived(index?.books.filter((book) => book.testament === 'OT') ?? [])
  const newTestament = $derived(index?.books.filter((book) => book.testament === 'NT') ?? [])

  const bookCompleted = $derived(story.completed(currentId))
  const bookPercent = $derived(
    currentMeta?.verses ? Math.min(100, (bookCompleted / currentMeta.verses) * 100) : 0,
  )

  function selectBook(event: Event) {
    const id = Number((event.currentTarget as HTMLSelectElement).value)
    if (!Number.isInteger(id) || id < 1 || id > 66) return
    settings.set({ storyBookId: id })
    void test.startStory(id, {
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
  }
</script>

<div class="story-config">
  <label class="story-book-picker">
    <span class="filter-label">Buch</span>
    <select
      class="filter-select story-book-select"
      value={String(currentId)}
      onchange={selectBook}
      disabled={!index}
      aria-label="Buch für Story auswählen"
    >
      <optgroup label="Altes Testament">
        {#each oldTestament as book (book.id)}
          <option value={String(book.id)}>{book.name}</option>
        {/each}
      </optgroup>
      <optgroup label="Neues Testament">
        {#each newTestament as book (book.id)}
          <option value={String(book.id)}>{book.name}</option>
        {/each}
      </optgroup>
    </select>
  </label>

  <div class="story-config-progress">
    <div class="story-config-progress-head">
      <span class="story-config-name">{currentMeta?.name ?? 'Bibeltext wird geladen …'}</span>
      <span class="story-count">
        {nf.format(bookCompleted)} / {nf.format(currentMeta?.verses ?? 0)}
      </span>
    </div>
    <div
      class="story-meter"
      role="progressbar"
      aria-label={`${currentMeta?.name ?? 'Buch'}: ${bookCompleted} von ${currentMeta?.verses ?? 0} Versen`}
      aria-valuemin="0"
      aria-valuemax={currentMeta?.verses ?? 0}
      aria-valuenow={bookCompleted}
    >
      <span style:width={`${bookPercent}%`}></span>
    </div>
  </div>

  <button
    type="button"
    class="filter-trigger"
    onclick={() => (overviewOpen = true)}
    title="Story-Fortschritt aller Bücher"
  >
    <Map size={14} strokeWidth={1.9} />
    <span class="filter-trigger-text">Fortschritt</span>
  </button>

  <button
    type="button"
    class="filter-trigger text-options"
    class:active={test.preprocessActive}
    onclick={() => (textOpen = true)}
    title={test.preprocessActive ? test.preprocessDescription : 'Textaufbereitung'}
    aria-label={test.preprocessActive
      ? `Textaufbereitung: ${test.preprocessDescription}`
      : 'Textaufbereitung'}
  >
    <CaseSensitive size={14} strokeWidth={1.9} />
    <span class="filter-trigger-text">
      {test.preprocessActive ? test.preprocessSummary : 'Text'}
    </span>
  </button>

  <button
    type="button"
    class="filter-trigger fail"
    class:active={settings.value.failAccuracy > 0}
    onclick={() => (failOpen = true)}
    title={settings.value.failAccuracy > 0
      ? `Abbruch bei Genauigkeit unter ${settings.value.failAccuracy} %`
      : 'Abbruchbedingung festlegen'}
    aria-label={settings.value.failAccuracy > 0
      ? `Abbruch bei Genauigkeit unter ${settings.value.failAccuracy} %`
      : 'Abbruchbedingung festlegen'}
  >
    <TriangleAlert size={14} strokeWidth={1.9} />
    <span class="filter-trigger-text">
      {settings.value.failAccuracy > 0 ? `${settings.value.failAccuracy} %` : 'Abbruch'}
    </span>
  </button>
</div>

<StoryOverview bind:open={overviewOpen} />
<TextOptionsDialog bind:open={textOpen} />
<FailDialog bind:open={failOpen} />
