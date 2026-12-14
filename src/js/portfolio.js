import * as THREE from 'three';
import { initMobileNav } from './mobile-nav.js';

function initArchitectural3DScene() {
  const canvas = document.getElementById('portfolio-3d-canvas');
  if (!canvas) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  const scene = new THREE.Scene();
  const baseCamY = 6.5;
  const baseCamZ = 25;
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 220);
  camera.position.set(0, baseCamY, baseCamZ);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  // Architectural Blueprint Grid Floor
  const grid = new THREE.GridHelper(70, 35, 0xff1e1e, 0x1e293b);
  grid.position.y = -7;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  scene.add(grid);

  // Root group for parallax & orbital skyline
  const archGroup = new THREE.Group();
  scene.add(archGroup);

  const wireMatPrimary = new THREE.MeshBasicMaterial({
    color: 0xff1e1e,
    wireframe: true,
    transparent: true,
    opacity: 0.26
  });

  const wireMatSlate = new THREE.MeshBasicMaterial({
    color: 0x64748b,
    wireframe: true,
    transparent: true,
    opacity: 0.24
  });

  // Central Geodesic Core
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 1), wireMatSlate);
  archGroup.add(coreMesh);

  const outerMesh = new THREE.Mesh(new THREE.OctahedronGeometry(5.4, 0), wireMatPrimary);
  archGroup.add(outerMesh);

  // Tilted Orbital Data Rings
  const ringConfigs = [
    { radius: 7.4, tube: 0.04, color: 0xff1e1e, opacity: 0.32, rx: 1.15, rz: 0.35, speed: 0.18 },
    { radius: 9.2, tube: 0.035, color: 0x94a3b8, opacity: 0.22, rx: -0.9, rz: 0.6, speed: -0.13 },
    { radius: 11.2, tube: 0.03, color: 0xff4d4d, opacity: 0.16, rx: 0.55, rz: -0.8, speed: 0.09 }
  ];

  const orbitalRings = ringConfigs.map((cfg) => {
    const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 8, 72);
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: cfg.opacity
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = cfg.rx;
    ring.rotation.z = cfg.rz;
    archGroup.add(ring);
    return { mesh: ring, speed: cfg.speed };
  });

  // Procedural Obsidian-Glass & Wireframe Architectural Skyline Towers
  const obsidianGlassMat = new THREE.MeshBasicMaterial({
    color: 0x090b12,
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  });
  const towerEdgeSlate = new THREE.LineBasicMaterial({
    color: 0x475569,
    transparent: true,
    opacity: 0.42
  });
  const towerEdgeCrimson = new THREE.LineBasicMaterial({
    color: 0xff1e1e,
    transparent: true,
    opacity: 0.38
  });

  const towerSpecs = [
    { x: -13.5, z: -6, w: 2.1, h: 12, d: 2.1, accent: true },
    { x: 13.5, z: -6, w: 2.1, h: 13, d: 2.1, accent: true },
    { x: -17.5, z: -13, w: 2.8, h: 16, d: 2.8, accent: false },
    { x: 17.5, z: -13, w: 2.6, h: 15, d: 2.6, accent: false },
    { x: -9.5, z: -15, w: 2.2, h: 11, d: 2.2, accent: false },
    { x: 9.5, z: -15, w: 2.2, h: 12.5, d: 2.2, accent: false },
    { x: -21, z: -3, w: 1.9, h: 9.5, d: 1.9, accent: false },
    { x: 21, z: -3, w: 1.9, h: 10.5, d: 1.9, accent: false },
    { x: -15, z: 4.5, w: 1.7, h: 8, d: 1.7, accent: false },
    { x: 15, z: 4.5, w: 1.7, h: 8.5, d: 1.7, accent: false }
  ];

  towerSpecs.forEach((spec) => {
    const boxGeo = new THREE.BoxGeometry(spec.w, spec.h, spec.d);
    const tower = new THREE.Mesh(boxGeo, obsidianGlassMat);
    tower.position.set(spec.x, -7 + spec.h * 0.5, spec.z);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeo),
      spec.accent ? towerEdgeCrimson : towerEdgeSlate
    );
    tower.add(edges);
    archGroup.add(tower);
  });

  // Subtle Vertex Starfield / Lattice
  const starCount = 200;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const idx = i * 3;
    starPositions[idx] = (Math.random() - 0.5) * 64;
    starPositions[idx + 1] = (Math.random() - 0.35) * 32;
    starPositions[idx + 2] = (Math.random() - 0.5) * 52 - 6;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x94a3b8,
    size: 0.12,
    transparent: true,
    opacity: 0.48
  });
  const starField = new THREE.Points(starGeo, starMat);
  archGroup.add(starField);

  // Mousemove Parallax
  let targetX = 0;
  let targetY = 0;
  window.addEventListener('mousemove', (e) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // Scroll-Linked Camera Depth (rAF-throttled)
  let scrollProgress = 0;
  let scrollRafPending = false;
  const updateScrollProgress = () => {
    scrollRafPending = false;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
  };
  updateScrollProgress();

  window.addEventListener('scroll', () => {
    if (!scrollRafPending) {
      scrollRafPending = true;
      requestAnimationFrame(updateScrollProgress);
    }
  }, { passive: true });

  let animRafId = null;
  const animate = () => {
    if (document.hidden) {
      animRafId = null;
      return;
    }
    animRafId = requestAnimationFrame(animate);

    const t = performance.now() * 0.001;

    coreMesh.rotation.y = t * 0.12;
    coreMesh.rotation.x = t * 0.06;
    outerMesh.rotation.y = -t * 0.08;
    outerMesh.rotation.z = t * 0.05;

    for (let i = 0; i < orbitalRings.length; i++) {
      orbitalRings[i].mesh.rotation.y = t * orbitalRings[i].speed;
    }

    starField.rotation.y = t * 0.015;

    // Smooth mouse parallax
    archGroup.position.x += (targetX * 1.4 - archGroup.position.x) * 0.04;
    archGroup.position.y += (-targetY * 0.9 - archGroup.position.y) * 0.04;
    archGroup.rotation.y += (targetX * 0.06 - archGroup.rotation.y) * 0.03;

    // Smooth scroll-linked camera depth
    const desiredCamZ = baseCamZ - scrollProgress * 10.5;
    const desiredCamY = baseCamY - scrollProgress * 4.2;
    camera.position.z += (desiredCamZ - camera.position.z) * 0.06;
    camera.position.y += (desiredCamY - camera.position.y) * 0.06;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  };

  animate();

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && animRafId === null) {
      animate();
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  }, { passive: true });
}

function init3DCardTilt() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || window.innerWidth <= 768) return;

  document.querySelectorAll('.p-card, .p-app-card').forEach((card) => {
    let rafId = null;
    let rx = 0;
    let ry = 0;

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      rx = y * -8;
      ry = x * 8;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        });
      }
    }, { passive: true });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

function initArchitectureTabs() {
  const tabs = document.querySelectorAll('.p-arch-tab');
  const panels = document.querySelectorAll('.p-arch-panel');
  if (!tabs.length || !panels.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      panels.forEach((panel) => {
        const match = panel.dataset.panel === target;
        panel.classList.toggle('is-active', match);
        panel.hidden = !match;
      });
    });
  });
}

function initCopyEmail() {
  const btn = document.getElementById('copy-email-btn');
  if (!btn) return;

  let resetTimer = null;
  btn.addEventListener('click', async () => {
    const email = btn.dataset.email || 'anbuselvan1613@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const input = document.createElement('input');
      input.value = email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }

    btn.textContent = 'Copied!';
    btn.classList.add('is-copied');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      btn.textContent = 'Copy Email';
      btn.classList.remove('is-copied');
    }, 2000);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initArchitectural3DScene();
  init3DCardTilt();
  initArchitectureTabs();
  initCopyEmail();
});
