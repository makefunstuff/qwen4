// materials.js — the house palette, as three.js materials.
// Every material a model uses is registered in kit.all so the stage can
// dispose of it cleanly when the plate is turned.

import * as THREE from 'three';

export const PALETTE = {
  pearl: 0xefe6d0, // aged ivory — envelopes, capsids
  bone: 0xf6f0e1, // pale bone — stalks, fibres
  ink: 0x37322b, // printing ink
  graphite: 0x2e2a24, // dark mechanical parts
  oxblood: 0x8a332c, // the house accent — spike heads
  brass: 0xa8842c, // gilding — metals, lattices
  green: 0x35543f, // bottle green — nucleic acids
};

export function makeKit() {
  const all = [];
  const std = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    all.push(m);
    return m;
  };
  return {
    all,
    pearl: std({ color: PALETTE.pearl, roughness: 0.52, metalness: 0.05 }),
    bone: std({ color: PALETTE.bone, roughness: 0.42, metalness: 0.02 }),
    ink: std({ color: PALETTE.ink, roughness: 0.6, metalness: 0.2, flatShading: true }),
    graphite: std({ color: PALETTE.graphite, roughness: 0.55, metalness: 0.25 }),
    oxblood: std({ color: PALETTE.oxblood, roughness: 0.45, metalness: 0.08 }),
    brass: std({ color: PALETTE.brass, roughness: 0.3, metalness: 0.85 }),
    green: std({ color: PALETTE.green, roughness: 0.5, metalness: 0.12 }),
    /** Register a bespoke material (element colours and the like). */
    custom(opts) {
      return std(opts);
    },
    /** A translucent wire lattice drawn over a solid — the protein-lattice look. */
    lattice(color = PALETTE.brass, opacity = 0.4) {
      const m = new THREE.MeshBasicMaterial({
        color,
        wireframe: true,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      m.userData.lattice = true; // X-ray mode leaves these alone
      all.push(m);
      return m;
    },
  };
}