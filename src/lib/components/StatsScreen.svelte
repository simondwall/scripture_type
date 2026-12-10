<script lang="ts">
  import { ArrowLeft, BarChart3, RotateCcw } from '@lucide/svelte'
  import { Button } from '$lib/components/ui/button'
  import { ToggleGroup, ToggleGroupItem } from '$lib/components/ui/toggle-group'
  import { formatDuration } from '$lib/engine/metrics'
  import { settings } from '$lib/stores/settings.svelte'
  import { stats } from '$lib/stores/stats.svelte'
  import {
    averageMs,
    errorRate,
    rankBuckets,
    rankConfusions,
    rankWords,
    type StatBucket,
    type StatsProfileId,
  } from '$lib/stats/aggregate'
  import StatList from './StatList.svelte'

  let { onBack }: { onBack: () => void } = $props()

  const KEYBOARD_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P', 'Ü', 'ß'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ö', 'Ä'],
    ['Y', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '-'],
  ]
  const LETTER_KEYS = new Set(KEYBOARD_ROWS.flat())
  const SPACE_KEY = 'Leertaste'

  const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
  const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

  let profile = $state<StatsProfileId>(
    settings.value.playMode === 'story' ? 'story' : 'freeplay',
  )
  let tab = $state<'keys' | 'combos' | 'words'>('keys')
  let heatMetric = $state<'error' | 'time'>('error')
  let confirmReset = $state(false)

  const data = $derived(stats.profile(profile))
  const hasData = $derived(data.tests > 0)
  const accuracy = $derived(
    data.keystrokes > 0 ? ((data.keystrokes - data.errors) / data.keystrokes) * 100 : 0,
  )
  const recentCount = $derived(data.recentWpm.length)
  const recentAverage = $derived(
    recentCount
      ? data.recentWpm.reduce((sum, value) => sum + value, 0) / recentCount
      : 0,
  )
  const recentLabel = $derived(
    recentCount ? `Ø WPM · letzte ${recentCount}` : 'Ø WPM',
  )
  const profileLabel = $derived(
    profile === 'freeplay' ? 'Freies Tippen' : 'Story',
  )

  const keyErrorEntries = $derived(
    rankBuckets(data.keys, 'errors', { limit: 8, minAttempts: 3 }),
  )
  const keyTimeEntries = $derived(
    rankBuckets(data.keys, 'time', { limit: 8, minTimeSamples: 3 }),
  )
  const otherKeyEntries = $derived(
    rankBuckets(data.keys, 'errors', {
      limit: 20,
      minAttempts: 1,
      includeZeroErrors: true,
      filter: (label) => !LETTER_KEYS.has(label),
    }),
  )
  const bigramErrorEntries = $derived(
    rankBuckets(data.bigrams, 'errors', { limit: 10, minAttempts: 1 }),
  )
  const bigramTimeEntries = $derived(
    rankBuckets(data.bigrams, 'time', { limit: 10, minTimeSamples: 2 }),
  )
  const shiftErrorEntries = $derived(
    rankBuckets(data.shifts, 'errors', { limit: 10, minAttempts: 1 }),
  )
  const shiftTimeEntries = $derived(
    rankBuckets(data.shifts, 'time', { limit: 10, minTimeSamples: 2 }),
  )
  const wordErrorEntries = $derived(
    rankWords(data.words, 'errors', { limit: 10, minAttempts: 1 }),
  )
  const wordTimeEntries = $derived(
    rankWords(data.words, 'time', { limit: 10, minTimeSamples: 1 }),
  )
  const confusionEntries = $derived(rankConfusions(data.confusions, 8))
  const spaceBucket = $derived(data.keys[SPACE_KEY])

  const heatMaxTime = $derived.by(() => {
    const averages = [...LETTER_KEYS, SPACE_KEY]
      .map((key) => data.keys[key])
      .filter((bucket): bucket is StatBucket => Boolean(bucket && bucket.timeSamples >= 3))
      .map((bucket) => averageMs(bucket))
      .filter((value): value is number => value !== null)
      .sort((a, b) => a - b)

    if (!averages.length) return 500
    const p90 = averages[Math.min(averages.length - 1, Math.floor(averages.length * 0.9))]
    return Math.max(300, p90)
  })

  function setProfile(value: string) {
    if (value === 'freeplay' || value === 'story') {
      profile = value
      confirmReset = false
    }
  }

  function setTab(value: string) {
    if (value === 'keys' || value === 'combos' || value === 'words') tab = value
  }

  function setHeat(value: string) {
    if (value === 'error' || value === 'time') heatMetric = value
  }

  function intensity(bucket: StatBucket | undefined): number {
    if (!bucket || bucket.attempts < 3) return 0
    if (heatMetric === 'error') return Math.min(1, errorRate(bucket) / 0.25)
    const average = averageMs(bucket)
    return average === null ? 0 : Math.min(1, average / heatMaxTime)
  }

  function heatValue(bucket: StatBucket): string {
    if (heatMetric === 'error') return `${nf.format(errorRate(bucket) * 100)} %`
    const average = averageMs(bucket)
    return average === null ? '–' : `${Math.round(average)} ms`
  }

  function hasHeatValue(bucket: StatBucket | undefined): bucket is StatBucket {
    if (!bucket || bucket.attempts < 3) return false
    return heatMetric === 'error' || bucket.timeSamples > 0
  }

  function keyTitle(label: string, bucket: StatBucket | undefined): string {
    if (!bucket || bucket.attempts === 0) return `${label}: noch keine Daten`
    const average = averageMs(bucket)
    return `${label}: ${nf0.format(bucket.attempts)} Anschläge · ${nf0.format(bucket.errors)} Fehler (${nf.format(errorRate(bucket) * 100)} %)${
      average !== null ? ` · Ø ${Math.round(average)} ms` : ''
    }`
  }

  function reset() {
    stats.resetProfile(profile)
    confirmReset = false
  }
</script>

<div class="stats-screen">
  <div class="stats-topbar">
    <Button variant="ghost" size="sm" onclick={onBack}>
      <ArrowLeft size={16} />
      Zurück zum Tippen
    </Button>
    <span class="stats-topbar-label">Tipp-Statistik</span>
  </div>

  <header class="stats-header">
    <div>
      <p class="results-eyebrow">Deine Tippgewohnheiten</p>
      <h1 class="stats-title">Statistik</h1>
      <p class="stats-lede">
        Tasten, Kombinationen und Wörter, bei denen du häufiger danebenliegst oder
        länger brauchst. Alles bleibt lokal in diesem Browser.
      </p>
    </div>
    <ToggleGroup
      type="single"
      value={profile}
      onValueChange={setProfile}
      size="sm"
      class="config-group stats-profile-switch"
      aria-label="Statistik-Profil"
    >
      <ToggleGroupItem value="freeplay">Freies Tippen</ToggleGroupItem>
      <ToggleGroupItem value="story">Story</ToggleGroupItem>
    </ToggleGroup>
  </header>

  <div class="stats-summary">
    <div class="stats-summary-item">
      <span>Zeichen</span>
      <strong>{nf0.format(data.keystrokes)}</strong>
    </div>
    <div class="stats-summary-item">
      <span>Genauigkeit</span>
      <strong>{nf.format(accuracy)}<small>%</small></strong>
    </div>
    <div
      class="stats-summary-item"
      title="Durchschnitt der letzten gewerteten Tests dieses Profils"
    >
      <span>{recentLabel}</span>
      <strong>{recentCount ? nf.format(recentAverage) : '–'}</strong>
    </div>
    <div class="stats-summary-item">
      <span>Einheiten</span>
      <strong>{nf0.format(data.tests)}</strong>
    </div>
    <div class="stats-summary-item">
      <span>Tippzeit</span>
      <strong>{formatDuration(data.typingTimeMs)}</strong>
    </div>
  </div>

  {#if !hasData}
    <div class="stats-empty-state">
      <div class="stats-empty-mark" aria-hidden="true">
        <BarChart3 size={28} strokeWidth={1.6} />
      </div>
      <h2>Noch keine Daten für {profileLabel}.</h2>
      <p>
        Tippe einen Test oder einen Story-Vers, dann erscheinen hier deine
        häufigsten Fehler und langsamsten Tasten.
      </p>
    </div>
  {:else}
    <div class="stats-tabs">
      <ToggleGroup
        type="single"
        value={tab}
        onValueChange={setTab}
        size="sm"
        class="config-group"
        aria-label="Statistik-Bereich"
      >
        <ToggleGroupItem value="keys">Tasten</ToggleGroupItem>
        <ToggleGroupItem value="combos">Kombinationen</ToggleGroupItem>
        <ToggleGroupItem value="words">Wörter</ToggleGroupItem>
      </ToggleGroup>
    </div>

    {#if tab === 'keys'}
      <section class="stats-panel">
        <div class="stats-panel-head">
          <div>
            <h2>Tasten</h2>
            <p class="stats-panel-note">QWERTZ-Layout. Farben zeigen Fehlerquote oder Zeit.</p>
          </div>
          <ToggleGroup
            type="single"
            value={heatMetric}
            onValueChange={setHeat}
            size="sm"
            class="config-group"
            aria-label="Heatmap-Metrik"
          >
            <ToggleGroupItem value="error">Fehlerquote</ToggleGroupItem>
            <ToggleGroupItem value="time">Ø Zeit</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div class="stats-heatmap-scroll">
          <div class="stats-heatmap">
            {#each KEYBOARD_ROWS as row, rowIndex}
              <div class="heatmap-row" class:offset-one={rowIndex === 1} class:offset-two={rowIndex === 2}>
                {#each row as key (key)}
                  {@const bucket = data.keys[key]}
                  <div
                    class="heatmap-key"
                    class:no-data={!bucket || bucket.attempts < 3}
                    class:error={heatMetric === 'error'}
                    class:time={heatMetric === 'time'}
                    title={keyTitle(key, bucket)}
                    style={`--heat: ${intensity(bucket)}`}
                  >
                    <span class="heatmap-key-label">{key}</span>
                    {#if hasHeatValue(bucket)}
                      <span class="heatmap-key-value">{heatValue(bucket)}</span>
                    {/if}
                  </div>
                {/each}
              </div>
            {/each}
            <div class="heatmap-row heatmap-space-row">
              <div
                class="heatmap-key heatmap-space"
                class:no-data={!spaceBucket || spaceBucket.attempts < 3}
                class:error={heatMetric === 'error'}
                class:time={heatMetric === 'time'}
                title={keyTitle(SPACE_KEY, spaceBucket)}
                style={`--heat: ${intensity(spaceBucket)}`}
              >
                <span class="heatmap-key-label">Leertaste</span>
                {#if hasHeatValue(spaceBucket)}
                  <span class="heatmap-key-value">{heatValue(spaceBucket)}</span>
                {/if}
              </div>
            </div>
          </div>
        </div>

        <div class="stats-legend">
          <span>{heatMetric === 'error' ? '0 %' : 'schnell'}</span>
          <span class="stats-legend-bar"></span>
          <span>{heatMetric === 'error' ? '25 %+' : 'langsam'}</span>
        </div>

        <div class="stats-grid">
          <StatList
            title="Häufigste Fehler"
            entries={keyErrorEntries}
            empty="Noch keine Fehler."
          />
          <StatList
            title="Langsamste Tasten"
            entries={keyTimeEntries}
            empty="Noch keine Zeitdaten."
          />
        </div>

        <div class="stats-grid">
          <StatList
            title="Weitere Tasten"
            entries={otherKeyEntries}
            empty="Noch keine Satzzeichen oder Leertaste getippt."
          />
          <section class="stat-list">
            <h3>Häufige Verwechslungen</h3>
            {#if confusionEntries.length}
              {#each confusionEntries as entry (entry.pair)}
                <div class="stat-row stat-row-confusion">
                  <span class="stat-name">
                    <span class="stat-label">{entry.pair.replace('→', ' → ')}</span>
                  </span>
                  <span class="stat-confusion-count">{entry.count}×</span>
                </div>
              {/each}
            {:else}
              <p class="stat-empty">Noch keine Verwechslungen.</p>
            {/if}
          </section>
        </div>
      </section>
    {:else if tab === 'combos'}
      <section class="stats-panel">
        <h2>Kombinationen</h2>
        <p class="stats-panel-note">
          Buchstabenpaare innerhalb eines Wortes und Umschalt-Kombinationen für
          Großbuchstaben.
        </p>

        <div class="stats-grid">
          <StatList
            title="Fehleranfällige Paare"
            entries={bigramErrorEntries}
            metaLabel="Vorkommen"
            empty="Noch keine Paarfehler."
          />
          <StatList
            title="Langsamste Paare"
            entries={bigramTimeEntries}
            metaLabel="Vorkommen"
            empty="Noch keine Zeitdaten."
          />
        </div>

        <h3 class="stats-subhead">Umschalt-Kombinationen</h3>
        <div class="stats-grid">
          <StatList
            title="Häufigste Fehler"
            entries={shiftErrorEntries}
            empty="Noch keine Fehler."
          />
          <StatList
            title="Langsamste Kombinationen"
            entries={shiftTimeEntries}
            empty="Noch keine Zeitdaten."
          />
        </div>
      </section>
    {:else}
      <section class="stats-panel">
        <h2>Wörter</h2>
        <p class="stats-panel-note">
          Nur vollständig getippte Wörter. Die Fehlerquote bezieht sich auf die
          Zeichen des Wortes.
        </p>

        <div class="stats-grid">
          <StatList
            title="Fehleranfällige Wörter"
            entries={wordErrorEntries}
            metaLabel="Vorkommen"
            empty="Noch keine Wortfehler."
          />
          <StatList
            title="Langsamste Wörter"
            entries={wordTimeEntries}
            metaLabel="Vorkommen"
            empty="Noch keine Zeitdaten."
          />
        </div>
      </section>
    {/if}

    <footer class="stats-footer">
      {#if confirmReset}
        <span class="stats-reset-question">
          Statistik für {profileLabel} wirklich zurücksetzen?
        </span>
        <Button variant="outline" onclick={() => (confirmReset = false)}>Abbrechen</Button>
        <Button variant="destructive" onclick={reset}>Zurücksetzen</Button>
      {:else}
        <Button variant="outline" onclick={() => (confirmReset = true)}>
          <RotateCcw size={16} />
          Profil zurücksetzen
        </Button>
      {/if}
    </footer>
  {/if}
</div>
