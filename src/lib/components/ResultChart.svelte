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
      yLabels: [0, 0.5, 1].map((fraction) => ({
        y: padT + plotH * fraction,
        value: Math.round(maxY * (1 - fraction)),
      })),
      midY: padT + plotH / 2,
      xTicks: [0, 0.5, 1].map((fraction) => ({
        x: padL + plotW * fraction,
        value: maxX * fraction,
      })),
      errorDots: snapshots
        .filter((point) => point.errors > 0)
        .map((point) => ({
          x: x(point.second),
          y: baseY - 4,
          r: 1.6 + Math.min(2.2, point.errors * 0.35),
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

    <line
      x1={padL}
      x2={W - padR}
      y1={baseY}
      y2={baseY}
      stroke="var(--typing-sub-alt)"
      stroke-width="1"
      opacity="0.9"
    ></line>
    <line
      x1={padL}
      x2={W - padR}
      y1={model.midY}
      y2={model.midY}
      stroke="var(--typing-sub-alt)"
      stroke-width="1"
      opacity="0.55"
      stroke-dasharray="2 7"
    ></line>

    {#each model.yLabels as label}
      <text
        x={padL - 8}
        y={label.y + 3.5}
        text-anchor="end"
        fill="var(--typing-sub)"
        font-size="9.5"
        font-family="IBM Plex Mono, monospace">{label.value}</text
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

    {#each model.errorDots as dot}
      <circle
        cx={dot.x}
        cy={dot.y}
        r={dot.r}
        fill="var(--typing-error)"
        opacity="0.62"
      ></circle>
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
        font-family="IBM Plex Mono, monospace">{Math.round(tick.value)}s</text
      >
    {/each}
  </svg>
</div>
