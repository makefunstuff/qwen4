// scene.js — the reading room: one renderer, one camera, one plate of light.
// Models are fitted automatically from their bounding sphere, so a 300 nm rod
// and a 0.3 nm molecule share the same frame.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DEFAULT_DIR = new THREE.Vector3(0.85, 0.42, 1.4).normalize();

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400);

  // A studio environment, so brass and pearl have something to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xfff2dc, 2.0);
  key.position.set(5, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe8f0, 0.7);
  rim.position.set(-6, -3, -5);
  scene.add(rim);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.1;

  let current = null;
  let fitRadius = 1;
  let anim = null;
  let inView = true;

  function fitDistance() {
    return (fitRadius / Math.sin((camera.fov * Math.PI) / 360)) * 1.12;
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);

  function disposeGroup(g) {
    const geos = new Set();
    const mats = new Set();
    g.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
      }
    });
    for (const geo of geos) geo.dispose();
    for (const m of mats) m.dispose();
  }

  function setModel(group) {
    if (current) {
      scene.remove(current);
      disposeGroup(current);
    }
    current = group;
    scene.add(group);

    const sphere = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere());
    fitRadius = sphere.radius || 1;
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).addScaledVector(DEFAULT_DIR, fitDistance());
    controls.minDistance = fitRadius * 1.15;
    controls.maxDistance = fitRadius * 7;
    camera.near = Math.max(0.02, fitDistance() - fitRadius * 2.5);
    camera.far = fitDistance() + fitRadius * 8;
    camera.updateProjectionMatrix();

    // the entrance: ease out of nothing, like a plate being set under the lens
    group.scale.setScalar(0.001);
    anim = { start: performance.now(), dur: 620 };
    resize();
  }

  function resetView() {
    camera.position.copy(controls.target).addScaledVector(DEFAULT_DIR, fitDistance());
  }

  function setWireframe(on) {
    if (!current) return;
    current.traverse((o) => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m.userData.lattice) continue; // lattice overlays are already wire
        if ('wireframe' in m) m.wireframe = on;
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resize();
  });
  new IntersectionObserver(
    (entries) => {
      for (const e of entries) inView = e.isIntersecting;
    },
    { threshold: 0.01 },
  ).observe(canvas);

  renderer.setAnimationLoop((now) => {
    if (document.hidden || !inView) return;
    if (anim && current) {
      const t = Math.min(1, (now - anim.start) / anim.dur);
      const e = 1 - Math.pow(1 - t, 3); // cubic ease-out
      current.scale.setScalar(0.001 + 0.999 * e);
      if (t >= 1) {
        current.scale.setScalar(1);
        anim = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  });

  return { renderer, scene, camera, controls, setModel, resetView, setWireframe };
}