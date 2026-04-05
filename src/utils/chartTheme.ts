/** Reads dashboard CSS variables so Chart.js tracks light/dark toggles. */
export function readChartTheme() {
  const s = getComputedStyle(document.documentElement)
  const pick = (name: string, fallback: string) => {
    const v = s.getPropertyValue(name).trim()
    return v || fallback
  }
  return {
    line: pick('--chart-line', '#aa3bff'),
    lineFill: pick('--chart-line-fill', 'rgba(170, 59, 255, 0.14)'),
    pointBorder: pick('--chart-point-border', '#ffffff'),
    pieBorder: pick('--chart-pie-border', 'rgba(255,255,255,0.65)'),
    tick: pick('--chart-tick', '#6b6375'),
    grid: pick('--chart-grid', 'rgba(15, 23, 42, 0.08)'),
    text: pick('--text-h', '#08060d'),
  }
}
