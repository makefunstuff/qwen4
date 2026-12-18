// actors.js — every living thing in the frame, built from primitives.
//
// Viruses and antibodies are instanced (there are many of them); immune cells
// are individual meshes with a little behaviour bolted on in sim.js. Nothing
// here knows about the story — it only knows geometry and motion.

import * as THREE from 'three';

export const ACTOR_COLORS = {
  virus: 0xd94f3d, // oxblood-red core
  virusSpike: 0xe8705f, // spike trimers, a shade brighter
  virusTagged: 0x9fb6d9, // antibody-coated — cooled to steel blue
  macrophage: 0x9fb8c9, // pale blue-grey amoeba
  neutrophil: 0xc9d8e2, // lighter, smaller
  tcell: 0x58b368, // the green of the countersurge
  tcellKiller: 0x3f9e52, // CD8, a shade deeper
  plasma: 0xd8b45a, // gold — the antibody factory
  dendritic: 0xb78fd0, // violet courier, with branches
  antibody: 0xe8c15a, // gold Y
  signal: 0xffb454, // interferon sparks
  cytokine: 0xff6a4d, // storm cytokines, hotter
  debris: 0x8f6fa8, // cell fragments
};

// ------------------------------------------------------------------ virus ---

/** One merged SARS-CoV-2-ish particle: wrinkled core + spike trimers. */
function buildVirusGeometry() {
  const parts = [];
  const core = new THREE.IcosahedronGeometry(0.34, 1);
  // wrinkle the core a little so it isn't a perfect ball
  const pos = core.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = 1 + 0.09 * Math.sin(v.x * 9.1) * Math.cos(v.y * 7.3) * Math.sin(v.z * 8.7);
    v.multiplyScalar(n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  core.computeVertexNormals();
  parts.push(core);

  // spike trimers on a fibonacci lattice
  const SPIKES = 16;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const stalkGeo = new THREE.CylinderGeometry(0.028, 0.045, 0.20, 5);
  stalkGeo.translate(0, 0.10, 0);
  const headGeo = new THREE.SphereGeometry(0.075, 7, 5);
  headGeo.translate(0, 0.24, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  for (let i = 0; i < SPIKES; i++) {
    const y = 1 - (2 * (i + 0.5)) / SPIKES;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
    q.setFromUnitVectors(up, dir);
    m.compose(dir.clone().multiplyScalar(0.30), q, new THREE.Vector3(1, 1, 1));
    parts.push(stalkGeo.clone().applyMatrix4(m));
    parts.push(headGeo.clone().applyMatrix4(m));
  }
  stalkGeo.dispose(); headGeo.dispose();

  // merge by hand: concatenate position/normal arrays
  let total = 0;
  for (const g of parts) total += g.attributes.position.count;
  const position = new Float32Array(total * 3);
  const normal = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    position.set(g.attributes.position.array, o * 3);
    normal.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return merged;
}

export function createVirusField(max) {
  const geo = buildVirusGeometry();
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  return { mesh, geo, mat };
}

// ------------------------------------------------------------- antibodies ---

/** A gold Y: two arms and a stem, merged. */
function buildAntibodyGeometry() {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 5);
  stem.translate(0, -0.11, 0);
  parts.push(stem);
  for (const s of [-1, 1]) {
    const arm = new THREE.CylinderGeometry(0.032, 0.032, 0.20, 5);
    arm.translate(0, 0.10, 0);
    const m = new THREE.Matrix4()
      .makeRotationZ(s * 0.62)
      .multiply(new THREE.Matrix4().makeTranslation(0, 0.02, 0));
    parts.push(arm.applyMatrix4(m));
    const tip = new THREE.SphereGeometry(0.045, 6, 5);
    tip.translate(0, 0.20, 0);
    tip.applyMatrix4(m);
    parts.push(tip);
  }
  let total = 0;
  for (const g of parts) total += g.attributes.position.count;
  const position = new Float32Array(total * 3);
  const normal = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    position.set(g.attributes.position.array, o * 3);
    normal.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return merged;
}

export function createAntibodyField(max) {
  const geo = buildAntibodyGeometry();
  const mat = new THREE.MeshStandardMaterial({
    color: ACTOR_COLORS.antibody, roughness: 0.4, metalness: 0.25,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  return { mesh, geo, mat };
}

// ------------------------------------------------------------ immune cells ---

function blobMaterial(color, rough = 0.55) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.03 });
}

/** Macrophage: a big, slightly lopsided amoeba. */
export function buildMacrophage() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), blobMaterial(ACTOR_COLORS.macrophage, 0.7));
  body.scale.set(1.15, 0.85, 1.0);
  g.add(body);
  // a couple of lobes, so it reads as an amoeba and not a ball
  const lobe = new THREE.SphereGeometry(0.30, 12, 10);
  const lm = blobMaterial(ACTOR_COLORS.macrophage, 0.7);
  const l1 = new THREE.Mesh(lobe, lm); l1.position.set(0.45, 0.12, 0.2);
  const l2 = new THREE.Mesh(lobe.clone(), lm); l2.position.set(-0.4, -0.05, -0.25); l2.scale.setScalar(0.8);
  g.add(l1, l2);
  g.userData.mats = [body.material, lm];
  g.userData.geos = [body.geometry, lobe, l2.geometry];
  return g;
}

/** Neutrophil: a small, bright, granular cell. */
export function buildNeutrophil() {
  const g = new THREE.Group();
  const mat = blobMaterial(ACTOR_COLORS.neutrophil, 0.5);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), mat);
  g.add(body);
  const granGeo = new THREE.SphereGeometry(0.05, 5, 4);
  for (let i = 0; i < 7; i++) {
    const gr = new THREE.Mesh(granGeo, mat);
    const th = i * 2.4;
    gr.position.set(Math.cos(th) * 0.26, Math.sin(i * 1.7) * 0.2, Math.sin(th) * 0.26);
    g.add(gr);
  }
  g.userData.mats = [mat];
  g.userData.geos = [body.geometry, granGeo];
  return g;
}

/** T cell: a firm round cell with a visible nucleus. */
export function buildTCell(killer = false) {
  const g = new THREE.Group();
  const mat = blobMaterial(killer ? ACTOR_COLORS.tcellKiller : ACTOR_COLORS.tcell, 0.45);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.40, 16, 14), mat);
  g.add(body);
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 10, 8),
    blobMaterial(killer ? 0x2c7a3f : 0x3f8a50, 0.6),
  );
  nucleus.position.set(0.10, 0.08, 0.12);
  g.add(nucleus);
  g.userData.mats = [mat, nucleus.material];
  g.userData.geos = [body.geometry, nucleus.geometry];
  return g;
}

/** Plasma cell: gold, slightly elongated — the antibody factory. */
export function buildPlasmaCell() {
  const g = new THREE.Group();
  const mat = blobMaterial(ACTOR_COLORS.plasma, 0.5);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), mat);
  body.scale.set(1.0, 1.25, 1.0);
  g.add(body);
  // rough ER hint: a torus around the middle
  const er = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), blobMaterial(0xb8963f, 0.6));
  er.rotation.x = Math.PI / 2.4;
  g.add(er);
  g.userData.mats = [mat, er.material];
  g.userData.geos = [body.geometry, er.geometry];
  return g;
}

/** Dendritic cell: violet, with branching processes. */
export function buildDendritic() {
  const g = new THREE.Group();
  const mat = blobMaterial(ACTOR_COLORS.dendritic, 0.55);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), mat);
  g.add(body);
  const branchGeo = new THREE.CylinderGeometry(0.03, 0.06, 0.55, 5);
  branchGeo.translate(0, 0.27, 0);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(branchGeo, mat);
    const th = (i / 6) * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(th), 0.55 + (i % 2) * 0.3, Math.sin(th)).normalize();
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(b);
  }
  g.userData.mats = [mat];
  g.userData.geos = [body.geometry, branchGeo];
  return g;
}

// ------------------------------------------------------- signals & effects ---

/** A pool of glowing points — interferon sparks and cytokine fire. */
export function createSignalPool(max) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(max * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setDrawRange(0, 0);
  const mat = new THREE.PointsMaterial({
    color: ACTOR_COLORS.signal, size: 0.16, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, geo, mat, max };
}

/** Expanding alarm rings on the tissue surface. */
export function createRingPool(max) {
  const geo = new THREE.RingGeometry(0.9, 1.0, 40);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: ACTOR_COLORS.signal, transparent: true, opacity: 0.5,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  return { mesh, geo, mat, max };
}

/** Small tetrahedral fragments — what's left when a cell is destroyed. */
export function createDebrisPool(max) {
  const geo = new THREE.TetrahedronGeometry(0.09);
  const mat = new THREE.MeshStandardMaterial({
    color: ACTOR_COLORS.debris, roughness: 0.7, transparent: true, opacity: 0.95,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  return { mesh, geo, mat, max };
}

export function disposeGroupDeep(group) {
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.dispose();
    }
  });
}