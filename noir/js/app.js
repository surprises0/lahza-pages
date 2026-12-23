import { PRODUCTS, SIZES, NOTES, PACKAGING, REVIEWS, I18N } from './data.js?v=5';
/* notes image: plain lazy file src in HTML (no base64 payload) */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const money = n => n.toLocaleString('en-EG') + ' EGP';
const priceFor = (p, ml) => Math.round(p.price * SIZES.find(s => s.ml === ml).mult / 10) * 10;
let lang = 'en';
const t = (en, ar) => lang === 'ar' ? ar : en;

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

/* ---------- intro particles (enhancement only; NOIR letters are HTML/CSS
   and the finish/skip lifecycle is the inline script in index.html, so the
   intro shows even if this module or the fonts are slow) ---------- */
(function introParticles() {
  const wrap = $('#intro'), canvas = $('#introCanvas');
  if (!wrap || !canvas || reduced || window.__introDone) return;
  let stopped = false;
  addEventListener('noir:intro-done', () => { stopped = true; }, { once: true });
  const ctx = canvas.getContext('2d');
  let W, H, parts = [], start = performance.now();
  function build() {
    W = canvas.width = innerWidth; H = canvas.height = innerHeight;
    /* sample the wordmark at half resolution: getImageData on a full phone
       screen was a multi-hundred-ms main-thread task */
    const sc = 0.5, ow = Math.ceil(W * sc), oh = Math.ceil(H * sc);
    const off = document.createElement('canvas'); off.width = ow; off.height = oh;
    const o = off.getContext('2d');
    const fs = Math.min(W * 0.24, 230) * sc;
    o.font = `600 ${fs}px Georgia, serif`;
    o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillStyle = '#fff'; o.fillText('N O I R', ow / 2, oh / 2 - 10);
    const data = o.getImageData(0, 0, ow, oh).data;
    const gap = W < 640 ? 5 : 3, targets = [];
    for (let y = 0; y < oh; y += gap) for (let x = 0; x < ow; x += gap)
      if (data[(y * ow + x) * 4 + 3] > 128) targets.push([x / sc, y / sc]);
    const max = W < 640 ? 240 : 900;
    const step = Math.max(1, Math.floor(targets.length / max));
    parts = targets.filter((_, i) => i % step === 0).map(([tx, ty]) => ({
      x: W / 2 + (Math.random() - .5) * W * .95, y: H / 2 + (Math.random() - .5) * H * .95,
      tx, ty, s: Math.random() * 1.7 + .6, d: Math.random() * 650,
      tw: Math.random() * Math.PI * 2
    }));
  }
  function frame(now) {
    if (stopped || !document.body.contains(wrap)) return;
    const el = now - start;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      const k = Math.max(0, Math.min(1, (el - p.d) / 1400));
      const e = 1 - Math.pow(1 - k, 3);
      const drift = k >= 1 ? Math.sin(now / 620 + p.tw) * 1.1 : 0;
      const x = p.x + (p.tx - p.x) * e, y = p.y + (p.ty - p.y) * e + drift;
      ctx.fillStyle = `rgba(238,214,160,${0.2 + e * 0.8})`;
      ctx.beginPath(); ctx.arc(x, y, p.s, 0, 7); ctx.fill();
    }
    if (el < 3200) requestAnimationFrame(frame);
  }
  requestAnimationFrame(() => { if (!stopped) { build(); requestAnimationFrame(frame); } });
})();

/* ---------- header / nav / progress ---------- */
const header = $('#siteHeader'), progressEl = $('#scrollProgress');
let headerTick = false;
addEventListener('scroll', () => {
  if (headerTick) return; headerTick = true;
  requestAnimationFrame(() => {
    headerTick = false;
    header.classList.toggle('scrolled', scrollY > 40);
    const max = document.documentElement.scrollHeight - innerHeight;
    progressEl.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
  });
}, { passive: true });
$('#menuBtn').addEventListener('click', () => $('#mainNav').classList.toggle('open'));
$$('#mainNav a').forEach(a => a.addEventListener('click', () => $('#mainNav').classList.remove('open')));

/* ---------- language ---------- */
const EN = {};
$$('[data-i18n]').forEach(el => EN[el.dataset.i18n] = el.innerHTML);
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'en' ? 'ar' : 'en';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    el.innerHTML = lang === 'ar' ? (I18N.ar[k] || EN[k]) : EN[k];
  });
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'عربي';
  renderCart(); renderFilterChips(); renderNotesFilter(); renderFinder();
});

/* ---------- sound (off by default, generated spray noise) ---------- */
let soundOn = false, audioCtx = null;
function spraySound() {
  if (!soundOn) return;
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  const dur = 0.55, buf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 1.6);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const filter = audioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 5200; filter.Q.value = 0.6;
  const gain = audioCtx.createGain(); gain.gain.value = 0.16;
  src.connect(filter).connect(gain).connect(audioCtx.destination); src.start();
}
$('#soundBtn').addEventListener('click', e => {
  soundOn = !soundOn;
  e.currentTarget.setAttribute('aria-pressed', soundOn);
  e.currentTarget.querySelector('span').textContent = soundOn
    ? (lang === 'ar' ? I18N.ar.sound_on : 'Sound on')
    : (lang === 'ar' ? I18N.ar.sound_off : 'Sound off');
  if (soundOn) spraySound();
});

/* ---------- 3D scene + scroll story ---------- */
/* 3D loads lazily after first paint/intro so mobile stays responsive;
   stub queues calls until the real scene arrives. CSS hero remains as fallback. */
const scene = { _real: null, _q: [], spray() { this._real ? this._real.spray() : this._q.push(['spray']); },
  resetView() { this._real?.resetView(); }, setScroll(p) { this._p = p; this._real?.setScroll(p); },
  tint(h) { this._t = h; this._real?.tint(h); }, get ready() { return !!this._real?.ready; } };
window.__noirScene = scene;
function loadScene() {
  if (scene._loading) return; scene._loading = true;
  import('./scene3d.js?v=5').then(m => {
    window.__noirQuality = m.QUALITY;
    document.body.dataset.quality = m.QUALITY;
    scene._real = m.initScene($('#gl'), {
      onSpray: spraySound,
      onReady: () => $('#heroPlaceholder')?.classList.add('gone'),
      onError: () => document.body.classList.add('no-webgl')
    });
    if (scene._p != null) scene._real.setScroll(scene._p);
    if (scene._t) scene._real.tint(scene._t);
    scene._q.forEach(([fn]) => scene._real[fn]());
  }).catch(err => { console.warn('3D unavailable, placeholder stays', err); document.body.classList.add('no-webgl'); });
}
/* Page is fully interactive first (HTML/CSS intro + hero placeholder).
   Three.js (~1.4MB source) downloads/parses only after the intro, during
   idle time, or immediately when the visitor touches the hero/spray. */
function scheduleScene() {
  if ('requestIdleCallback' in window) requestIdleCallback(loadScene, { timeout: 3500 });
  else setTimeout(loadScene, 600);
}
if (window.__introDone) scheduleScene();
else addEventListener('noir:intro-done', scheduleScene, { once: true });
setTimeout(loadScene, 9000); /* hard fallback if intro event was missed */
$('#hero').addEventListener('pointerdown', loadScene, { once: true, passive: true });
$('#sprayBtn').addEventListener('click', () => scene.spray());
$('#resetViewBtn').addEventListener('click', () => {
  scene.resetView();
  toast(t('View reset', 'تمت إعادة العرض'));
});
const CAPTIONS = [
  '', '<small>SCENE I</small>Emerging from darkness',
  '<small>SCENE II</small>Glass, gold, and shadow',
  '<small>SCENE III</small>The liquid holds the light',
  '<small>SCENE IV</small>Notes gather around you',
  '<small>SCENE V</small>Leave a trace. Not a noise.'
];
const heroWrap = $('#hero'), heroCopy = $('#heroCopy'), caption = $('#storyCaption');
function onStoryScroll() {
  const rect = heroWrap.getBoundingClientRect();
  const total = heroWrap.offsetHeight - innerHeight;
  const p = Math.max(0, Math.min(1, -rect.top / Math.max(total, 1)));
  scene.setScroll(p);
  heroCopy.style.opacity = p < 0.06 ? 1 : Math.max(0, 1 - (p - 0.06) * 9);
  heroCopy.style.pointerEvents = p < 0.06 ? '' : 'none';
  $('#scrollHint').style.opacity = p < 0.04 ? 1 : 0;
  const idx = Math.min(5, Math.floor(p * 5.999));
  if (p > 0.08 && CAPTIONS[idx]) {
    if (caption.dataset.idx != idx) { caption.innerHTML = CAPTIONS[idx]; caption.dataset.idx = idx; }
    caption.classList.add('show');
  } else caption.classList.remove('show');
}
let storyTick = false;
addEventListener('scroll', () => {
  if (storyTick) return; storyTick = true;
  requestAnimationFrame(() => { storyTick = false; onStoryScroll(); });
}, { passive: true }); onStoryScroll();

/* ---------- notes: layer filter, parallax, animated detail ---------- */
let notesLayer = 'ALL';
function selectNote(n) {
  $('#noteName').textContent = n.name;
  $('#noteLayer').textContent = n.layer;
  $('#noteDesc').textContent = n.desc;
  $$('.orb,.layer-card button').forEach(b => b.classList.toggle('on', b.dataset.note === n.name));
  const d = $('#noteDetail');
  d.classList.remove('swap'); void d.offsetWidth; d.classList.add('swap');
}
$('#notesOrbs').innerHTML = NOTES.map(n =>
  `<button class="orb" data-note="${n.name}" data-layer="${n.layer}" style="left:${n.x}%;top:${n.y}%;animation-delay:${(n.x % 5) * .4}s" aria-label="${n.name}">${n.name.split(' ')[0]}</button>`).join('');
$$('.orb').forEach((b, i) => b.addEventListener('click', () => selectNote(NOTES[i])));
$('#notesLayers').innerHTML = ['TOP NOTE', 'HEART NOTE', 'BASE NOTE'].map(layer => `
  <div class="layer-card" data-layer="${layer}"><h4>${layer}S</h4>
  ${NOTES.filter(n => n.layer === layer).map(n => `<button data-note="${n.name}">${n.name}</button>`).join('')}</div>`).join('');
$$('.layer-card button').forEach(b => b.addEventListener('click', () => selectNote(NOTES.find(n => n.name === b.dataset.note))));
function applyNotesLayer() {
  $$('.orb').forEach(o => {
    const match = notesLayer === 'ALL' || o.dataset.layer === notesLayer;
    o.classList.toggle('dim', !match);
    o.classList.toggle('lit', match && notesLayer !== 'ALL');
  });
  $$('.layer-card').forEach(c => {
    const match = notesLayer === 'ALL' || c.dataset.layer === notesLayer;
    c.classList.toggle('dim', !match);
    c.classList.toggle('lit', match && notesLayer !== 'ALL');
  });
}
function renderNotesFilter() {
  const opts = [
    ['ALL', t('All layers', 'كل الطبقات')],
    ['TOP NOTE', t('Top', 'العليا')],
    ['HEART NOTE', t('Heart', 'القلب')],
    ['BASE NOTE', t('Base', 'الأساسية')]
  ];
  $('#notesFilter').innerHTML = opts.map(([v, label]) =>
    `<button class="filter-chip ${notesLayer === v ? 'on' : ''}" data-layer-filter="${v}" role="radio" aria-checked="${notesLayer === v}">${label}</button>`).join('');
  $$('[data-layer-filter]').forEach(b => b.addEventListener('click', () => {
    notesLayer = b.dataset.layerFilter;
    renderNotesFilter(); applyNotesLayer();
    const first = NOTES.find(n => notesLayer === 'ALL' ? n.name === 'Oud' : n.layer === notesLayer);
    if (first) selectNote(first);
  }));
}
renderNotesFilter(); applyNotesLayer();
selectNote(NOTES.find(n => n.name === 'Oud'));
/* stage parallax (mouse + touch drag), disabled for reduced motion */
(function notesParallax() {
  if (reduced) return;
  const stage = $('#notesStage');
  const move = (cx, cy) => {
    const r = stage.getBoundingClientRect();
    const nx = (cx - r.left) / r.width - .5, ny = (cy - r.top) / r.height - .5;
    stage.style.setProperty('--px', (-nx * 22) + 'px');
    stage.style.setProperty('--py', (-ny * 16) + 'px');
  };
  stage.addEventListener('pointermove', e => move(e.clientX, e.clientY));
  stage.addEventListener('pointerleave', () => {
    stage.style.setProperty('--px', '0px'); stage.style.setProperty('--py', '0px');
  });
})();

/* ---------- products: shapes, notes on card, filter, tilt ---------- */
function bottleHTML(p, extra = '') {
  return `<div class="css-bottle shape-${p.shape} cap-${p.cap} ${extra}" style="--liquid:${p.liquid}"><i class="cap"></i><i class="neck"></i><i class="body"><b>NOIR</b></i></div>`;
}
const cardNotes = p => [p.top.split(',')[0], p.heart.split(',')[0], p.base.split(',')[0]];
function cardHTML(p) {
  return `<article class="product-card reveal" data-id="${p.id}" data-cat="${p.cat}" tabindex="0" role="button" aria-label="View ${p.name}" style="--cardglow:${p.glow}66">
    <div class="product-visual" style="background:${p.bg}">
      ${p.best ? '<span class="badge">BEST SELLER</span>' : p.isNew ? '<span class="badge">NEW</span>' : ''}
      <div class="glow" style="background:${p.glow}"></div>${bottleHTML(p)}
    </div>
    <div class="product-info">
      <p class="family">${p.family}</p><h3>${p.name}</h3><p class="desc">${p.desc}</p>
      <div class="card-notes">${cardNotes(p).map(n => `<span>${n.trim()}</span>`).join('')}</div>
      <p class="price">${money(p.price)} <small>/ 100ml demo</small></p>
      <div class="card-ctas">
        <button class="btn gold" data-add="${p.id}">ADD TO BAG</button>
        <button class="btn outline" data-view="${p.id}">DETAILS</button>
      </div>
    </div></article>`;
}
$('#productGrid').innerHTML = PRODUCTS.map(cardHTML).join('');
$('#bestGrid').innerHTML = PRODUCTS.filter(p => p.best).map(cardHTML).join('');
$('#newGrid').innerHTML = PRODUCTS.filter(p => p.isNew).map(cardHTML).join('');
$('#reviewGrid').innerHTML = REVIEWS.map(r => `
  <article class="review-card reveal"><div class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</div>
  <p>${r.text}</p><footer>${r.by}</footer></article>`).join('');
$('#instaGrid').innerHTML = PRODUCTS.map(p =>
  `<button class="insta-tile reveal" data-view="${p.id}" style="background:${p.bg}" aria-label="View ${p.name}">${bottleHTML(p)}<span>${p.name}</span><small>${p.family}</small></button>`).join('') +
  `<button class="insta-tile reveal" data-view="noir-black" style="background:radial-gradient(ellipse at 50% 35%,#2b2113,#080808 75%)">${bottleHTML(PRODUCTS[0])}<span>NOIR</span><small>The house signature</small></button>
   <button class="insta-tile reveal" data-view="pure-musk" style="background:radial-gradient(ellipse at 50% 35%,#1d1d1d,#080808 75%)">${bottleHTML(PRODUCTS[5])}<span>TRACE</span><small>Leave a trace</small></button>`;

const FILTERS = [
  ['all', 'All', 'الكل'], ['woody', 'Woody', 'خشبي'], ['oud', 'Oud', 'عود'],
  ['amber', 'Amber', 'عنبر'], ['floral', 'Floral', 'زهري'], ['fresh', 'Fresh', 'منعش'], ['musk', 'Musk', 'مسك']
];
let activeFilter = 'all';
function renderFilterChips() {
  $('#filterChips').innerHTML = FILTERS.map(([v, en, ar]) =>
    `<button class="filter-chip ${activeFilter === v ? 'on' : ''}" data-filter="${v}" role="radio" aria-checked="${activeFilter === v}">${t(en, ar)}</button>`).join('');
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.filter)));
  updateFilterCount();
}
function updateFilterCount() {
  const n = PRODUCTS.filter(p => activeFilter === 'all' || p.cat === activeFilter).length;
  $('#filterCount').textContent = t(
    `${n} of ${PRODUCTS.length} signatures`,
    `${n} من ${PRODUCTS.length} توقيعات`);
}
function applyFilter(v) {
  if (v === activeFilter) return;
  activeFilter = v;
  renderFilterChips();
  const grid = $('#productGrid');
  const doSwap = () => {
    let i = 0;
    $$('#productGrid .product-card').forEach(card => {
      const show = v === 'all' || card.dataset.cat === v;
      card.classList.toggle('gone', !show);
      card.classList.remove('card-in');
      if (show) { card.style.animationDelay = (i++ * 0.07) + 's'; void card.offsetWidth; card.classList.add('card-in', 'in'); }
    });
    grid.classList.remove('filtering');
  };
  if (reduced) { doSwap(); return; }
  grid.classList.add('filtering');
  setTimeout(doSwap, 300);
}
renderFilterChips();

/* hover tilt on cards (desktop fine pointer) */
if (finePointer && !reduced) {
  document.addEventListener('pointermove', e => {
    const card = e.target.closest?.('.product-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - .5;
    const ny = (e.clientY - r.top) / r.height - .5;
    card.style.setProperty('--ry', (nx * 16) + 'deg');
    card.style.setProperty('--rx', (-ny * 10) + 'deg');
  }, { passive: true });
}

/* ---------- product detail ---------- */
let current = PRODUCTS[0], currentSize = 100, currentQty = 1;
function openDetail(id, scroll = true) {
  current = PRODUCTS.find(p => p.id === id) || PRODUCTS[0];
  currentSize = 100; currentQty = 1; $('#qtyVal').textContent = 1;
  $('#detailVisual').style.background = current.bg;
  const db = $('#detailBottle');
  db.className = `css-bottle big shape-${current.shape} cap-${current.cap}`;
  db.style.setProperty('--liquid', current.liquid);
  $('#detailFamily').textContent = current.family;
  $('#detailName').textContent = current.name;
  $('#detailDesc').textContent = current.desc;
  $('#detailTop').textContent = current.top;
  $('#detailHeart').textContent = current.heart;
  $('#detailBase').textContent = current.base;
  $('#detailLongevity').textContent = current.longevity;
  $('#detailIntensity').textContent = current.intensity;
  $('#detailOccasion').textContent = current.occasion;
  $('#detailStock').textContent = current.stock;
  renderSizes(); updateDetailPrice();
  scene.tint(current.liquid);
  const sec = $('#productDetail');
  sec.hidden = false;
  const grid = sec.querySelector('.detail-grid');
  grid.style.animation = 'none'; void grid.offsetWidth; grid.style.animation = '';
  if (scroll) sec.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
function renderSizes() {
  $('#sizeRow').innerHTML = SIZES.map(s =>
    `<button class="size-btn ${s.ml === currentSize ? 'on' : ''}" data-size="${s.ml}" role="radio" aria-checked="${s.ml === currentSize}">${s.ml}ml · ${money(priceFor(current, s.ml))}</button>`).join('');
  $$('.size-btn').forEach(b => b.addEventListener('click', () => { currentSize = +b.dataset.size; renderSizes(); updateDetailPrice(); }));
}
function updateDetailPrice() { $('#detailPrice').textContent = money(priceFor(current, currentSize)) + ' (demo)'; }
$('#detailBack').addEventListener('click', () => { $('#productDetail').hidden = true; $('#collection').scrollIntoView({ behavior: 'smooth' }); });
$('#qtyMinus').addEventListener('click', () => { currentQty = Math.max(1, currentQty - 1); $('#qtyVal').textContent = currentQty; });
$('#qtyPlus').addEventListener('click', () => { currentQty = Math.min(9, currentQty + 1); $('#qtyVal').textContent = currentQty; });
$('#detailSpray').addEventListener('click', () => {
  const mist = $('#detailMist');
  mist.innerHTML = Array.from({ length: 54 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - .5) * 1.5, d = 90 + Math.random() * 200;
    const big = i % 3 === 0;
    return `<i style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-delay:${Math.random() * .12}s;${big ? 'width:11px;height:11px' : ''}"></i>`;
  }).join('');
  mist.classList.remove('go'); void mist.offsetWidth; mist.classList.add('go');
  const db = $('#detailBottle');
  const sc = innerWidth < 620 ? 1.24 : 1.42;
  db.animate(
    [{ transform: `scale(${sc}) translateY(0)` }, { transform: `scale(${sc}) translateY(7px)` }, { transform: `scale(${sc}) translateY(0)` }],
    { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
  spraySound();
});
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]'), view = e.target.closest('[data-view]'), card = e.target.closest('.product-card');
  if (add) { e.stopPropagation(); addToCart(add.dataset.add, 100, 1, add); return; }
  if (view) { openDetail(view.dataset.view); return; }
  if (card && !e.target.closest('button')) openDetail(card.dataset.id);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.classList?.contains('product-card')) openDetail(e.target.dataset.id);
  if (e.key === 'Escape') { closeCart(); $$('.overlay').forEach(o => o.hidden = true); }
});
$('#addToCartBtn').addEventListener('click', e => addToCart(current.id, currentSize, currentQty, e.currentTarget));
$('#buyNowBtn').addEventListener('click', e => { addToCart(current.id, currentSize, currentQty, e.currentTarget, false); openCart(); });

/* ---------- packaging: distinct concepts + inertia drag ---------- */
let packIdx = 0;
function renderPack(animate = false) {
  const p = PACKAGING[packIdx];
  const box = $('#packBox');
  box.className = 'box3d ' + p.cls;
  $$('#packBox .face').forEach(f => f.style.background =
    f.classList.contains('front') || f.classList.contains('back') ? p.face : p.side);
  if (p.id === 'minimal') {
    $$('#packBox .face').forEach(f => f.style.background =
      f.classList.contains('front') || f.classList.contains('back')
        ? 'linear-gradient(160deg,#f4ecdc,#e3d7bd)' : 'linear-gradient(160deg,#e9dfc9,#d8c9a8)');
  }
  const desc = $('#packDesc');
  desc.textContent = p.desc;
  desc.classList.remove('swap'); void desc.offsetWidth; desc.classList.add('swap');
  $('#packOptions').innerHTML = PACKAGING.map((x, i) =>
    `<button class="size-btn ${i === packIdx ? 'on' : ''}" data-pack="${i}" role="radio" aria-checked="${i === packIdx}">${x.name}</button>`).join('');
  $$('[data-pack]').forEach(b => b.addEventListener('click', () => {
    if (+b.dataset.pack === packIdx) return;
    packIdx = +b.dataset.pack;
    const stage = $('#packStage');
    stage.classList.remove('switching'); void stage.offsetWidth; stage.classList.add('switching');
    renderPack(true);
  }));
}
renderPack();
(function packDrag() {
  const stage = $('#packStage'), box = $('#packBox');
  let rx = -12, ry = -28, drag = false, lx = 0, ly = 0, auto = !reduced;
  let velY = 0, velX = 0, lastMoveT = 0;
  const apply = () => box.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  apply();
  stage.addEventListener('pointerdown', e => {
    drag = true; auto = false; velY = 0; velX = 0;
    lx = e.clientX; ly = e.clientY; lastMoveT = performance.now();
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now(), dt = Math.max(now - lastMoveT, 1);
    const dx = e.clientX - lx, dy = e.clientY - ly;
    ry += dx * .45;
    rx = Math.max(-42, Math.min(28, rx - dy * .3));
    velY = (dx * .45) / dt * 16;   // deg per frame-ish
    velX = (-dy * .3) / dt * 16;
    lx = e.clientX; ly = e.clientY; lastMoveT = now;
    apply();
  });
  const release = () => { drag = false; };
  ['pointerup', 'pointercancel'].forEach(ev => stage.addEventListener(ev, release));
  (function spin() {
    if (!drag) {
      if (Math.abs(velY) > 0.02 || Math.abs(velX) > 0.02) {
        ry += velY; rx = Math.max(-42, Math.min(28, rx + velX));
        velY *= 0.94; velX *= 0.9;
        apply();
      } else if (auto) { ry += .32; apply(); }
    }
    requestAnimationFrame(spin);
  })();
})();

/* ---------- unboxing: staged sequence ---------- */
function burst(el, n = 40) {
  el.innerHTML = Array.from({ length: n }, () => {
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 200;
    return `<i style="--dx:${Math.cos(a) * d}px;--dy:${-Math.abs(Math.sin(a)) * d - 40}px;animation-delay:${Math.random() * .5}s"></i>`;
  }).join('');
}
const unboxStage = $('#unboxStage');
let unboxTimers = [], unboxState = 'closed';
function unboxText(msg) {
  const el = $('#unboxText');
  el.textContent = msg;
  el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
}
function clearUnboxTimers() { unboxTimers.forEach(clearTimeout); unboxTimers = []; }
function openUnbox() {
  clearUnboxTimers();
  unboxState = 'opening';
  const step = reduced ? 30 : 1;
  const at = (ms, fn) => unboxTimers.push(setTimeout(fn, ms * step));
  unboxStage.classList.remove('open');
  at(60, () => { unboxStage.classList.add('s1'); unboxText(t('The seal gives way…', 'ينكسر الختم…')); });
  at(680, () => { unboxStage.classList.add('s2'); unboxText(t('The lid lifts, ribbon falls away.', 'يرتفع الغطاء وتسقط الشريطة.')); });
  at(1500, () => { unboxStage.classList.add('s3'); burst($('#unboxParticles'), 26); unboxText(t('Gold light from within.', 'نور ذهبي من الداخل.')); });
  at(2250, () => { unboxStage.classList.add('s4'); burst($('#unboxParticles'), 44); unboxText(t('The bottle rises and turns to you.', 'ترتفع الزجاجة وتدور نحوك.')); });
  at(4100, () => {
    unboxStage.classList.add('s5'); unboxState = 'open';
    unboxText(t('NOIR — leave a trace, not a noise.', 'NOIR — اترك أثرًا، لا ضجيجًا.'));
  });
}
function closeUnbox() {
  clearUnboxTimers();
  unboxState = 'closed';
  unboxStage.classList.remove('s1', 's2', 's3', 's4', 's5', 'open');
  unboxText(lang === 'ar' ? I18N.ar.unbox_hint : 'A closed NOIR box, waiting.');
}
$('#unboxOpen').addEventListener('click', openUnbox);
$('#unboxClose').addEventListener('click', closeUnbox);
$('#unboxRestart').addEventListener('click', () => {
  closeUnbox();
  unboxTimers.push(setTimeout(openUnbox, reduced ? 60 : 750));
});

/* ---------- finder: 6 questions, progress, back, runner-up ---------- */
const QUESTIONS = [
  { q: 'Which fragrance family do you prefer?', ar: 'أي عائلة عطرية تفضل؟',
    opts: [['Fresh','fresh','منعشة'],['Woody','woody','خشبية'],['Floral','floral','زهرية'],['Oud / Oriental','oriental','عود / شرقي'],['Sweet','sweet','حلوة'],['Spicy','spicy','حارة']] },
  { q: 'Which notes call to you?', ar: 'أي نوتات تناديك؟',
    opts: [['Citrus sparkle','citrus','حمضيات'],['Rose petals','rose','ورد'],['Dark woods','wood','أخشاب داكنة'],['Vanilla warmth','vanilla','فانيليا'],['Clean musk','musknote','مسك نظيف'],['Warm spice','spice','توابل دافئة']] },
  { q: 'When do you wear perfume?', ar: 'متى تضع العطر؟',
    opts: [['Daily','daily','يوميًا'],['Work','work','العمل'],['Evening','evening','المساء'],['Special occasions','special','مناسبات خاصة']] },
  { q: 'Which season is it for?', ar: 'لأي فصل؟',
    opts: [['Spring','spring','الربيع'],['Summer','summer','الصيف'],['Autumn','autumn','الخريف'],['Winter','winter','الشتاء']] },
  { q: 'What intensity do you prefer?', ar: 'ما القوة التي تفضلها؟',
    opts: [['Light','light','خفيفة'],['Moderate','moderate','متوسطة'],['Strong','strong','قوية']] },
  { q: 'What mood should it leave?', ar: 'ما الإحساس الذي يتركه؟',
    opts: [['Confident','confident','ثقة'],['Romantic','romantic','رومانسية'],['Calm','calm','هدوء'],['Bold','bold','جرأة'],['Elegant','elegant','أناقة']] },
];
let finderStep = 0, finderDir = 1;
const finderAnswers = [];
function renderFinder() {
  const card = $('#finderCard');
  if (finderStep < QUESTIONS.length) {
    const { q, ar, opts } = QUESTIONS[finderStep];
    card.innerHTML = `
      <div class="finder-progress"><i style="width:${finderStep / QUESTIONS.length * 100}%"></i></div>
      <p class="finder-step-label">${t('QUESTION', 'سؤال')} ${finderStep + 1} / ${QUESTIONS.length}</p>
      <div class="finder-body ${finderDir < 0 ? 'back' : ''}">
        <h3>${lang === 'ar' ? ar : q}</h3>
        <div class="finder-options">${opts.map(([label, v, arLabel]) =>
          `<button class="finder-opt ${finderAnswers[finderStep] === v ? 'picked' : ''}" data-v="${v}">${lang === 'ar' ? arLabel : label}</button>`).join('')}</div>
      </div>
      <div class="finder-nav">
        <button class="finder-back" id="finderBack" ${finderStep === 0 ? 'disabled' : ''}>← ${t('Back', 'رجوع')}</button>
        <span class="finder-step-label" style="margin:0">${Math.round(finderStep / QUESTIONS.length * 100)}%</span>
      </div>`;
    $$('.finder-opt').forEach(b => b.addEventListener('click', () => {
      b.classList.add('picked');
      finderAnswers[finderStep] = b.dataset.v;
      finderDir = 1;
      setTimeout(() => { finderStep++; renderFinder(); }, reduced ? 0 : 240);
    }));
    $('#finderBack').addEventListener('click', () => {
      if (finderStep === 0) return;
      finderDir = -1; finderStep--; renderFinder();
    });
  } else {
    const scored = PRODUCTS.map(p => ({ p, s: finderAnswers.filter(a => p.match.includes(a)).length }))
      .sort((a, b) => b.s - a.s || a.p.price - b.p.price);
    const best = scored[0].p, runner = scored[1].p, third = scored[2].p;
    const notes = [...new Set([best.top, best.heart, best.base].join(',').split(',').map(s => s.trim()))];
    card.innerHTML = `
      <div class="finder-progress"><i style="width:100%"></i></div>
      <div class="finder-body finder-result">
        <p class="eyebrow">${t('YOUR SIGNATURE', 'توقيعك')}</p>
        ${bottleHTML(best)}
        <h3>${best.name}</h3>
        <p class="finder-why">${best.desc} ${t(
          `Matched ${scored[0].s} of your ${QUESTIONS.length} choices — ${best.family.toLowerCase()}, ${best.intensity.toLowerCase()} intensity, made for ${best.occasion.toLowerCase()}.`,
          `طابق ${scored[0].s} من اختياراتك الستة — ${best.family}، قوة ${best.intensity}، مناسب لـ${best.occasion}.`)}</p>
        <div class="finder-notes">${notes.map(n => `<span>${n}</span>`).join('')}</div>
        <p class="price">${money(best.price)} <small>/ 100ml demo</small></p>
        <div class="card-ctas">
          <button class="btn gold" data-add="${best.id}">ADD TO BAG</button>
          <button class="btn outline" data-view="${best.id}">DETAILS</button>
          <button class="btn outline" id="finderAgain">${t('RETAKE', 'إعادة')}</button>
        </div>
        <div class="finder-runner">
          <p class="eyebrow">${t('ALSO WORTH MEETING', 'اختيار آخر يناسبك')}</p>
          <div class="runner-row">
            ${bottleHTML(runner)}
            <div><h4>${runner.name}</h4><p>${runner.desc}</p><p class="price" style="margin:6px 0">${money(runner.price)} <small>/ 100ml demo</small></p></div>
            <button class="btn outline" data-view="${runner.id}">${t('VIEW', 'عرض')}</button>
          </div>
          <div class="runner-row">
            ${bottleHTML(third)}
            <div><h4>${third.name}</h4><p>${third.desc}</p><p class="price" style="margin:6px 0">${money(third.price)} <small>/ 100ml demo</small></p></div>
            <button class="btn outline" data-view="${third.id}">${t('VIEW', 'عرض')}</button>
          </div>
        </div>
      </div>
      <div class="finder-nav">
        <button class="finder-back" id="finderBack">← ${t('Back', 'رجوع')}</button><span></span>
      </div>`;
    $('#finderAgain').addEventListener('click', () => { finderStep = 0; finderDir = 1; finderAnswers.length = 0; renderFinder(); });
    $('#finderBack').addEventListener('click', () => { finderDir = -1; finderStep = QUESTIONS.length - 1; renderFinder(); });
  }
}
renderFinder();

/* ---------- cart ---------- */
let cart = [];
try { cart = JSON.parse(localStorage.getItem('noir-cart') || '[]'); } catch { cart = []; }
const saveCart = () => localStorage.setItem('noir-cart', JSON.stringify(cart));
const cartTotals = () => {
  const subtotal = cart.reduce((sum, it) => sum + priceFor(PRODUCTS.find(p => p.id === it.id), it.size) * it.qty, 0);
  const delivery = cart.length === 0 ? 0 : (subtotal >= 3000 ? 0 : 80);
  return { subtotal, delivery, total: subtotal + delivery, count: cart.reduce((s, i) => s + i.qty, 0) };
};
function bagCelebrate() {
  const bag = $('#bagBtn'), count = $('#bagCount');
  bag.classList.remove('pulse', 'shake'); void bag.offsetWidth; bag.classList.add('pulse');
  count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop');
}
function flyToBag(fromEl, product) {
  if (!fromEl || reduced) { bagCelebrate(); return; }
  const dot = $('#flyDot'), a = fromEl.getBoundingClientRect(), b = $('#bagBtn').getBoundingClientRect();
  dot.innerHTML = product ? bottleHTML(product) : '';
  dot.style.left = (a.left + a.width / 2) + 'px';
  dot.style.top = (a.top + a.height / 2) + 'px';
  dot.style.opacity = 1;
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 2 - a.top - a.height / 2;
  dot.animate([
    { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy - 110}px)) scale(.72) rotate(-9deg)`, opacity: 1, offset: .55 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3) rotate(7deg)`, opacity: .75 }
  ], { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => {
    dot.style.opacity = 0; dot.innerHTML = '';
    bagCelebrate();
  };
}
function addToCart(id, size, qty, fromEl, announce = true) {
  const found = cart.find(i => i.id === id && i.size === size);
  if (found) found.qty = Math.min(9, found.qty + qty); else cart.push({ id, size, qty });
  saveCart(); renderCart();
  flyToBag(fromEl, PRODUCTS.find(p => p.id === id));
  if (announce) toast(`${PRODUCTS.find(p => p.id === id).name} ${size}ml — ${lang === 'ar' ? 'أُضيف لحقيبتك' : 'added to your bag'}`);
}
const EMPTY_BAG_SVG = `<svg class="bag-svg" viewBox="0 0 96 110" fill="none" aria-hidden="true">
  <path d="M14 34h68l-5.5 66a8 8 0 0 1-8 7.4h-41a8 8 0 0 1-8-7.4L14 34Z" fill="rgba(198,161,91,.08)" stroke="#C6A15B" stroke-width="2"/>
  <path d="M32 34V27a16 16 0 0 1 32 0v7" stroke="#E7D7B5" stroke-width="2.4"/>
  <circle cx="32" cy="42" r="3" fill="#C6A15B"/><circle cx="64" cy="42" r="3" fill="#C6A15B"/>
  <text x="48" y="82" text-anchor="middle" font-family="Georgia,serif" font-size="21" letter-spacing="4" fill="#C6A15B">N</text>
  <path d="M22 98h52" stroke="rgba(198,161,91,.4)" stroke-width="1.4"/></svg>`;
function renderCart() {
  const { subtotal, delivery, total, count } = cartTotals();
  $('#bagCount').textContent = count;
  const body = $('#cartBody'), foot = $('#cartFoot');
  if (!cart.length) {
    body.innerHTML = `<div class="empty-cart"><span class="bag-art">${EMPTY_BAG_SVG}</span>
      <p>${t('YOUR NEXT SIGNATURE SCENT IS WAITING.', 'عطرك المميز القادم في انتظارك.')}</p>
      <button class="btn gold" id="emptyExplore">${t('EXPLORE THE COLLECTION', 'تصفح المجموعة')}</button></div>`;
    foot.innerHTML = '';
    $('#emptyExplore').addEventListener('click', () => { closeCart(); $('#collection').scrollIntoView({ behavior: 'smooth' }); });
    return;
  }
  body.innerHTML = cart.map((it, idx) => {
    const p = PRODUCTS.find(x => x.id === it.id);
    return `<div class="cart-item" data-row="${idx}">
      <div class="cart-thumb" style="background:${p.bg}">${bottleHTML(p)}</div>
      <div><h4>${p.name}</h4><small>${it.size}ml · ${p.family}</small>
        <div><span class="cart-qty">
          <button data-dec="${idx}" aria-label="Decrease">−</button><b>${it.qty}</b><button data-inc="${idx}" aria-label="Increase">+</button>
        </span><button class="remove-btn" data-remove="${idx}">${lang === 'ar' ? 'حذف' : 'Remove'}</button></div>
      </div>
      <span class="line-price">${money(priceFor(p, it.size) * it.qty)}</span>
    </div>`;
  }).join('');
  foot.innerHTML = `<div class="totals">
      <div><span>${lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}</span><span>${money(subtotal)}</span></div>
      <div><span>${lang === 'ar' ? 'التوصيل' : 'Delivery'}</span><span>${delivery === 0 ? (lang === 'ar' ? 'مجاني' : 'Free') : money(delivery)}</span></div>
      <div class="grand"><span>${lang === 'ar' ? 'الإجمالي' : 'Total'}</span><span>${money(total)}</span></div>
    </div>
    <button class="btn gold" id="checkoutBtn" style="width:100%">${lang === 'ar' ? 'إتمام الشراء' : 'CHECKOUT'}</button>`;
  $$('[data-inc]').forEach(b => b.addEventListener('click', () => { cart[+b.dataset.inc].qty = Math.min(9, cart[+b.dataset.inc].qty + 1); saveCart(); renderCart(); }));
  $$('[data-dec]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.dec;
    if (cart[i].qty <= 1) removeCartItem(i, b); else { cart[i].qty--; saveCart(); renderCart(); }
  }));
  $$('[data-remove]').forEach(b => b.addEventListener('click', () => removeCartItem(+b.dataset.remove, b)));
  $('#checkoutBtn').addEventListener('click', openCheckout);
}
function removeCartItem(idx, btn) {
  const row = btn?.closest('.cart-item');
  const done = () => { cart.splice(idx, 1); saveCart(); renderCart(); toast(lang === 'ar' ? 'حُذف من الحقيبة' : 'Removed from bag'); };
  if (!row || reduced) { done(); return; }
  row.style.height = row.offsetHeight + 'px';
  requestAnimationFrame(() => {
    row.classList.add('leaving');
    row.style.height = '0px'; row.style.paddingTop = '0'; row.style.paddingBottom = '0';
  });
  setTimeout(done, 470);
}
function openCart() { renderCart(); $('#cartDrawer').classList.add('open'); $('#cartDrawer').setAttribute('aria-hidden', 'false'); $('#cartScrim').hidden = false; }
function closeCart() { $('#cartDrawer').classList.remove('open'); $('#cartDrawer').setAttribute('aria-hidden', 'true'); $('#cartScrim').hidden = true; }
$('#bagBtn').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
$('#cartScrim').addEventListener('click', closeCart);
renderCart();

/* ---------- checkout ---------- */
function summaryHTML() {
  const { subtotal, delivery, total } = cartTotals();
  const lines = cart.map(it => {
    const p = PRODUCTS.find(x => x.id === it.id);
    return `<div style="display:flex;justify-content:space-between;gap:12px"><span>${p.name} ${it.size}ml × ${it.qty}</span><span>${money(priceFor(p, it.size) * it.qty)}</span></div>`;
  }).join('');
  return `${lines}<div style="display:flex;justify-content:space-between;color:var(--muted);margin-top:8px"><span>Subtotal</span><span>${money(subtotal)}</span></div>
    <div style="display:flex;justify-content:space-between;color:var(--muted)"><span>Delivery</span><span>${delivery === 0 ? 'Free' : money(delivery)}</span></div>
    <div style="display:flex;justify-content:space-between;font-weight:700;color:var(--champagne);border-top:1px solid var(--border);margin-top:10px;padding-top:10px"><span>Total (COD)</span><span>${money(total)}</span></div>`;
}
function openCheckout() {
  if (!cart.length) return;
  closeCart();
  $('#checkoutSummary').innerHTML = summaryHTML();
  $('#checkoutMsg').textContent = '';
  $('#checkoutOverlay').hidden = false;
}
const phoneOK = v => /^01[0125]\d{8}$/.test(v.replace(/[\s-]/g, ''));
$('#checkoutForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), msg = $('#checkoutMsg');
  const fail = text => { msg.textContent = text; msg.classList.add('err'); };
  msg.classList.remove('err');
  if (!String(f.get('name')).trim()) return fail(lang === 'ar' ? 'اكتب الاسم الكامل.' : 'Please enter your full name.');
  if (!phoneOK(String(f.get('phone')))) return fail(lang === 'ar' ? 'رقم الموبايل المصري غير صحيح (11 رقمًا يبدأ بـ01).' : 'Enter a valid Egyptian mobile: 11 digits starting 01.');
  if (f.get('phone2') && !phoneOK(String(f.get('phone2')))) return fail(lang === 'ar' ? 'الرقم الثاني غير صحيح.' : 'Second phone is not a valid Egyptian mobile.');
  if (!f.get('gov')) return fail(lang === 'ar' ? 'اختر المحافظة.' : 'Please choose your governorate.');
  if (!String(f.get('city')).trim()) return fail(lang === 'ar' ? 'اكتب المدينة.' : 'Please enter your city.');
  if (String(f.get('address')).trim().length < 8) return fail(lang === 'ar' ? 'اكتب العنوان كاملًا.' : 'Please enter your full address.');
  const { total } = cartTotals();
  const orderNo = 'NOIR-DEMO-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const items = cart.map(it => `${PRODUCTS.find(p => p.id === it.id).name} ${it.size}ml × ${it.qty}`).join(' · ');
  $('#confirmDetails').innerHTML =
    `Order <b>${orderNo}</b> (demo — nothing was submitted)<br>${items}<br>
     Total <b>${money(total)}</b> · Cash on Delivery<br>
     ${f.get('name')} — ${f.get('city')}, ${f.get('gov')}`;
  $('#checkoutOverlay').hidden = true;
  $('#confirmOverlay').hidden = false;
  const box = $('#confirmBox'); box.classList.remove('go'); burst($('#confirmParticles')); void box.offsetWidth; box.classList.add('go');
  cart = []; saveCart(); renderCart(); e.target.reset();
});

/* ---------- search / overlays / newsletter ---------- */
$('#searchBtn').addEventListener('click', () => {
  $('#searchOverlay').hidden = false; renderSearch(''); setTimeout(() => $('#searchInput').focus(), 60);
});
function renderSearch(q) {
  const hits = PRODUCTS.filter(p => (p.name + ' ' + p.family + ' ' + p.top + p.heart + p.base).toLowerCase().includes(q.toLowerCase()));
  $('#searchResults').innerHTML = hits.length ? hits.map(p =>
    `<button class="search-item" data-view="${p.id}"><span>${p.name}<br><small>${p.family}</small></span><b>${money(p.price)}</b></button>`).join('')
    : `<p style="color:var(--muted)">${lang === 'ar' ? 'لا نتائج.' : 'No matches in the demo catalogue.'}</p>`;
  $$('#searchResults [data-view]').forEach(b => b.addEventListener('click', () => { $('#searchOverlay').hidden = true; openDetail(b.dataset.view); }));
}
$('#searchInput').addEventListener('input', e => renderSearch(e.target.value));
$$('[data-close]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.close).hidden = true));
$$('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) o.hidden = true; }));
$('#newsletterForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#newsletterEmail').value.trim(), msg = $('#newsletterMsg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg.textContent = lang === 'ar' ? 'اكتب بريدًا صحيحًا.' : 'Please enter a valid email.'; msg.classList.add('err'); return; }
  msg.classList.remove('err');
  msg.textContent = lang === 'ar' ? 'أهلًا بك في الدائرة الداخلية (تجريبي — لم يُرسل شيء).' : 'Welcome to the inner circle (demo — nothing was sent).';
  e.target.reset();
});

/* ---------- scroll storytelling: reveals, tones, parallax ---------- */
(function scrollStory() {
  // title word reveal for latin titles; line reveal otherwise (Arabic joining preserved)
  $$('.section-title').forEach((title, ti) => {
    if (reduced) { title.classList.add('in'); return; }
    const text = title.textContent.trim();
    if (/^[A-Za-z0-9 ,.'’&\-—]+$/.test(text) && !title.querySelector('em,br')) {
      title.innerHTML = text.split(/\s+/).map((w, i) =>
        `<span class="w"><span style="transition-delay:${i * 0.09}s">${w}</span></span>`).join(' ');
    } else {
      title.classList.add('line-reveal');
    }
  });
  // variant assignment for section children
  $$('.section').forEach((sec, i) => {
    sec.querySelectorAll('.eyebrow,.section-sub').forEach(el => el.classList.add('reveal'));
  });
  $('#notesStage')?.classList.add('reveal-zoom');
  $('#packStage')?.classList.add('reveal-zoom');
  $('#unboxStage')?.classList.add('reveal-zoom');
  $('#finderCard')?.classList.add('reveal');
  $$('.layer-card').forEach((c, i) => c.classList.add(i === 0 ? 'reveal-left' : i === 2 ? 'reveal-right' : 'reveal'));
  $$('.about-stats > div').forEach((c, i) => c.classList.add('reveal'));

  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$('.reveal,.reveal-left,.reveal-right,.reveal-zoom,.section-title').forEach(el => io.observe(el));
  // safety: never leave in-viewport content hidden if IO is delayed (slow devices)
  let revealTick = false;
  const revealCheck = () => {
    if (revealTick) return; revealTick = true;
    requestAnimationFrame(() => {
      revealTick = false;
      $$('.reveal:not(.in),.reveal-left:not(.in),.reveal-right:not(.in),.reveal-zoom:not(.in),.section-title:not(.in)')
        .forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 0.92 && r.bottom > 0) el.classList.add('in'); });
    });
  };
  addEventListener('scroll', revealCheck, { passive: true });
  setTimeout(revealCheck, 600);

  // background tone shifts per section
  const toneIO = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) document.body.style.backgroundColor = en.target.dataset.tone;
  }), { rootMargin: '-42% 0px -42% 0px' });
  $$('[data-tone]').forEach(el => toneIO.observe(el));

  // parallax backgrounds
  if (!reduced) {
    const layers = $$('[data-parallax]');
    let ticking = false;
    const update = () => {
      ticking = false;
      layers.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const off = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.parallax);
        el.style.setProperty('--py', (-off) + 'px');
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();

/* ---------- micro-interactions: magnetic buttons + cursor glow ---------- */
if (finePointer && !reduced) {
  document.addEventListener('pointermove', e => {
    const btn = e.target.closest?.('.btn.gold');
    $$('.btn.gold').forEach(b => { if (b !== btn) b.style.transform = ''; });
    if (btn) {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      btn.style.transform = `translate(${dx * .14}px, ${dy * .22 - 2}px)`;
    }
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const btn = e.target.closest?.('.btn.gold');
    if (btn && !btn.contains(e.relatedTarget)) btn.style.transform = '';
  });
  const glow = $('#cursorGlow');
  let gx = -400, gy = -400, tx = -400, ty = -400;
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY; glow.style.opacity = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => glow.style.opacity = 0);
  (function glowLoop() {
    gx += (tx - gx) * .09; gy += (ty - gy) * .09;
    glow.style.transform = `translate(${gx - 170}px, ${gy - 170}px)`;
    requestAnimationFrame(glowLoop);
  })();
}

openDetail('noir-black', false);
$('#productDetail').hidden = true;
