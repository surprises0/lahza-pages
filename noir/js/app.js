import { PRODUCTS, SIZES, NOTES, PACKAGING, REVIEWS, I18N } from './data.js';
import { initScene } from './scene3d.js';
import { ING_B64 } from './assets-data.js';
document.querySelector('.notes-bg').src = 'data:image/webp;base64,' + ING_B64;

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = n => n.toLocaleString('en-EG') + ' EGP';
const priceFor = (p, ml) => Math.round(p.price * SIZES.find(s => s.ml === ml).mult / 10) * 10;

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

/* ---------- intro: particles form NOIR ---------- */
(function intro() {
  const wrap = $('#intro'), canvas = $('#introCanvas');
  const finish = () => { wrap.classList.add('done'); setTimeout(() => wrap.remove(), 1000); };
  $('#introSkip').addEventListener('click', finish);
  if (reduced) { finish(); return; }
  const ctx = canvas.getContext('2d');
  let W, H, parts = [], raf, start = performance.now();
  function build() {
    W = canvas.width = innerWidth; H = canvas.height = innerHeight;
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const o = off.getContext('2d');
    const fs = Math.min(W * 0.24, 230);
    o.font = `600 ${fs}px "Cormorant Garamond", Georgia, serif`;
    o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillStyle = '#fff'; o.fillText('N O I R', W / 2, H / 2 - 20);
    const data = o.getImageData(0, 0, W, H).data;
    const gap = W < 640 ? 5 : 4, targets = [];
    for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap)
      if (data[(y * W + x) * 4 + 3] > 128) targets.push([x, y]);
    const max = W < 640 ? 900 : 1700;
    const step = Math.max(1, Math.floor(targets.length / max));
    parts = targets.filter((_, i) => i % step === 0).map(([tx, ty]) => ({
      x: W / 2 + (Math.random() - .5) * W * .9, y: H / 2 + (Math.random() - .5) * H * .9,
      tx, ty, s: Math.random() * 1.7 + .5, d: Math.random() * 700
    }));
  }
  function frame(now) {
    const el = now - start;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      const k = Math.max(0, Math.min(1, (el - p.d) / 1500));
      const e = 1 - Math.pow(1 - k, 3);
      const x = p.x + (p.tx - p.x) * e, y = p.y + (p.ty - p.y) * e;
      ctx.fillStyle = `rgba(231,215,181,${0.25 + e * 0.75})`;
      ctx.beginPath(); ctx.arc(x, y, p.s, 0, 7); ctx.fill();
    }
    if (el < 3100) raf = requestAnimationFrame(frame);
    else finish();
  }
  build(); raf = requestAnimationFrame(frame);
  addEventListener('resize', () => { if (document.body.contains(wrap)) build(); }, { once: true });
  setTimeout(finish, 4200);
})();

/* ---------- header / nav / progress ---------- */
const header = $('#siteHeader');
addEventListener('scroll', () => {
  header.classList.toggle('scrolled', scrollY > 40);
  const max = document.documentElement.scrollHeight - innerHeight;
  $('#scrollProgress').style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
}, { passive: true });
$('#menuBtn').addEventListener('click', () => $('#mainNav').classList.toggle('open'));
$$('#mainNav a').forEach(a => a.addEventListener('click', () => $('#mainNav').classList.remove('open')));

/* ---------- language ---------- */
let lang = 'en';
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
  renderCart();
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
const scene = initScene($('#gl'), { onSpray: spraySound });
$('#sprayBtn').addEventListener('click', () => scene.spray());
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
addEventListener('scroll', onStoryScroll, { passive: true }); onStoryScroll();

/* ---------- notes ---------- */
function selectNote(n, btn) {
  $('#noteName').textContent = n.name;
  $('#noteLayer').textContent = n.layer;
  $('#noteDesc').textContent = n.desc;
  $$('.orb,.layer-card button').forEach(b => b.classList.toggle('on', b.dataset.note === n.name));
}
$('#notesOrbs').innerHTML = NOTES.map(n =>
  `<button class="orb" data-note="${n.name}" style="left:${n.x}%;top:${n.y}%;animation-delay:${(n.x % 5) * .4}s" aria-label="${n.name}">${n.name.split(' ')[0]}</button>`).join('');
$$('.orb').forEach((b, i) => b.addEventListener('click', () => selectNote(NOTES[i], b)));
$('#notesLayers').innerHTML = ['TOP NOTE', 'HEART NOTE', 'BASE NOTE'].map(layer => `
  <div class="layer-card"><h4>${layer}S</h4>
  ${NOTES.filter(n => n.layer === layer).map(n => `<button data-note="${n.name}">${n.name}</button>`).join('')}</div>`).join('');
$$('.layer-card button').forEach(b => b.addEventListener('click', () => selectNote(NOTES.find(n => n.name === b.dataset.note), b)));
selectNote(NOTES.find(n => n.name === 'Oud'));

/* ---------- products ---------- */
function bottleHTML(p) {
  return `<div class="css-bottle" style="--liquid:${p.liquid}"><i class="cap"></i><i class="neck"></i><i class="body"><b>NOIR</b></i></div>`;
}
function cardHTML(p) {
  return `<article class="product-card reveal" data-id="${p.id}" tabindex="0" role="button" aria-label="View ${p.name}">
    <div class="product-visual" style="background:${p.bg}">
      ${p.best ? '<span class="badge">BEST SELLER</span>' : p.isNew ? '<span class="badge">NEW</span>' : ''}
      <div class="glow" style="background:${p.glow}"></div>${bottleHTML(p)}
    </div>
    <div class="product-info">
      <p class="family">${p.family}</p><h3>${p.name}</h3><p class="desc">${p.desc}</p>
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
  `<div class="insta-tile reveal" style="background:${p.bg}"><span>${p.name}</span></div>`).join('') +
  `<div class="insta-tile reveal" style="background:radial-gradient(ellipse at 50% 35%,#2b2113,#080808 75%)"><span>NOIR</span></div>
   <div class="insta-tile reveal" style="background:radial-gradient(ellipse at 50% 35%,#1d1d1d,#080808 75%)"><span>TRACE</span></div>`;

/* ---------- product detail ---------- */
let current = PRODUCTS[0], currentSize = 100, currentQty = 1;
function openDetail(id, scroll = true) {
  current = PRODUCTS.find(p => p.id === id) || PRODUCTS[0];
  currentSize = 100; currentQty = 1; $('#qtyVal').textContent = 1;
  $('#detailVisual').style.background = current.bg;
  $('#detailBottle').style.setProperty('--liquid', current.liquid);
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
  $('#productDetail').hidden = false;
  if (scroll) $('#productDetail').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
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
  mist.innerHTML = Array.from({ length: 42 }, () => {
    const a = -Math.PI / 2 + (Math.random() - .5) * 1.5, d = 90 + Math.random() * 190;
    return `<i style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-delay:${Math.random() * .12}s"></i>`;
  }).join('');
  mist.classList.remove('go'); void mist.offsetWidth; mist.classList.add('go');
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

/* ---------- packaging ---------- */
let packIdx = 0;
function renderPack() {
  const p = PACKAGING[packIdx];
  $$('#packBox .face').forEach(f => f.style.background = f.classList.contains('front') || f.classList.contains('back') ? p.face : p.side);
  $('#packDesc').textContent = p.desc;
  $('#packOptions').innerHTML = PACKAGING.map((x, i) =>
    `<button class="size-btn ${i === packIdx ? 'on' : ''}" data-pack="${i}" role="radio" aria-checked="${i === packIdx}">${x.name}</button>`).join('');
  $$('[data-pack]').forEach(b => b.addEventListener('click', () => { packIdx = +b.dataset.pack; renderPack(); }));
}
renderPack();
(function packDrag() {
  const stage = $('#packStage'), box = $('#packBox');
  let rx = -12, ry = -28, drag = false, lx = 0, ly = 0, auto = !reduced;
  const apply = () => box.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  apply();
  stage.addEventListener('pointerdown', e => { drag = true; auto = false; lx = e.clientX; ly = e.clientY; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    ry += (e.clientX - lx) * .45; rx = Math.max(-42, Math.min(28, rx - (e.clientY - ly) * .3));
    lx = e.clientX; ly = e.clientY; apply();
  });
  ['pointerup', 'pointercancel'].forEach(ev => stage.addEventListener(ev, () => drag = false));
  (function spin() { if (auto && !drag) { ry += .35; apply(); } requestAnimationFrame(spin); })();
})();

/* ---------- unboxing ---------- */
function burst(el) {
  el.innerHTML = Array.from({ length: 36 }, () => {
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 190;
    return `<i style="--dx:${Math.cos(a) * d}px;--dy:${-Math.abs(Math.sin(a)) * d - 40}px;animation-delay:${Math.random() * .5}s"></i>`;
  }).join('');
}
const unboxStage = $('#unboxStage');
$('#unboxOpen').addEventListener('click', () => {
  burst($('#unboxParticles')); unboxStage.classList.add('open');
  $('#unboxText').textContent = lang === 'ar' ? 'ترتفع الزجاجة من قلب الذهب والظلام.' : 'The bottle rises from gold and darkness.';
});
$('#unboxClose').addEventListener('click', () => {
  unboxStage.classList.remove('open');
  $('#unboxText').textContent = lang === 'ar' ? I18N.ar.unbox_hint : 'A closed NOIR box, waiting.';
});
$('#unboxRestart').addEventListener('click', () => {
  unboxStage.classList.remove('open');
  setTimeout(() => $('#unboxOpen').click(), reduced ? 50 : 650);
});

/* ---------- finder ---------- */
const QUESTIONS = [
  { q: 'Which fragrance family do you prefer?', ar: 'أي عائلة عطرية تفضل؟', opts: [['Fresh','fresh'],['Woody','woody'],['Floral','floral'],['Oriental','oriental'],['Sweet','sweet'],['Spicy','spicy']] },
  { q: 'When do you wear perfume?', ar: 'متى تضع العطر؟', opts: [['Daily','daily'],['Work','work'],['Evening','evening'],['Special occasions','special']] },
  { q: 'What intensity do you prefer?', ar: 'ما القوة التي تفضلها؟', opts: [['Light','light'],['Moderate','moderate'],['Strong','strong']] },
];
let finderStep = 0; const finderAnswers = [];
function renderFinder() {
  const card = $('#finderCard');
  if (finderStep < QUESTIONS.length) {
    const { q, ar, opts } = QUESTIONS[finderStep];
    card.innerHTML = `<div class="finder-progress"><i style="width:${finderStep / QUESTIONS.length * 100}%"></i></div>
      <h3>${lang === 'ar' ? ar : q}</h3>
      <div class="finder-options">${opts.map(([label, v]) => `<button class="finder-opt" data-v="${v}">${label}</button>`).join('')}</div>`;
    $$('.finder-opt').forEach(b => b.addEventListener('click', () => {
      finderAnswers[finderStep] = b.dataset.v; finderStep++; renderFinder();
    }));
  } else {
    const scored = PRODUCTS.map(p => ({ p, s: finderAnswers.filter(a => p.match.includes(a)).length }))
      .sort((a, b) => b.s - a.s);
    const best = scored[0].p;
    card.innerHTML = `<div class="finder-progress"><i style="width:100%"></i></div>
      <div class="finder-result">
        <p class="eyebrow">YOUR SIGNATURE</p>
        <div style="--liquid:${best.liquid}">${bottleHTML(best)}</div>
        <h3>${best.name}</h3>
        <p class="finder-why">${best.desc} Matched to your ${finderAnswers.join(' · ')} choices — ${best.family.toLowerCase()}, ${best.intensity.toLowerCase()} intensity, made for ${best.occasion.toLowerCase()}.</p>
        <p class="price">${money(best.price)} <small>/ 100ml demo</small></p>
        <div class="card-ctas">
          <button class="btn gold" data-add="${best.id}">ADD TO BAG</button>
          <button class="btn outline" data-view="${best.id}">DETAILS</button>
          <button class="btn outline" id="finderAgain">RETAKE</button>
        </div>
      </div>`;
    $('#finderAgain').addEventListener('click', () => { finderStep = 0; finderAnswers.length = 0; renderFinder(); });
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
function flyToBag(fromEl) {
  if (!fromEl || reduced) return;
  const dot = $('#flyDot'), a = fromEl.getBoundingClientRect(), b = $('#bagBtn').getBoundingClientRect();
  dot.style.left = a.left + a.width / 2 + 'px'; dot.style.top = a.top + 'px'; dot.style.opacity = 1;
  dot.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${b.left + b.width/2 - a.left - a.width/2}px, ${b.top - a.top}px) scale(.45)`, opacity: .7 }
  ], { duration: 780, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => {
    dot.style.opacity = 0;
    $('#bagBtn').classList.remove('shake'); void $('#bagBtn').offsetWidth; $('#bagBtn').classList.add('shake');
  };
}
function addToCart(id, size, qty, fromEl, announce = true) {
  const found = cart.find(i => i.id === id && i.size === size);
  if (found) found.qty = Math.min(9, found.qty + qty); else cart.push({ id, size, qty });
  saveCart(); renderCart(); flyToBag(fromEl);
  if (announce) toast(`${PRODUCTS.find(p => p.id === id).name} ${size}ml — ${lang === 'ar' ? 'أُضيف لحقيبتك' : 'added to your bag'}`);
}
function renderCart() {
  const { subtotal, delivery, total, count } = cartTotals();
  $('#bagCount').textContent = count;
  const body = $('#cartBody'), foot = $('#cartFoot');
  if (!cart.length) {
    body.innerHTML = `<div class="empty-cart"><span class="bag-art">♛</span>
      <p>YOUR NEXT SIGNATURE SCENT IS WAITING.</p>
      <button class="btn gold" id="emptyExplore">EXPLORE THE COLLECTION</button></div>`;
    foot.innerHTML = '';
    $('#emptyExplore').addEventListener('click', () => { closeCart(); $('#collection').scrollIntoView({ behavior: 'smooth' }); });
    return;
  }
  body.innerHTML = cart.map((it, idx) => {
    const p = PRODUCTS.find(x => x.id === it.id);
    return `<div class="cart-item">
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
  $$('[data-dec]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dec; cart[i].qty--; if (cart[i].qty < 1) cart.splice(i, 1); saveCart(); renderCart(); }));
  $$('[data-remove]').forEach(b => b.addEventListener('click', () => { cart.splice(+b.dataset.remove, 1); saveCart(); renderCart(); toast(lang === 'ar' ? 'حُذف من الحقيبة' : 'Removed from bag'); }));
  $('#checkoutBtn').addEventListener('click', openCheckout);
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

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
$$('.reveal').forEach(el => io.observe(el));
openDetail('noir-black', false);
$('#productDetail').hidden = true;
