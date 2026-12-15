const wholeBiblePercent = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 7,
})

/** Whole-Bible completion percentage, rounded to at most seven decimals. */
export function formatWholeBiblePercent(percent: number): string {
  const value = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0
  return `${wholeBiblePercent.format(value)} %`
}
