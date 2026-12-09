<script lang="ts">
  import type { RankedStat } from '$lib/stats/aggregate'

  let {
    title,
    entries,
    empty = 'Noch keine Daten.',
    metaLabel = 'Anschläge',
  }: {
    title: string
    entries: RankedStat[]
    empty?: string
    metaLabel?: string
  } = $props()

  const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })

  function time(entry: RankedStat): string {
    return entry.averageMs === null ? '–' : `${Math.round(entry.averageMs)} ms`
  }
</script>

<section class="stat-list">
  <h3>{title}</h3>
  {#if entries.length}
    <div class="stat-list-head">
      <span>Eintrag</span>
      <span>Fehler</span>
      <span>Quote</span>
      <span>Ø Zeit</span>
    </div>
    {#each entries as entry (entry.label)}
      <div class="stat-row">
        <span class="stat-name">
          <span class="stat-label">{entry.label}</span>
          <span class="stat-meta">{nf.format(entry.attempts)} {metaLabel}</span>
        </span>
        <span class="stat-count">{nf.format(entry.errors)}</span>
        <span class="stat-rate">{nf.format(entry.errorRate * 100)} %</span>
        <span class="stat-time">{time(entry)}</span>
      </div>
    {/each}
  {:else}
    <p class="stat-empty">{empty}</p>
  {/if}
</section>
