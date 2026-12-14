/**
 * PRIME X — 60fps Canvas 2D Cinematic Motion-Graphics Opening
 * Peaceful -> Crimson Storm -> 3-Stage Choreographed Anamorphic Finale (~1.6s)
 * Constraints: dpr <= 1.5, pauses on document.hidden, zero getBoundingClientRect() in loop.
 */

let canvas = null;
let ctx = null;
let rafId = null;
let isRunning = false;
let width = 0;
let height = 0;
let dpr = 1;

let tension = 0; // 0 (peaceful) -> 1 (crimson storm)
let unlockState = {
  active: false,
  startTime: 0,
  duration: 1600, // ~1.6s choreographed finale
  onComplete: null,
  completed: false,
};

const CLOUD_COUNT = 6;
const GRASS_COUNT = 68;
const FIREFLY_COUNT = 24;
const BUTTERFLY_COUNT = 6;
const EMBER_COUNT = 38;
const SHARD_COUNT = 34;
const GOD_RAY_COUNT = 5;

const clouds = [];
const grassBlades = [];
const fireflies = [];
const butterflies = [];
const embers = [];
const shatterShards = [];
const godRays = [];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function initSceneEntities() {
  godRays.length = 0;
  for (let i = 0; i < GOD_RAY_COUNT; i++) {
    godRays.push({
      angleOffset: -0.35 + i * 0.19,
      width: 55 + i * 24,
      speed: 0.25 + i * 0.08,
      phase: i * 1.3,
    });
  }

  clouds.length = 0;
  for (let i = 0; i < CLOUD_COUNT; i++) {
    clouds.push({
      x: Math.random() * width,
      y: height * (0.1 + Math.random() * 0.28),
      scale: 0.75 + Math.random() * 0.85,
      speed: 0.14 + Math.random() * 0.22,
      alpha: 0.34 + Math.random() * 0.28,
    });
  }

  grassBlades.length = 0;
  for (let i = 0; i < GRASS_COUNT; i++) {
    grassBlades.push({
      x: (i / (GRASS_COUNT - 1)) * width + (Math.random() - 0.5) * 14,
      h: 42 + Math.random() * 76,
      lean: (Math.random() - 0.5) * 18,
      phase: Math.random() * Math.PI * 2,
      width: 2 + Math.random() * 2.4,
    });
  }

  fireflies.length = 0;
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    fireflies.push({
      x: Math.random() * width,
      y: height * (0.45 + Math.random() * 0.46),
      vx: (Math.random() - 0.5) * 0.45,
      vy: -0.15 - Math.random() * 0.35,
      radius: 1.5 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  butterflies.length = 0;
  for (let i = 0; i < BUTTERFLY_COUNT; i++) {
    butterflies.push({
      x: Math.random() * width,
      y: height * (0.35 + Math.random() * 0.42),
      vx: (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55),
      vy: (Math.random() - 0.5) * 0.35,
      size: 6 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
      hue: i % 2 === 0 ? '#fde68a' : '#fca5a5',
    });
  }

  embers.length = 0;
  for (let i = 0; i < EMBER_COUNT; i++) {
    embers.push({
      x: Math.random() * width,
      y: height + Math.random() * 80,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -(1.8 + Math.random() * 3.4),
      size: 1.3 + Math.random() * 2.2,
      len: 8 + Math.random() * 18,
      alpha: 0.45 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function spawnDestructionBurst() {
  shatterShards.length = 0;
  const cx = width * 0.5;
  const cy = height * 0.5;
  for (let i = 0; i < SHARD_COUNT; i++) {
    const angle = (Math.PI * 2 * i) / SHARD_COUNT + (Math.random() - 0.5) * 0.22;
    const speed = 5 + Math.random() * 14;
    shatterShards.push({
      x: cx + (Math.random() - 0.5) * 30,
      y: cy + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 14 + Math.random() * 32,
      skew: 0.4 + Math.random() * 0.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      alpha: 0.95,
      isCrimson: Math.random() < 0.5,
    });
  }
}

function resizeCanvas() {
  if (!canvas) return;
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  initSceneEntities();
}

function drawVolumetricGodRays(sunX, sunY, t, storm) {
  const rayLen = Math.max(width, height) * 1.35;
  for (let i = 0; i < godRays.length; i++) {
    const r = godRays[i];
    const sweep = Math.sin(t * r.speed + r.phase) * 0.08;
    const angle = 0.68 + r.angleOffset + sweep;
    const rayW = r.width * (1 + storm * 0.35);

    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(angle);

    const grad = ctx.createLinearGradient(0, 0, rayLen, 0);
    if (storm < 0.45) {
      const a = 0.09 * (1 - storm * 1.4);
      grad.addColorStop(0, `rgba(255, 245, 205, ${a.toFixed(3)})`);
      grad.addColorStop(0.6, `rgba(255, 224, 150, ${(a * 0.4).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
    } else {
      const s = (storm - 0.45) / 0.55;
      const a = 0.14 * s;
      grad.addColorStop(0, `rgba(255, 45, 30, ${a.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(251, 191, 36, ${(a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 30, 30, 0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -rayW * 0.25);
    ctx.lineTo(rayLen, -rayW);
    ctx.lineTo(rayLen, rayW);
    ctx.lineTo(0, rayW * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawCloud(c, storm) {
  c.x += c.speed * (1 + storm * 2.8);
  if (c.x > width + 220) c.x = -220;

  const baseR = 44 * c.scale;
  const cloudColor =
    storm > 0.05
      ? `rgba(${Math.round(lerp(255, 68, storm))}, ${Math.round(lerp(255, 12, storm))}, ${Math.round(lerp(255, 18, storm))}, ${(c.alpha * (0.85 + storm * 0.15)).toFixed(3)})`
      : `rgba(255, 255, 255, ${c.alpha.toFixed(3)})`;

  ctx.fillStyle = cloudColor;
  ctx.beginPath();
  ctx.arc(c.x, c.y, baseR, 0, Math.PI * 2);
  ctx.arc(c.x + baseR * 0.85, c.y - baseR * 0.22, baseR * 0.78, 0, Math.PI * 2);
  ctx.arc(c.x + baseR * 1.65, c.y + baseR * 0.05, baseR * 0.65, 0, Math.PI * 2);
  ctx.arc(c.x - baseR * 0.8, c.y + baseR * 0.1, baseR * 0.65, 0, Math.PI * 2);
  ctx.fill();
}

function drawButterfly(b, t, calmFade) {
  if (calmFade <= 0.02) return;
  b.x += b.vx;
  b.y += b.vy + Math.sin(t * 3 + b.phase) * 0.35;

  if (b.x > width + 30) b.x = -30;
  if (b.x < -30) b.x = width + 30;
  if (b.y < height * 0.2) b.y = height * 0.25;
  if (b.y > height * 0.82) b.y = height * 0.78;

  const flap = Math.abs(Math.sin(t * 9 + b.phase));
  const wingW = b.size * (0.35 + 0.65 * flap);
  const wingH = b.size * 0.85;

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.globalAlpha = 0.85 * calmFade;
  ctx.fillStyle = b.hue;

  ctx.beginPath();
  ctx.ellipse(-wingW * 0.5, 0, wingW * 0.55, wingH * 0.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(wingW * 0.5, 0, wingW * 0.55, wingH * 0.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawConcentricReticle(cx, cy, t, storm, contractionScale) {
  const baseR = Math.min(width, height) * 0.24 * contractionScale;
  if (baseR <= 4) return;

  const reticleAlpha = lerp(0.18, 0.65, storm);
  const strokeMain = storm > 0.35
    ? `rgba(255, 45, 45, ${reticleAlpha.toFixed(3)})`
    : `rgba(255, 255, 255, ${reticleAlpha.toFixed(3)})`;
  const strokeAccent = storm > 0.35
    ? `rgba(251, 191, 36, ${(reticleAlpha * 0.75).toFixed(3)})`
    : `rgba(255, 255, 255, ${(reticleAlpha * 0.5).toFixed(3)})`;

  ctx.save();
  ctx.translate(cx, cy);

  // Outer rotating segmented arc
  ctx.save();
  ctx.rotate(t * (0.35 + storm * 2.1));
  ctx.strokeStyle = strokeMain;
  ctx.lineWidth = 1.5 + storm * 1.2;
  for (let i = 0; i < 4; i++) {
    const start = i * (Math.PI * 0.5) + 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, start, start + Math.PI * 0.34);
    ctx.stroke();
  }
  ctx.restore();

  // Inner counter-rotating dashed arc
  ctx.save();
  ctx.rotate(-t * (0.55 + storm * 2.8));
  ctx.strokeStyle = strokeAccent;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Pulsing tension shock ring when pulling
  if (storm > 0.1) {
    const pulseProg = (t * (1.5 + storm * 2.5)) % 1;
    const pulseR = baseR * (0.65 + pulseProg * 0.9);
    const pulseA = (1 - pulseProg) * storm * 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 30, 30, ${pulseA.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

function render(now) {
  if (!isRunning || !ctx) return;

  rafId = requestAnimationFrame(render);
  if (document.hidden) return;

  const t = now * 0.001;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxDim = Math.max(width, height);

  let unlockProg = 0;
  if (unlockState.active) {
    unlockProg = Math.min(1, (now - unlockState.startTime) / unlockState.duration);
  }

  // Stage timings for 1.6s choreographed finale:
  // Stage A: 0.000 -> 0.156 (0 - 0.25s) Implosion + anamorphic lens flare
  // Stage B: 0.156 -> 0.531 (0.25 - 0.85s) Shatter burst + dual shockwaves + ember trails
  // Stage C: 0.531 -> 1.000 (0.85 - 1.60s) Razor-sharp letterbox / iris wipe -> #app
  const stageA = unlockState.active ? Math.min(1, unlockProg / 0.156) : 0;
  const stageB = unlockState.active && unlockProg > 0.156 ? Math.min(1, (unlockProg - 0.156) / 0.375) : 0;
  const stageC = unlockState.active && unlockProg > 0.531 ? Math.min(1, (unlockProg - 0.531) / 0.469) : 0;

  const storm = Math.min(1, tension + (unlockState.active ? 1 : 0));
  const calmFade = Math.max(0, 1 - storm * 1.15);

  // 1. Sky Gradient (Daylight -> Crimson Storm -> Obsidian)
  const topSky = lerpColor([68, 138, 212], [14, 4, 8], storm);
  const midSky = lerpColor([144, 202, 242], [68, 10, 16], storm);
  const horizonSky = lerpColor([246, 224, 178], [12, 6, 10], storm);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, topSky);
  skyGrad.addColorStop(0.58, midSky);
  skyGrad.addColorStop(1, horizonSky);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Warm Sun Glow + Volumetric God-Rays
  const sunX = width * 0.24;
  const sunY = height * 0.24;
  const sunRadius = Math.min(width, height) * (0.25 + storm * 0.07);
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius);
  if (storm < 0.5) {
    sunGrad.addColorStop(0, `rgba(255, 248, 214, ${(0.85 * (1 - storm)).toFixed(3)})`);
    sunGrad.addColorStop(0.35, `rgba(255, 214, 130, ${(0.45 * (1 - storm)).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(255, 214, 130, 0)');
  } else {
    const crimsonIntensity = (storm - 0.5) * 2;
    sunGrad.addColorStop(0, `rgba(255, 30, 30, ${(0.55 * crimsonIntensity).toFixed(3)})`);
    sunGrad.addColorStop(0.45, `rgba(140, 10, 18, ${(0.28 * crimsonIntensity).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(6, 7, 10, 0)');
  }
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  if (!unlockState.active || stageB < 0.6) {
    drawVolumetricGodRays(sunX, sunY, t, storm);
  }

  // 3. Drifting Translucent Clouds
  if (!unlockState.active || stageB < 0.7) {
    for (let i = 0; i < clouds.length; i++) {
      drawCloud(clouds[i], storm);
    }
  }

  // 4. Peaceful Fireflies & Butterflies
  if (calmFade > 0.02) {
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      f.x += f.vx + Math.sin(t * 1.4 + f.phase) * 0.25;
      f.y += f.vy;
      if (f.y < height * 0.25) {
        f.y = height * 0.92;
        f.x = Math.random() * width;
      }
      const glow = 0.45 + 0.55 * Math.sin(t * 3.5 + f.phase);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(254, 240, 138, ${(glow * 0.85 * calmFade).toFixed(3)})`;
      ctx.fill();
    }

    for (let i = 0; i < butterflies.length; i++) {
      drawButterfly(butterflies[i], t, calmFade);
    }
  }

  // 5. Gently Swaying Grass Silhouettes
  const grassFade = unlockState.active ? Math.max(0, 1 - stageB * 1.35) : 1;
  if (grassFade > 0.02) {
    const grassColor = lerpColor([22, 54, 34], [10, 6, 8], storm);
    ctx.strokeStyle = grassColor;
    ctx.globalAlpha = grassFade;
    for (let i = 0; i < grassBlades.length; i++) {
      const g = grassBlades[i];
      const sway = Math.sin(t * (1.8 + storm * 3.8) + g.phase) * (8 + storm * 14);
      ctx.lineWidth = g.width;
      ctx.beginPath();
      ctx.moveTo(g.x, height + 2);
      ctx.quadraticCurveTo(
        g.x + g.lean * 0.5 + sway * 0.5,
        height - g.h * 0.55,
        g.x + g.lean + sway,
        height - g.h
      );
      ctx.stroke();
    }
    ctx.fillStyle = grassColor;
    ctx.fillRect(0, height - 16, width, 18);
    ctx.globalAlpha = 1;
  }

  // 6. Accelerating Ember Streaks (Phase 2 & Finale)
  const emberVisibility = Math.min(1, storm * 1.3);
  if (emberVisibility > 0.04) {
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      const boost = 1 + storm * 3.2;
      e.x += e.vx * boost + Math.sin(t * 2.4 + e.phase) * 0.6;
      e.y += e.vy * boost;
      if (e.y < -30) {
        e.y = height + 20;
        e.x = Math.random() * width;
      }

      const streakLen = e.len * (0.4 + storm * 1.2);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - e.vx * 1.5, e.y + streakLen);
      ctx.strokeStyle = `rgba(255, 65, 35, ${(e.alpha * emberVisibility).toFixed(3)})`;
      ctx.lineWidth = e.size;
      ctx.stroke();
    }
  }

  // 7. Foreground Parallax Vignette
  const vigGrad = ctx.createRadialGradient(cx, cy, maxDim * 0.25, cx, cy, maxDim * 0.78);
  vigGrad.addColorStop(0, 'rgba(6, 7, 10, 0)');
  vigGrad.addColorStop(1, `rgba(6, 7, 10, ${(0.22 + storm * 0.45).toFixed(3)})`);
  ctx.fillStyle = vigGrad;
  ctx.fillRect(0, 0, width, height);

  // 8. Concentric Aperture / Reticle Arcs (contracts in Stage A)
  if (!unlockState.active || unlockProg < 0.16) {
    const contractionScale = unlockState.active ? Math.max(0.05, 1 - stageA * 0.92) : 1 - tension * 0.12;
    drawConcentricReticle(cx, cy, t, storm, contractionScale);
  }

  // 9. Choreographed Anamorphic Motion-Graphics Finale (Phase 3)
  if (unlockState.active) {
    // Stage B: Obsidian void + dual expanding shockwaves + polygon glass shatter
    if (stageB > 0) {
      const easeB = easeOutCubic(stageB);
      const voidRadius = easeB * maxDim * 0.98;
      const voidGrad = ctx.createRadialGradient(cx, cy, voidRadius * 0.45, cx, cy, Math.max(1, voidRadius));
      voidGrad.addColorStop(0, '#06070a');
      voidGrad.addColorStop(0.85, 'rgba(6, 7, 10, 0.95)');
      voidGrad.addColorStop(1, 'rgba(255, 30, 30, 0)');
      ctx.fillStyle = voidGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, voidRadius, 0, Math.PI * 2);
      ctx.fill();

      // Dual shockwave rings
      const ringAlpha = Math.max(0, 1 - stageB * 1.05);
      if (ringAlpha > 0.01) {
        ctx.beginPath();
        ctx.arc(cx, cy, easeB * maxDim * 0.88, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 30, 30, ${(ringAlpha * 0.92).toFixed(3)})`;
        ctx.lineWidth = 4.5 * (1 - stageB * 0.65);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, easeB * maxDim * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(ringAlpha * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Geometric polygon glass-shatter burst
      for (let i = 0; i < shatterShards.length; i++) {
        const s = shatterShards[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.rot += s.vRot;
        s.alpha *= 0.945;

        if (s.alpha > 0.02) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.fillStyle = s.isCrimson
            ? `rgba(255, 30, 30, ${s.alpha.toFixed(3)})`
            : `rgba(18, 22, 32, ${s.alpha.toFixed(3)})`;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(s.alpha * 0.35).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-s.size * 0.5, -s.size * s.skew * 0.4);
          ctx.lineTo(s.size * 0.55, -s.size * 0.1);
          ctx.lineTo(s.size * 0.15, s.size * s.skew * 0.5);
          ctx.lineTo(-s.size * 0.35, s.size * 0.3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Stage A -> B: Horizontal Anamorphic Crimson/White Lens-Flare Streak
    if (unlockProg < 0.55) {
      const flareAlpha = Math.sin((unlockProg / 0.55) * Math.PI);
      const flareH = Math.max(2, (1 - unlockProg / 0.55) * 34);
      const flareGrad = ctx.createLinearGradient(0, cy, width, cy);
      flareGrad.addColorStop(0, 'rgba(255, 30, 30, 0)');
      flareGrad.addColorStop(0.28, `rgba(255, 30, 30, ${(flareAlpha * 0.78).toFixed(3)})`);
      flareGrad.addColorStop(0.5, `rgba(255, 255, 255, ${flareAlpha.toFixed(3)})`);
      flareGrad.addColorStop(0.72, `rgba(255, 30, 30, ${(flareAlpha * 0.78).toFixed(3)})`);
      flareGrad.addColorStop(1, 'rgba(255, 30, 30, 0)');
      ctx.fillStyle = flareGrad;
      ctx.fillRect(0, cy - flareH * 0.5, width, flareH);
    }

    // Stage C: Razor-sharp cinematic letterbox / aperture iris wipe -> #app
    if (stageC > 0) {
      const wipe = easeInOutCubic(stageC);
      const barH = height * 0.12 * (1 - wipe);
      ctx.fillStyle = '#06070a';
      ctx.fillRect(0, 0, width, height);

      // Subtle crimson horizon hairline that dissolves as wipe completes
      if (wipe < 0.92) {
        ctx.fillStyle = `rgba(255, 30, 30, ${((1 - wipe) * 0.6).toFixed(3)})`;
        ctx.fillRect(0, cy - 1, width, 2);
      }

      // Letterbox bars opening
      if (barH > 0.5) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, barH);
        ctx.fillRect(0, height - barH, width, barH);
      }
    }

    if (unlockProg >= 1 && !unlockState.completed) {
      unlockState.completed = true;
      const cb = unlockState.onComplete;
      stopIntroCinematic();
      if (typeof cb === 'function') cb();
    }
  }
}

export function initIntroCinematic() {
  canvas = document.getElementById('intro-canvas');
  if (!canvas) return;

  ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  resizeCanvas();
  tension = 0;
  unlockState = {
    active: false,
    startTime: 0,
    duration: 1600,
    onComplete: null,
    completed: false,
  };

  canvas.style.display = 'block';
  canvas.style.opacity = '1';

  window.addEventListener('resize', resizeCanvas, { passive: true });

  if (!isRunning) {
    isRunning = true;
    rafId = requestAnimationFrame(render);
  }
}

export function setIntroTension(ratio) {
  tension = Math.max(0, Math.min(1, ratio));
}

export function triggerCinematicUnlock(onComplete) {
  if (!isRunning || !canvas) {
    if (typeof onComplete === 'function') onComplete();
    return;
  }
  unlockState.active = true;
  unlockState.startTime = performance.now();
  unlockState.completed = false;
  unlockState.onComplete = onComplete;
  spawnDestructionBurst();
}

export function stopIntroCinematic() {
  isRunning = false;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  window.removeEventListener('resize', resizeCanvas);
  if (canvas) {
    canvas.style.opacity = '0';
    canvas.style.pointerEvents = 'none';
    setTimeout(() => {
      if (!isRunning && canvas) {
        canvas.style.display = 'none';
      }
    }, 450);
  }
}
