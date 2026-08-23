export function gini(wealths: number[]): number {
  const n = wealths.length
  const sorted = [...wealths].sort((a, b) => a - b)
  let cumulative = 0
  let numerator = 0
  const total = sorted.reduce((a, b) => a + b, 0)
  if (total <= 0) return 0
  for (let i = 0; i < n; i++) {
    cumulative += sorted[i]
    numerator += cumulative
  }
  // standard Gini from sorted cumulative sums
  return (n + 1 - (2 * numerator) / total) / n
}

export function topShare(wealths: number[], fraction: number): number {
  const n = wealths.length
  const k = Math.max(1, Math.round(n * fraction))
  const sorted = [...wealths].sort((a, b) => b - a)
  const top = sorted.slice(0, k).reduce((a, b) => a + b, 0)
  const total = sorted.reduce((a, b) => a + b, 0)
  return total > 0 ? top / total : 0
}

export function effectiveHolders(wealths: number[]): number {
  const total = wealths.reduce((a, b) => a + b, 0)
  if (total <= 0) return 0
  const hhi = wealths.reduce((acc, w) => acc + Math.pow(w / total, 2), 0)
  return hhi > 0 ? 1 / hhi : 0
}

export function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0
  const sorted = [...arr].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))))
  return sorted[idx]
}
