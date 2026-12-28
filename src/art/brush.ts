/**
 * The paintbox. Small pure helpers that return SVG path strings, so the whole
 * book is painted with the same few brushes: a dry dab, a wobbly edge, a leaf,
 * a palm frond. Everything is seeded, so the picture is the same every time.
 *
 * No filters, no blur, no masks. Depth comes from flat painted layers. The sun
 * is always top left, so light falls top left and shade bottom right.
 */
export type Pt = readonly [number, number];

const n = (v: number) => String(Math.round(v * 10) / 10);

export function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A closed shape, or an open line, through the points with soft corners. */
export function smooth(pts: readonly Pt[], closed = false): string {
  const at = (i: number) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]) as Pt;
  let d = `M${n(at(0)[0])} ${n(at(0)[1])}`;
  const last = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < last; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(a[0] + (b[0] - p[0]) / 6)} ${n(a[1] + (b[1] - p[1]) / 6)} ${n(b[0] - (q[0] - a[0]) / 6)} ${n(b[1] - (q[1] - a[1]) / 6)} ${n(b[0])} ${n(b[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** One dab of a dry brush: fat in the middle, thin at both ends, slightly bowed. */
export function dab(x: number, y: number, len: number, thick: number, angle = 0, bow = 0): string {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const p = (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
  const h = len / 2;
  return `M${p(-h, 0)}Q${p(-h * 0.1, bow - thick)} ${p(h, 0)}Q${p(h * 0.1, bow + thick)} ${p(-h, 0)}Z`;
}

/** Speckles: tiny ovals as one path. */
export function speckle(seed: number, count: number, spot: (r: () => number) => Pt, size = 1.6): string {
  const r = rng(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const [x, y] = spot(r);
    const w = size * (0.6 + r() * 0.9);
    d += `M${n(x - w)} ${n(y)}a${n(w)} ${n(w * 0.6)} 0 1 0 ${n(w * 2)} 0a${n(w)} ${n(w * 0.6)} 0 1 0 ${n(-w * 2)} 0Z`;
  }
  return d;
}

/** Points along a soft curve through the given ones, about `step` apart. */
export function trace(pts: readonly Pt[], step = 9): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[Math.max(0, i - 1)] as Pt;
    const a = pts[i] as Pt;
    const b = pts[i + 1] as Pt;
    const q = pts[Math.min(pts.length - 1, i + 2)] as Pt;
    const count = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < count; k++) {
      const t = k / count;
      const f = (j: 0 | 1) => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1] as Pt);
  return out;
}

/**
 * The same line moved sideways by `by`, with a hand's wobble. Positive moves to
 * the right of the direction of travel: for a shore drawn left to right, inland.
 */
export function beside(line: readonly Pt[], by: number, wobble = 0, seed = 7): Pt[] {
  const r = rng(seed);
  const ph = [r() * 6, r() * 6];
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)] as Pt;
    const b = line[Math.min(line.length - 1, i + 1)] as Pt;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = by + wobble * (0.6 * Math.sin(i * 0.37 + (ph[0] as number)) + 0.4 * Math.sin(i * 0.83 + (ph[1] as number)));
    return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w];
  });
}

export const line = (pts: readonly Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${n(p[0])} ${n(p[1])}`).join("");

/** Everything below a line, down to the bottom corners of the page. */
export const below = (pts: readonly Pt[], w: number, h: number) => `${line(pts)}L${w + 10} ${h + 10}L-10 ${h + 10}Z`;

/** A leaf from its stem to its tip. */
export function leaf(x: number, y: number, angle: number, len: number, wide: number, bend = 0): string {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const p = (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
  return `M${p(0, 0)}Q${p(len * 0.35, bend - wide)} ${p(len, bend)}Q${p(len * 0.45, bend + wide)} ${p(0, 0)}Z`;
}

/** A palm frond: a drooping rib with leaflets hanging off both sides. */
export function frond(x: number, y: number, angle: number, len: number, droop: number, side: -1 | 0 | 1 = 0, leaflets = 9): string {
  const tip: Pt = [x + Math.cos(angle) * len, y + Math.sin(angle) * len + droop];
  const mid: Pt = [x + Math.cos(angle) * len * 0.55, y + Math.sin(angle) * len * 0.62 - droop * 0.12];
  const on = (t: number): Pt => [(1 - t) ** 2 * x + 2 * t * (1 - t) * mid[0] + t * t * tip[0], (1 - t) ** 2 * y + 2 * t * (1 - t) * mid[1] + t * t * tip[1]];
  let d = "";
  for (let i = 1; i <= leaflets; i++) {
    const t = i / (leaflets + 0.4);
    const p = on(t);
    const q = on(Math.min(1, t + 0.06));
    const along = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const l = len * 0.42 * Math.sin(Math.PI * (0.2 + t * 0.72));
    if (side <= 0) d += leaf(p[0], p[1], along - 0.62, l, l * 0.17, l * 0.1);
    if (side >= 0) d += leaf(p[0], p[1], along + 0.72, l, l * 0.17, l * 0.1);
  }
  const back = Math.atan2(tip[1] - y, tip[0] - x);
  return `${d}M${n(x)} ${n(y)}Q${n(mid[0])} ${n(mid[1] - len * 0.03)} ${n(tip[0])} ${n(tip[1])}Q${n(mid[0])} ${n(mid[1] + len * 0.03)} ${n(x)} ${n(y)}Z${leaf(tip[0] - Math.cos(back) * 2, tip[1] - Math.sin(back) * 2, back + 0.2, len * 0.16, len * 0.03)}`;
}

/** A polygon with rounded corners. */
export function rounded(pts: readonly Pt[], radius: number): string {
  let d = "";
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length] as Pt;
    const b = pts[(i + 1) % pts.length] as Pt;
    const toward = (q: Pt): Pt => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k = Math.min(radius, l / 2) / l;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    const s = toward(a);
    const e = toward(b);
    d += `${i ? "L" : "M"}${n(s[0])} ${n(s[1])}Q${n(p[0])} ${n(p[1])} ${n(e[0])} ${n(e[1])}`;
  });
  return `${d}Z`;
}

/** Scallop shell: a fan of lobes round a hinge. Returns the outline and the grooves between lobes. */
export function scallop(x: number, y: number, r: number, lobes: number, spread: number): { outline: string; grooves: string; ridges: string } {
  const at = (i: number, k: number): Pt => {
    const t = i / lobes;
    const a = -Math.PI / 2 + (t - 0.5) * spread;
    const reach = r * k * (0.86 + 0.14 * Math.sin(Math.PI * t));
    return [x + Math.cos(a) * reach, y + Math.sin(a) * reach];
  };
  let outline = `M${n(x - r * 0.16)} ${n(y)}`;
  let grooves = "";
  let ridges = "";
  const first = at(0, 1);
  outline += `Q${n(x - r * 0.3)} ${n(y - r * 0.1)} ${n(first[0])} ${n(first[1])}`;
  for (let i = 0; i < lobes; i++) {
    const c = at(i + 0.5, 1.16);
    const e = at(i + 1, 1);
    outline += `Q${n(c[0])} ${n(c[1])} ${n(e[0])} ${n(e[1])}`;
    if (i < lobes - 1) {
      const g = at(i + 1, 0.99);
      const a = Math.atan2(g[1] - y, g[0] - x);
      grooves += leaf(g[0], g[1], a + Math.PI, r * 0.76, r * 0.035);
    }
    const s = at(i + 0.42, 0.94);
    ridges += leaf(s[0], s[1], Math.atan2(y - s[1], x - s[0]), r * 0.42, r * 0.045);
  }
  outline += `Q${n(x + r * 0.3)} ${n(y - r * 0.1)} ${n(x + r * 0.16)} ${n(y)}Q${n(x)} ${n(y + r * 0.1)} ${n(x - r * 0.16)} ${n(y)}Z`;
  return { outline, grooves, ridges };
}
