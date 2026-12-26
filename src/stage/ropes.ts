/** Silk strings as chains of points. Verlet physics: each point keeps its speed by remembering where it just was. */
export const NODES = 44
export interface Rope { p: Float32Array; q: Float32Array; length: number; held: boolean; tied: boolean }

export function rope(top: [number, number, number], bottom: [number, number, number], length: number): Rope {
  const p = new Float32Array(NODES * 3)
  for (let i = 0; i < NODES; i++) for (let a = 0; a < 3; a++) p[i * 3 + a] = top[a]! + ((bottom[a]! - top[a]!) * i) / (NODES - 1)
  return { p, q: p.slice(), length, held: true, tied: true }
}

export function stepRope(r: Rope, top: ArrayLike<number>, bottom: ArrayLike<number>, dt: number, push: (i: number) => number, floor: number) {
  const { p, q } = r, last = NODES - 1, seg = r.length / last, g = -9 * dt * dt
  for (let i = 0; i < NODES; i++) {
    for (let a = 0; a < 3; a++) {
      const k = i * 3 + a, v = (p[k]! - q[k]!) * 0.985
      q[k] = p[k]!
      p[k] = p[k]! + v + (a === 1 ? g : 0)
    }
    p[i * 3] = p[i * 3]! + push(i) * dt * dt
    if (p[i * 3 + 1]! < floor) { p[i * 3 + 1] = floor; q[i * 3] = p[i * 3]!; q[i * 3 + 2] = p[i * 3 + 2]! }
  }
  for (let n = 0; n < 22; n++) {
    if (r.held) for (let a = 0; a < 3; a++) p[a] = top[a]!
    if (r.tied) for (let a = 0; a < 3; a++) p[last * 3 + a] = bottom[a]!
    for (let i = 0; i < last; i++) {
      const a = i * 3, b = a + 3
      const dx = p[b]! - p[a]!, dy = p[b + 1]! - p[a + 1]!, dz = p[b + 2]! - p[a + 2]!
      const d = Math.hypot(dx, dy, dz) || 1e-6, f = ((d - seg) / d) * 0.5
      p[a] = p[a]! + dx * f; p[a + 1] = p[a + 1]! + dy * f; p[a + 2] = p[a + 2]! + dz * f
      p[b] = p[b]! - dx * f; p[b + 1] = p[b + 1]! - dy * f; p[b + 2] = p[b + 2]! - dz * f
    }
  }
}
