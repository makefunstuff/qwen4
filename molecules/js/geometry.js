// geometry.js — deterministic pure-math helpers shared by the model builders.
// No three.js import here, so the construction rules can be tested straight in Node.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n evenly spread directions on the unit sphere (Fibonacci lattice), rotated by seedShift. */
export function fibonacciDirections(n, seedShift = 0) {
  const dirs = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  const phase = seedShift * ga;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * ga + phase;
    dirs.push([r * Math.cos(th), y, r * Math.sin(th)]);
  }
  return dirs;
}

export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * The regular k-gon that owns the edge a→b, with its interior on the far side
 * of `outward` (a unit vector in the polygon plane, perpendicular to a→b).
 * Returns k points starting at a, then b, then around.
 */
export function regularPolygonFromEdge(a, b, normal, outward, k) {
  const n = norm3(normal);
  const d = norm3(sub3(b, a));
  const m = cross3(n, d); // unit, in-plane, perpendicular to d
  const side = dist3(a, b);
  const ext = (2 * Math.PI) / k;
  // turn toward the interior: rotating d around n must move away from `outward`
  const turn = dot3(m, outward) > 0 ? -1 : 1;
  const pts = [a, b];
  for (let i = 2; i < k; i++) {
    const ang = ext * (i - 1);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang) * turn;
    const dir = [d[0] * ca + m[0] * sa, d[1] * ca + m[1] * sa, d[2] * ca + m[2] * sa];
    pts.push(add3(pts[i - 1], scale3(dir, side)));
  }
  return pts;
}

/** The 60 vertices of a truncated icosahedron (C60 cage), built by truncating an icosahedron at 1/3 of every edge. */
export function truncatedIcosahedron() {
  const t = (1 + Math.sqrt(5)) / 2;
  const verts = [];
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      verts.push([0, a, b * t]);
      verts.push([a, b * t, 0]);
      verts.push([b * t, 0, a]);
    }
  }
  const pts = [];
  for (const v of verts) {
    for (const u of verts) {
      if (u === v) continue;
      if (Math.abs(dist3(u, v) - 2) < 1e-6) {
        // one third of the way from v towards its neighbour u
        pts.push([v[0] + (u[0] - v[0]) / 3, v[1] + (u[1] - v[1]) / 3, v[2] + (u[2] - v[2]) / 3]);
      }
    }
  }
  return pts;
}

/** All pairs of points closer than maxDist — the cage bonds. */
export function bondPairs(points, maxDist) {
  const pairs = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (dist3(points[i], points[j]) < maxDist) pairs.push([i, j]);
    }
  }
  return pairs;
}