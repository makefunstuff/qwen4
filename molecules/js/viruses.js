// viruses.js — the eight virus particles, built procedurally from three.js
// primitives. Nothing is downloaded: every model is geometry, assembled here
// with a seeded random so each plate looks the same on every visit.

import * as THREE from 'three';
import { mulberry32, fibonacciDirections, norm3, cross3 } from './geometry.js';

const UP = new THREE.Vector3(0, 1, 0);
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/** A group whose local +Y axis points along `dir` — for studding a surface. */
function oriented(dir) {
  const g = new THREE.Group();
  g.quaternion.setFromUnitVectors(UP, v3(dir).normalize());
  return g;
}

/** A sphere with a faint organic wrinkle, so envelopes don't read as billiard balls. */
function wrinkledSphere(kit, r, seed) {
  const geo = new THREE.SphereGeometry(r, 56, 40);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const rng = mulberry32(seed);
  const waves = [];
  for (let i = 0; i < 4; i++) {
    waves.push({ k: 3 + rng() * 7, p: rng() * Math.PI * 2, a: 0.02 + rng() * 0.025 });
  }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    let w = 0;
    for (const wv of waves) {
      w += wv.a * Math.sin(wv.k * (v.x + v.y * 0.7 + v.z * 1.3) + wv.p);
    }
    v.addScaledVector(n, w * 0.5);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, kit.pearl);
}

/** A helical tube — the nucleic-acid look, used for genomes. */
function helixTube(kit, { radius, length, turns, tubeRadius, phase = 0 }) {
  const pts = [];
  const steps = Math.max(24, Math.round(turns * 12));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = phase + t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, (t - 0.5) * length, Math.sin(a) * radius));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps * 2, tubeRadius, 6);
  return new THREE.Mesh(geo, kit.green);
}

/* ------------------------------------------------------------------ */
/* Plate I — Bacteriophage T4                                          */
/* ------------------------------------------------------------------ */

export function buildT4(kit) {
  const g = new THREE.Group();

  // Icosahedral head — a protein lattice under tension
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 1), kit.pearl);
  head.position.y = 0.95;
  g.add(head);
  const headWire = new THREE.Mesh(head.geometry, kit.lattice());
  headWire.position.copy(head.position);
  headWire.scale.setScalar(1.004);
  g.add(headWire);

  // Collar and tail core
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.18, 6), kit.brass);
  collar.position.y = -0.18;
  g.add(collar);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.35, 12), kit.graphite);
  core.position.y = -1.42;
  g.add(core);

  // Contractile sheath — stacked rings
  const ringGeo = new THREE.TorusGeometry(0.235, 0.052, 10, 24);
  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(ringGeo, kit.pearl);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.52 - i * 0.26;
    g.add(ring);
  }

  // Baseplate and tail pins
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.2, 6), kit.ink);
  plate.position.y = -2.62;
  g.add(plate);

  const pinGeo = new THREE.CylinderGeometry(0.018, 0.012, 0.5, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pin = new THREE.Mesh(pinGeo, kit.brass);
    pin.position.set(Math.cos(a) * 0.2, -2.95, Math.sin(a) * 0.2);
    pin.rotation.z = Math.cos(a) * 0.35;
    pin.rotation.x = -Math.sin(a) * 0.35;
    g.add(pin);
  }

  // Six tail fibres — each a knee-jointed leg, braced against the world
  const footGeo = new THREE.SphereGeometry(0.045, 10, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.4, -2.66, sa * 0.4),
      new THREE.Vector3(ca * 1.15, -3.1, sa * 1.15),
      new THREE.Vector3(ca * 0.9, -3.95, sa * 0.9),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.028, 6), kit.graphite));
    const foot = new THREE.Mesh(footGeo, kit.brass);
    foot.position.set(ca * 0.9, -3.95, sa * 0.9);
    g.add(foot);
  }

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate II — Severe acute respiratory syndrome coronavirus 2          */
/* ------------------------------------------------------------------ */

export function buildSars(kit) {
  const g = new THREE.Group();
  const R = 1.55;

  g.add(wrinkledSphere(kit, R, 11));

  // Spike (S) trimers — the crown that gives the virus its name
  const stalkGeo = new THREE.CylinderGeometry(0.05, 0.062, 0.44, 8);
  const lobeGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const capGeo = new THREE.SphereGeometry(0.07, 10, 8);
  for (const d of fibonacciDirections(34, 1)) {
    const s = oriented(d);
    s.position.set(d[0] * (R - 0.06), d[1] * (R - 0.06), d[2] * (R - 0.06));
    const stalk = new THREE.Mesh(stalkGeo, kit.bone);
    stalk.position.y = 0.22;
    s.add(stalk);
    const head = new THREE.Group();
    head.position.y = 0.5;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const lobe = new THREE.Mesh(lobeGeo, kit.oxblood);
      lobe.position.set(Math.cos(a) * 0.085, 0, Math.sin(a) * 0.085);
      head.add(lobe);
    }
    const cap = new THREE.Mesh(capGeo, kit.oxblood);
    cap.position.y = 0.075;
    head.add(cap);
    s.add(head);
    g.add(s);
  }

  // Membrane (M) proteins — small studs across the envelope
  const mGeo = new THREE.SphereGeometry(0.05, 8, 6);
  for (const d of fibonacciDirections(42, 7)) {
    const m = new THREE.Mesh(mGeo, kit.graphite);
    m.position.set(d[0] * (R + 0.01), d[1] * (R + 0.01), d[2] * (R + 0.01));
    g.add(m);
  }

  // RNA — a loose coil inside (visible once X-ray is on)
  const rng = mulberry32(1234);
  const pts = [];
  let p = [0, 0, 0];
  for (let i = 0; i < 26; i++) {
    p = [p[0] + (rng() - 0.5) * 0.9, p[1] + (rng() - 0.5) * 0.9, p[2] + (rng() - 0.5) * 0.9];
    const l = Math.hypot(...p);
    if (l > 1.12) {
      const s = (1.12 * 0.98) / l;
      p = [p[0] * s, p[1] * s, p[2] * s];
    }
    pts.push(new THREE.Vector3(...p));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.022, 6), kit.green));

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate III — Influenza A virus                                       */
/* ------------------------------------------------------------------ */

export function buildInfluenza(kit) {
  const g = new THREE.Group();
  const R = 1.5;

  g.add(wrinkledSphere(kit, R, 23));

  // Haemagglutinin — mushroom-shaped trimers
  const haStalk = new THREE.CylinderGeometry(0.05, 0.06, 0.42, 8);
  const haLobe = new THREE.SphereGeometry(0.115, 12, 10);
  const haCap = new THREE.SphereGeometry(0.085, 10, 8);
  for (const d of fibonacciDirections(26, 2)) {
    const s = oriented(d);
    s.position.set(d[0] * (R - 0.05), d[1] * (R - 0.05), d[2] * (R - 0.05));
    const stalk = new THREE.Mesh(haStalk, kit.bone);
    stalk.position.y = 0.21;
    s.add(stalk);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const lobe = new THREE.Mesh(haLobe, kit.oxblood);
      lobe.position.set(Math.cos(a) * 0.1, 0.52, Math.sin(a) * 0.1);
      s.add(lobe);
    }
    const cap = new THREE.Mesh(haCap, kit.oxblood);
    cap.position.y = 0.63;
    s.add(cap);
    g.add(s);
  }

  // Neuraminidase — boxy tetramers, the other kind of spike
  const naStalk = new THREE.CylinderGeometry(0.045, 0.055, 0.36, 8);
  const naHead = new THREE.BoxGeometry(0.2, 0.13, 0.2);
  for (const d of fibonacciDirections(16, 5)) {
    const s = oriented(d);
    s.position.set(d[0] * (R - 0.05), d[1] * (R - 0.05), d[2] * (R - 0.05));
    const stalk = new THREE.Mesh(naStalk, kit.bone);
    stalk.position.y = 0.18;
    s.add(stalk);
    const head = new THREE.Mesh(naHead, kit.brass);
    head.position.y = 0.44;
    head.rotation.y = Math.PI / 4;
    s.add(head);
    g.add(s);
  }

  // vRNPs — eight helical ribonucleoproteins: the segmented genome
  const rng = mulberry32(77);
  for (let i = 0; i < 8; i++) {
    const rnp = helixTube(kit, { radius: 0.11, length: 0.95, turns: 3.5, tubeRadius: 0.024 });
    const d = fibonacciDirections(8, i)[0];
    const dist = 0.3 + rng() * 0.55;
    rnp.position.set(d[0] * dist, d[1] * dist, d[2] * dist);
    rnp.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    g.add(rnp);
  }

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate IV — Human immunodeficiency virus 1                           */
/* ------------------------------------------------------------------ */

export function buildHiv(kit) {
  const g = new THREE.Group();
  const R = 1.55;

  g.add(wrinkledSphere(kit, R, 31));

  // gp120/gp41 — club-shaped trimers over the envelope
  const stalkGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.4, 8);
  const lobeGeo = new THREE.SphereGeometry(0.1, 12, 10);
  const capGeo = new THREE.SphereGeometry(0.075, 10, 8);
  for (const d of fibonacciDirections(30, 3)) {
    const s = oriented(d);
    s.position.set(d[0] * (R - 0.05), d[1] * (R - 0.05), d[2] * (R - 0.05));
    const stalk = new THREE.Mesh(stalkGeo, kit.bone);
    stalk.position.y = 0.2;
    s.add(stalk);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const lobe = new THREE.Mesh(lobeGeo, kit.green);
      lobe.position.set(Math.cos(a) * 0.09, 0.48, Math.sin(a) * 0.09);
      s.add(lobe);
    }
    const cap = new THREE.Mesh(capGeo, kit.green);
    cap.position.y = 0.57;
    s.add(cap);
    g.add(s);
  }

  // The capsid — a cone, not a sphere. A full stop in the grammar of viruses.
  const cg = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 20, 1, true), kit.ink);
  cone.rotation.x = Math.PI; // tip down
  cg.add(cone);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 28), kit.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.75;
  cg.add(rim);
  cg.rotation.z = 0.14;
  cg.position.y = -0.12;
  g.add(cg);

  // Two RNA strands — a diploid genome, wound about the core
  for (const [phase, mat] of [
    [0, kit.green],
    [Math.PI, kit.green],
  ]) {
    const strand = helixTube(kit, { radius: 0.17, length: 1.7, turns: 4.5, tubeRadius: 0.02, phase });
    strand.position.y = -0.1;
    g.add(strand);
  }

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate V — Tobacco mosaic virus                                      */
/* ------------------------------------------------------------------ */

export function buildTmv(kit) {
  const g = new THREE.Group();
  const len = 4.6;
  const rad = 0.42;
  const pitch = 0.4;
  const perTurn = 17;
  const turns = len / pitch;
  const count = Math.round(turns * perTurn);

  // Capsomeres — a right-handed helix of identical protein subunits
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 10, 8), kit.pearl, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const y = (t - 0.5) * len;
    const th = t * turns * Math.PI * 2;
    dummy.position.set(Math.cos(th) * rad, y, Math.sin(th) * rad);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  g.add(inst);

  // The RNA coiled down the axis of the rod
  const rna = helixTube(kit, { radius: 0.15, length: len * 0.96, turns: turns * 1.1, tubeRadius: 0.05, phase: Math.PI / 2 });
  g.add(rna);

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate VI — Rabies virus                                             */
/* ------------------------------------------------------------------ */

export function buildRabies(kit) {
  const g = new THREE.Group();

  // The bullet: a flat budding foot, a cylinder, a domed nose
  const pts = [new THREE.Vector2(0.001, -1.3), new THREE.Vector2(0.5, -1.3), new THREE.Vector2(0.6, -1.22), new THREE.Vector2(0.62, -1.05), new THREE.Vector2(0.62, 0.25)];
  const noseY = 0.25;
  const noseH = 0.95;
  for (let i = 1; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.001, 0.62 * Math.cos(a)), noseY + noseH * Math.sin(a)));
  }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), kit.pearl));

  // G protein spikes — studding the surface, normals from the bullet's own geometry
  const rng = mulberry32(55);
  const N = 60;
  const stalkGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.16, 6);
  const headGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const stalks = new THREE.InstancedMesh(stalkGeo, kit.bone, N);
  const heads = new THREE.InstancedMesh(headGeo, kit.oxblood, N);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const y = -1.15 + rng() * 2.25;
    const th = rng() * Math.PI * 2;
    let p, nrm;
    if (y <= noseY) {
      p = [0.62 * Math.cos(th), y, 0.62 * Math.sin(th)];
      nrm = norm3([Math.cos(th), 0.1, Math.sin(th)]);
    } else {
      const ya = (y - noseY) / noseH; // sin of the nose angle
      const ca = Math.sqrt(Math.max(0, 1 - ya * ya));
      p = [0.62 * ca * Math.cos(th), y, 0.62 * ca * Math.sin(th)];
      // ellipsoid normal: (x/a², y'/b², z/a²), with a = 0.62, b = 0.95
      nrm = norm3([(ca * Math.cos(th)) / 0.62, (ya * 0.62) / 0.95, (ca * Math.sin(th)) / 0.62]);
    }
    const base = v3(p);
    const out = v3(nrm);
    dummy.position.copy(base).addScaledVector(out, 0.08);
    dummy.quaternion.setFromUnitVectors(UP, out);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);
    dummy.position.copy(base).addScaledVector(out, 0.2);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
  }
  g.add(stalks, heads);

  // The helical nucleocapsid, wound up inside the bullet
  g.add(helixTube(kit, { radius: 0.2, length: 2.1, turns: 7, tubeRadius: 0.04, phase: 0.6 }));

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate VII — Ebola virus (Zaire)                                     */
/* ------------------------------------------------------------------ */

export function buildEbola(kit) {
  const g = new THREE.Group();

  // The filament — a shepherd's crook, curled and restless
  const curve = new THREE.CatmullRomCurve3(
    [
      [-2.3, 1.5, 0.2],
      [-1.3, 0.7, -0.1],
      [-0.4, -0.2, 0.15],
      [0.5, -1.0, -0.1],
      [1.4, -1.45, 0.1],
      [2.2, -1.1, -0.15],
      [2.7, -0.2, 0.1],
    ].map((p) => new THREE.Vector3(...p)),
  );
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 140, 0.27, 12), kit.pearl));

  // Filaments often fork — one side branch, thrown off mid-crook
  const bp = curve.getPointAt(0.42);
  const branch = new THREE.CatmullRomCurve3([
    bp,
    bp.clone().add(new THREE.Vector3(-0.3, 0.75, 0.35)),
    bp.clone().add(new THREE.Vector3(-0.9, 1.25, 0.2)),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(branch, 40, 0.19, 10), kit.pearl));

  // Spike trimers studding the filament, following its curvature
  const frames = curve.computeFrenetFrames(120, false);
  const rng = mulberry32(99);
  const N = 150;
  const stalkGeo = new THREE.CylinderGeometry(0.02, 0.028, 0.15, 6);
  const headGeo = new THREE.SphereGeometry(0.058, 8, 6);
  const stalks = new THREE.InstancedMesh(stalkGeo, kit.bone, N);
  const heads = new THREE.InstancedMesh(headGeo, kit.oxblood, N);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const ti = Math.floor(rng() * 121);
    const t = Math.min(1, ti / 120);
    const p = curve.getPointAt(t);
    const a = rng() * Math.PI * 2;
    const out = frames.normals[ti]
      .clone()
      .multiplyScalar(Math.cos(a))
      .addScaledVector(frames.binormals[ti], Math.sin(a))
      .normalize();
    const base = p.clone().addScaledVector(out, 0.26);
    dummy.position.copy(base).addScaledVector(out, 0.075);
    dummy.quaternion.setFromUnitVectors(UP, out);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);
    dummy.position.copy(base).addScaledVector(out, 0.19);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
  }
  g.add(stalks, heads);

  return g;
}

/* ------------------------------------------------------------------ */
/* Plate VIII — Human adenovirus                                       */
/* ------------------------------------------------------------------ */

export function buildAdenovirus(kit) {
  const g = new THREE.Group();
  const R = 1.25;

  // The capsid — twenty triangular faces, flat-shaded like cut paper
  const capsid = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 1), kit.pearl);
  g.add(capsid);
  const wire = new THREE.Mesh(capsid.geometry, kit.lattice());
  wire.scale.setScalar(1.004);
  g.add(wire);

  // Twelve vertex directions of the icosahedron
  const t = (1 + Math.sqrt(5)) / 2;
  const dirs = [];
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      dirs.push(norm3([0, a, b * t]), norm3([a, b * t, 0]), norm3([b * t, 0, a]));
    }
  }

  const pentonGeo = new THREE.SphereGeometry(0.1, 10, 8);
  const knobGeo = new THREE.SphereGeometry(0.05, 8, 6);
  for (const d of dirs) {
    const out = v3(d);
    const penton = new THREE.Mesh(pentonGeo, kit.brass);
    penton.position.copy(out).multiplyScalar(R + 0.02);
    g.add(penton);

    // The fibre — a bent antenna with a knob at the tip
    const knee = out.clone().multiplyScalar(R + 0.55);
    const perp = new THREE.Vector3().crossVectors(out, UP);
    if (perp.lengthSq() < 1e-6) perp.set(1, 0, 0);
    perp.normalize();
    const tip = knee.clone().addScaledVector(out, 0.35).addScaledVector(perp, 0.3);
    const curve = new THREE.CatmullRomCurve3([out.clone().multiplyScalar(R + 0.05), knee, tip]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.028, 6), kit.graphite));
    const knob = new THREE.Mesh(knobGeo, kit.oxblood);
    knob.position.copy(tip);
    g.add(knob);
  }

  return g;
}

export const VIRUS_BUILDERS = {
  t4: buildT4,
  sars: buildSars,
  flu: buildInfluenza,
  hiv: buildHiv,
  tmv: buildTmv,
  rabies: buildRabies,
  ebola: buildEbola,
  adenovirus: buildAdenovirus,
};