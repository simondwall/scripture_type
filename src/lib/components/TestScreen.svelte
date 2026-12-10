<script lang="ts">
  import { test } from '$lib/engine/session.svelte'
  import { Button } from '$lib/components/ui/button'
  import LiveStats from './LiveStats.svelte'
  import Results from './Results.svelte'
  import StoryComplete from './StoryComplete.svelte'
  import StoryStrip from './StoryStrip.svelte'
  import TestConfig from './TestConfig.svelte'
  import TypingArea from './TypingArea.svelte'

  const running = $derived(test.status === 'running')
  const loading = $derived(test.status === 'loading')
  const finished = $derived(
    (test.status === 'finished' || test.status === 'failed') && test.result !== null,
  )
  const failed = $derived(test.status === 'error')
</script>

{#if test.storyMode && test.storyContext?.bibleComplete}
  <StoryComplete />
{:else if finished && test.result}
  <Results />
{:else if failed}
  <div class="test-error">
    <div class="test-error-icon">!</div>
    <h2>Der Bibeltext konnte nicht geladen werden</h2>
    <p>{test.error}</p>
    <Button onclick={() => test.restart()}>Erneut versuchen</Button>
  </div>
{:else}
  <div class="test-toolbar-slot">
    {#if running}
      <LiveStats />
    {:else}
      <TestConfig />
    {/if}
  </div>

  {#if test.storyMode && test.storyContext}
    <StoryStrip context={test.storyContext} />
  {/if}

  <div class="verse-line">
    <div class="verse-ref-row">
      <span class="verse-ornament" aria-hidden="true"></span>
      {#if loading}
        <span class="verse-ref loading-ref">Bibeltext wird geladen …</span>
      {:else}
        <span class="verse-ref">{test.reference}</span>
      {/if}
      <span class="verse-ornament" aria-hidden="true"></span>
    </div>
    <div class="verse-meta">
      {#if test.storyMode}
        <span class="verse-story">Story</span>
      {:else if test.filterActive}
        <span class="verse-filter" title={test.filterDescription}>{test.filterSummary}</span>
      {/if}
      {#if test.failAccuracy > 0}
        <span
          class="verse-fail"
          title={`Test wird bei Genauigkeit unter ${test.failAccuracy} % abgebrochen`}
        >
          Min. {test.failAccuracy} %
        </span>
      {/if}
      <span class="verse-translation">SCH 1951</span>
    </div>
  </div>

  <TypingArea />

  <div class="shortcut-hint">
    {#if test.storyMode}
      <kbd>Tab</kbd>
      <span>nach dem Vers weiter</span>
    {:else}
      <kbd>Tab</kbd>
      <span>neuer Abschnitt</span>
    {/if}
    <span class="shortcut-sep">·</span>
    <kbd>Strg/⌘ + Enter</kbd>
    <span>wiederholen</span>
  </div>
{/if}
