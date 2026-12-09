<script lang="ts">
  import { CaseSensitive, SlidersHorizontal, TriangleAlert } from '@lucide/svelte'
  import { ToggleGroup, ToggleGroupItem } from '$lib/components/ui/toggle-group'
  import { Separator } from '$lib/components/ui/separator'
  import { test } from '$lib/engine/session.svelte'
  import { round } from '$lib/engine/metrics'
  import { pbs } from '$lib/stores/pbs.svelte'
  import { story } from '$lib/stores/story.svelte'
  import FailDialog from './FailDialog.svelte'
  import FilterDialog from './FilterDialog.svelte'
  import StoryConfig from './StoryConfig.svelte'
  import TextOptionsDialog from './TextOptionsDialog.svelte'
  import {
    amountForSettings,
    filterFromSettings,
    preprocessingFromSettings,
    settings,
    TIME_OPTIONS,
    WORD_OPTIONS,
    type TestMode,
  } from '$lib/stores/settings.svelte'

  let filterOpen = $state(false)
  let failOpen = $state(false)
  let textOpen = $state(false)

  const amount = $derived(amountForSettings(settings.value))
  const pb = $derived(pbs.get(settings.value.mode, amount))
  const options = $derived(settings.value.mode === 'time' ? TIME_OPTIONS : WORD_OPTIONS)
  const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  const overallCompleted = $derived(story.totalCompleted())
  const overallTotal = $derived(test.index?.totals.verses ?? 0)
  const overallPercent = $derived(
    overallTotal ? Math.min(100, (overallCompleted / overallTotal) * 100) : 0,
  )

  function setPlayMode(value: string) {
    if (value !== 'freeplay' && value !== 'story') return
    settings.set({ playMode: value })
    if (value === 'story') {
      void test.startStory(settings.value.storyBookId, {
        failAccuracy: settings.value.failAccuracy,
        preprocess: preprocessingFromSettings(settings.value),
      })
    } else {
      void test.start(settings.value.mode, amountForSettings(settings.value), {
        filter: filterFromSettings(settings.value),
        failAccuracy: settings.value.failAccuracy,
        preprocess: preprocessingFromSettings(settings.value),
      })
    }
  }

  function setMode(value: string) {
    if (value !== 'time' && value !== 'words' && value !== 'verse') return
    const mode = value as TestMode
    settings.set({ mode })
    test.start(mode, amountForSettings(settings.value), {
      filter: filterFromSettings(settings.value),
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
  }

  function setAmount(value: string) {
    if (settings.value.mode === 'verse') return
    const next = Number(value)
    if (!Number.isFinite(next)) return
    if (settings.value.mode === 'time') {
      settings.set({ time: next })
    } else {
      settings.set({ words: next })
    }
    test.start(settings.value.mode, next, {
      filter: filterFromSettings(settings.value),
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
  }
</script>

<div class="test-config" class:story-active={settings.value.playMode === 'story'}>
  <div class="test-config-main">
    <ToggleGroup
      type="single"
      value={settings.value.playMode}
      onValueChange={setPlayMode}
      size="sm"
      class="config-group play-mode-group"
      aria-label="Spielmodus"
    >
      <ToggleGroupItem value="freeplay">Freies Tippen</ToggleGroupItem>
      <ToggleGroupItem value="story">Story</ToggleGroupItem>
    </ToggleGroup>

    <Separator orientation="vertical" class="config-separator" />

    {#if settings.value.playMode === 'story'}
      <StoryConfig />
    {:else}
      <ToggleGroup
        type="single"
        value={settings.value.mode}
        onValueChange={setMode}
        size="sm"
        class="config-group"
        aria-label="Testart"
      >
        <ToggleGroupItem value="time">Zeit</ToggleGroupItem>
        <ToggleGroupItem value="words">Wörter</ToggleGroupItem>
        <ToggleGroupItem value="verse">Vers</ToggleGroupItem>
      </ToggleGroup>

      <Separator orientation="vertical" class="config-separator" />

      {#if settings.value.mode === 'verse'}
        <span class="mode-note">Ein vollständiger Vers</span>
      {:else}
        <ToggleGroup
          type="single"
          value={String(amount)}
          onValueChange={setAmount}
          size="sm"
          class="config-group"
          aria-label="Länge des Tests"
        >
          {#each options as option (option)}
            <ToggleGroupItem value={String(option)}>
              {option}{settings.value.mode === 'time' ? 's' : ''}
            </ToggleGroupItem>
          {/each}
        </ToggleGroup>
      {/if}

      <Separator orientation="vertical" class="config-separator" />

      <button
        type="button"
        class="filter-trigger"
        class:active={test.filterActive}
        onclick={() => (filterOpen = true)}
        title={test.filterActive ? test.filterDescription : 'Verse filtern'}
        aria-label={test.filterActive ? `Filter: ${test.filterDescription}` : 'Verse filtern'}
      >
        <SlidersHorizontal size={14} strokeWidth={1.9} />
        <span class="filter-trigger-text">
          {test.filterActive ? test.filterSummary : 'Filter'}
        </span>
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
    {/if}
  </div>

  <div class="test-config-pb">
    {#if settings.value.playMode === 'story'}
      <span class="pb-label">Bibel-Fortschritt</span>
      <span class="pb-value">{nf.format(overallPercent)} %</span>
    {:else if pb}
      <span class="pb-label">Bestleistung</span>
      <span class="pb-value">{round(pb.wpm)} WPM</span>
    {:else}
      <span class="pb-label">Noch keine Bestleistung</span>
    {/if}
  </div>
</div>

<FilterDialog bind:open={filterOpen} />
{#if settings.value.playMode === 'freeplay'}
  <TextOptionsDialog bind:open={textOpen} />
  <FailDialog bind:open={failOpen} />
{/if}
