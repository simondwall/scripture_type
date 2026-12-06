<script lang="ts">
  import type { Snapshot } from '$lib/engine/metrics'

  let { snapshots }: { snapshots: Snapshot[] } = $props()

  const W = 640
  const H = 190
  const padL = 38
  const padR = 14
  const padT = 14
  const padB = 28
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const baseY = padT + plotH

  const model = $derived.by(() => {
    let peak = 1
    for (const snapshot of snapshots) {
      peak = Math.max(peak, snapshot.wpm, snapshot.raw)
    }
    const maxY = Math.max(20, Math.ceil(peak / 20) * 20)
    const maxX = Math.max(1, snapshots.at(-1)?.second ?? 1)
    const x = (second: number) => padL + (second / maxX) * plotW
    const y = (value: number) => padT + plotH - (Math.min(value, maxY) / maxY) * plotH

    const wpmPoints = snapshots.map((point) => ({ x: x(point.second), y: y(point.wpm) }))
    const rawPoints = snapshots.map((point) => ({ x: x(point.second), y: y(point.raw) }))
    const wpmPolyline = wpmPoints.map((point) => `${point.x},${point.y}`).join(' ')
    const rawPolyline = rawPoints.map((point) => `${point.x},${point.y}`).join(' ')
    const areaPath = wpmPoints.length
      ? `M ${wpmPoints[0].x} ${baseY} L ${wpmPoints
          .map((point) => `${point.x} ${point.y}`)
          .join(' L ')} L ${wpmPoints[wpmPoints.length - 1].x} ${baseY} Z`
      : ''

    return {
      maxY,
      maxX,
      x,
      y,
      wpmPoints,
      rawPoints,
      wpmPolyline,
      rawPolyline,
      areaPath,
      grid: [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
        y: padT + plotH * fraction,
        value: Math.round(maxY * (1 - fraction)),
      })),
      xTicks: [0, 0.5, 1].map((fraction) => ({
        x: padL + plotW * fraction,
        value: maxX * fraction,
      })),
      errorBars: snapshots
        .filter((point) => point.errors > 0)
        .map((point) => ({
          x: x(point.second),
          height: Math.min(18, 3 + point.errors * 2.5),
        })),
      lastWpm: wpmPoints.at(-1),
    }
  })
</script>

<div class="result-chart">
  <div class="chart-legend">
    <span class="legend-item"><i class="legend-line main"></i>WPM</span>
    <span class="legend-item"><i class="legend-line raw"></i>Roh</span>
    <span class="legend-item"><i class="legend-dot"></i>Fehler</span>
  </div>

  <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Verlauf von WPM und Fehlern">
    <defs>
      <linearGradient id="wpm-area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--typing-main)" stop-opacity="0.22"></stop>
        <stop offset="100%" stop-color="var(--typing-main)" stop-opacity="0"></stop>
      </linearGradient>
    </defs>

    {#each model.grid as line}
      <line
        x1={padL}
        x2={W - padR}
        y1={line.y}
        y2={line.y}
        stroke="var(--typing-sub-alt)"
        stroke-width="1"
      ></line>
      <text
        x={padL - 8}
        y={line.y + 3.5}
        text-anchor="end"
        fill="var(--typing-sub)"
        font-size="10"
        font-family="Roboto Mono, monospace">{line.value}</text
      >
    {/each}

    {#if model.areaPath}
      <path d={model.areaPath} fill="url(#wpm-area)"></path>
    {/if}

    {#if snapshots.length > 1}
      <polyline
        points={model.rawPolyline}
        fill="none"
        stroke="var(--typing-sub)"
        stroke-width="1.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      ></polyline>
      <polyline
        points={model.wpmPolyline}
        fill="none"
        stroke="var(--typing-main)"
        stroke-width="2.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      ></polyline>
    {/if}

    {#each model.errorBars as bar}
      <rect
        x={bar.x - 1.5}
        y={baseY - bar.height}
        width="3"
        height={bar.height}
        rx="1.5"
        fill="var(--typing-error)"
        opacity="0.75"
      ></rect>
    {/each}

    {#if model.lastWpm}
      <circle
        cx={model.lastWpm.x}
        cy={model.lastWpm.y}
        r="3.2"
        fill="var(--typing-main)"
      ></circle>
    {/if}

    {#each model.xTicks as tick}
      <text
        x={tick.x}
        y={H - 8}
        text-anchor={tick.x === padL ? 'start' : tick.x === W - padR ? 'end' : 'middle'}
        fill="var(--typing-sub)"
        font-size="10"
        font-family="Roboto Mono, monospace">{Math.round(tick.value)}s</text
      >
    {/each}
  </svg>
</div>
