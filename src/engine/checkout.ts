import type { Dart, X01Out } from './types'

const DOUBLE_PREF = [20, 16, 18, 12, 10, 8, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1, 25]

const allDarts = (): Dart[] => {
  const out: Dart[] = []
  for (let s = 20; s >= 1; s--) out.push({ s, m: 3 })
  out.push({ s: 25, m: 1 }, { s: 25, m: 2 })
  for (let s = 20; s >= 1; s--) out.push({ s, m: 1 })
  for (let s = 20; s >= 1; s--) out.push({ s, m: 2 })
  return out
}
const ALL = allDarts()
const val = (d: Dart) => d.s * d.m

/** preferred single dart scoring exactly v (setup darts) */
function single(v: number): Dart | null {
  // guard first: in JS, -39 % 3 === 0, so negatives would slip into the T/D branches
  if (v <= 0) return null
  if (v <= 20) return { s: v, m: 1 }
  if (v === 25) return { s: 25, m: 1 }
  if (v === 50) return { s: 25, m: 2 }
  if (v % 3 === 0 && v <= 60) return { s: v / 3, m: 3 }
  if (v % 2 === 0 && v <= 40) return { s: v / 2, m: 2 }
  return null
}

function finishers(out: 'double' | 'master'): Dart[] {
  const doubles = DOUBLE_PREF.map((s) => ({ s, m: 2 as const }))
  if (out === 'double') return doubles
  const triples: Dart[] = []
  for (let s = 20; s >= 1; s--) triples.push({ s, m: 3 })
  return [...doubles, ...triples]
}

// ---------- straight out ----------
// Any dart may finish, so pick the easiest route: fewest darts, then fewest
// narrow targets (trebles, doubles, bull, 25). Ties go to the first match in
// STRAIGHT_PREF order (big singles first).
const STRAIGHT_PREF: Dart[] = [
  ...Array.from({ length: 20 }, (_, i) => ({ s: 20 - i, m: 1 as const })),
  ...Array.from({ length: 20 }, (_, i) => ({ s: 20 - i, m: 3 as const })),
  ...Array.from({ length: 20 }, (_, i) => ({ s: 20 - i, m: 2 as const })),
  { s: 25, m: 1 },
  { s: 25, m: 2 },
]
const cost = (d: Dart) => (d.m === 1 && d.s <= 20 ? 0 : 1)
/** easiest single dart for each value 1–60 */
const EASIEST = new Map<number, Dart>()
for (const d of STRAIGHT_PREF) if (!EASIEST.has(val(d))) EASIEST.set(val(d), d)

function straightCheckout(rem: number, darts: number): Dart[] | null {
  for (let k = 1; k <= Math.min(darts, 3); k++) {
    let best: Dart[] | null = null
    let bestCost = Infinity
    const consider = (route: Dart[]) => {
      const c = route.reduce((a, d) => a + cost(d), 0)
      if (c < bestCost) [best, bestCost] = [route, c]
    }
    if (k === 1) {
      const d = EASIEST.get(rem)
      if (d) consider([d])
    } else {
      for (const a of STRAIGHT_PREF) {
        if (k === 2) {
          const b = EASIEST.get(rem - val(a))
          if (b) consider([a, b])
        } else {
          for (const b of STRAIGHT_PREF) {
            const c = EASIEST.get(rem - val(a) - val(b))
            if (c) consider([a, b, c])
          }
        }
        if (bestCost === 0) break
      }
    }
    if (best) return (best as Dart[]).sort((x, y) => val(y) - val(x))
  }
  return null
}

/** Suggest a checkout for `rem` with at most `darts` darts, or null */
export function suggestCheckout(rem: number, darts: number, out: X01Out): Dart[] | null {
  if (rem <= 0 || darts <= 0 || rem > 180) return null
  if (out === 'straight') return straightCheckout(rem, darts)
  const fin = finishers(out)
  for (const f of fin) if (val(f) === rem) return [f]
  if (darts >= 2) {
    for (const f of fin) {
      const a = single(rem - val(f))
      if (a) return [a, f]
    }
  }
  if (darts >= 3) {
    for (const f of fin) {
      for (const a of ALL) {
        const b = single(rem - val(f) - val(a))
        if (b) return [a, b, f]
      }
    }
  }
  return null
}
