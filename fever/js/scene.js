// scene.js — the room: one renderer, one camera, warm interior light.
//
// The frame is a 3/4 view over the tissue sheet. Fog gives the depth of
// being inside a body; the camera drifts slowly unless the user takes hold.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const BG = 0x1a0d10; // deep maroon-black, the interior

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 26, 60);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(0, 13.5, 16.5);

  // --- light: warm key from above, cool fill, tissue ambience --------------
  const hemi = new THREE.HemisphereLight(0xffd9c4, 0x3a1518, 0.75);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe3c8, 2.2);
  key.position.set(6, 14, 8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x8fb4d9, 0.5);
  fill.position.set(-8, 6, -6);
  scene.add(fill);
  // the storm light: a red pulse that swells in the worsening branch
  const storm = new THREE.PointLight(0xff3b1f, 0, 40, 1.6);
  storm.position.set(0, 5, 0);
  scene.add(storm);

  // --- controls -------------------------------------------------------------
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.4, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 38;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = 1.25;

  let userHold = false;
  let drift = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.addEventListener('start', () => { userHold = true; });
  controls.addEventListener('end', () => { userHold = false; });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let inView = true;
  new IntersectionObserver((es) => { for (const e of es) inView = e.isIntersecting; },
    { threshold: 0.01 }).observe(canvas);

  const baseAzimuth = Math.atan2(camera.position.x, camera.position.z);
  const baseRadius = Math.hypot(camera.position.x, camera.position.z);
  const baseY = camera.position.y;

  /** Slow orbital drift when nobody is holding the view. */
  function updateCamera(dt, now) {
    if (!userHold && !reduced) {
      drift += dt * 0.05;
      const az = baseAzimuth + Math.sin(drift) * 0.22;
      const r = baseRadius + Math.sin(drift * 0.7) * 0.8;
      camera.position.x = Math.sin(az) * r;
      camera.position.z = Math.cos(az) * r;
      camera.position.y = baseY + Math.sin(drift * 0.5) * 0.5;
    }
    controls.update();
  }

  function render() {
    if (document.hidden || !inView) return;
    renderer.render(scene, camera);
  }

  return { renderer, scene, camera, controls, stormLight: storm, updateCamera, render, resize };
}