<script lang="ts">
  import { BookOpen, Keyboard, RotateCcw } from '@lucide/svelte'
  import { Button } from '$lib/components/ui/button'
  import { test } from '$lib/engine/session.svelte'
  import {
    amountForSettings,
    filterFromSettings,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'
  import { story } from '$lib/stores/story.svelte'

  const nf = new Intl.NumberFormat('de-DE')
  const context = $derived(test.storyContext)
  let confirmReset = $state(false)

  function options() {
    return {
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    }
  }

  function freeplay() {
    settings.set({ playMode: 'freeplay' })
    void test.start(settings.value.mode, amountForSettings(settings.value), {
      filter: filterFromSettings(settings.value),
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
  }

  function reset() {
    story.resetAll()
    settings.set({ storyBookId: 1 })
    confirmReset = false
    void test.startStory(1, options())
  }
</script>

<div class="story-complete">
  <div class="story-complete-mark" aria-hidden="true">
    <BookOpen size={28} strokeWidth={1.6} />
  </div>
  <p class="results-eyebrow">Story · Ganze Bibel</p>
  <h1>Die ganze Bibel ist geschafft.</h1>
  <p class="story-complete-lede">
    Du hast alle {nf.format(context?.overallVerses ?? 0)} Verse aus 66 Büchern getippt.
    Ein beachtlicher Weg – von „Im Anfang“ bis zum letzten Amen.
  </p>

  <div class="story-complete-stats">
    <div>
      <span>Verse</span>
      <strong>{nf.format(context?.overallCompleted ?? 0)}</strong>
    </div>
    <div>
      <span>Bücher</span>
      <strong>66</strong>
    </div>
    <div>
      <span>Fortschritt</span>
      <strong>100 %</strong>
    </div>
  </div>

  <div class="story-complete-actions">
    <Button variant="outline" onclick={freeplay}>
      <Keyboard size={16} />
      Freies Tippen
    </Button>
    {#if confirmReset}
      <span class="story-reset-question">Wirklich alles zurücksetzen?</span>
      <Button variant="outline" onclick={() => (confirmReset = false)}>Abbrechen</Button>
      <Button variant="destructive" onclick={reset}>Zurücksetzen</Button>
    {:else}
      <Button variant="outline" onclick={() => (confirmReset = true)}>
        <RotateCcw size={16} />
        Von vorn beginnen
      </Button>
    {/if}
  </div>
</div>
