// sim.js — the story engine. Agents, infection, and the turning of the day.
//
// The simulation is scripted by the curves in data.js (what *should* be
// happening on a given day) and animated by agent dynamics (how it looks).
// Scrubbing the timeline calls reseed(), which deterministically rebuilds a
// consistent state for any day — so the scene never disagrees with the chart.

import * as THREE from 'three';
import {
  DAY_MAX, viralLoad, immune, inflammation, infectedFraction, damagedFraction,
  phaseFor, clamp,
} from './data.js';
import {
  createVirusField, createAntibodyField, createSignalPool, createRingPool,
  createDebrisPool, buildMacrophage, buildNeutrophil, buildTCell,
  buildPlasmaCell, buildDendritic, ACTOR_COLORS,
} from './actors.js';

const MAX_VIRUSES = 90;
const MAX_ANTIBODIES = 130;
const MAX_SIGNALS = 240;
const MAX_RINGS = 14;
const MAX_DEBRIS = 150;

const EDGE_Y = 0.72; // where cells patrol, above the sheet

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSim(tissue, scene) {
  const rng = mulberry32(97531);
  const group = new THREE.Group();
  scene.scene.add(group);

  // --- pools ----------------------------------------------------------------
  const virusField = createVirusField(MAX_VIRUSES);
  const abField = createAntibodyField(MAX_ANTIBODIES);
  const signals = createSignalPool(MAX_SIGNALS);
  const rings = createRingPool(MAX_RINGS);
  const debris = createDebrisPool(MAX_DEBRIS);
  group.add(virusField.mesh, abField.mesh, signals.points, rings.mesh, debris.mesh);

  const C_VIRUS = new THREE.Color(ACTOR_COLORS.virus);
  const C_TAGGED = new THREE.Color(ACTOR_COLORS.virusTagged);
  const C_SIGNAL = new THREE.Color(ACTOR_COLORS.signal);
  const C_CYTOKINE = new THREE.Color(ACTOR_COLORS.cytokine);

  // --- state ------------------------------------------------------------------
  let day = 0;
  let branch = 'recover';
  let t = 0; // scene clock, seconds

  const viruses = [];   // {pos, vel, state, cell, timer, spin, scale, taggedDelay}
  const antibodies = []; // {pos, vel, target(virus), state:'fly'|'stuck', offset}
  const agents = [];    // {kind, obj, pos, vel, heading, speed, state, timer, cd, life}
  const sigPool = [];   // {pos, vel, life, maxLife}
  const ringPool = [];  // {pos, r, maxR, life, maxLife}
  const debrisPool = []; // {pos, vel, life, maxLife, spin}

  const cellEmit = new Map();   // cellIndex -> {emitT, lifeT, hotT}
  let infectedCount = 0;
  let damagedCount = 0;

  // anchors for the floating annotations
  let firstBound = null;
  let engagedT = null;
  let firstTagged = null;

  // ---------------------------------------------------------------- helpers ---

  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const tmpV = new THREE.Vector3();

  function sheetPoint(margin = 0.9) {
    // a point on the tissue, biased to the rim when margin is high
    const a = rng() * Math.PI * 2;
    const r = margin * (0.55 + 0.45 * rng());
    return new THREE.Vector3(
      Math.cos(a) * tissue.radiusX * r,
      EDGE_Y + rng() * 0.5,
      Math.sin(a) * tissue.radiusZ * r,
    );
  }

  function randomCellState() {
    return tissue.getState(Math.floor(rng() * tissue.N));
  }

  function nearestInfectedCell(pos) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < tissue.N; i++) {
      const st = tissue.getState(i);
      if (st !== 2 && st !== 3) continue;
      const d = tissue.cells[i].pos.distanceToSquared(pos);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function burstCell(i, stormy) {
    const c = tissue.cells[i].pos;
    const n = 6 + Math.floor(rng() * 5);
    for (let k = 0; k < n && debrisPool.length < MAX_DEBRIS; k++) {
      debrisPool.push({
        pos: c.clone().add(new THREE.Vector3((rng() - 0.5) * 0.4, 0.3, (rng() - 0.5) * 0.4)),
        vel: new THREE.Vector3((rng() - 0.5) * 2.4, 1.2 + rng() * 1.6, (rng() - 0.5) * 2.4),
        life: 2.6 + rng(), maxLife: 3.4,
        spin: rng() * Math.PI,
      });
    }
    addRing(c, stormy ? 3.4 : 2.4);
    for (let k = 0; k < 5 && sigPool.length < MAX_SIGNALS; k++) addSignal(c, stormy);
    // the corpse is repaired — or, in the storm, damaged for good
    if (stormy && rng() < 0.45) tissue.setState(i, 4);
    else tissue.setState(i, 0);
    cellEmit.delete(i);
    infectedCount--;
  }

  function infectCell(i) {
    if (tissue.getState(i) !== 0) return false;
    const hot = rng() < 0.35;
    tissue.setState(i, hot ? 3 : 2);
    infectedCount++;
    cellEmit.set(i, {
      emitT: 1.2 + rng() * 2.0,
      lifeT: 20 + rng() * 18,
      hotT: hot ? 0.8 : 0,
    });
    // the alarm spreads: neighbours flush and stand to
    for (const j of tissue.neighbors[i]) {
      if (tissue.getState(j) === 0) tissue.setState(j, 1);
      tissue.setAlarm(j, 1);
    }
    const c = tissue.cells[i].pos;
    addRing(c, 3.0);
    return true;
  }

  function addRing(pos, maxR) {
    if (ringPool.length >= MAX_RINGS) ringPool.shift();
    ringPool.push({ pos: pos.clone(), r: 0.2, maxR, life: 1.4, maxLife: 1.4 });
  }

  function addSignal(pos, stormy = false) {
    if (sigPool.length >= MAX_SIGNALS) sigPool.shift();
    sigPool.push({
      pos: pos.clone().add(new THREE.Vector3((rng() - 0.5) * 0.5, 0.3, (rng() - 0.5) * 0.5)),
      vel: new THREE.Vector3((rng() - 0.5) * 0.5, 0.5 + rng() * 0.7, (rng() - 0.5) * 0.5),
      life: 1.6 + rng() * 1.4, maxLife: 3.0,
    });
  }

  function spawnVirus(at, vel) {
    if (viruses.length >= MAX_VIRUSES) return null;
    const v = {
      pos: at.clone(),
      vel: vel || new THREE.Vector3((rng() - 0.5) * 0.6, 0, (rng() - 0.5) * 0.6),
      state: 'free', cell: -1, timer: 0.4 + rng() * 1.6,
      spin: rng() * Math.PI * 2, scale: 0.01, taggedDelay: -1,
    };
    viruses.push(v);
    return v;
  }

  // ------------------------------------------------------------- agent kinds ---

  const BUILDERS = {
    macrophage: () => buildMacrophage(),
    neutrophil: () => buildNeutrophil(),
    tcell: () => buildTCell(false),
    tkiller: () => buildTCell(true),
    plasma: () => buildPlasmaCell(),
    dendritic: () => buildDendritic(),
  };

  function spawnAgent(kind, atEdge = true) {
    const obj = BUILDERS[kind]();
    obj.position.copy(atEdge ? sheetPoint(0.98) : sheetPoint(0.5));
    obj.scale.setScalar(0.01);
    group.add(obj);
    const a = {
      kind, obj,
      pos: obj.position.clone(),
      vel: new THREE.Vector3(),
      heading: rng() * Math.PI * 2,
      speed: { macrophage: 0.55, neutrophil: 1.0, tcell: 1.15, tkiller: 1.15, plasma: 0.22, dendritic: 1.35 }[kind],
      state: 'wander', timer: rng() * 2, cd: 0, life: 0,
      emitT: 0.5 + rng(), targetCell: -1, phase: 0,
    };
    agents.push(a);
    return a;
  }

  function removeAgent(a) {
    group.remove(a.obj);
    a.obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    const i = agents.indexOf(a);
    if (i >= 0) agents.splice(i, 1);
  }

  function agentTarget(kind) {
    const d = day;
    switch (kind) {
      case 'macrophage':
        return d < 1.2 ? 0 : Math.round((2 + 3.4 * sig2(d, 2.2, 0.9)) * (1 - 0.5 * sig2(d, 10.5, 1.2)));
      case 'neutrophil':
        return d < 1.8 ? 0 : Math.round((2 + 6 * sig2(d, 2.8, 0.9)) * (1 - 0.92 * sig2(d, 8.0, 0.7)));
      case 'dendritic':
        return d < 2.2 ? 0 : Math.min(2, Math.round(1 + sig2(d, 3.0, 1.0)));
      case 'tcell': case 'tkiller': {
        if (d < 3.4) return branch === 'memory' ? Math.round(3 + 3 * sig2(d, 0.5, 1.0)) : 0;
        const base = branch === 'worsen' ? 1.25 : 1;
        return Math.round((3 + 13 * sig2(d, 4.6, 0.8)) * base);
      }
      case 'plasma':
        return d < 4.8 ? (branch === 'memory' ? Math.round(2 * sig2(d, 0.3, 1.2)) : 0)
          : Math.round(1 + 4 * sig2(d, 5.8, 0.8));
      default: return 0;
    }
  }
  // local sigmoid alias to keep the switch tidy
  function sig2(d, c, k) { return 1 / (1 + Math.exp(-k * (d - c))); }

  function randomInfectedCell() {
    for (let k = 0; k < 24; k++) {
      const ci = Math.floor(rng() * tissue.N);
      const st = tissue.getState(ci);
      if (st === 2 || st === 3) return ci;
    }
    return -1;
  }

  function syncAgents(dt) {
    const want = {
      macrophage: agentTarget('macrophage'),
      neutrophil: agentTarget('neutrophil'),
      dendritic: agentTarget('dendritic'),
      tcell: agentTarget('tcell') + agentTarget('tkiller'),
      plasma: agentTarget('plasma'),
    };
    const have = { macrophage: 0, neutrophil: 0, dendritic: 0, tcell: 0, plasma: 0 };
    for (const a of agents) {
      if (a.state === 'leaving') continue;
      if (a.kind === 'tkiller') have.tcell++;
      else have[a.kind]++;
    }
    for (const kind of Object.keys(want)) {
      const delta = want[kind] - have[kind];
      if (delta > 0) {
        // arrivals trickle in at a rate scaled by how far behind we are;
        // a big dt (reseed) snaps the population to its target at once
        const urgency = clamp(delta / 6, 0.25, 1);
        const rate = dt * 10 * urgency;
        let n = Math.floor(rate);
        if (rng() < rate - n) n++;
        n = Math.min(delta, n);
        for (let i = 0; i < n; i++) {
          const k = kind === 'tcell' && rng() < 0.55 ? 'tkiller' : kind;
          spawnAgent(k);
          have[kind]++;
        }
      } else if (delta < 0 && dt > 0) {
        // disband: the oldest of the kind fades out (only while the story moves)
        for (const a of agents) {
          if (a.state !== 'leaving' && (a.kind === kind || (kind === 'tcell' && a.kind === 'tkiller'))) {
            a.state = 'leaving';
            break;
          }
        }
      }
    }
  }

  // ------------------------------------------------------------- virus logic ---

  function updateViruses(dt, vl) {
    const cap = Math.round(infectedFraction(day, branch) * tissue.N);
    const target = Math.max(
      Math.round(vl * MAX_VIRUSES * 0.85),
      day < 2.2 ? 3 : 0,
    );
    let freeCount = 0;
    for (const v of viruses) if (v.state === 'free') freeCount++;

    // production: bud from infected cells, or arrive at the rim early on
    if (freeCount < target && rng() < dt * 14) {
      const ic = randomInfectedCell();
      if (ic >= 0 && rng() < 0.75) {
        const c = tissue.cells[ic].pos;
        const dir = new THREE.Vector3(rng() - 0.5, 0.2, rng() - 0.5).normalize();
        spawnVirus(c.clone().add(dir.multiplyScalar(0.5)).setY(EDGE_Y + 0.3), dir.multiplyScalar(1.2));
      } else {
        spawnVirus(sheetPoint(0.99), new THREE.Vector3((rng() - 0.5) * 0.4, 0, (rng() - 0.5) * 0.4));
      }
    }
    // clearance outpacing production: the surplus simply fades
    if (freeCount > target * 1.35 + 2) {
      for (const v of viruses) {
        if (v.state === 'free') { v.state = 'neutralized'; v.timer = 1.0; break; }
      }
    }

    for (let i = viruses.length - 1; i >= 0; i--) {
      const v = viruses[i];
      v.scale = Math.min(1, v.scale + dt * 2.2);
      v.spin += dt * 1.4;

      if (v.state === 'free') {
        // drift
        v.vel.x += (rng() - 0.5) * 1.6 * dt;
        v.vel.z += (rng() - 0.5) * 1.6 * dt;
        v.vel.y += (0.72 + Math.sin(t * 1.3 + v.spin) * 0.25 - v.pos.y) * dt * 1.4;
        v.vel.multiplyScalar(1 - 0.6 * dt);
        v.pos.addScaledVector(v.vel, dt);
        // keep inside the sheet
        const nx = v.pos.x / (tissue.radiusX * 1.05), nz = v.pos.z / (tissue.radiusZ * 1.05);
        const e = nx * nx + nz * nz;
        if (e > 1) {
          v.pos.x *= 0.98; v.pos.z *= 0.98;
          v.vel.x *= -0.5; v.vel.z *= -0.5;
        }
        // memory branch: antibodies are already waiting — tag on arrival
        if (branch === 'memory' && v.taggedDelay < 0) v.taggedDelay = 0.35 + rng() * 0.5;
        if (v.taggedDelay >= 0) {
          v.taggedDelay -= dt;
          if (v.taggedDelay <= 0) tagVirus(v);
        }
        // try to infect
        v.timer -= dt;
        if (v.timer <= 0) {
          v.timer = 0.7 + rng() * 1.4;
          if (infectedCount < cap && day > 0.05) {
            // sample a few nearby cells, pick the best receptor-bearing one
            let best = -1, bd = 1.3 * 1.3;
            for (let k = 0; k < 7; k++) {
              const ci = Math.floor(rng() * tissue.N);
              if (tissue.getState(ci) !== 0 || !tissue.receptorSet.has(ci)) continue;
              const d2 = tissue.cells[ci].pos.distanceToSquared(v.pos);
              if (d2 < bd) { bd = d2; best = ci; }
            }
            if (best >= 0) {
              v.state = 'bound';
              v.cell = best;
              v.timer = 1.3 + rng() * 0.8;
              if (!firstBound) firstBound = v;
            }
          }
        }
      } else if (v.state === 'bound') {
        // settle onto the receptor and turn in the lock
        const c = tissue.cells[v.cell].pos;
        tmpV.set(c.x, c.y + tissue.cells[v.cell].radius * 0.5 + 0.34, c.z);
        v.pos.lerp(tmpV, 1 - Math.pow(0.001, dt));
        v.timer -= dt;
        if (v.timer <= 0) {
          if (tissue.getState(v.cell) === 0) infectCell(v.cell);
          viruses.splice(i, 1);
          continue;
        }
      } else if (v.state === 'tagged') {
        // coated in antibody: drift, then neutralise
        v.vel.y += 0.5 * dt;
        v.pos.addScaledVector(v.vel, dt);
        v.timer -= dt;
        if (v.timer <= 0) { v.state = 'neutralized'; v.timer = 1.1; }
      } else if (v.state === 'neutralized') {
        v.pos.y += 0.85 * dt;
        v.pos.x += Math.sin(t * 2 + v.spin) * 0.2 * dt;
        v.scale = Math.max(0, v.scale - dt * 0.9);
        v.timer -= dt;
        if (v.timer <= 0 || v.scale <= 0.02) { viruses.splice(i, 1); continue; }
      }
    }
  }

  function tagVirus(v) {
    if (v.state !== 'free') return;
    v.state = 'tagged';
    v.timer = 0.6 + rng() * 0.7;
    if (!firstTagged) firstTagged = v;
  }

  // ---------------------------------------------------------- infected cells ---

  function updateInfectedCells(dt, vl, infl) {
    const stormy = branch === 'worsen' && day > 5.4;
    for (const [ci, rec] of cellEmit) {
      const st = tissue.getState(ci);
      if (st !== 2 && st !== 3) { cellEmit.delete(ci); infectedCount--; continue; }
      rec.emitT -= dt;
      rec.lifeT -= dt * (stormy ? 1.8 : 1);
      if (rec.hotT > 0) {
        rec.hotT -= dt;
        if (rec.hotT <= 0 && tissue.getState(ci) === 3) tissue.setState(ci, 2);
      }
      if (rec.emitT <= 0) {
        rec.emitT = (1.6 + rng() * 1.8) * clamp(1.6 - vl, 0.5, 1.6);
        const c = tissue.cells[ci].pos;
        const dir = new THREE.Vector3(rng() - 0.5, 0.3, rng() - 0.5).normalize();
        spawnVirus(c.clone().add(dir.clone().multiplyScalar(0.55)).setY(EDGE_Y + 0.25), dir.multiplyScalar(1.4));
        tissue.setState(ci, 3);
        rec.hotT = 0.7;
        // each budding also re-alarms the neighbourhood
        for (const j of tissue.neighbors[ci]) {
          if (tissue.getState(j) === 0) tissue.setState(j, 1);
          tissue.setAlarm(j, 0.8);
        }
        if (sigPool.length < MAX_SIGNALS && rng() < 0.7) addSignal(c, stormy);
      }
      if (rec.lifeT <= 0) burstCell(ci, stormy); // burns out / apoptosis
    }

    // storm damage creeps outward from the inflamed zone
    if (stormy) {
      const wantDamaged = Math.round(damagedFraction(day, branch) * tissue.N);
      if (damagedCount < wantDamaged && rng() < dt * 2.2 * infl) {
        // find a healthy cell next to an infected or damaged one
        for (let k = 0; k < 24; k++) {
          const ci = Math.floor(rng() * tissue.N);
          if (tissue.getState(ci) > 1) continue;
          let nearTrouble = false;
          for (const j of tissue.neighbors[ci]) {
            const st = tissue.getState(j);
            if (st === 2 || st === 3 || st === 4) { nearTrouble = true; break; }
          }
          if (nearTrouble) {
            tissue.setState(ci, 4);
            damagedCount++;
            break;
          }
        }
      }
    }
  }

  // ------------------------------------------------------------ immune cells ---

  function updateAgents(dt) {
    const stormy = branch === 'worsen' && day > 5.4;
    for (let i = agents.length - 1; i >= 0; i--) {
      const a = agents[i];
      a.life += dt;
      a.cd = Math.max(0, a.cd - dt);
      // fade in / out
      const targetScale = a.state === 'leaving' ? 0 : 1;
      const s = a.obj.scale.x + (targetScale - a.obj.scale.x) * Math.min(1, dt * 3);
      a.obj.scale.setScalar(Math.max(0.001, s));
      if (a.state === 'leaving' && s < 0.05) { removeAgent(a); continue; }

      const wander = (speedScale = 1) => {
        a.heading += (rng() - 0.5) * 2.4 * dt;
        tmpV.set(Math.cos(a.heading), 0, Math.sin(a.heading));
        a.vel.lerp(tmpV.multiplyScalar(a.speed * speedScale), Math.min(1, dt * 2));
      };
      const moveTo = (target, speedScale = 1) => {
        tmpV.copy(target).sub(a.pos);
        const dist = tmpV.length();
        if (dist > 0.001) tmpV.multiplyScalar(1 / dist);
        a.vel.lerp(tmpV.multiplyScalar(a.speed * speedScale), Math.min(1, dt * 3));
        return dist;
      };
      const keepInside = () => {
        const nx = a.pos.x / (tissue.radiusX * 0.95), nz = a.pos.z / (tissue.radiusZ * 0.95);
        const e = nx * nx + nz * nz;
        if (e > 1) {
          a.heading += Math.PI * (0.6 + rng() * 0.8);
          a.pos.x *= 0.985; a.pos.z *= 0.985;
        }
      };

      switch (a.kind) {
        case 'macrophage': {
          // eat the nearest free virus or debris
          let bestV = null, bd = 1.6 * 1.6;
          for (const v of viruses) {
            if (v.state !== 'free' && v.state !== 'tagged') continue;
            const d2 = v.pos.distanceToSquared(a.pos);
            if (d2 < bd) { bd = d2; bestV = v; }
          }
          if (bestV) {
            const dist = moveTo(bestV.pos, 1.15);
            if (dist < 0.55) {
              const vi = viruses.indexOf(bestV);
              if (vi >= 0) viruses.splice(vi, 1);
              a.obj.scale.setScalar(1.25); // a swallow
              addSignal(bestV.pos, stormy);
            }
          } else wander();
          break;
        }
        case 'neutrophil': {
          wander(1.2);
          if (day > 2 && rng() < dt * 0.5) addSignal(a.pos, stormy);
          break;
        }
        case 'dendritic': {
          // the courier: visit an infected cell, run to the rim ("the lymph
          // node"), report, and come back
          a.timer -= dt;
          if (a.state === 'wander') {
            const ic = nearestInfectedCell(a.pos);
            if (ic >= 0 && a.timer <= 0) {
              a.state = 'toCell';
              a.targetCell = ic;
              a.timer = 6;
            } else wander(0.7);
          } else if (a.state === 'toCell') {
            const c = tissue.cells[a.targetCell].pos;
            const dist = moveTo(tmpV.set(c.x, EDGE_Y, c.z), 1);
            if (dist < 0.7 || a.timer <= 0) {
              a.state = 'toRim';
              a.timer = 7;
              addRing(new THREE.Vector3(c.x, 0.4, c.z), 1.6);
            }
          } else if (a.state === 'toRim') {
            const rim = sheetPoint(0.99);
            rim.y = EDGE_Y;
            const dist = moveTo(rim, 1.1);
            if (dist < 1.2 || a.timer <= 0) {
              a.state = 'report';
              a.timer = 1.6;
            }
          } else if (a.state === 'report') {
            a.vel.multiplyScalar(1 - 3 * dt);
            if (rng() < dt * 6) addSignal(a.pos, false);
            if (a.timer <= 0) { a.state = 'wander'; a.timer = 2 + rng() * 3; }
          }
          break;
        }
        case 'tcell': case 'tkiller': {
          if (a.cd > 0) { wander(0.6); break; }
          const ic = nearestInfectedCell(a.pos);
          if (ic < 0) { wander(); break; }
          if (a.state !== 'engage') {
            const c = tissue.cells[ic].pos;
            const dist = moveTo(tmpV.set(c.x, EDGE_Y - 0.1, c.z), 1.1);
            a.targetCell = ic;
            if (dist < 0.75) {
              a.state = 'engage';
              a.timer = 1.15;
              if (!engagedT) engagedT = a;
            }
          } else {
            // the kill: lock on, then the infected cell comes apart
            a.vel.multiplyScalar(1 - 4 * dt);
            a.timer -= dt;
            a.obj.scale.setScalar(1 + 0.25 * Math.sin(t * 14));
            if (a.timer <= 0) {
              if (tissue.getState(a.targetCell) === 2 || tissue.getState(a.targetCell) === 3) {
                burstCell(a.targetCell, stormy);
              }
              a.state = 'wander';
              a.cd = 1.4;
              a.obj.scale.setScalar(1);
              engagedT = null;
            }
          }
          break;
        }
        case 'plasma': {
          // the antibody factory: drift slowly, launch Ys at free virus
          wander(0.5);
          a.emitT -= dt;
          if (a.emitT <= 0) {
            const imm = immune(day, branch);
            a.emitT = clamp(1.7 / (0.25 + imm), 0.28, 3.2);
            let bestV = null, bd = Infinity;
            for (const v of viruses) {
              if (v.state !== 'free') continue;
              const d2 = v.pos.distanceToSquared(a.pos);
              if (d2 < bd) { bd = d2; bestV = v; }
            }
            if (bestV && antibodies.length < MAX_ANTIBODIES) {
              antibodies.push({
                pos: a.pos.clone().add(new THREE.Vector3(0, 0.4, 0)),
                vel: new THREE.Vector3(),
                target: bestV, state: 'fly',
                offset: new THREE.Vector3((rng() - 0.5) * 0.5, 0.3 + rng() * 0.3, (rng() - 0.5) * 0.5),
                spin: rng() * Math.PI * 2,
              });
            }
          }
          break;
        }
      }

      keepInside();
      a.pos.addScaledVector(a.vel, dt);
      a.pos.y = EDGE_Y + Math.sin(a.life * 1.7 + a.heading) * 0.08;
      a.obj.position.copy(a.pos);
      a.obj.rotation.y += dt * 0.3;
    }
  }

  // ------------------------------------------------------------- antibodies ---

  function updateAntibodies(dt) {
    for (let i = antibodies.length - 1; i >= 0; i--) {
      const ab = antibodies[i];
      const v = ab.target;
      if (!v || v.state === 'neutralized' || viruses.indexOf(v) < 0) {
        antibodies.splice(i, 1);
        continue;
      }
      if (ab.state === 'fly') {
        tmpV.copy(v.pos).add(ab.offset).sub(ab.pos);
        const dist = tmpV.length();
        if (dist < 0.3) {
          ab.state = 'stuck';
          if (v.state === 'free') tagVirus(v);
        } else {
          tmpV.multiplyScalar(1 / dist);
          ab.vel.lerp(tmpV.multiplyScalar(7), Math.min(1, dt * 4));
          ab.pos.addScaledVector(ab.vel, dt);
        }
      } else {
        // stuck on the particle, riding it
        ab.pos.copy(v.pos).add(ab.offset);
      }
    }
  }

  // ------------------------------------------------------- signals & effects ---

  function updateSignals(dt, infl) {
    // infected cells keep sparking; the storm turns the sparks to fire
    for (let i = sigPool.length - 1; i >= 0; i--) {
      const s = sigPool[i];
      s.life -= dt;
      if (s.life <= 0) { sigPool.splice(i, 1); continue; }
      s.pos.addScaledVector(s.vel, dt);
      s.vel.y += 0.25 * dt;
    }
    const posAttr = signals.geo.attributes.position;
    const n = Math.min(sigPool.length, MAX_SIGNALS);
    for (let i = 0; i < n; i++) {
      posAttr.setXYZ(i, sigPool[i].pos.x, sigPool[i].pos.y, sigPool[i].pos.z);
    }
    posAttr.needsUpdate = true;
    signals.geo.setDrawRange(0, n);
    tmpC.lerpColors(C_SIGNAL, C_CYTOKINE, clamp(infl * 1.2 - 0.15, 0, 1));
    signals.mat.color.copy(tmpC);
    signals.mat.opacity = 0.55 + 0.35 * clamp(infl, 0, 1);
  }

  function updateRings(dt) {
    for (let i = ringPool.length - 1; i >= 0; i--) {
      const r = ringPool[i];
      r.life -= dt;
      r.r += dt * 2.4;
      if (r.life <= 0 || r.r > r.maxR) ringPool.splice(i, 1);
    }
    const n = Math.min(ringPool.length, MAX_RINGS);
    for (let i = 0; i < n; i++) {
      const r = ringPool[i];
      tmpS.setScalar(Math.max(0.001, r.r));
      tmpM.compose(r.pos, tmpQ.identity(), tmpS);
      rings.mesh.setMatrixAt(i, tmpM);
      // additive blending: fade by darkening the instance colour
      tmpC.copy(signals.mat.color).multiplyScalar(clamp(r.life / r.maxLife, 0, 1) * 0.7);
      rings.mesh.setColorAt(i, tmpC);
    }
    rings.mesh.count = n;
    rings.mesh.instanceMatrix.needsUpdate = true;
    if (rings.mesh.instanceColor) rings.mesh.instanceColor.needsUpdate = true;
  }

  function updateDebris(dt) {
    for (let i = debrisPool.length - 1; i >= 0; i--) {
      const d = debrisPool[i];
      d.life -= dt;
      if (d.life <= 0) { debrisPool.splice(i, 1); continue; }
      d.vel.y -= 3.2 * dt;
      d.pos.addScaledVector(d.vel, dt);
      if (d.pos.y < 0.22) {
        d.pos.y = 0.22;
        d.vel.y *= -0.3;
        d.vel.x *= 0.82; d.vel.z *= 0.82;
      }
      d.spin += dt * 3;
    }
    const n = Math.min(debrisPool.length, MAX_DEBRIS);
    for (let i = 0; i < n; i++) {
      const d = debrisPool[i];
      tmpQ.setFromAxisAngle(new THREE.Vector3(0.3, 1, 0.2).normalize(), d.spin);
      tmpS.setScalar(clamp(d.life / d.maxLife, 0.05, 1));
      tmpM.compose(d.pos, tmpQ, tmpS);
      debris.mesh.setMatrixAt(i, tmpM);
    }
    debris.mesh.count = n;
    debris.mesh.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------ instanced painting ---

  function paintViruses() {
    const n = Math.min(viruses.length, MAX_VIRUSES);
    for (let i = 0; i < n; i++) {
      const v = viruses[i];
      tmpQ.setFromAxisAngle(new THREE.Vector3(0.4, 1, 0.1).normalize(), v.spin);
      tmpS.setScalar(Math.max(0.001, v.scale));
      tmpM.compose(v.pos, tmpQ, tmpS);
      virusField.mesh.setMatrixAt(i, tmpM);
      tmpC.lerpColors(C_VIRUS, C_TAGGED, v.state === 'free' || v.state === 'bound' ? 0 : 1);
      virusField.mesh.setColorAt(i, tmpC);
    }
    virusField.mesh.count = n;
    virusField.mesh.instanceMatrix.needsUpdate = true;
    if (virusField.mesh.instanceColor) virusField.mesh.instanceColor.needsUpdate = true;
  }

  function paintAntibodies() {
    const n = Math.min(antibodies.length, MAX_ANTIBODIES);
    for (let i = 0; i < n; i++) {
      const ab = antibodies[i];
      tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ab.spin + t * (ab.state === 'fly' ? 3 : 0.6));
      tmpS.setScalar(1);
      tmpM.compose(ab.pos, tmpQ, tmpS);
      abField.mesh.setMatrixAt(i, tmpM);
    }
    abField.mesh.count = n;
    abField.mesh.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------- storm mood ---

  function updateStormMood(dt, infl) {
    const stormy = branch === 'worsen' && day > 5.2;
    const level = stormy ? clamp((infl - 0.35) / 0.65, 0, 1) : 0;
    scene.stormLight.intensity = level * 3.2 * (0.7 + 0.3 * Math.sin(t * 2.4));
    const fog = scene.scene.fog;
    fog.color.set(BG_FOG).lerp(STORM_FOG, level * 0.75);
    scene.scene.background.copy(fog.color);
  }
  const BG_FOG = new THREE.Color(0x1a0d10);
  const STORM_FOG = new THREE.Color(0x33100c);

  // ---------------------------------------------------------------- reseed ---

  function reseed(newDay) {
    day = clamp(newDay, 0, DAY_MAX);
    // clear everything
    for (const a of [...agents]) removeAgent(a);
    viruses.length = 0; antibodies.length = 0; sigPool.length = 0;
    ringPool.length = 0; debrisPool.length = 0;
    cellEmit.clear();
    infectedCount = 0; damagedCount = 0;
    firstBound = null; engagedT = null; firstTagged = null;
    tissue.resetStates();

    const vl = viralLoad(day, branch);
    const inf = inflammation(day, branch);

    // tissue states, deterministically from the curves
    const wantInf = Math.round(infectedFraction(day, branch) * tissue.N);
    const wantDmg = Math.round(damagedFraction(day, branch) * tissue.N);
    let placed = 0;
    for (const ci of tissue.infectOrder) {
      if (placed >= wantInf) break;
      const hot = rng() < 0.35;
      tissue.setState(ci, hot ? 3 : 2);
      placed++;
      infectedCount++;
      cellEmit.set(ci, { emitT: 0.8 + rng() * 2.2, lifeT: 14 + rng() * 20, hotT: hot ? 0.5 : 0 });
    }
    damagedCount = 0;
    let dPlaced = 0;
    for (let k = tissue.infectOrder.length - 1; k >= 0 && dPlaced < wantDmg; k--) {
      const ci = tissue.infectOrder[k];
      if (tissue.getState(ci) === 0) { tissue.setState(ci, 4); damagedCount++; dPlaced++; }
    }
    // alarms around the infected
    for (let i = 0; i < tissue.N; i++) {
      if (tissue.getState(i) === 0) {
        for (const j of tissue.neighbors[i]) {
          const st = tissue.getState(j);
          if (st === 2 || st === 3) { tissue.setState(i, 1); tissue.setAlarm(i, 0.8); break; }
        }
      }
    }

    // agents and viruses up to their curve targets
    syncAgents(10); // a big dt so the population snaps to target
    for (const a of agents) {
      a.obj.scale.setScalar(1);
      a.state = 'wander';
      a.pos.copy(a.obj.position);
    }
    const target = Math.max(Math.round(vl * MAX_VIRUSES * 0.85), day < 2.2 ? 3 : 0);
    for (let i = 0; i < target; i++) {
      const ic = randomInfectedCell();
      let v;
      if (ic >= 0 && rng() < 0.7) {
        const c = tissue.cells[ic].pos;
        v = spawnVirus(c.clone().add(new THREE.Vector3((rng() - 0.5), 0.4, (rng() - 0.5))).setY(EDGE_Y + 0.3));
      } else {
        v = spawnVirus(sheetPoint(0.95));
      }
      if (v) v.scale = 1; // reseeded particles are already grown
    }
    // pre-existing antibody tags in the memory branch: most incoming
    // particles are already coated when the story is paused mid-meeting
    if (branch === 'memory') {
      for (const v of viruses) {
        v.taggedDelay = 0.3 + rng() * 0.6;
        if (rng() < 0.65) {
          v.state = 'tagged';
          v.timer = 0.6 + rng() * 0.7;
          if (!firstTagged) firstTagged = v;
        }
      }
    }
    tissue.paint(0.5);
    paintViruses();
    paintAntibodies();
  }

  // ---------------------------------------------------------------- update ---

  function update(dt) {
    t += dt;
    const vl = viralLoad(day, branch);
    const imm = immune(day, branch);
    const infl = inflammation(day, branch);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);

    syncAgents(dt);
    updateViruses(dt, vl);
    updateInfectedCells(dt, vl, infl);
    updateAgents(dt);
    updateAntibodies(dt);
    updateSignals(dt, infl);
    updateRings(dt);
    updateDebris(dt);
    updateStormMood(dt, infl);

    tissue.decayAlarms(dt);
    tissue.paint(pulse);
    paintViruses();
    paintAntibodies();

    return { vl, imm, infl, pulse };
  }

  // ------------------------------------------------------------- annotations ---

  function anchors() {
    const phase = phaseFor(day, branch).id;
    const out = [];
    const alive = (v) => v && viruses.indexOf(v) >= 0;
    if (phase === 'exposure') {
      if (alive(firstBound)) out.push({ text: 'a spike turns in the ACE2 lock', get: () => firstBound.pos });
      else out.push({ text: 'the droplet lands — a handful of particles', get: () => viruses.length ? viruses[0].pos : null });
    } else if (phase === 'innate') {
      const ic = nearestInfectedCell(new THREE.Vector3());
      if (ic >= 0) out.push({ text: 'interferon — the earliest alarm', get: () => tissue.cells[ic].pos });
      const mac = agents.find((a) => a.kind === 'macrophage');
      if (mac) out.push({ text: 'macrophage: eats anything that looks wrong', get: () => mac.pos });
    } else if (phase === 'adaptive') {
      if (engagedT) out.push({ text: 'CD8 T cell destroys the infected cell', get: () => engagedT.pos });
      if (alive(firstTagged)) out.push({ text: 'antibodies tag free virus', get: () => firstTagged.pos });
      else if (agents.some((a) => a.kind === 'plasma')) {
        const p = agents.find((a) => a.kind === 'plasma');
        out.push({ text: 'plasma cell: an antibody factory', get: () => p.pos });
      }
    } else if (phase === 'turning') {
      const rise = viruses.find((v) => v.state === 'neutralized' || v.state === 'tagged');
      if (rise) out.push({ text: 'tagged, neutralised, carried off', get: () => rise.pos });
      else out.push({ text: 'the tide turns — production falls below clearance', get: () => new THREE.Vector3(0, 1.2, 0) });
    } else if (phase === 'clearing') {
      const garrison = agents.find((a) => a.kind === 'tcell' || a.kind === 'tkiller');
      if (garrison) out.push({ text: 'memory cells — the standing garrison', get: () => garrison.pos });
    } else if (phase === 'storm' || phase === 'critical') {
      out.push({ text: 'cytokine storm — the alarm becomes the disease', get: () => new THREE.Vector3(0, 1.4, 0) });
      if (phase === 'critical') out.push({ text: 'air sacs filling — oxygen falling', get: () => new THREE.Vector3(4.5, 0.9, -3) });
    } else if (phase === 'memory') {
      const tagged = viruses.find((v) => v.state === 'tagged' || v.state === 'neutralized');
      if (tagged) out.push({ text: 'met within hours — tagged before it spreads', get: () => tagged.pos });
    }
    return out.slice(0, 2);
  }

  // ------------------------------------------------------------------ public ---

  return {
    group,
    update,
    reseed,
    anchors,
    get day() { return day; },
    set day(v) { day = clamp(v, 0, DAY_MAX); },
    get branch() { return branch; },
    setBranch(b) { branch = b; reseed(day); },
    counts() {
      return {
        viruses: viruses.length,
        infected: infectedCount,
        agents: agents.length,
        antibodies: antibodies.length,
      };
    },
    dispose() {
      for (const a of [...agents]) removeAgent(a);
      scene.scene.remove(group);
      virusField.geo.dispose(); virusField.mat.dispose();
      abField.geo.dispose(); abField.mat.dispose();
      signals.geo.dispose(); signals.mat.dispose();
      rings.geo.dispose(); rings.mat.dispose();
      debris.geo.dispose(); debris.mat.dispose();
    },
  };
}