(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const make = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  const toast = message => { const node = $('#toast'); node.textContent = message; node.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => node.classList.remove('show'), 2800); };

  // Navigation and mobile menu
  const nav = $('#mainNav'), menuToggle = $('#menuToggle');
  menuToggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); menuToggle.setAttribute('aria-expanded', String(open)); });
  $$('#mainNav a').forEach(link => link.addEventListener('click', () => { nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false'); }));
  document.addEventListener('click', event => { if (!nav.contains(event.target) && !menuToggle.contains(event.target)) { nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false'); } });

  // Envelope interaction
  $('#heroEnvelope').addEventListener('click', event => event.currentTarget.classList.toggle('open'));

  // Category cards preselect the occasion in the builder
  $$('.category-card').forEach(card => card.addEventListener('click', () => { state.occasion = card.dataset.occasion; state.step = 1; renderBuilder(); $('#builder').scrollIntoView({ behavior: 'smooth' }); }));

  // Demo experiences
  const stage = $('#demoStage');
  const demos = {
    envelope() {
      const wrap = make('div', 'demo-envelope-wrap');
      const button = make('button', 'demo-envelope'); button.type = 'button'; button.setAttribute('aria-label', 'افتح الظرف');
      const paper = make('span', 'demo-paper'); paper.append(make('b', '', 'إلى أغلى الناس...'), make('small', '', 'وجودك في حياتي هو أجمل صدفة.'), make('i', '', 'بكل حب ♡'));
      button.append(paper, make('span', 'demo-flap'), make('span', 'demo-seal', 'L'));
      button.addEventListener('click', () => { button.classList.toggle('open'); wrap.querySelector('p').textContent = button.classList.contains('open') ? 'رسالة صغيرة... وإحساس كبير ♡' : 'اضغط على الظرف عشان تفتح الرسالة'; });
      wrap.append(button, make('p', '', 'اضغط على الظرف عشان تفتح الرسالة')); return wrap;
    },
    gift() {
      const wrap = make('div', 'demo-envelope-wrap'); const button = make('button', 'demo-gift', '♡'); button.type = 'button'; button.setAttribute('aria-label', 'افتح صندوق الهدية');
      const hint = make('p', '', 'اضغط على الصندوق واكتشف المفاجأة');
      button.addEventListener('click', () => { button.classList.toggle('open'); const old = wrap.querySelector('.demo-reveal'); if (old) old.remove(); if (button.classList.contains('open')) wrap.append(make('p', 'demo-reveal', 'أجمل هدية هي وجودك في حياتي. ♡')); });
      wrap.append(button, hint); return wrap;
    },
    letter() {
      const wrap = make('div', 'demo-letter'); wrap.append(make('span', 'eyebrow', 'A LETTER FOR YOU'), make('h3', '', 'رسالة من القلب'), make('p', '', 'في حاجات الكلام العادي مش بيكفيها... عشان كده حبيت أعملك لحظة تفضل معاك.'), make('p', '', 'كل ذكرى حلوة وإنت فيها، بتستاهل تتعاد.'), make('button', 'button button-primary', 'رسالة تجريبية ♡')); return wrap;
    },
    birthday() {
      const wrap = make('div', 'birthday-demo'); wrap.append(make('span', 'cake', '🎂'), make('h3', '', 'كل سنة وإنت حكاية حلوة!'), make('p', '', 'النهارده يومك... استمتع بكل لحظة.'), make('button', 'button button-primary', 'اضغط للاحتفال ✦'));
      wrap.querySelector('button').addEventListener('click', () => { wrap.querySelector('p').textContent = '🎉 أتمنالك سنة مليانة فرحة ونجاح وحاجات شبه قلبك!'; }); return wrap;
    }
  };
  let activeDemo = 'envelope';
  function showDemo(name) { activeDemo = name; stage.classList.remove('stage-enter'); stage.classList.add('stage-changing'); window.setTimeout(() => { stage.replaceChildren(demos[name]()); stage.classList.remove('stage-changing'); stage.classList.add('stage-enter'); }, 180); $$('.experience-tab').forEach(tab => { const active = tab.dataset.demo === name; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', String(active)); }); }
  $$('.experience-tab').forEach(tab => tab.addEventListener('click', () => showDemo(tab.dataset.demo)));
  $('#replayDemo').addEventListener('click', () => showDemo(activeDemo)); showDemo(activeDemo);

  // Gift builder state and rendering
  const state = { step: 1, occasion: '', type: '', to: '', from: '', message: '', date: '', color: '#541C35', photos: [] };
  const occasions = ['حب ورومانسية', 'عيد ميلاد', 'ذكرى سنوية', 'اعتذار ومصالحة', 'تخرج ونجاح', 'صداقة وذكريات', 'مفاجأة بدون مناسبة'];
  const types = ['ظرف سري', 'صندوق هدية', 'رسالة', 'ألبوم ذكريات', 'Timeline', 'QR Surprise'];
  const colors = [{ value: '#541C35', name: 'نبيتي' }, { value: '#C5A46D', name: 'ذهبي' }, { value: '#E8C9CE', name: 'وردي' }];
  const stepRoot = $('#builderStep');
  function choiceButtons(values, key) {
    const grid = make('div', 'choice-grid'); values.forEach(value => { const button = make('button', 'choice-chip', value); button.type = 'button'; button.setAttribute('aria-pressed', String(state[key] === value)); button.addEventListener('click', () => { state[key] = value; renderBuilder(); }); grid.append(button); }); stepRoot.append(grid);
  }
  function addField(label, key, type = 'text', placeholder = '') {
    const wrapper = make('label', 'form-field', label); let input;
    if (type === 'textarea') { input = make('textarea'); input.rows = 3; } else { input = make('input'); input.type = type; }
    input.value = state[key]; input.placeholder = placeholder; input.addEventListener('input', () => { state[key] = input.value; }); wrapper.append(input); stepRoot.append(wrapper);
  }
  function renderBuilder() {
    const step = state.step; stepRoot.replaceChildren(); $('#builderError').textContent = '';
    $('#stepCounter').textContent = `الخطوة ${step} من 5`; $('#progressFill').style.width = `${step * 20}%`;
    $('#builderBack').disabled = step === 1; $('#builderNext').innerHTML = step === 5 ? 'جهّز طلب واتساب <span>↗</span>' : 'التالي <span>←</span>';
    if (step === 1) { stepRoot.append(make('h3', '', 'المناسبة إيه؟')); choiceButtons(occasions, 'occasion'); }
    if (step === 2) { stepRoot.append(make('h3', '', 'تحب الهدية تكون إيه؟')); choiceButtons(types, 'type'); }
    if (step === 3) {
      stepRoot.append(make('h3', '', 'احكيلنا شوية تفاصيل'));
      addField('اسم الشخص اللي هتتفاجئ', 'to', 'text', 'مثال: سارة'); addField('اسمك', 'from', 'text', 'مثال: أحمد'); addField('رسالتك (اختياري)', 'message', 'textarea', 'اكتب اللي نفسك تقوله...'); addField('تاريخ المناسبة (اختياري)', 'date', 'date');
      stepRoot.append(make('p', 'form-field', 'اختار طابع الألوان'));
      const palette = make('div', 'color-options'); colors.forEach(color => { const button = make('button', 'color-choice'); button.type = 'button'; button.setAttribute('aria-pressed', String(state.color === color.value)); const dot = make('span', 'color-dot'); dot.style.background = color.value; button.append(dot, document.createTextNode(color.name)); button.addEventListener('click', () => { state.color = color.value; renderBuilder(); }); palette.append(button); }); stepRoot.append(palette);
      const upload = make('label', 'upload-field', 'اختار صور للمعاينة (اختياري)'); const input = make('input'); input.type = 'file'; input.accept = 'image/*'; input.multiple = true; input.addEventListener('change', () => { state.photos = [...input.files].slice(0, 5); renderPhotoPreviews(); }); upload.append(input); stepRoot.append(upload);
      if (state.photos.length) renderPhotoPreviews();
    }
    if (step === 4) {
      const preview = make('div', 'live-preview'); preview.style.setProperty('--preview-color', state.color); preview.append(make('small', '', 'A LITTLE SURPRISE FROM LAHZA'), make('h3', '', `إلى ${state.to || 'شخص مميز'} ♡`), make('p', '', state.message || 'في كلام كتير حلو مستني يتقال...'), make('p', '', `بكل حب، ${state.from || 'من شخص بيحبك'}`)); stepRoot.append(preview);
      if (state.photos.length) { const gallery = make('div', 'image-previews'); state.photos.forEach(file => { const img = make('img'); img.alt = 'صورة مختارة للمعاينة'; img.src = URL.createObjectURL(file); gallery.append(img); }); stepRoot.append(gallery); }
      stepRoot.append(make('p', 'demo-disclaimer', 'دي معاينة أولية للفكرة، والتصميم النهائي بيتحدد بعد الاتفاق على التفاصيل.'));
    }
    if (step === 5) { stepRoot.append(make('h3', '', 'راجع تفاصيل مفاجأتك')); const summary = make('div', 'summary-list'); summary.textContent = orderSummary(); stepRoot.append(summary); }
  }
  function renderPhotoPreviews() { const old = $('.image-previews', stepRoot); if (old) old.remove(); const gallery = make('div', 'image-previews'); state.photos.forEach(file => { const img = make('img'); img.alt = 'صورة مختارة'; img.src = URL.createObjectURL(file); gallery.append(img); }); stepRoot.append(gallery); }
  function orderSummary() { return `المناسبة: ${state.occasion}\nنوع التجربة: ${state.type}\nاسم الشخص: ${state.to}\nاسم المرسل: ${state.from}\nالتاريخ: ${state.date || 'لم يتم تحديده'}\nالرسالة: ${state.message || 'سيتم تحديدها لاحقًا'}\nعدد الصور المختارة: ${state.photos.length}\nطابع اللون: ${colors.find(c => c.value === state.color)?.name || 'نبيتي'}`; }
  $('#builderBack').addEventListener('click', () => { if (state.step > 1) { state.step--; renderBuilder(); } });
  $('#builderNext').addEventListener('click', () => {
    const error = $('#builderError'); error.textContent = '';
    if (state.step === 1 && !state.occasion) { error.textContent = 'اختار المناسبة الأول علشان نكمل.'; return; }
    if (state.step === 2 && !state.type) { error.textContent = 'اختار شكل التجربة اللي تحبها.'; return; }
    if (state.step === 3 && (!state.to.trim() || !state.from.trim())) { error.textContent = 'اكتب اسم الشخص واسمك علشان نجهز المعاينة.'; return; }
    if (state.step < 5) { state.step++; renderBuilder(); return; }
    const phone = String((typeof CONFIG !== 'undefined' && CONFIG.whatsapp) || '').replace(/\D/g, '');
    if (!/^\d{10,15}$/.test(phone)) { error.textContent = 'رقم واتساب لسه مش متضاف. تقدر تضيفه في ملف config.js.'; toast('أضف رقم واتساب في config.js أولًا'); return; }
    const message = `مرحبًا LAHZA ❤️\nحابب أطلب هدية رقمية.\n\n${orderSummary()}\n\nممكن أعرف التفاصيل والتكلفة؟`;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`; window.open(url, '_blank', 'noopener,noreferrer');
  });
  renderBuilder();

  // QR generator: uses QRCode.js CDN; no content is sent to a server.
  let qrReady = false;
  $('#makeQR').addEventListener('click', () => {
    const value = $('#qrInput').value.trim(); const output = $('#qrOutput'); const download = $('#downloadQR');
    if (!value) { toast('اكتب رسالة أو رابط الأول.'); return; }
    if (typeof window.QRCode !== 'function') { toast('مولّد QR لم يتم تحميله. اتأكد من اتصال الإنترنت وحاول تاني.'); return; }
    output.replaceChildren();
    try { new QRCode(output, { text: value, width: 145, height: 145, colorDark: '#541C35', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H }); qrReady = true; download.disabled = false; toast('تم إنشاء QR بنجاح.'); }
    catch (error) { output.textContent = 'حصلت مشكلة أثناء إنشاء QR. جرّب نص أقصر.'; qrReady = false; download.disabled = true; }
  });
  $('#downloadQR').addEventListener('click', () => {
    if (!qrReady) return; const output = $('#qrOutput'); const canvas = $('canvas', output); const image = $('img', output); let data = canvas?.toDataURL('image/png') || image?.src;
    if (!data) { toast('الصورة لسه مش جاهزة.'); return; }
    const link = make('a'); link.href = data; link.download = 'lahza-qr.png'; document.body.append(link); link.click(); link.remove();
  });

  // Lightweight reveal animations
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window) { const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: .12 }); revealItems.forEach(item => observer.observe(item)); }
  else revealItems.forEach(item => item.classList.add('visible'));

  // Advanced motion: reveal all meaningful content as it enters the viewport.
  const motionTargets = $$('.section-heading, .category-card, .experience-tab, .timeline-item, .why-grid article, .how-steps article');
  motionTargets.forEach((node, index) => { node.classList.add('motion-reveal'); node.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 75}ms`); });
  if ('IntersectionObserver' in window) {
    const motionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('motion-visible'); motionObserver.unobserve(entry.target); }
    }), { threshold: .12, rootMargin: '0px 0px -35px 0px' });
    motionTargets.forEach(node => motionObserver.observe(node));
  } else motionTargets.forEach(node => node.classList.add('motion-visible'));

  // Storytelling timeline: each memory expands on tap/click and supports keyboard access.
  $$('.timeline-item').forEach((item, index) => {
    item.setAttribute('role', 'button'); item.setAttribute('tabindex', '0');
    item.setAttribute('aria-expanded', 'false');
    const toggleStory = () => {
      const wasOpen = item.classList.contains('expanded');
      $$('.timeline-item').forEach(other => { other.classList.remove('expanded'); other.setAttribute('aria-expanded', 'false'); });
      if (!wasOpen) { item.classList.add('expanded'); item.setAttribute('aria-expanded', 'true'); }
    };
    item.addEventListener('click', toggleStory);
    item.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleStory(); } });
  });

  // Desktop-only 3D tilt: disabled on touch devices and reduced-motion preferences.
  const canTilt = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canTilt) {
    $$('.category-card, .why-grid article, .timeline-card, .qr-tool, .builder-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty('--tilt-x', `${(-y * 3).toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${(x * 3).toFixed(2)}deg`);
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--tilt-x', '0deg'); card.style.setProperty('--tilt-y', '0deg'); });
    });
  }

  // Custom cursor only on desktop. Native cursor remains on touch screens.
  if (canTilt) {
    const dot = $('.cursor-dot'), aura = $('.cursor-aura'); let pointerFrame = 0, px = 0, py = 0;
    document.body.classList.add('has-custom-cursor');
    window.addEventListener('pointermove', event => {
      px = event.clientX; py = event.clientY;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(() => {
        dot.style.left = `${px}px`; dot.style.top = `${py}px`;
        aura.style.left = `${px}px`; aura.style.top = `${py}px`; pointerFrame = 0;
      });
    }, { passive: true });
    $$('a,button,input,textarea,summary').forEach(el => {
      el.addEventListener('pointerenter', () => document.body.classList.add('cursor-hover'));
      el.addEventListener('pointerleave', () => document.body.classList.remove('cursor-hover'));
    });
  }

  // Optional original ambient soundscape generated locally with Web Audio.
  // It starts only after an explicit user gesture; no audio file or external service is used.
  const soundToggle = $('#soundToggle');
  let audioContext = null, ambientNodes = [], soundOn = false;
  function startAmbient() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) { toast('المتصفح لا يدعم تشغيل الأجواء الصوتية.'); return false; }
    if (!audioContext) audioContext = new AudioCtx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const master = audioContext.createGain(); master.gain.setValueAtTime(0, audioContext.currentTime); master.gain.linearRampToValueAtTime(.035, audioContext.currentTime + 1.8); master.connect(audioContext.destination);
    [174.61, 220, 261.63].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
      oscillator.type = index === 1 ? 'sine' : 'triangle'; oscillator.frequency.value = frequency;
      gain.gain.value = index === 0 ? .35 : .19; oscillator.connect(gain); gain.connect(master); oscillator.start(); ambientNodes.push(oscillator, gain);
    });
    ambientNodes.push(master); return true;
  }
  function stopAmbient() {
    if (!audioContext || !ambientNodes.length) return;
    const master = ambientNodes[ambientNodes.length - 1];
    try { master.gain.cancelScheduledValues(audioContext.currentTime); master.gain.setTargetAtTime(0, audioContext.currentTime, .18); } catch (_) {}
    const nodes = ambientNodes; ambientNodes = [];
    window.setTimeout(() => nodes.forEach(node => { try { if (node.stop) node.stop(); if (node.disconnect) node.disconnect(); } catch (_) {} }), 900);
  }
  soundToggle.addEventListener('click', () => {
    if (!soundOn) { soundOn = startAmbient(); }
    else { stopAmbient(); soundOn = false; }
    soundToggle.setAttribute('aria-pressed', String(soundOn));
    soundToggle.setAttribute('aria-label', soundOn ? 'إيقاف الأجواء الصوتية' : 'تشغيل الأجواء الصوتية');
    $('.tool-label', soundToggle).textContent = soundOn ? 'إيقاف' : 'الصوت';
    if (soundOn) toast('تم تشغيل أجواء صوتية هادئة.');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && soundOn) { stopAmbient(); soundOn = false; soundToggle.setAttribute('aria-pressed', 'false'); $('.tool-label', soundToggle).textContent = 'الصوت'; } });

  // Small magnetic response for primary actions, desktop only.
  if (canTilt) $$('.button-primary, .nav-cta').forEach(button => {
    button.addEventListener('pointermove', event => { const r = button.getBoundingClientRect(); const dx = (event.clientX - r.left - r.width / 2) * .035; const dy = (event.clientY - r.top - r.height / 2) * .035; button.style.transform = `translate(${dx}px,${dy}px)`; });
    button.addEventListener('pointerleave', () => { button.style.transform = ''; });
  });

  $('#year').textContent = new Date().getFullYear();
})();
