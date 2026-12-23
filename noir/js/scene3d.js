import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = Math.min(innerWidth, innerHeight) < 640;
/* Adaptive quality: keep real 3D on every device, scale cost to capability. */
export function detectQuality() {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  const save = navigator.connection?.saveData;
  if (reduced || save || mem <= 2 || cores <= 2) return 'LOW';
  if (isMobile || mem <= 4 || cores <= 4) return 'MEDIUM';
  return 'HIGH';
}
export const QUALITY = detectQuality();
const Q = {
  LOW:    { dpr: 1,    dustFar: 50,  dustNear: 0,  haze: 50,  drops: 35,  fps: 24, antialias: false, env: 0.55 },
  MEDIUM: { dpr: 1.15, dustFar: 90,  dustNear: 20, haze: 80,  drops: 55,  fps: 30, antialias: false, env: 0.75 },
  HIGH:   { dpr: 2,    dustFar: 520, dustNear: 150,haze: 300, drops: 220, fps: 60, antialias: true,  env: 0.85 }
}[QUALITY];
const clamp = THREE.MathUtils.clamp;

export function initScene(canvas, { onSpray, onReady, onError } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.antialias, powerPreference: QUALITY==='HIGH'?'high-performance':'low-power', alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.dpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080808, 0.04);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.35, 11.5); // gentle dolly-in on load
  if (QUALITY === 'HIGH') { // PMREM env is costly on mobile GPUs; lights carry MEDIUM/LOW
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = Q.env;
  }

  /* ---- cinematic lighting: key / rim / fill / top spot ---- */
  const key = new THREE.DirectionalLight(0xffe3ae, 3.2); key.position.set(3.5, 4.5, 5); scene.add(key);
  const rim = new THREE.PointLight(0xC6A15B, 55, 30); rim.position.set(-4.5, 2.2, -3); scene.add(rim);
  const rimCool = new THREE.PointLight(0x8fa8d8, 14, 24); rimCool.position.set(4.5, 0.6, -3.5); if (QUALITY === 'HIGH') scene.add(rimCool);
  const fill = new THREE.PointLight(0xffe9c4, 12, 22); fill.position.set(-3, 0.4, 5); if (QUALITY === 'HIGH') scene.add(fill);
  const spot = new THREE.SpotLight(0xffe9bd, 130, 34, 0.46, 0.75, 1.4);
  spot.position.set(0.5, 7, 3.2); scene.add(spot); scene.add(spot.target);
  scene.add(new THREE.AmbientLight(0x40382a, 1.1));
  const underGlow = new THREE.PointLight(0xC6A15B, 7, 7); if (QUALITY !== 'LOW') scene.add(underGlow);

  /* ---- golden dust, two depths ---- */
  let _dustTex = null;
  function dustTexture() {
    if (_dustTex) return _dustTex;
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'rgba(255,240,205,1)'); g.addColorStop(0.5,'rgba(232,196,124,.5)'); g.addColorStop(1,'rgba(232,196,124,0)');
    x.fillStyle = g; x.fillRect(0,0,32,32);
    _dustTex = new THREE.CanvasTexture(c); return _dustTex;
  }
  function makeDust(count, size, opacity, spread, zOff) {
    if (!count) return null;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i*3] = (Math.random()-.5) * spread;
      pos[i*3+1] = (Math.random()-.5) * 8;
      pos[i*3+2] = (Math.random()-.5) * 5 + zOff;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xe8c47c, size, transparent: true, opacity, depthWrite: false,
      blending: THREE.AdditiveBlending, map: dustTexture()
    }));
    scene.add(pts); return pts;
  }
  const dustFar = makeDust(reduced ? 0 : Q.dustFar, 0.03, 0.55, 14, -1.6);
  const dustNear = makeDust(reduced ? 0 : Q.dustNear, 0.055, 0.8, 10, 0.6);

  const group = new THREE.Group(); scene.add(group);
  group.position.y = -1.28;

  /* ---- contact shadow disc + gold pedestal ring (scene-space, follows bottle x) ---- */
  function radialTexture(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128,128,0,128,128,128);
    stops.forEach(([o,col]) => g.addColorStop(o,col));
    x.fillStyle = g; x.fillRect(0,0,256,256);
    return new THREE.CanvasTexture(c);
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0,'rgba(0,0,0,.82)'],[0.45,'rgba(0,0,0,.5)'],[1,'rgba(0,0,0,0)']]), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI/2; shadow.position.y = -1.34; scene.add(shadow);
  const pedestal = new THREE.Mesh(
    new THREE.RingGeometry(1.28, 1.36, 72),
    new THREE.MeshBasicMaterial({ color: 0xC6A15B, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, fog: false })
  );
  pedestal.rotation.x = -Math.PI/2; pedestal.position.y = -1.33; scene.add(pedestal);
  const pedestalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0,'rgba(198,161,91,.30)'],[0.55,'rgba(198,161,91,.10)'],[1,'rgba(198,161,91,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  pedestalGlow.rotation.x = -Math.PI/2; pedestalGlow.position.y = -1.35; scene.add(pedestalGlow);

  /* ---- atomizer head: gold stem + press disc + side nozzle, sits on the cap ---- */
  const goldMat = QUALITY === 'HIGH'
    ? new THREE.MeshPhysicalMaterial({ color: 0xd9b26a, metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 1.6 })
    : new THREE.MeshStandardMaterial({ color: 0xd9b26a, metalness: 1, roughness: 0.28, envMapIntensity: 1.4 });
  const atomizer = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.18, 24), goldMat);
  stem.position.y = 0.08;
  const pressHead = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.075, 32), goldMat);
  pressHead.position.y = 0.2;
  const nozzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.038, 0.14, 16), goldMat);
  nozzleTip.rotation.z = Math.PI/2 - 0.5;           // angled up-forward in local space
  nozzleTip.position.set(-0.11, 0.23, -0.07);
  const nozzleHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.028, 16),
    new THREE.MeshBasicMaterial({ color: 0x1a1206 })
  );
  nozzleHole.position.set(-0.175, 0.265, -0.07);
  nozzleHole.rotation.y = Math.PI/2 - 0.5;
  atomizer.add(stem, pressHead, nozzleTip, nozzleHole);
  const ATOMIZER_Y = 2.42; // just above the sphere cap (bottle local height = 2.35)
  atomizer.position.y = ATOMIZER_Y;
  group.add(atomizer);

  /* ---- bottle model, glassier physical materials ---- */
  const tintMats = [];
  let bottleReady = false;
  new GLTFLoader().load(QUALITY === 'HIGH' ? 'assets/perfume.glb' : 'assets/perfume-lite.glb', g => {
    const model = g.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const baseScale = 2.35 / Math.max(size.y, 0.001);
    model.scale.setScalar(baseScale);
    model.position.set(-center.x * baseScale, -box.min.y * baseScale, -center.z * baseScale);
    model.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const converted = mats.map(m => {
        let out = m;
        try {
          if (!m.isMeshPhysicalMaterial && QUALITY !== 'HIGH') {
            out = new THREE.MeshStandardMaterial({
              color: m.color ? m.color.clone() : 0xffffff,
              map: m.map || null,
              metalness: Math.max(m.metalness ?? 0.1, 0.35),
              roughness: Math.min((m.roughness ?? 0.4) * 0.62, 0.42),
              transparent: !!m.transparent, opacity: m.opacity ?? 1,
              envMapIntensity: 1.3
            });
          } else if (!m.isMeshPhysicalMaterial) {
            out = new THREE.MeshPhysicalMaterial({
              color: m.color ? m.color.clone() : 0xffffff,
              map: m.map || null,
              metalness: m.metalness ?? 0.1,
              roughness: Math.min((m.roughness ?? 0.4) * 0.62, 0.42),
              clearcoat: 0.85, clearcoatRoughness: 0.22,
              ior: 1.45, specularIntensity: 1.1,
              transparent: !!m.transparent, opacity: m.opacity ?? 1,
              envMapIntensity: 1.45
            });
          } else {
            m.clearcoat = Math.max(m.clearcoat || 0, 0.8);
            m.clearcoatRoughness = 0.22;
            m.envMapIntensity = 1.45;
          }
        } catch (e) { out = m; out.envMapIntensity = 1.3; }
        if (!out.userData.orig) {
          out.color.lerp(new THREE.Color(0x120b05), 0.82);
          out.userData.orig = out.color.clone();
          tintMats.push(out);
        }
        return out;
      });
      o.material = Array.isArray(o.material) ? converted : converted[0];
    });
    group.add(model); bottleReady = true; if (onReady) onReady();
    // engraved gold label on the glass front + neck ring
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 320;
    const lx = lc.getContext('2d');
    lx.strokeStyle = 'rgba(198,161,91,.9)'; lx.lineWidth = 3; lx.strokeRect(26,26,460,268);
    lx.fillStyle = '#E7D7B5'; lx.textAlign = 'center';
    lx.font = '600 92px Georgia, serif'; lx.fillText('N O I R', 256, 150);
    lx.fillStyle = '#C6A15B'; lx.font = '26px Georgia, serif';
    lx.fillText('THE ART OF FRAGRANCE', 256, 212);
    lx.font = 'italic 30px Georgia, serif'; lx.fillStyle = '#A8A39A';
    lx.fillText('eau de parfum', 256, 258);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.575),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false, fog: false })
    );
    label.position.set(0, 0.95, -0.86); label.rotation.y = Math.PI; label.renderOrder = 5; label.frustumCulled = false;
    group.add(label);
    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 16, 48), goldMat);
    neckRing.rotation.x = Math.PI/2; neckRing.position.y = 1.86;
    group.add(neckRing);
  }, undefined, err => { console.warn('Bottle model failed, placeholder remains', err); if (onError) onError(err); });

  /* ---- spray mist: two layers (fine haze + bright droplets) ---- */
  function mistTexture(soft) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32,32,0,32,32,32);
    if (soft) {
      g.addColorStop(0,'rgba(255,246,222,.55)'); g.addColorStop(0.4,'rgba(231,215,181,.28)'); g.addColorStop(1,'rgba(231,215,181,0)');
    } else {
      g.addColorStop(0,'rgba(255,252,240,1)'); g.addColorStop(0.25,'rgba(255,230,170,.95)'); g.addColorStop(0.6,'rgba(231,199,130,.35)'); g.addColorStop(1,'rgba(231,199,130,0)');
    }
    x.fillStyle = g; x.fillRect(0,0,64,64);
    return new THREE.CanvasTexture(c);
  }
  function makeMist(count, size, tex, color) {
    const pos = new Float32Array(count*3), vel = new Float32Array(count*3), life = new Float32Array(count);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size, map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color });
    const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
    return { count, pos, vel, life, geo, mat, baseSize: size };
  }
  const haze = makeMist(Q.haze, 0.36, mistTexture(true), 0xf3d391);
  const drops = makeMist(Q.drops, 0.07, mistTexture(false), 0xffe9b8);
  const sprayGlow = new THREE.PointLight(0xffd98a, 0, 10); scene.add(sprayGlow);
  let sprayStart = -10, lastSpray = 0;
  const COOLDOWN = 700;

  function emit(layer, nozzle, dir, side, up, speedMin, speedVar, spreadPow, spreadScale = 1) {
    for (let i = 0; i < layer.count; i++) {
      layer.pos[i*3] = nozzle.x; layer.pos[i*3+1] = nozzle.y; layer.pos[i*3+2] = nozzle.z;
      const spread = Math.pow(Math.random(), spreadPow) * 0.62 * spreadScale, ang = Math.random() * Math.PI * 2;
      const v = dir.clone().multiplyScalar(speedMin + Math.random() * speedVar)
        .addScaledVector(side, Math.cos(ang) * spread)
        .addScaledVector(up, Math.sin(ang) * spread);
      layer.vel[i*3] = v.x; layer.vel[i*3+1] = v.y; layer.vel[i*3+2] = v.z;
      const pre = Math.random() * 0.14; // pre-spread along the cone so the burst reads as spray, not a blob
      layer.pos[i*3] += v.x * pre; layer.pos[i*3+1] += v.y * pre; layer.pos[i*3+2] += v.z * pre;
      layer.life[i] = 0.7 + Math.random() * 1.15;
    }
    layer.geo.attributes.position.needsUpdate = true;
  }

  function spray() {
    const now = performance.now();
    if (now - lastSpray < COOLDOWN) return false;
    lastSpray = now;
    sprayStart = now / 1000;
    group.updateMatrixWorld();
    // nozzle world position from the actual atomizer tip, direction follows bottle rotation
    const nozzle = new THREE.Vector3();
    nozzleHole.getWorldPosition(nozzle);
    const dir = new THREE.Vector3(-0.62, 0.42, -0.8).applyQuaternion(group.quaternion).normalize();
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(group.quaternion);
    const up = new THREE.Vector3().crossVectors(dir, side).normalize();
    emit(haze, nozzle, dir, side, up, 2.0, 2.8, 1.15, 1.9);
    emit(drops, nozzle, dir, side, up, 3.2, 2.8, 1.8, 1.25); // droplets faster, tighter cone
    sprayGlow.position.copy(nozzle).addScaledVector(dir, 0.7);
    if (onSpray) onSpray();
    return true;
  }

  /* ---- interaction: drag rotate w/ tuned inertia, tap = spray, wheel/pinch zoom ---- */
  const HOME = { rotY: Math.PI - 0.35, rotX: 0.02 }; // label faces camera
  let rotY = HOME.rotY, rotX = HOME.rotX, velY = 0, velX = 0;
  let baseZoom = 7.4, targetZoom = 11.5, dragging = false, moved = 0, lastX = 0, lastY = 0, downAt = 0;
  let scrollProg = 0, sceneZoom = 7.4, sceneRot = 0, resetting = false, loadT = performance.now(), userZoomed = false;
  const pointers = new Map(); let pinchDist = 0;
  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging = true; resetting = false; moved = 0; lastX = e.clientX; lastY = e.clientY; downAt = performance.now();
    velY = 0; velX = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x-b.x, a.y-b.y);
      if (pinchDist) { userZoomed = true; targetZoom = clamp(targetZoom * pinchDist / d, 4.8, 11); }
      pinchDist = d; moved += 10; return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    velY = clamp(dx * 0.00055, -0.05, 0.05);
    velX = clamp(dy * 0.00022, -0.02, 0.02);
    rotY += dx * 0.0075;
    rotX = clamp(rotX + dy * 0.0028, -0.3, 0.34);
    lastX = e.clientX; lastY = e.clientY;
  });
  const endPointer = e => {
    pointers.delete(e.pointerId); pinchDist = 0;
    if (dragging && moved < 9 && performance.now() - downAt < 450) spray();
    dragging = false;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', e => {
    if (scrollProg > 0.02) return; // let page scroll story take over
    userZoomed = true; targetZoom = clamp(targetZoom + e.deltaY * 0.004, 4.8, 11);
  }, { passive: true });

  function resetView() {
    resetting = true; velY = 0; velX = 0;
    targetZoom = baseZoom;
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    group.position.x = w > 900 ? 2.05 : 0;
    baseZoom = w < 360 ? 11.2 : w < 640 ? 9.7 : 7.0;
    if (scrollProg < 0.02 && !userZoomed && performance.now() - loadT > 9000) targetZoom = baseZoom;
    [shadow, pedestal, pedestalGlow].forEach(m => m.position.x = group.position.x);
    spot.target.position.set(group.position.x, 0.4, 0);
    underGlow.position.set(group.position.x, -1.1, 0.6);
  }
  addEventListener('resize', resize); resize();
  targetZoom = baseZoom + 3.6; // dolly start, eases to baseZoom in tick
  if (reduced) { targetZoom = baseZoom; camera.position.z = baseZoom; }

  let visible = true, rafId = 0, running = false;
  function startLoop() { if (!running && visible && !document.hidden) { running = true; lastFrame = 0; rafId = requestAnimationFrame(tick); } }
  function stopLoop() { running = false; cancelAnimationFrame(rafId); }
  new IntersectionObserver(en => { visible = en[0].isIntersecting; visible ? startLoop() : stopLoop(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => document.hidden ? stopLoop() : startLoop());

  function stepMist(layer, dt, age, peak, grow) {
    if (age >= 2.7) { layer.mat.opacity = 0; return; }
    for (let i = 0; i < layer.count; i++) {
      if (layer.life[i] <= 0) continue;
      layer.life[i] -= dt;
      layer.vel[i*3] *= 0.962;
      layer.vel[i*3+1] = layer.vel[i*3+1] * 0.962 + 0.0038; // gentle rise as it settles
      layer.vel[i*3+2] *= 0.962;
      layer.pos[i*3] += layer.vel[i*3] * dt;
      layer.pos[i*3+1] += layer.vel[i*3+1] * dt;
      layer.pos[i*3+2] += layer.vel[i*3+2] * dt;
    }
    layer.geo.attributes.position.needsUpdate = true;
    layer.mat.opacity = peak * Math.min(age / 0.09, 1) * Math.max(0, 1 - Math.max(0, age - 0.55) / 1.95);
    layer.mat.size = layer.baseSize + Math.min(age, 1.6) * grow;
  }

  let lastFrame = 0;
  function tick(nowMs) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    if (nowMs - lastFrame < 1000 / Q.fps - 2) return; // adaptive frame cap
    lastFrame = nowMs;
    const t = performance.now() / 1000;
    const rawDt = Math.max(t - (tick.lastT || t), 0.001); tick.lastT = t;
    const dt = Math.min(rawDt, 0.05);
    // load dolly: ease targetZoom home over ~2.4s unless user zoomed/scrolled
    const k60 = Math.min(rawDt * 60, 14); // frame-rate independent factor
    if (!reduced && scrollProg < 0.02 && !dragging && !userZoomed && Math.abs(targetZoom - baseZoom) > 0.01)
      targetZoom += (baseZoom - targetZoom) * Math.min(0.028 * k60, 0.6);
    if (resetting) {
      const dy = ((HOME.rotY - rotY + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const rk = Math.min(0.09 * k60, 0.7);
      rotY += dy * rk; rotX += (HOME.rotX - rotX) * rk;
      if (Math.abs(dy) < 0.004 && Math.abs(rotX - HOME.rotX) < 0.004) resetting = false;
    } else if (!dragging) {
      rotY += velY * k60; velY *= Math.pow(0.945, k60);
      rotX = clamp(rotX + velX * k60, -0.3, 0.34); velX *= Math.pow(0.9, k60);
      if (Math.abs(velY) < 0.0004 && !reduced && scrollProg < 0.02) rotY += 0.0016 * k60;
    }
    const pressAge = t - sprayStart;
    const press = pressAge < 0.55 ? Math.sin(Math.min(pressAge / 0.55, 1) * Math.PI) : 0;
    group.rotation.y = rotY + sceneRot;
    group.rotation.x = rotX;
    const floatY = reduced ? 0 : Math.sin(t * 0.9) * 0.055;
    const baseY = innerWidth < 640 ? -1.78 : -1.28;
    group.position.y = baseY + floatY - press * 0.02;
    shadow.position.y = baseY - 0.06; pedestal.position.y = baseY - 0.05; pedestalGlow.position.y = baseY - 0.07;
    atomizer.position.y = ATOMIZER_Y - press * 0.1;      // visible press travel
    atomizer.rotation.z = -press * 0.05;
    // contact shadow reacts to float height
    const shScale = 1 - floatY * 0.55;
    shadow.scale.set(shScale, shScale, 1);
    shadow.material.opacity = 0.92 - floatY * 1.1;
    pedestal.material.opacity = 0.42 + (reduced ? 0 : Math.sin(t * 1.4) * 0.12);
    const wantZoom = scrollProg > 0.02 ? sceneZoom : targetZoom;
    camera.position.z += (wantZoom - camera.position.z) * Math.min(0.055 * k60, 0.75);
    camera.position.y += ((0.15 + rotX * 0.6) - camera.position.y) * Math.min(0.05 * k60, 0.7);
    camera.lookAt(group.position.x * 0.55, 0.15, 0);
    if (dustFar) dustFar.rotation.y = t * 0.011;
    if (dustNear) { dustNear.rotation.y = -t * 0.017; dustNear.position.y = Math.sin(t * 0.35) * 0.12; }
    stepMist(haze, dt, pressAge, 0.36, 0.3);
    stepMist(drops, dt, pressAge, 0.85, 0.03);
    sprayGlow.intensity = pressAge < 1 ? 30 * Math.max(0, 1 - pressAge / 0.95) : 0;
    renderer.render(scene, camera);
  }
  startLoop();

  return {
    quality: QUALITY,
    spray,
    resetView,
    setScroll(p) {
      scrollProg = p;
      sceneRot = p * Math.PI * 1.6;
      sceneZoom = baseZoom - Math.sin(Math.min(p * 1.15, 1) * Math.PI) * 2.1;
    },
    tint(hex) {
      const c = new THREE.Color(hex);
      tintMats.forEach(m => m.color.copy(m.userData.orig).lerp(c, 0.5));
      key.color.copy(c).lerp(new THREE.Color(0xffffff), 0.5);
      rim.color.copy(c).lerp(new THREE.Color(0xC6A15B), 0.45);
    },
    get ready() { return bottleReady; },
    debug() {
      return { now: performance.now()/1000, opacity: haze.mat.opacity, dropOpacity: drops.mat.opacity,
        size: haze.mat.size, sprayStart, atomizerY: atomizer.position.y,
        pos: [haze.pos[0], haze.pos[1], haze.pos[2]], life: haze.life[0], rotY, zoom: camera.position.z };
    }
  };
}
