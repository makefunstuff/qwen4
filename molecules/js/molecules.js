// molecules.js — ball-and-stick models, built from real bond lengths and
// angles wherever the geometry is known exactly, and from ring constructions
// where it isn't. Coordinates are in ångström-ish units; the stage's camera
// fit makes absolute scale irrelevant.

import * as THREE from 'three';
import {
  truncatedIcosahedron,
  bondPairs,
  regularPolygonFromEdge,
  norm3,
  add3,
  scale3,
  sub3,
  cross3,
} from './geometry.js';

const ELEMENTS = {
  H: { color: 0xf1e8d2, r: 0.24 }, // hydrogen — bone white
  C: { color: 0x35302a, r: 0.42 }, // carbon — ink
  N: { color: 0x2f4a3a, r: 0.4 }, // nitrogen — bottle green
  O: { color: 0x8a332c, r: 0.38 }, // oxygen — oxblood
};

/* ---------------- individual structures ---------------- */

function waterSpec() {
  const d = 0.9572; // O–H bond, Å
  const half = (104.5 / 2) * (Math.PI / 180); // the famous angle
  return {
    atoms: [
      ['O', 0, 0, 0],
      ['H', d * Math.sin(half), d * Math.cos(half), 0],
      ['H', -d * Math.sin(half), d * Math.cos(half), 0],
    ],
    bonds: [
      [0, 1, 1],
      [0, 2, 1],
    ],
  };
}

function methaneSpec() {
  const s = 1.09 / Math.sqrt(3); // C–H bond, Å; tetrahedral directions
  const atoms = [['C', 0, 0, 0]];
  for (const [x, y, z] of [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ]) {
    atoms.push(['H', x * s, y * s, z * s]);
  }
  return {
    atoms,
    bonds: [
      [0, 1, 1],
      [0, 2, 1],
      [0, 3, 1],
      [0, 4, 1],
    ],
  };
}

function benzeneSpec() {
  const atoms = [];
  const bonds = [];
  const rc = 1.397; // aromatic C–C, Å
  const rh = 2.481; // C–H, Å
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    atoms.push(['C', rc * Math.cos(a), rc * Math.sin(a), 0]);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    atoms.push(['H', rh * Math.cos(a), rh * Math.sin(a), 0]);
  }
  for (let k = 0; k < 6; k++) {
    bonds.push([k, (k + 1) % 6, 1]);
    bonds.push([k, k + 6, 1]);
  }
  return { atoms, bonds };
}

function c60Spec() {
  // The cage is constructed, not downloaded: truncate an icosahedron at a
  // third of every edge and you get exactly Buckminsterfullerene.
  const pts = truncatedIcosahedron();
  const s = 0.62;
  const atoms = pts.map((p) => ['C', p[0] * s, p[1] * s, p[2] * s]);
  const bonds = bondPairs(pts, 0.75).map(([i, j]) => [i, j, 1]);
  // slim atoms so the geodesic cage reads as a cage, not a cluster
  return { atoms, bonds, atomScale: 0.42 };
}

function caffeineSpec() {
  // 1,3,7-trimethylxanthine. The purine skeleton is a hexagon fused to a
  // pentagon along one edge; everything else hangs off that frame.
  const Z = [0, 0, 1];
  const R6 = 1.39;
  const hex = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 - (k * Math.PI) / 3;
    hex.push([R6 * Math.cos(a), R6 * Math.sin(a), 0]);
  }
  // hex[0]=C4 … hex[5]=C5, clockwise from the top; the pentagon fuses on C4–C5
  const C4 = hex[0];
  const C5 = hex[5];
  const mid = scale3(add3(C4, C5), 0.5);
  const inward = norm3(scale3(mid, -1)); // toward the hexagon centre
  const pent = regularPolygonFromEdge(C4, C5, Z, inward, 5); // [C4, C5, N7, C8, N9]
  const N7 = pent[2];
  const C8 = pent[3];
  const N9 = pent[4];
  const N3 = hex[1];
  const C2 = hex[2];
  const N1 = hex[3];
  const C6 = hex[4];

  const atoms = [];
  const at = {};
  const add = (name, el, p) => {
    at[name] = atoms.length;
    atoms.push([el, p[0], p[1], p[2]]);
  };
  add('C4', 'C', C4);
  add('N3', 'N', N3);
  add('C2', 'C', C2);
  add('N1', 'N', N1);
  add('C6', 'C', C6);
  add('C5', 'C', C5);
  add('N7', 'N', N7);
  add('C8', 'C', C8);
  add('N9', 'N', N9);

  const hexC = [0, 0, 0];
  const outFrom = (p, center, len) => add3(p, scale3(norm3(sub3(p, center)), len));

  // Carbonyls on C2 and C6
  add('O2', 'O', outFrom(C2, hexC, 1.23));
  add('O6', 'O', outFrom(C6, hexC, 1.22));

  // The single ring hydrogen, on C8, pointing away from the five-ring
  const pentC = [0, 0, 0];
  for (const p of [N7, C8, N9]) {
    pentC[0] += p[0] / 3;
    pentC[1] += p[1] / 3;
    pentC[2] += p[2] / 3;
  }
  add('H8', 'H', outFrom(C8, pentC, 1.08));

  const bonds = [];
  const b = (i, j, order = 1) => bonds.push([i, j, order]);
  // six-ring
  b(at.C4, at.N3);
  b(at.N3, at.C2);
  b(at.C2, at.N1);
  b(at.N1, at.C6);
  b(at.C6, at.C5);
  b(at.C5, at.C4, 2);
  // five-ring
  b(at.C4, at.N9);
  b(at.N9, at.C8, 2);
  b(at.C8, at.N7);
  b(at.N7, at.C5);
  // carbonyls
  b(at.C2, at.O2, 2);
  b(at.C6, at.O6, 2);
  // the ring hydrogen's own bond
  b(at.C8, at.H8);

  // N-methyl groups: three hydrogens about the N–C axis, tetrahedral
  const methyl = (nName, ringCenter) => {
    const Np = atoms[at[nName]];
    const np = [Np[1], Np[2], Np[3]];
    const u = norm3(sub3(outFrom(np, ringCenter, 1), np)); // N → CH₃ direction
    const Cm = add3(np, scale3(u, 1.47));
    add(nName + 'M', 'C', Cm);
    b(at[nName], at[nName + 'M']);
    let ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const p1 = norm3(cross3(u, ref));
    const p2 = cross3(u, p1);
    for (let k = 0; k < 3; k++) {
      const phi = (k * 2 * Math.PI) / 3;
      // C–H makes 109.5° with C–N: the axial component is cos(109.5°) ≈ −0.334
      const hdir = norm3(
        add3(
          scale3(u, 0.334),
          scale3(
            add3(scale3(p1, Math.cos(phi)), scale3(p2, Math.sin(phi))),
            0.943,
          ),
        ),
      );
      const H = add3(Cm, scale3(hdir, 1.09));
      add(nName + 'M' + k, 'H', H);
      b(at[nName + 'M'], at[nName + 'M' + k]);
    }
  };
  methyl('N1', hexC);
  methyl('N3', hexC);
  methyl('N7', pentC);

  return { atoms, bonds };
}

/* ---------------- the ball-and-stick assembler ---------------- */

function buildFromSpec(kit, spec) {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  const atomScale = spec.atomScale || 1;

  const atomMats = {};
  const atomGeos = {};
  const getMat = (el) =>
    (atomMats[el] ||= kit.custom({
      color: ELEMENTS[el].color,
      roughness: el === 'H' ? 0.35 : 0.45,
      metalness: 0.05,
    }));
  const getGeo = (el) =>
    (atomGeos[el] ||= new THREE.SphereGeometry(ELEMENTS[el].r * atomScale, 20, 16));

  for (const [el, x, y, z] of spec.atoms) {
    const m = new THREE.Mesh(getGeo(el), getMat(el));
    m.position.set(x, y, z);
    inner.add(m);
  }

  const up = new THREE.Vector3(0, 1, 0);
  for (const [i, j, order = 1] of spec.bonds) {
    const a = new THREE.Vector3(...spec.atoms[i].slice(1));
    const b = new THREE.Vector3(...spec.atoms[j].slice(1));
    const dir = b.clone().sub(a);
    const len = dir.length();
    dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    if (order === 2) {
      // a double bond: two parallel sticks, offset perpendicular to the bond
      let perp = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
      if (perp.lengthSq() < 1e-6) perp.crossVectors(dir, up);
      perp.normalize().multiplyScalar(0.085);
      for (const s of [1, -1]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len * 0.92, 8), kit.brass);
        cyl.position.copy(mid).addScaledVector(perp, s);
        cyl.quaternion.copy(q);
        inner.add(cyl);
      }
    } else {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, len * 0.96, 10), kit.brass);
      cyl.position.copy(mid);
      cyl.quaternion.copy(q);
      inner.add(cyl);
    }
  }

  // centre the molecule on the plate
  const box = new THREE.Box3().setFromObject(inner);
  inner.position.sub(box.getCenter(new THREE.Vector3()));
  group.add(inner);
  return group;
}

const SPECS = {
  water: waterSpec,
  methane: methaneSpec,
  benzene: benzeneSpec,
  c60: c60Spec,
  caffeine: caffeineSpec,
};

export function buildMolecule(key, kit) {
  return buildFromSpec(kit, SPECS[key]());
}

/** Atom counts, for the caption's specimen line. */
export function moleculeStats(key) {
  const spec = SPECS[key]();
  const counts = {};
  for (const [el] of spec.atoms) counts[el] = (counts[el] || 0) + 1;
  return { atoms: spec.atoms.length, bonds: spec.bonds.length, counts };
}