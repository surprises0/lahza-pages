import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLB_B64 } from './assets-data.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = Math.min(innerWidth, innerHeight) < 640 || (navigator.deviceMemory && navigator.deviceMemory <= 4);

export function initScene(canvas, { onSpray } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.6 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080808, 0.045);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.15, 7.4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const key = new THREE.PointLight(0xffd98a, 60, 30); key.position.set(3.4, 3.2, 4.5); scene.add(key);
  const rim = new THREE.PointLight(0xC6A15B, 34, 26); rim.position.set(-4, 1.4, -2.5); scene.add(rim);
  scene.add(new THREE.AmbientLight(0x40382a, 1.4));
  const spot = new THREE.SpotLight(0xffe9bd, 90, 30, 0.5, 0.7); spot.position.set(0, 6.5, 3); scene.add(spot);

  // golden dust
  const dustCount = reduced ? 0 : (isMobile ? 260 : 650);
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i*3] = (Math.random()-.5) * 13; dustPos[i*3+1] = (Math.random()-.5) * 8; dustPos[i*3+2] = (Math.random()-.5) * 6 - 1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xe8c47c, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dust);

  const group = new THREE.Group(); scene.add(group);
  group.position.y = -1.28;
  const tintMats = [];
  let bottleReady = false, baseScale = 1;
  const glbBytes = Uint8Array.from(atob(GLB_B64), c => c.charCodeAt(0));
  new GLTFLoader().parse(glbBytes.buffer, '', g => {
    const model = g.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    baseScale = 2.35 / Math.max(size.y, 0.001);
    model.scale.setScalar(baseScale);
    model.position.set(-center.x * baseScale, -box.min.y * baseScale, -center.z * baseScale);
    model.traverse(o => {
      if (o.isMesh && o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          m.envMapIntensity = 1.15;
          if (!m.userData.orig) { m.color.lerp(new THREE.Color(0x1a140d), 0.72); m.userData.orig = m.color.clone(); tintMats.push(m); }
        });
      }
    });
    group.add(model); bottleReady = true;
  }, undefined, err => console.warn('Bottle model failed, CSS fallback remains in cards', err));

  // spray mist: cone particles emitted from nozzle, in bottle-local direction
  const MIST = isMobile ? 420 : 900;
  const mistPos = new Float32Array(MIST * 3), mistVel = new Float32Array(MIST * 3), mistLife = new Float32Array(MIST);
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  function mistTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); const g = x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,246,222,1)'); g.addColorStop(0.4,'rgba(231,215,181,.55)'); g.addColorStop(1,'rgba(231,215,181,0)');
    x.fillStyle = g; x.fillRect(0,0,64,64);
    return new THREE.CanvasTexture(c);
  }
  const mistMat = new THREE.PointsMaterial({ size: 0.36, map: mistTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xf3d391 });
  const mist = new THREE.Points(mistGeo, mistMat); mist.frustumCulled = false; scene.add(mist);
  const sprayGlow = new THREE.PointLight(0xffd98a, 0, 9); scene.add(sprayGlow);
  let sprayStart = -10, lastSpray = 0;

  function spray() {
    const now = performance.now();
    if (now - lastSpray < 650) return false;
    lastSpray = now;
    sprayStart = performance.now() / 1000;
    // nozzle: top of bottle in world space; direction = bottle facing (rotated +Z tilted up)
    const nozzle = new THREE.Vector3(0, 2.05, 0).applyMatrix4(group.matrixWorld);
    const dir = new THREE.Vector3(0.62, 0.52, 0.72).applyQuaternion(group.quaternion).normalize();
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(group.quaternion);
    const up = new THREE.Vector3().crossVectors(dir, side).normalize();
    for (let i = 0; i < MIST; i++) {
      mistPos[i*3] = nozzle.x; mistPos[i*3+1] = nozzle.y; mistPos[i*3+2] = nozzle.z;
      const spread = Math.pow(Math.random(), 1.6) * 0.42, ang = Math.random() * Math.PI * 2;
      const v = dir.clone().multiplyScalar(2.8 + Math.random() * 2.0)
        .addScaledVector(side, Math.cos(ang) * spread)
        .addScaledVector(up, Math.sin(ang) * spread);
      mistVel[i*3] = v.x; mistVel[i*3+1] = v.y; mistVel[i*3+2] = v.z;
      mistLife[i] = 0.7 + Math.random() * 1.1;
    }
    mistGeo.attributes.position.needsUpdate = true;
    sprayGlow.position.copy(nozzle).addScaledVector(dir, 0.6);
    if (onSpray) onSpray();
    return true;
  }

  // interaction: drag rotate w/ inertia, tap = spray, wheel/pinch zoom
  let rotY = 0.35, rotX = 0.02, velY = 0, baseZoom = 7.4, targetZoom = 7.4, dragging = false, moved = 0, lastX = 0, lastY = 0, downAt = 0;
  let scrollProg = 0, sceneZoom = 7.4, sceneRot = 0;
  const pointers = new Map(); let pinchDist = 0;
  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; downAt = performance.now();
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x-b.x, a.y-b.y);
      if (pinchDist) targetZoom = THREE.MathUtils.clamp(targetZoom * pinchDist / d, 4.6, 12);
      pinchDist = d; moved += 10; return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    velY = dx * 0.00045; rotY += dx * 0.008;
    rotX = THREE.MathUtils.clamp(rotX + dy * 0.003, -0.32, 0.32);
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
    targetZoom = THREE.MathUtils.clamp(targetZoom + e.deltaY * 0.004, 4.6, 12);
  }, { passive: true });

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    group.position.x = w > 900 ? 2.05 : 0;
    baseZoom = w < 640 ? 10.4 : 7.4;
    if (scrollProg < 0.02) targetZoom = baseZoom;
  }
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(canvas);
  function tick() {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    const t = performance.now() / 1000;
    const dt = Math.min(Math.max(t - (tick.lastT || t), 0.001), 0.05); tick.lastT = t;
    if (!dragging) { rotY += velY; velY *= 0.94; if (!reduced && scrollProg < 0.02) rotY += 0.0016; }
    const pressAge = t - sprayStart;
    const press = pressAge < 0.5 ? Math.sin(Math.min(pressAge / 0.5, 1) * Math.PI) : 0;
    group.rotation.y = rotY + sceneRot;
    group.rotation.x = rotX;
    group.position.y = (innerWidth < 640 ? -1.62 : -1.28) + (reduced ? 0 : Math.sin(t * 0.9) * 0.055) - press * 0.045;
    const wantZoom = scrollProg > 0.02 ? sceneZoom : targetZoom;
    camera.position.z += (wantZoom - camera.position.z) * 0.06;
    camera.lookAt(group.position.x * 0.55, 0.15, 0);
    dust.rotation.y = t * 0.012;
    // mist physics
    if (pressAge < 2.6) {
      for (let i = 0; i < MIST; i++) {
        if (mistLife[i] <= 0) continue;
        mistLife[i] -= dt;
        mistVel[i*3] *= 0.965; mistVel[i*3+1] = mistVel[i*3+1] * 0.965 + 0.0035; mistVel[i*3+2] *= 0.965;
        mistPos[i*3] += mistVel[i*3] * dt; mistPos[i*3+1] += mistVel[i*3+1] * dt; mistPos[i*3+2] += mistVel[i*3+2] * dt;
      }
      mistGeo.attributes.position.needsUpdate = true;
      mistMat.opacity = 0.98 * Math.min(pressAge / 0.1, 1) * Math.max(0, 1 - Math.max(0, pressAge - 0.5) / 1.9);
      mistMat.size = 0.3 + Math.min(pressAge, 1.6) * 0.22;
      sprayGlow.intensity = 26 * Math.max(0, 1 - pressAge / 0.9);
    } else { mistMat.opacity = 0; sprayGlow.intensity = 0; }
    renderer.render(scene, camera);
  }
  tick();

  return {
    spray,
    setScroll(p) { // 0..1 across story steps
      scrollProg = p;
      sceneRot = p * Math.PI * 1.6;
      sceneZoom = baseZoom - Math.sin(Math.min(p * 1.15, 1) * Math.PI) * 2.1;
    },
    tint(hex) {
      const c = new THREE.Color(hex);
      tintMats.forEach(m => m.color.copy(m.userData.orig).lerp(c, 0.5));
      key.color.copy(c).lerp(new THREE.Color(0xffffff), 0.45);
    },
    get ready() { return bottleReady; },
    debug() { return { now: performance.now()/1000, opacity: mistMat.opacity, size: mistMat.size, sprayStart, pos: [mistPos[0],mistPos[1],mistPos[2]], life: mistLife[0] }; }
  };
}
