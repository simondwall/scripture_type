<script lang="ts">
  import { preprocessingFromSettings, settings } from '$lib/stores/settings.svelte'
  import { test } from '$lib/engine/session.svelte'

  const index = $derived(test.index)
  const currentId = $derived(test.storyMode ? test.storyBookId : settings.value.storyBookId)
  const oldTestament = $derived(index?.books.filter((book) => book.testament === 'OT') ?? [])
  const newTestament = $derived(index?.books.filter((book) => book.testament === 'NT') ?? [])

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
</div>
