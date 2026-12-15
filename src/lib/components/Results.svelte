<script lang="ts">
  import { test } from '$lib/engine/session.svelte'
  import { formatDuration } from '$lib/engine/metrics'
  import { formatWholeBiblePercent } from '$lib/format'
  import { pbs } from '$lib/stores/pbs.svelte'
  import {
    amountForSettings,
    filterFromSettings,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'
  import { Badge } from '$lib/components/ui/badge'
  import { Button } from '$lib/components/ui/button'
  import { ArrowRight, Keyboard, RotateCcw, TriangleAlert } from '@lucide/svelte'
  import ResultChart from './ResultChart.svelte'

  const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

  const result = $derived(test.result)
  const story = $derived(result?.story)
  const failed = $derived(result?.failed ?? false)
  const counted = $derived(story?.counted ?? false)
  const alreadyCompleted = $derived(story?.alreadyCompleted ?? false)
  const notCounted = $derived(Boolean(story && !failed && !counted && !alreadyCompleted))
  const pbInfo = $derived(test.pbInfo)
  const best = $derived(!story && result ? pbs.get(result.mode, result.amount) : undefined)
  const modeLabel = $derived(
    result
      ? result.mode === 'time'
        ? `${result.amount} Sekunden`
        : result.mode === 'words'
          ? `${result.amount} Wörter`
          : 'Ein Vers'
      : '',
  )
  const title = $derived(
    failed
      ? 'Abgebrochen.'
      : story
        ? notCounted
          ? 'Noch nicht korrekt.'
          : alreadyCompleted
            ? 'Wiederholung.'
            : 'Vers geschafft.'
        : 'Geschafft.',
  )
  const bookPercent = $derived(
    story?.bookVerses
      ? Math.min(100, (story.bookCompleted / story.bookVerses) * 100)
      : 0,
  )
  const overallPercent = $derived(
    story?.overallVerses
      ? Math.min(100, (story.overallCompleted / story.overallVerses) * 100)
      : 0,
  )

  function next() {
    void test.restart()
  }

  function nextStory() {
    void test.nextStoryVerse()
  }

  function retry() {
    test.retrySame()
  }

  function freeplay() {
    settings.set({ playMode: 'freeplay' })
    void test.start(settings.value.mode, amountForSettings(settings.value), {
      filter: filterFromSettings(settings.value),
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
  }
</script>

{#if result}
  <div class="results">
    <header class="results-header">
      <div>
        <p class="results-eyebrow" class:failed-eyebrow={failed}>
          {failed
            ? 'Test abgebrochen'
            : story
              ? `Story · ${story.bookName}`
              : 'Ergebnis'}{!story && test.filterActive
            ? ` · ${test.filterDescription}`
            : ''}{!story ? ` · ${modeLabel}` : ''}
        </p>
        <h1 class="results-title">{title}</h1>
        <p class="results-reference">{result.reference}</p>
      </div>
      <div class="results-badges">
        {#if failed}
          <Badge class="fail-badge">Nicht gewertet</Badge>
        {:else if story}
          {#if story.counted}
            <Badge class="pb-badge">+1 Vers</Badge>
          {/if}
          {#if story.alreadyCompleted}
            <Badge variant="secondary">Bereits gezählt</Badge>
          {/if}
          {#if story.bibleFinished}
            <Badge class="pb-badge">Bibel vollendet</Badge>
          {/if}
          {#if notCounted}
            <Badge variant="secondary">Nicht gezählt</Badge>
          {/if}
        {:else if pbInfo?.isPb}
          <Badge class="pb-badge">Neue Bestleistung</Badge>
          {#if pbInfo.previous}
            <span class="pb-previous">vorher {nf.format(pbInfo.previous.wpm)} WPM</span>
          {/if}
        {:else if best}
          <Badge variant="secondary">Bestleistung {nf.format(best.wpm)} WPM</Badge>
        {/if}
      </div>
    </header>

    {#if failed}
      <div class="fail-banner">
        <TriangleAlert size={18} strokeWidth={1.9} />
        <div>
          <strong>{result.failureReason}</strong>
          <span>
            {story
              ? 'Der Vers wurde nicht gezählt. Versuche es erneut.'
              : 'Der Test wurde vorzeitig beendet und nicht als Bestleistung gespeichert.'}
          </span>
        </div>
      </div>
    {:else if notCounted}
      <div class="fail-banner story-not-counted">
        <TriangleAlert size={18} strokeWidth={1.9} />
        <div>
          <strong>Der Vers enthält noch Fehler.</strong>
          <span>
            Er zählt, sobald der Text vollständig korrekt ist. Korrigierte Tippfehler sind
            kein Problem.
          </span>
        </div>
      </div>
    {/if}

    {#if story}
      <div class="story-result-progress">
        <div class="story-result-row">
          <span class="story-result-label">Buch · {story.bookName}</span>
          <div
            class="story-meter"
            role="progressbar"
            aria-label={`${story.bookName}: ${story.bookCompleted} von ${story.bookVerses} Versen`}
            aria-valuemin="0"
            aria-valuemax={story.bookVerses}
            aria-valuenow={story.bookCompleted}
          >
            <span style:width={`${bookPercent}%`}></span>
          </div>
          <span class="story-count">
            {nf0.format(story.bookCompleted)} / {nf0.format(story.bookVerses)}
          </span>
        </div>
        <div class="story-result-row">
          <span class="story-result-label">Ganze Bibel</span>
          <div
            class="story-meter"
            role="progressbar"
            aria-label={`Ganze Bibel: ${story.overallCompleted} von ${story.overallVerses} Versen`}
            aria-valuemin="0"
            aria-valuemax={story.overallVerses}
            aria-valuenow={story.overallCompleted}
          >
            <span style:width={`${overallPercent}%`}></span>
          </div>
          <span class="story-result-value">
            <span class="story-count">
              {nf0.format(story.overallCompleted)} / {nf0.format(story.overallVerses)}
            </span>
            <span class="story-result-percent">{formatWholeBiblePercent(overallPercent)}</span>
          </span>
        </div>
        {#if story.bibleFinished}
          <p class="story-result-note">Die ganze Bibel ist geschafft.</p>
        {:else if story.bookFinished}
          <p class="story-result-note">
            Buch abgeschlossen{story.nextBookName ? ` – weiter mit ${story.nextBookName}` : ''}.
          </p>
        {/if}
      </div>
    {/if}

    <div class="results-hero">
      <div class="hero-stat">
        <span class="hero-label">WPM</span>
        <strong>{nf0.format(result.wpm)}</strong>
      </div>
      <div class="hero-stat">
        <span class="hero-label">Genauigkeit</span>
        <strong>{nf.format(result.accuracy)}<small>%</small></strong>
      </div>
      <div class="hero-stat small">
        <span class="hero-label">Roh-WPM</span>
        <strong>{nf0.format(result.raw)}</strong>
      </div>
      <div class="hero-stat small">
        <span class="hero-label">Konsistenz</span>
        <strong>{nf.format(result.consistency)}<small>%</small></strong>
      </div>
    </div>

    <div class="results-meta">
      <div class="meta-item">
        <span>Dauer</span>
        <strong>{formatDuration(result.durationMs)}</strong>
      </div>
      <div class="meta-item">
        <span>Korrekt</span>
        <strong>{nf0.format(result.counts.correct)}</strong>
      </div>
      <div class="meta-item">
        <span>Fehler</span>
        <strong>{nf0.format(result.counts.incorrect)}</strong>
      </div>
      <div class="meta-item">
        <span>Extra</span>
        <strong>{nf0.format(result.counts.extra)}</strong>
      </div>
      <div class="meta-item">
        <span>Verpasst</span>
        <strong>{nf0.format(result.counts.missed)}</strong>
      </div>
    </div>

    {#if !failed && !story}
      <ResultChart snapshots={result.snapshots} />
    {/if}

    <div class="results-actions">
      {#if story}
        {#if counted || alreadyCompleted}
          <Button variant="outline" onclick={retry}>
            <RotateCcw size={16} />
            Wiederholen
          </Button>
          {#if story.bibleFinished}
            <Button onclick={freeplay}>
              <Keyboard size={16} />
              Freies Tippen
            </Button>
          {:else}
            <Button onclick={nextStory}>
              {story.bookFinished && story.nextBookName
                ? `Weiter mit ${story.nextBookName}`
                : 'Nächster Vers'}
              <ArrowRight size={16} />
            </Button>
          {/if}
        {:else}
          <Button onclick={retry}>
            <RotateCcw size={16} />
            Erneut versuchen
          </Button>
        {/if}
      {:else}
        <Button variant="outline" onclick={retry}>
          <RotateCcw size={16} />
          Wiederholen
        </Button>
        <Button onclick={next}>
          Nächster Abschnitt
          <ArrowRight size={16} />
        </Button>
      {/if}
    </div>
    <div class="shortcut-hint results-hint">
      <kbd>Tab</kbd>
      <span>
        {#if story}
          {counted || alreadyCompleted ? 'nächster Vers' : 'erneut versuchen'}
        {:else}
          nächster Abschnitt
        {/if}
      </span>
      <span class="shortcut-sep">·</span>
      <kbd>Strg/⌘ + Enter</kbd>
      <span>wiederholen</span>
    </div>
  </div>
{/if}
