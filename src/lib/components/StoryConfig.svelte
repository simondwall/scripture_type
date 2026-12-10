<script lang="ts">
  import { BookOpen, ChevronDown } from '@lucide/svelte'
  import { test } from '$lib/engine/session.svelte'
  import { settings } from '$lib/stores/settings.svelte'
  import { story } from '$lib/stores/story.svelte'
  import StoryOverview from './StoryOverview.svelte'

  const nfPercent = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  let pickerOpen = $state(false)

  const index = $derived(test.index)
  const currentId = $derived(test.storyMode ? test.storyBookId : settings.value.storyBookId)
  const currentMeta = $derived(index?.books[currentId - 1])
  const completed = $derived(story.completed(currentId))
  const percent = $derived(
    currentMeta?.verses ? Math.min(100, (completed / currentMeta.verses) * 100) : 0,
  )

  function percentLabel(value: number): string {
    if (value <= 0) return '0 %'
    if (value < 1) return '<1 %'
    return `${nfPercent.format(value)} %`
  }
</script>

<div class="story-config">
  <button
    type="button"
    class="story-book-trigger"
    onclick={() => (pickerOpen = true)}
    disabled={!index}
    aria-haspopup="dialog"
    aria-expanded={pickerOpen}
    aria-label={`Buch auswählen: ${currentMeta?.name ?? 'Bibeltext wird geladen'}`}
  >
    <BookOpen size={15} strokeWidth={1.8} />
    <span class="story-book-trigger-label">Buch</span>
    <span class="story-book-trigger-name">{currentMeta?.name ?? 'Wird geladen …'}</span>
    <span class="story-book-trigger-percent">{percentLabel(percent)}</span>
    <ChevronDown size={14} strokeWidth={1.9} />
  </button>
</div>

<StoryOverview bind:open={pickerOpen} />
