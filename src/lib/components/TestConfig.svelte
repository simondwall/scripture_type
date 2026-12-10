<script lang="ts">
  import { CaseSensitive, Map, SlidersHorizontal, TriangleAlert } from '@lucide/svelte'
  import { ToggleGroup, ToggleGroupItem } from '$lib/components/ui/toggle-group'
  import { Separator } from '$lib/components/ui/separator'
  import { test } from '$lib/engine/session.svelte'
  import { round } from '$lib/engine/metrics'
  import { pbs } from '$lib/stores/pbs.svelte'
  import { story } from '$lib/stores/story.svelte'
  import FailDialog from './FailDialog.svelte'
  import FilterDialog from './FilterDialog.svelte'
  import OptionsMenu from './OptionsMenu.svelte'
  import StoryConfig from './StoryConfig.svelte'
  import StoryOverview from './StoryOverview.svelte'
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
  let overviewOpen = $state(false)

  const amount = $derived(amountForSettings(settings.value))
  const pb = $derived(pbs.get(settings.value.mode, amount))
  const options = $derived(settings.value.mode === 'time' ? TIME_OPTIONS : WORD_OPTIONS)
  const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  const overallCompleted = $derived(story.totalCompleted())
  const overallTotal = $derived(test.index?.totals.verses ?? 0)
  const overallPercent = $derived(
    overallTotal ? Math.min(100, (overallCompleted / overallTotal) * 100) : 0,
  )

  const menuItems = $derived([
    ...(settings.value.playMode === 'freeplay'
      ? [
          {
            id: 'filter',
            label: 'Filter',
            value: test.filterActive ? test.filterSummary : 'Alle Verse',
            icon: SlidersHorizontal,
            active: test.filterActive,
          },
        ]
      : []),
    {
      id: 'text',
      label: 'Text',
      value: test.preprocessActive ? test.preprocessSummary : 'Originaltext',
      icon: CaseSensitive,
      active: test.preprocessActive,
    },
    {
      id: 'fail',
      label: 'Abbruch',
      value: settings.value.failAccuracy > 0 ? `${settings.value.failAccuracy} %` : 'Aus',
      icon: TriangleAlert,
      active: settings.value.failAccuracy > 0,
    },
    ...(settings.value.playMode === 'story'
      ? [
          {
            id: 'overview',
            label: 'Fortschritt & Bücher',
            value: `${nf.format(overallPercent)} %`,
            icon: Map,
            active: false,
          },
        ]
      : []),
  ])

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

  function handleOption(id: string) {
    if (id === 'filter') filterOpen = true
    else if (id === 'text') textOpen = true
    else if (id === 'fail') failOpen = true
    else if (id === 'overview') overviewOpen = true
  }
</script>

<div class="test-config">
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
    {/if}
  </div>

  <div class="test-config-actions">
    {#if settings.value.playMode === 'freeplay'}
      <div class="test-config-pb">
        {#if pb}
          <span class="pb-label">Bestleistung</span>
          <span class="pb-value">{round(pb.wpm)} WPM</span>
        {:else}
          <span class="pb-label">Noch keine Bestleistung</span>
        {/if}
      </div>
    {/if}
    <OptionsMenu items={menuItems} onSelect={handleOption} />
  </div>
</div>

{#if settings.value.playMode === 'freeplay'}
  <FilterDialog bind:open={filterOpen} />
{:else}
  <StoryOverview bind:open={overviewOpen} />
{/if}
<TextOptionsDialog bind:open={textOpen} />
<FailDialog bind:open={failOpen} />
