<script lang="ts">
  import { test } from '$lib/engine/session.svelte'
  import { formatDuration } from '$lib/engine/metrics'
  import { pbs } from '$lib/stores/pbs.svelte'
  import { Badge } from '$lib/components/ui/badge'
  import { Button } from '$lib/components/ui/button'
  import { ArrowRight, RotateCcw, TriangleAlert } from '@lucide/svelte'
  import ResultChart from './ResultChart.svelte'

  const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

  const result = $derived(test.result)
  const failed = $derived(result?.failed ?? false)
  const pbInfo = $derived(test.pbInfo)
  const best = $derived(result ? pbs.get(result.mode, result.amount) : undefined)
  const modeLabel = $derived(
    result
      ? result.mode === 'time'
        ? `${result.amount} Sekunden`
        : result.mode === 'words'
          ? `${result.amount} Wörter`
          : 'Ein Vers'
      : '',
  )

  function next() {
    void test.restart()
  }
</script>

{#if result}
  <div class="results">
    <header class="results-header">
      <div>
        <p class="results-eyebrow" class:failed-eyebrow={failed}>
          {failed ? 'Test abgebrochen' : 'Ergebnis'} · {modeLabel}{test.filterActive
            ? ` · ${test.filterDescription}`
            : ''}
        </p>
        <h1 class="results-title">{failed ? 'Abgebrochen.' : 'Geschafft.'}</h1>
        <p class="results-reference">{result.reference}</p>
      </div>
      <div class="results-badges">
        {#if failed}
          <Badge class="fail-badge">Nicht gewertet</Badge>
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
            Der Test wurde vorzeitig beendet und nicht als Bestleistung gespeichert.
          </span>
        </div>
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

    {#if !failed}
      <ResultChart snapshots={result.snapshots} />
    {/if}

    <div class="results-actions">
      <Button variant="outline" onclick={() => test.retrySame()}>
        <RotateCcw size={16} />
        Wiederholen
      </Button>
      <Button onclick={next}>
        Nächster Abschnitt
        <ArrowRight size={16} />
      </Button>
    </div>
    <div class="shortcut-hint results-hint">
      <kbd>Tab</kbd>
      <span>nächster Abschnitt</span>
    </div>
  </div>
{/if}
