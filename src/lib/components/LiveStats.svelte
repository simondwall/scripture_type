<script lang="ts">
  import { test } from '$lib/engine/session.svelte'
  import { formatTimer, round } from '$lib/engine/metrics'
</script>

<div class="live-stats" aria-live="off">
  <div class="live-stat">
    <span>WPM</span>
    <strong>{round(test.live.wpm)}</strong>
  </div>
  <div class="live-timer">{formatTimer(test.remainingMs)}</div>
  <div class="live-stat">
    <span>Genauigkeit</span>
    <strong>{round(test.live.accuracy)}%</strong>
  </div>
</div>
