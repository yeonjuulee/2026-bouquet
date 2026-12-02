// 2026 BOUQUET — interactions (all wired with addEventListener)
(() => {
  'use strict';
  const ITEMS = [{"cat": "work", "kind": "cosmos", "title": "프로젝트 제목 1", "meta": "기간 · 꽃말 · 채집 시기", "text": "", "label": "프로젝트 01", "no": "01"}, {"cat": "work", "kind": "tulip", "title": "프로젝트 제목 2", "meta": "기간 · 꽃말 · 채집 시기", "text": "", "label": "프로젝트 02", "no": "02"}, {"cat": "work", "kind": "cosmos", "title": "프로젝트 제목 3", "meta": "기간 · 꽃말 · 채집 시기", "text": "", "label": "프로젝트 03", "no": "03"}, {"cat": "work", "kind": "tulip", "title": "프로젝트 제목 4", "meta": "기간 · 꽃말 · 채집 시기", "text": "", "label": "프로젝트 04", "no": "04"}, {"cat": "diary", "kind": "anemone", "title": "기록 제목 1", "meta": "날짜 · 꽃말", "text": "기억에 남는 한 문장", "label": "기록 01", "no": "05"}, {"cat": "diary", "kind": "anemone", "title": "기록 제목 2", "meta": "날짜 · 꽃말", "text": "기억에 남는 한 문장", "label": "기록 02", "no": "06"}, {"cat": "diary", "kind": "anemone", "title": "기록 제목 3", "meta": "날짜 · 꽃말", "text": "기억에 남는 한 문장", "label": "기록 03", "no": "07"}, {"cat": "hobby", "kind": "daisy", "title": "취미 이름 1", "meta": "즐기는 계절 · 꽃", "text": "좋아하는 이유 한 줄", "label": "취미 01", "no": "08"}, {"cat": "hobby", "kind": "daisy", "title": "취미 이름 2", "meta": "즐기는 계절 · 꽃", "text": "좋아하는 이유 한 줄", "label": "취미 02", "no": "09"}];
  const POS = [[700, 390, 96], [812, 446, 84], [628, 512, 78], [770, 290, 74], [556, 360, 66], [896, 330, 64], [878, 560, 60], [508, 520, 52], [960, 452, 50]]; // [x, y, r] of each flower in viewBox units
  // microbes seen at ×400 (WORK only): pieces of the process inside each project
  const CELLS = [
    { title: '과정 이미지', text: '작업 과정을 보여 주는 이미지와 한 줄 설명', photo: true },
    { title: '문제 해결', text: '작업 중 부딪힌 문제와 해결한 방법 두세 줄' },
    { title: '배운 점', text: '이 작업으로 새로 알게 된 것 두세 줄' }
  ];
  const cellsFor = (i) => ITEMS[i].cells || CELLS;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (id) => document.getElementById(id);
  const scene = $('scene'), stage = $('stage'), svg = $('stage-svg'), camera = $('camera');
  const tag = $('tag'), microSvg = $('micro-svg');
  const titles = Array.from(stage.querySelectorAll('.ttl'));
  const navLinks = Array.from(document.querySelectorAll('.nav nav a'));
  const flowers = Array.from(document.querySelectorAll('.flower'));

  // ---------- scroll camera (viewBox units); p = progress in screens
  const KEYS = [
    { p: 0,   s: 1.00, x: 170,    y: -10 },    // intro
    { p: 1,   s: 1.75, x: -367,   y: -247.5 }, // work
    { p: 1.5, s: 1.08, x: -68.4,  y: -25.2 },  // zoom out
    { p: 2,   s: 1.60, x: -456,   y: -188 },   // diary
    { p: 2.5, s: 1.08, x: -68.4,  y: -25.2 },  // zoom out
    { p: 3,   s: 1.45, x: -344.3, y: -204.7 }, // hobby
    { p: 4,   s: 1.20, x: -156,   y: 118 }     // outro: bouquet sinks to the bottom
  ];
  const SECS = ['intro', 'work', 'diary', 'hobby', 'bouquet'];
  const MAXP = SECS.length - 1;
  const smooth = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => ({ s: lerp(a.s, b.s, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

  function cameraAt(p) {
    if (p <= KEYS[0].p) return KEYS[0];
    for (let i = 0; i < KEYS.length - 1; i++) {
      const a = KEYS[i], b = KEYS[i + 1];
      if (p <= b.p) return mix(a, b, smooth((p - a.p) / (b.p - a.p)));
    }
    return KEYS[KEYS.length - 1];
  }
  let cam = { s: 1, x: 170, y: -10 };
  function setCam(c) {
    cam = c;
    camera.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${c.s.toFixed(4)})`);
  }
  const progress = () => Math.min(MAXP, Math.max(0, (window.scrollY - scene.offsetTop) / window.innerHeight));

  let current = '';
  let detailOpen = false;
  function update() {
    if (detailOpen) return;
    const p = progress();
    setCam(cameraAt(p));
    const idx = Math.round(p);
    const sec = SECS[idx];
    if (sec !== current) {
      current = sec;
      stage.dataset.sec = sec;
      titles.forEach((el) => {
        const i = SECS.indexOf(el.dataset.sec);
        el.classList.toggle('is-active', i === idx);
        el.classList.toggle('is-past', i < idx);
      });
      navLinks.forEach((a) => a.setAttribute('aria-current', a.dataset.sec === sec ? 'true' : 'false'));
    }
    if (idx >= 1 && idx <= 3 && Math.abs(p - idx) < 0.3) stage.dataset.focus = sec;
    else delete stage.dataset.focus;
  }

  // the CRT colour-split filter is costly while things move: switch it off during motion
  let idleTimer = 0;
  function moving() {
    document.body.classList.add('is-moving');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.remove('is-moving'), 180);
  }
  let ticking = false;
  window.addEventListener('scroll', () => {
    moving();
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }
  }, { passive: true });
  window.addEventListener('resize', () => { if (detailOpen) setCam(flowerCam(picked)); else update(); });
  update();

  // ---------- camera tween
  let tweenId = 0;
  function tweenTo(target, dur, ease = smooth) {
    const from = { ...cam };
    const id = ++tweenId;
    if (reduce) { setCam(target); return Promise.resolve(); }
    return new Promise((resolve) => {
      const t0 = performance.now();
      function step(now) {
        if (id !== tweenId) return resolve();
        const t = Math.min(1, (now - t0) / dur);
        setCam(mix(from, target, ease(t)));
        moving();
        if (t < 1) requestAnimationFrame(step); else resolve();
      }
      requestAnimationFrame(step);
    });
  }
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeIn = (t) => t * t * t;

  // visible part of the viewBox (the svg uses "slice")
  function visibleBox() {
    const r = svg.getBoundingClientRect();
    const k = Math.max(r.width / 1440, r.height / 900);
    const w = r.width / k, h = r.height / k;
    return { x: (1440 - w) / 2, y: (900 - h) / 2, w, h, narrow: r.width < 860 };
  }
  // put a viewBox point at a spot of the screen at scale s
  function aim(px, py, s, fx, fy) {
    const v = visibleBox();
    const X = v.x + v.w * fx, Y = v.y + v.h * fy;
    return { s, x: X - s * px, y: Y - s * py };
  }
  function flowerCam(i) {
    const [x, y, r] = POS[i];
    const narrow = visibleBox().narrow;
    return aim(x, y, 230 / r, narrow ? 0.5 : 0.3, narrow ? 0.32 : 0.5);
  }
  function petalCam(i) {
    const [x, y, r] = POS[i];
    const narrow = visibleBox().narrow;
    return aim(x + r * 0.18, y - r * 0.55, 3200 / r, narrow ? 0.5 : 0.3, narrow ? 0.32 : 0.5);
  }

  // flowers open only inside their own section (not on the landing or outro)
  const canOpen = (f) => stage.dataset.focus === ITEMS[Number(f.dataset.i)].cat;

  // ---------- flowers sway gently with the mouse
  if (!reduce) {
    let mx = 0, my = 0, swayQueued = false;
    const depth = flowers.map((f, k) => 0.6 + ((k * 37) % 10) / 10);
    window.addEventListener('pointermove', (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
      if (swayQueued) return;
      swayQueued = true;
      requestAnimationFrame(() => {
        swayQueued = false;
        flowers.forEach((f, k) => {
          const d = depth[k];
          f.style.setProperty('--sw', (mx * 6 * d).toFixed(2));
          f.style.setProperty('--sx', (mx * 5 * d).toFixed(2));
          f.style.setProperty('--sy', (my * 3 * d).toFixed(2));
        });
      });
    }, { passive: true });
  }

  // ---------- hover tag
  flowers.forEach((f) => {
    const it = ITEMS[Number(f.dataset.i)];
    f.addEventListener('pointerenter', () => { if (!detailOpen && canOpen(f)) { tag.textContent = it.title; tag.classList.add('is-on'); } });
    f.addEventListener('pointerleave', () => tag.classList.remove('is-on'));
    f.addEventListener('pointermove', (e) => { tag.style.transform = `translate(${e.clientX + 18}px, ${e.clientY - 14}px)`; });
    f.addEventListener('click', () => openDetail(f));
    f.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(f); }
    });
  });

  // ---------- detail: fly to the picked flower; ×400 dives into a petal and becomes microbes
  const closeBtn = $('detail-close'), detail = $('detail');
  const magBtns = Array.from(document.querySelectorAll('#mag button'));
  let picked = -1, opener = null;

  function setMag(isMicro) {
    magBtns.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mag === '400') === isMicro)));
  }
  // ---------- microbes: pick one to read its piece on the right
  const mcells = Array.from(document.querySelectorAll('.mcell'));
  const cellBox = $('cell');
  function clearCell() {
    mcells.forEach((c) => { c.classList.remove('is-on'); c.setAttribute('aria-pressed', 'false'); });
    stage.classList.remove('has-cell');
    cellBox.classList.remove('is-in');
  }
  function pickCell(c) {
    if (!stage.classList.contains('is-micro')) return;
    const k = Number(c.dataset.c), list = cellsFor(picked), it = list[k];
    if (!it) return;
    mcells.forEach((x) => { const on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
    $('cell-no').textContent = `${String(k + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    $('cell-title').textContent = it.title;
    $('cell-text').textContent = it.text;
    cellBox.classList.toggle('has-photo', !!it.photo);
    stage.classList.add('has-cell');
    cellBox.classList.remove('is-in');
    void cellBox.offsetWidth; // restart the fade for each pick
    cellBox.classList.add('is-in');
  }
  mcells.forEach((c) => {
    c.addEventListener('click', () => pickCell(c));
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickCell(c); }
    });
  });
  const cellTabs = (on) => mcells.forEach((c) => { c.tabIndex = on ? 0 : -1; });

  async function toMicro() {
    if (stage.classList.contains('is-micro')) return;
    setMag(true);
    const dive = tweenTo(petalCam(picked), 1400, easeIn);
    setTimeout(() => stage.classList.add('is-micro'), reduce ? 0 : 450);
    if (microSvg.unpauseAnimations && !reduce) microSvg.unpauseAnimations();
    clearCell();
    cellTabs(true);
    await dive;
  }
  async function toFlower() {
    if (!stage.classList.contains('is-micro')) return;
    setMag(false);
    stage.classList.remove('is-micro');
    clearCell();
    cellTabs(false);
    await tweenTo(flowerCam(picked), 1100, easeInOut);
    if (microSvg.pauseAnimations) microSvg.pauseAnimations();
  }

  function openDetail(f) {
    if (detailOpen || !canOpen(f)) return;
    const i = Number(f.dataset.i), it = ITEMS[i];
    detailOpen = true; picked = i; opener = f;
    flowers.forEach((x) => x.classList.toggle('is-picked', x === f));
    f.classList.add('seen');
    stage.dataset.cat = it.cat;
    delete stage.dataset.focus;
    $('detail-meta').textContent = it.meta;
    $('detail-title').textContent = it.title;
    $('detail-text').textContent = it.text;
    setMag(false);
    tag.classList.remove('is-on');
    stage.classList.add('is-detail');
    detail.setAttribute('aria-hidden', 'false');
    closeBtn.tabIndex = 0;
    tweenTo(flowerCam(i), 1100, easeInOut);
    closeBtn.focus({ preventScroll: true });
  }

  async function closeDetail() {
    if (!detailOpen) return;
    const wasMicro = stage.classList.contains('is-micro');
    stage.classList.remove('is-micro');
    clearCell();
    cellTabs(false);
    if (microSvg.pauseAnimations) microSvg.pauseAnimations();
    stage.classList.remove('is-detail');
    detail.setAttribute('aria-hidden', 'true');
    closeBtn.tabIndex = -1;
    await tweenTo(cameraAt(progress()), wasMicro ? 1300 : 1000, easeInOut);
    flowers.forEach((x) => x.classList.remove('is-picked'));
    detailOpen = false;
    current = '';
    update();
    if (opener) opener.focus({ preventScroll: true });
  }

  // keep the page still while a flower is open (overflow:hidden would break the sticky stage)
  const block = (e) => { if (detailOpen) e.preventDefault(); };
  window.addEventListener('wheel', block, { passive: false });
  window.addEventListener('touchmove', block, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (detailOpen && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && e.target === document.body) e.preventDefault();
  });

  closeBtn.addEventListener('click', closeDetail);
  $('to-micro').addEventListener('click', toMicro);
  magBtns.forEach((b) => b.addEventListener('click', () => (b.dataset.mag === '400' ? toMicro() : toFlower())));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail(); });
  if (microSvg.pauseAnimations) microSvg.pauseAnimations();

  // ---------- outro: a small random wish while a petal is held
  const WISHES = ['소원을 빌어 봐!', '소원이 이루어질 거야!', '놓치지 말고 소원 하나!', '올해 소원, 지금 빌어 봐'];
  const pop = $('wish-pop'), petalBox = pop.parentElement;
  let lastWish = -1;
  document.querySelectorAll('.pt').forEach((pt) => {
    pt.addEventListener('pointerdown', () => {
      let k;
      do { k = Math.floor(Math.random() * WISHES.length); } while (k === lastWish);
      lastWish = k;
      const a = pt.getBoundingClientRect(), b = petalBox.getBoundingClientRect();
      pop.textContent = WISHES[k];
      pop.style.left = `${a.left + a.width / 2 - b.left}px`;
      pop.style.top = `${a.top + a.height / 2 - b.top}px`;
      pop.classList.add('is-on');
    });
  });
  const hideWish = () => pop.classList.remove('is-on');
  window.addEventListener('pointerup', hideWish);
  window.addEventListener('pointercancel', hideWish);
})();
