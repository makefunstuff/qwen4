// tissue.js — the stage itself: a sheet of respiratory epithelium.
//
// Cells are laid out in a jittered hex grid over a soft disc, each a squashed
// blob. A few carry ACE2 receptors — tiny gold stalk-and-head doorknobs — the
// doors SARS-CoV-2 uses. Cell state (healthy / alarmed / infected / damaged)
// is painted per-instance every frame from the simulation.

import * as THREE from 'three';

// The house palette for the tissue, as plain hex numbers.
export const TISSUE = {
  healthy: 0xd98f80, // warm pink — the sheet at rest
  healthyAlt: 0xcf8478, // a touch of variation between cells
  alarmed: 0xe8a15c, // amber flush — interferon alert
  infected: 0x8f6fa8, // dulled violet — hijacked factory
  infectedHot: 0xa878c0, // violet mid-replication
  damaged: 0x6e4438, // dark, tired brown-red
  receptor: 0xd8b45a, // brass-gold ACE2
  membrane: 0x5a2f33, // the substrate beneath
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTissue() {
  const rng = mulberry32(20261218);
  const group = new THREE.Group();

  // --- layout: hex grid over a disc --------------------------------------
  const COLS = 15, ROWS = 10;
  const SPACING = 1.62;
  const RADIUS_X = (COLS * SPACING) / 2 + 0.8;
  const RADIUS_Z = (ROWS * SPACING) / 2 + 0.8;

  const cells = []; // { pos: Vector3, radius, row, col, alive }
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = (col - (COLS - 1) / 2) * SPACING + (row % 2 ? SPACING / 2 : 0);
      const z = (row - (ROWS - 1) / 2) * SPACING * 0.92;
      const nx = x / RADIUS_X, nz = z / RADIUS_Z;
      const edge = Math.sqrt(nx * nx + nz * nz);
      if (edge > 1.02) continue; // trim to an oval sheet
      cells.push({
        pos: new THREE.Vector3(
          x + (rng() - 0.5) * 0.22,
          (rng() - 0.5) * 0.10,
          z + (rng() - 0.5) * 0.22,
        ),
        radius: 0.62 + rng() * 0.14 - edge * 0.10,
        shade: rng(),
        row, col,
      });
    }
  }
  const N = cells.length;

  // A stable shuffled order decides which cells get infected first, so that
  // scrubbing the timeline backwards and forwards lands in the same state.
  const infectOrder = [...Array(N).keys()];
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [infectOrder[i], infectOrder[j]] = [infectOrder[j], infectOrder[i]];
  }

  // --- the cell bodies: one instanced squashed sphere ---------------------
  const cellGeo = new THREE.SphereGeometry(1, 18, 14);
  cellGeo.scale(1, 0.52, 1);
  const cellMat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.02 });
  const bodies = new THREE.InstancedMesh(cellGeo, cellMat, N);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const colA = new THREE.Color(TISSUE.healthy);
  const colB = new THREE.Color(TISSUE.healthyAlt);
  const tmp = new THREE.Color();

  for (let i = 0; i < N; i++) {
    const c = cells[i];
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * Math.PI * 2);
    s.setScalar(c.radius);
    m.compose(c.pos, q, s);
    bodies.setMatrixAt(i, m);
    tmp.lerpColors(colA, colB, c.shade);
    bodies.setColorAt(i, tmp);
  }
  bodies.instanceMatrix.needsUpdate = true;
  bodies.instanceColor.needsUpdate = true;
  group.add(bodies);

  // --- the substrate: a dark membrane disc beneath ------------------------
  const memGeo = new THREE.CylinderGeometry(RADIUS_X * 1.06, RADIUS_X * 1.12, 0.5, 48);
  const memMat = new THREE.MeshStandardMaterial({ color: TISSUE.membrane, roughness: 0.9 });
  const membrane = new THREE.Mesh(memGeo, memMat);
  membrane.position.y = -0.42;
  membrane.scale.z = RADIUS_Z / RADIUS_X;
  group.add(membrane);

  // --- ACE2 receptors on a subset of cells --------------------------------
  const receptorGeo = new THREE.CylinderGeometry(0.035, 0.05, 0.30, 6);
  receptorGeo.translate(0, 0.15, 0);
  const headGeo = new THREE.SphereGeometry(0.075, 8, 6);
  headGeo.translate(0, 0.34, 0);
  // merge stalk + head into one geometry by hand (two small cylinders/spheres)
  const receptorMat = new THREE.MeshStandardMaterial({
    color: TISSUE.receptor, roughness: 0.35, metalness: 0.55,
  });
  const receptorCells = [];
  const receptorSet = new Set();
  for (let i = 0; i < N; i++) if (rng() < 0.55) { receptorCells.push(i); receptorSet.add(i); }
  const receptors = new THREE.InstancedMesh(receptorGeo, receptorMat, receptorCells.length);
  const receptorHeads = new THREE.InstancedMesh(headGeo, receptorMat, receptorCells.length);
  const up = new THREE.Vector3(0, 1, 0);
  const tilt = new THREE.Quaternion();
  for (let i = 0; i < receptorCells.length; i++) {
    const c = cells[receptorCells[i]];
    // stand the stalk on the cell's top, leaning slightly outward
    const dir = new THREE.Vector3(c.pos.x, 0, c.pos.z).normalize().multiplyScalar(0.35);
    dir.y = 1;
    dir.normalize();
    tilt.setFromUnitVectors(up, dir);
    const base = c.pos.clone().add(new THREE.Vector3(0, c.radius * 0.44, 0));
    m.compose(base, tilt, new THREE.Vector3(1, 1, 1));
    receptors.setMatrixAt(i, m);
    receptorHeads.setMatrixAt(i, m);
  }
  receptors.instanceMatrix.needsUpdate = true;
  receptorHeads.instanceMatrix.needsUpdate = true;
  group.add(receptors, receptorHeads);

  // --- per-frame painting --------------------------------------------------
  // state per cell: 0 healthy, 1 alarmed, 2 infected, 3 infected-hot, 4 damaged
  const state = new Uint8Array(N);
  const alarmGlow = new Float32Array(N); // 0..1 pulse envelope per cell
  const C_ALARMED = new THREE.Color(TISSUE.alarmed);
  const C_INFECTED = new THREE.Color(TISSUE.infected);
  const C_INFECTED_HOT = new THREE.Color(TISSUE.infectedHot);
  const C_DAMAGED = new THREE.Color(TISSUE.damaged);

  function setState(i, st) { state[i] = st; }
  function getState(i) { return state[i]; }
  function resetStates() { state.fill(0); alarmGlow.fill(0); }

  /**
   * paint(cells' states) — called every frame.
   * `pulse` is a 0..1 oscillation used for the alarm flush and storm heat.
   */
  function paint(pulse) {
    for (let i = 0; i < N; i++) {
      const st = state[i];
      tmp.lerpColors(colA, colB, cells[i].shade);
      if (st === 1) {
        tmp.lerp(C_ALARMED, 0.35 + 0.30 * alarmGlow[i] * (0.6 + 0.4 * pulse));
      } else if (st === 2 || st === 3) {
        tmp.lerp(st === 3 ? C_INFECTED_HOT : C_INFECTED, 0.85);
        if (st === 3) tmp.lerp(C_ALARMED, 0.18 * pulse);
      } else if (st === 4) {
        tmp.lerp(C_DAMAGED, 0.9);
      }
      bodies.setColorAt(i, tmp);
    }
    bodies.instanceColor.needsUpdate = true;
  }

  function setAlarm(i, v) { alarmGlow[i] = Math.max(alarmGlow[i], v); }
  function decayAlarms(dt) {
    for (let i = 0; i < N; i++) alarmGlow[i] = Math.max(0, alarmGlow[i] - dt * 0.55);
  }

  // --- adjacency: cells close enough to hear an alarm -----------------------
  const neighbors = [];
  for (let i = 0; i < N; i++) {
    const near = [];
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      if (cells[i].pos.distanceTo(cells[j].pos) < 2.1) near.push(j);
    }
    neighbors.push(near);
  }

  return {
    group, cells, N, infectOrder, receptorSet, neighbors,
    setState, getState, resetStates, setAlarm, decayAlarms, paint,
    radiusX: RADIUS_X, radiusZ: RADIUS_Z,
    dispose() {
      cellGeo.dispose(); cellMat.dispose();
      memGeo.dispose(); memMat.dispose();
      receptorGeo.dispose(); receptorMat.dispose(); headGeo.dispose();
    },
  };
}