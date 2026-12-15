<script lang="ts">
  import type { StoryContext } from '$lib/engine/session.svelte'
  import { formatWholeBiblePercent } from '$lib/format'

  let { context }: { context: StoryContext } = $props()

  const nf = new Intl.NumberFormat('de-DE')
  const bookPercent = $derived(
    context.bookVerses
      ? Math.min(100, (context.bookCompleted / context.bookVerses) * 100)
      : 0,
  )
  const overallPercent = $derived(
    context.overallVerses
      ? Math.min(100, (context.overallCompleted / context.overallVerses) * 100)
      : 0,
  )
</script>

<div class="story-strip" aria-label="Story-Fortschritt">
  <div class="story-strip-item">
    <span class="story-strip-label">Buch · {context.bookName}</span>
    <div
      class="story-meter"
      role="progressbar"
      aria-label={`${context.bookName}: ${context.bookCompleted} von ${context.bookVerses} Versen`}
      aria-valuemin="0"
      aria-valuemax={context.bookVerses}
      aria-valuenow={context.bookCompleted}
    >
      <span style:width={`${bookPercent}%`}></span>
    </div>
    <span class="story-strip-count">
      {nf.format(context.bookCompleted)} / {nf.format(context.bookVerses)}
    </span>
  </div>
  <div class="story-strip-item">
    <span class="story-strip-label">Ganze Bibel</span>
    <div
      class="story-meter"
      role="progressbar"
      aria-label={`Ganze Bibel: ${context.overallCompleted} von ${context.overallVerses} Versen`}
      aria-valuemin="0"
      aria-valuemax={context.overallVerses}
      aria-valuenow={context.overallCompleted}
    >
      <span style:width={`${overallPercent}%`}></span>
    </div>
    <span class="story-strip-value">
      <span class="story-strip-count">
        {nf.format(context.overallCompleted)} / {nf.format(context.overallVerses)}
      </span>
      <span class="story-strip-percent">{formatWholeBiblePercent(overallPercent)}</span>
    </span>
  </div>
</div>
