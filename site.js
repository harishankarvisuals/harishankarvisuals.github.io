/* Hari Shankar portfolio, V32 Final Launch Candidate. No dependencies. */
(() => {
'use strict';
const D = window.PORTFOLIO || { items: {} };
const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const low = () => root.classList.contains('lowpower');

/* ---------- navigation ---------- */
const header = $('header'), nav = $('#main-nav'), toggle = $('.nav-toggle');
const links = $$('a[href^="#"]', nav);
const closeNav = () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
toggle.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded', String(nav.classList.toggle('is-open')));
});
nav.addEventListener('click', e => { if (e.target.closest('a')) closeNav(); });
document.addEventListener('click', e => { if (nav.classList.contains('is-open') && !header.contains(e.target)) closeNav(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeNav(); toggle.focus(); }
});
const targets = links.map(a => ({ a, el: $(a.getAttribute('href')) })).filter(t => t.el);
const toTop = $('.to-top');
let queued = false;
function onScroll() {
  queued = false;
  if (toTop) toTop.classList.toggle('show', scrollY > innerHeight * 1.2);
  const h = root, max = Math.max(1, h.scrollHeight - h.clientHeight);
  header.style.setProperty('--p', Math.min(1, h.scrollTop / max).toFixed(4));
  const line = header.getBoundingClientRect().bottom + 110;
  let current = targets[0];
  for (const t of targets) if (t.el.getBoundingClientRect().top <= line) current = t;
  if (scrollY > 0 && innerHeight + scrollY >= h.scrollHeight - 3) current = targets[targets.length - 1];
  for (const t of targets) {
    if (t === current) t.a.setAttribute('aria-current', 'location'); else t.a.removeAttribute('aria-current');
  }
}
const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
onScroll();
if (toTop) toTop.addEventListener('click', e => {
  e.preventDefault();
  scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
  const logo = $('.logo', header); if (logo) logo.focus({ preventScroll: true });
});

/* ---------- phones: longer project text opens on request ---------- */
for (const b of $$('.case-toggle')) b.addEventListener('click', () => {
  b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
});

/* ---------- section reveals ---------- */
if (!reduced.matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      io.unobserve(el);
      el.classList.add('visible');
      setTimeout(() => { el.classList.remove('scroll-in', 'visible'); el.style.transitionDelay = ''; }, 1100);
    }
  }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
  const groups = ['.feature-grid > *', '.reel-grid > *', '.vd-cat', '.xp-row', '.signature-skill'];
  $$('section h2, .sec-intro p, .block-head, .case--flag, .amz, .ov, .xp-head p, .contact .pill, .arc-entry, .xp-cta').forEach(el => { el.classList.add('scroll-in'); io.observe(el); });
  for (const g of groups) $$(g).forEach((el, i) => {
    el.classList.add('scroll-in');
    el.style.transitionDelay = Math.min(i, 3) * 70 + 'ms';
    io.observe(el);
  });
}

/* ---------- hero light, desktop pointers only ---------- */
const hero = $('.hero');
if (hero && finePointer.matches && !reduced.matches && !low()) {
  let raf = 0;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      hero.style.setProperty('--gx', x * 100 + '%');
      hero.style.setProperty('--gy', y * 100 + '%');
      hero.style.setProperty('--shift', (x - 0.5) * 18 + 'px');
      hero.style.setProperty('--glow', '.85');
    });
  });
  hero.addEventListener('pointerleave', () => {
    cancelAnimationFrame(raf);
    hero.style.setProperty('--glow', '0');
    hero.style.setProperty('--shift', '0px');
  });
}

/* ---------- one video at a time, everywhere ---------- */
document.addEventListener('play', e => {
  for (const v of $$('video')) if (v !== e.target && !v.paused) v.pause();
}, true);

/* ---------- muted hover previews (desktop only, one at a time) ---------- */
let pv = null, pvTimer = 0;
function stopPreview() {
  clearTimeout(pvTimer);
  if (!pv) return;
  const { host, video } = pv; pv = null;
  host.classList.remove('previewing');
  video.pause(); video.removeAttribute('src'); video.load(); video.remove();
}
function startPreview(host) {
  stopPreview();
  if (!finePointer.matches || reduced.matches || low() || $('#player').open) return;
  pvTimer = setTimeout(() => {
    const video = document.createElement('video');
    video.className = 'pv'; video.muted = true; video.loop = true; video.playsInline = true;
    video.preload = 'auto'; video.setAttribute('aria-hidden', 'true'); video.tabIndex = -1;
    video.src = host.dataset.preview;
    host.append(video);
    pv = { host, video };
    video.addEventListener('playing', () => { if (pv && pv.video === video) host.classList.add('previewing'); }, { once: true });
    video.play().catch(() => {});
  }, 160);
}
for (const host of $$('[data-preview]')) {
  host.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && finePointer.matches) startPreview(host); });
  host.addEventListener('pointerleave', () => { if (!pv || !pv.auto) stopPreview(); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPreview(); });

/* ---------- phone and tablet previews (V32): a short muted loop in the film card most in view ----------
   One card at a time, only while most of it is on screen, two plays and then back to the still.
   Never with reduced motion, data saver or a slow connection; the full film still opens on tap. */
const net = navigator.connection || {};
const saver = () => !!net.saveData || /(^|-)[23]g$/.test(net.effectiveType || '');
let rethink = () => {}, restCards = () => {};
if ('IntersectionObserver' in window) {
  const hosts = $$('.case-media[data-preview]');
  const seen = new Map(), done = new WeakSet();
  const SHOW = 0.6, PLAYS = 2;
  const allowed = () => !finePointer.matches && !reduced.matches && !saver() && !document.hidden && !$('#player').open;
  let queued = 0;
  const autoPreview = host => {
    stopPreview();
    const video = document.createElement('video');
    let plays = 0;
    video.className = 'pv'; video.muted = true; video.defaultMuted = true; video.playsInline = true; video.loop = false;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.preload = 'none'; video.setAttribute('aria-hidden', 'true'); video.tabIndex = -1;
    video.src = host.dataset.preview;
    host.append(video);
    pv = { host, video, auto: true };
    video.addEventListener('playing', () => { if (pv && pv.video === video) host.classList.add('previewing'); }, { once: true });
    video.addEventListener('ended', () => {
      if (!pv || pv.video !== video) return;
      if (++plays < PLAYS && allowed()) { video.currentTime = 0; video.play().catch(() => {}); }
      else { done.add(host); stopPreview(); choose(); }
    });
    video.play().catch(() => { if (pv && pv.video === video) { done.add(host); stopPreview(); } });
  };
  const choose = () => {
    queued = 0;
    if (!allowed()) { if (pv && pv.auto) stopPreview(); return; }
    if (pv && pv.auto && (seen.get(pv.host) || 0) >= SHOW) return;   // the card that is playing stays until it finishes or leaves
    let best = null, gap = Infinity;
    const mid = innerHeight / 2;
    for (const h of hosts) {
      if ((seen.get(h) || 0) < SHOW || done.has(h)) continue;
      const r = h.getBoundingClientRect(), g = Math.abs((r.top + r.bottom) / 2 - mid);
      if (g < gap) { gap = g; best = h; }
    }
    if (best) autoPreview(best); else if (pv && pv.auto) stopPreview();
  };
  rethink = () => { if (!queued) queued = requestAnimationFrame(choose); };
  /* once a film or a still has been opened, the cards on screen rest until they leave the screen and come back */
  restCards = () => { for (const h of hosts) if ((seen.get(h) || 0) > 0) done.add(h); };
  const pio = new IntersectionObserver(entries => {
    for (const e of entries) {
      seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0);
      if (!e.isIntersecting) done.delete(e.target);   // a card that has left the screen may play again when it returns
    }
    rethink();
  }, { threshold: [0, 0.3, SHOW, 0.8, 1] });
  if (hosts.length && !finePointer.matches) hosts.forEach(h => pio.observe(h));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rethink(); });
}

/* ---------- cinematic player ---------- */
const dlg = $('#player'), frame = $('#pl-frame'), stage = $('#pl-stage'), wrap = $('.pl-wrap', dlg);
const ui = {
  title: $('#pl-title'), sub: $('#pl-sub'), count: $('#pl-count'), dots: $('#pl-dots'), zoom: $('#pl-zoom'), bar: $('#pl-bar'), play: $('#pl-play'), mute: $('#pl-mute'),
  silent: $('#pl-silent'), ig: $('#pl-ig'), vol: $('#pl-vol'), hd: $('#pl-hd'), fs: $('#pl-fs'), close: $('#pl-close'), seek: $('#pl-seek'), time: $('#pl-time'),
  zbar: $('#pl-zbar'), zi: $('#pl-zi'), zo: $('#pl-zo'), zv: $('#pl-zv')
};
let item = null, idx = 0, vid = null, opener = null;
/* sound: a film with a soundtrack starts with it on; the visitor's mute and volume choice carries over to the next film */
let soundOff = false, volume = 1;
/* phones and slow or data-saving connections start on the 720p copy; the HD button switches to the 1080p master */
const conn = navigator.connection || {};
let hd = !(matchMedia('(max-width: 760px), (max-height: 520px) and (pointer: coarse)').matches
  || conn.saveData || /(^|-)[23]g$/.test(conn.effectiveType || ''));
const pick = f => (f.sm && !hd) ? f.sm : f.src;
function paintHd(f) {
  ui.hd.hidden = !(f && f.sm);
  ui.hd.setAttribute('aria-pressed', String(hd));
  ui.hd.setAttribute('aria-label', hd ? 'HD on, 1080p. Switch to the lighter 720p file' : 'HD off, 720p. Switch to the 1080p file');
}
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const dur = () => (vid && isFinite(vid.duration) && vid.duration) || (item && item.files[idx].dur) || 0;
/* what one file of a multi-file piece is called: a slide, or a page for booklets and menus */
const unit = () => (item && item.unit) || 'slide';


const segments = {"media/bmw-g87-m2.mp4": [7372800, 7372800, 7372800, 7372800, 162491], "media/homzie-ai-reel.mp4": [7372800, 7372800, 7372800, 7372800, 512615], "media/ktm-390-reveal.mp4": [7372800, 7372800, 7372800, 7372800, 7372800, 7372800, 3191022], "media/ducati-desertx.mp4": [7372800, 5316360], "media/bmw-speed-ramp.mp4": [7372800, 7372800, 7372800, 7372800, 5988809], "media/honda-adv-350.mp4": [7372800, 7372800, 6367758]};
function clearFilm(v) {
  v.pending?.abort();
  v.pending = null;
  if (v.localFilm) URL.revokeObjectURL(v.localFilm);
  v.localFilm = null;
}
function setFilm(v,f,ready) {
  clearFilm(v);
  const src=pick(f), sizes=segments[src];
  frame.classList.remove('buffering');
  if (!sizes) { v.src=src; ready(); return; }
  const ctrl=v.pending=new AbortController();
  v.removeAttribute('src');
  v.load();
  frame.classList.add('buffering');
  Promise.all(sizes.map(async (size,i)=>{
    const res=await fetch(src+'.part'+i,{signal:ctrl.signal});
    if (!res.ok) throw new Error('Film unavailable');
    const part=await res.blob();
    if (part.size!==size) throw new Error('Incomplete film');
    return part;
  })).then(parts=>{
    if (v.pending!==ctrl || v!==vid) return;
    v.pending=null;
    v.src=v.localFilm=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));
    frame.classList.remove('buffering');
    ready();
  }).catch(()=>{
    if (v.pending!==ctrl || v!==vid) return;
    clearFilm(v);
    frame.classList.remove('buffering');
    if (f.sm && src!==f.sm && !segments[f.sm]) {
      hd=false; paintHd(f); v.src=f.sm; ready();
    } else {
      const m=document.createElement('p');
      m.className='pl-msg';m.setAttribute('role','alert');m.textContent='Film unavailable. Please close and reopen to retry.';
      stage.append(m);
    }
  });
}

function unload() {
  if (vid) clearFilm(vid);
  if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); vid = null; }
  stage.replaceChildren();
  frame.classList.remove('playing', 'buffering', 'zoomed', 'dragging', 'has-ig');
  if (ui.ig) { ui.ig.hidden = true; ui.ig.href = '#'; }
}
function paint() {
  if (!vid) return;
  const d = dur(), t = vid.currentTime || 0;
  ui.time.textContent = fmt(t) + ' / ' + fmt(d);
  const f = d ? Math.min(1, t / d) : 0;
  if (document.activeElement !== ui.seek || !ui.seek.matches(':active')) ui.seek.value = Math.round(f * 1000);
  ui.seek.style.setProperty('--f', (f * 100).toFixed(2) + '%');
  ui.seek.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(d));
}
function setPlaying(on) {
  frame.classList.toggle('playing', on);
  ui.play.classList.toggle('on', on);
  ui.play.setAttribute('aria-label', on ? 'Pause' : 'Play');
}
function togglePlay() {
  if (!vid) return;
  if (vid.paused || vid.ended) vid.play().catch(() => {}); else vid.pause();
}
function navButton(dir) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pl-btn pl-nav ' + (dir < 0 ? 'prev' : 'next');
  b.setAttribute('aria-label', dir < 0 ? 'Previous' : 'Next');
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
  b.addEventListener('click', e => {
    e.stopPropagation(); step(dir);
    const nb = $(dir < 0 ? '.pl-nav.prev' : '.pl-nav.next', stage), other = $(dir < 0 ? '.pl-nav.next' : '.pl-nav.prev', stage);
    const to = nb && !nb.disabled ? nb : other && !other.disabled ? other : ui.close;
    to.focus({ preventScroll: true });
  });
  return b;
}
/* next or previous file; carousels (item.seq) stop at the ends so the slide order reads like the post */
function step(dir) {
  const n = item.files.length, j = idx + dir;
  if (n < 2 || (item.seq && (j < 0 || j >= n))) return false;
  show(j, true); return true;
}
/* the stage image is sized by CSS; tell the browser the width it will be drawn at so srcset picks the right file */
function sizesFor(f, mult = 1) {
  const cs = getComputedStyle(frame), px = n => parseFloat(cs.getPropertyValue(n)) || 0;
  const chrome = (px('--pad') + px('--bar') + px('--dots') + px('--sub') + px('--zb') + px('--topx')) || 168;
  const full = document.fullscreenElement === frame, side = full ? 0 : (innerWidth <= 760 ? 18 : 34);
  return Math.max(120, Math.ceil(mult * Math.min((innerHeight - chrome) * f.w / f.h, innerWidth - side, full ? Infinity : f.w))) + 'px';
}
/* long titles are read in full: when the title or its caption would be cut, the caption drops to its own line and the title wraps.
   The top bar then grows, so the media is told how much room it lost (--topx) and still fits the screen */
function fitTop() {
  const top = ui.title.parentNode, base = ui.close.offsetHeight + 13;
  const cut = e => !e.hidden && e.scrollWidth > e.clientWidth + 1;
  frame.classList.remove('stack'); frame.style.setProperty('--topx', '0px');
  if (cut(ui.title) || cut(ui.sub)) frame.classList.add('stack');
  for (let i = 0; i < 2; i++) {
    const sub = parseFloat(getComputedStyle(frame).getPropertyValue('--sub')) || 0;
    frame.style.setProperty('--topx', Math.max(0, Math.round(top.offsetHeight - base - sub)) + 'px');
  }
}
/* ---------- zoom for still artwork: buttons, + - 0 keys, double-click or double-tap, pinch, ctrl + wheel; drag or the arrow keys move the image ---------- */
const Z = { z: 1, x: 0, y: 0 }, STEPS = [1, 1.5, 2, 3, 4];
const zimg = () => $('img', stage);
const isImg = () => frame.classList.contains('is-image');
/* never more than 4x; up to the artwork's own pixels, and always at least 2x so small text can be read */
function zmax() {
  const im = zimg(), f = item && item.files[idx];
  return im && f ? Math.min(4, Math.max(2, f.w / Math.max(1, im.offsetWidth))) : 1;
}
function paintZoom(settle = true) {
  const im = zimg(); if (!im) return;
  Z.z = Math.max(1, Math.min(zmax(), Z.z));
  if (Z.z <= 1.001) { Z.z = 1; Z.x = Z.y = 0; }
  const mx = Math.max(0, (im.offsetWidth * Z.z - stage.clientWidth) / 2), my = Math.max(0, (im.offsetHeight * Z.z - stage.clientHeight) / 2);
  Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
  im.style.setProperty('--z', Z.z.toFixed(3)); im.style.setProperty('--tx', Z.x.toFixed(1) + 'px'); im.style.setProperty('--ty', Z.y.toFixed(1) + 'px');
  frame.classList.toggle('zoomed', Z.z > 1);
  const pct = Math.round(Z.z * 100), had = document.activeElement;
  ui.zv.textContent = pct + '%';
  ui.zv.setAttribute('aria-label', 'Zoom ' + pct + '%. Reset zoom');
  ui.zv.disabled = ui.zo.disabled = Z.z <= 1;
  ui.zi.disabled = Z.z >= zmax() - 0.001;
  if (had && had.disabled && ui.zbar.contains(had)) (ui.zi.disabled ? ui.zo : ui.zi).focus({ preventScroll: true });
  if (settle && item) { const sz = sizesFor(item.files[idx], Z.z); if (im.sizes !== sz) im.sizes = sz; }
}
/* cx, cy: the point, measured from the middle of the stage, that stays put while the scale changes */
function setZoom(z, cx = 0, cy = 0, settle = true) {
  z = Math.max(1, Math.min(zmax(), z));
  const k = z / Z.z;
  Z.x = cx - (cx - Z.x) * k; Z.y = cy - (cy - Z.y) * k; Z.z = z;
  paintZoom(settle);
}
function zoomStep(dir) {
  const top = zmax();
  if (dir > 0) setZoom(Math.min(top, STEPS.find(v => v > Z.z + 0.01) || top));
  else setZoom([...STEPS].reverse().find(v => v < Z.z - 0.01) || 1);
}
const fromCentre = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
function toggleZoomAt(e) {
  if (Z.z > 1) setZoom(1); else { const [cx, cy] = fromCentre(e); setZoom(2, cx, cy); }
}
function paintDots() {
  const n = item.files.length;
  if (n < 2 || n > 20) { ui.dots.hidden = true; ui.dots.replaceChildren(); frame.classList.remove('has-dots'); return; }
  if (ui.dots.childElementCount !== n || ui.dots.dataset.for !== item.title) {
    ui.dots.replaceChildren(...item.files.map((_, k) => {
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'pl-dot'; d.setAttribute('aria-label', unit()[0].toUpperCase() + unit().slice(1) + ' ' + (k + 1) + ' of ' + n);
      d.addEventListener('click', e => { e.stopPropagation(); if (k !== idx) show(k, true); d.focus({ preventScroll: true }); });
      return d;
    }));
    ui.dots.dataset.for = item.title;
    ui.dots.setAttribute('aria-label', 'Choose a ' + unit());
  }
  [...ui.dots.children].forEach((d, k) => { if (k === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  ui.dots.hidden = false;
  frame.classList.add('has-dots');
}
function preload(f) {
  if (!f || f.type !== 'image') return;
  const p = new Image(); p.decoding = 'async'; p.sizes = sizesFor(f); if (f.set) p.srcset = f.set; p.src = f.src;
}
function show(i, autoplay) {
  unload();
  const n = item.files.length;
  idx = item.seq ? Math.max(0, Math.min(n - 1, i)) : ((i % n) + n) % n;
  const f = item.files[idx], many = n > 1, image = f.type === 'image';
  frame.style.setProperty('--w', f.w); frame.style.setProperty('--h', f.h);
  frame.classList.toggle('is-image', image);
  ui.title.textContent = f.title || item.title;
  ui.sub.textContent = item.sub || ''; ui.sub.hidden = !item.sub;
  frame.classList.toggle('has-sub', !!item.sub);
  paintDots();  /* before the media is sized: the dots row changes the room left for it */
  ui.count.hidden = !many; ui.count.textContent = (idx + 1) + ' / ' + n;
  ui.zoom.hidden = !(image && frame.requestFullscreen);
  if (image) {
    const im = new Image();
    im.decoding = 'async'; im.width = f.w; im.height = f.h;
    im.alt = f.alt || (many ? item.title + ', ' + unit() + ' ' + (idx + 1) + ' of ' + n : item.title);
    im.sizes = sizesFor(f); if (f.set) im.srcset = f.set;
    im.src = f.src; im.draggable = false;
    stage.append(im);
    ui.bar.hidden = true; paintHd(null);
    ui.zbar.hidden = false; Z.z = 1; Z.x = Z.y = 0; paintZoom(false);
    preload(item.files[idx + 1]); preload(item.files[idx - 1]);
  } else {
    ui.bar.hidden = false; ui.zbar.hidden = true;
    vid = document.createElement('video');
    vid.playsInline = true; vid.preload = 'none'; vid.width = f.w; vid.height = f.h;
    if (f.poster) vid.poster = f.poster;
    vid.muted = !f.audio || soundOff; vid.volume = volume;
    vid.loop = !!f.loop;  /* only very short animated pieces (2 s header GIFs) repeat; films play once */
    vid.setAttribute('aria-label', f.title || item.title);
    const big = document.createElement('button');
    big.type = 'button'; big.className = 'pl-big'; big.setAttribute('aria-label', 'Play');
    big.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
    big.addEventListener('click', togglePlay);
    vid.addEventListener('click', togglePlay);
    vid.addEventListener('play', () => setPlaying(true));
    vid.addEventListener('pause', () => setPlaying(false));
    vid.addEventListener('ended', () => setPlaying(false));
    const v = vid, buffering = on => { if (vid === v) frame.classList.toggle('buffering', on); };
    v.addEventListener('waiting', () => buffering(true));
    v.addEventListener('play', () => { if (v.readyState < 3) buffering(true); });
    for (const ev of ['playing', 'canplay', 'pause', 'ended', 'error']) v.addEventListener(ev, () => buffering(false));
    vid.addEventListener('timeupdate', paint);
    vid.addEventListener('loadedmetadata', paint);
    vid.addEventListener('volumechange', paintMute);
    vid.addEventListener('error', () => {
      if (!vid || !vid.getAttribute('src')) return;
      const m = document.createElement('p');
      m.className = 'pl-msg'; m.setAttribute('role', 'alert'); m.textContent = 'This film could not be loaded. Please try again.';
      stage.append(m);
    });

    stage.append(vid, big);
    paintHd(f);
    ui.mute.disabled = !f.audio;
    ui.silent.hidden = !!f.audio;
    if (ui.ig) { const g = !f.audio && f.ig ? f.ig : ''; ui.ig.hidden = !g; ui.ig.href = g || '#'; frame.classList.toggle('has-ig', !!g); }  /* V30: only a silent cut links to the reel with its soundtrack */
    ui.vol.hidden = !f.audio;
    ui.mute.title = f.audio ? '' : 'This cut has no soundtrack';
    paintMute(); setPlaying(false); paint();
    /* a browser may refuse to start a film with sound when there was no tap (a restored page, some phone settings): start it muted instead, the Unmute button and the volume slider stay live */
    setFilm(vid,f,()=>{ if (autoplay) { const v0 = vid; v0.play().catch(() => { if (vid === v0 && !v0.muted) { v0.muted = true; v0.play().catch(() => {}); } }); }
    });
  }
  if (many) {
    const p = navButton(-1), nx = navButton(1);
    if (item.seq) { p.disabled = idx === 0; nx.disabled = idx === n - 1; }
    stage.append(p, nx);
  }
  fitTop();
}
function paintMute() {
  const muted = !vid || vid.muted || !item.files[idx].audio;
  ui.mute.classList.toggle('on', muted);
  ui.mute.setAttribute('aria-label', !item.files[idx].audio ? 'No soundtrack on this cut' : muted ? 'Unmute' : 'Mute');
  ui.mute.setAttribute('aria-pressed', String(muted));
  const v = muted || !vid ? 0 : Math.round(vid.volume * 100);
  ui.vol.value = v; ui.vol.style.setProperty('--f', v + '%'); ui.vol.setAttribute('aria-valuetext', muted ? 'Muted' : v + '%');
}
function setVolume(v) {
  if (!vid || !item.files[idx].audio) return;
  v = Math.max(0, Math.min(1, v));
  if (v > 0) { volume = v; vid.volume = v; }
  vid.muted = soundOff = v === 0;
  paintMute();
}
function openItem(key, from, start) {
  const it = typeof key === 'string' ? D.items[key] : key;
  if (!it || !it.files || !it.files.length) return;
  stopPreview(); restCards();
  item = it; opener = from || document.activeElement;
  if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  root.classList.add('pl-open');
  show(Math.max(0, Math.min(it.files.length - 1, start || 0)), true);
  ui.close.focus({ preventScroll: true });
}
function closePlayer() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (dlg.open) { if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); onClosed(); } }
}
function onClosed() {
  const last = idx, car = opener && opener.closest && opener.closest('.vd-car');
  if (car && car.goTo) {  /* the card follows the viewer: it shows the slide that was open */
    car.goTo(last);
    if (opener.matches('.vd-slide button')) opener = $$('.vd-slide button', car)[last] || opener;
  }
  unload(); item = null; ui.dots.replaceChildren(); ui.dots.hidden = true; frame.classList.remove('is-image', 'has-dots', 'has-sub', 'stack'); frame.style.removeProperty('--topx');
  ui.zbar.hidden = true; Z.z = 1; Z.x = Z.y = 0;
  root.classList.remove('pl-open');
  if (opener && opener.focus) opener.focus({ preventScroll: true });
  opener = null;
}
dlg.addEventListener('close', onClosed);
dlg.addEventListener('close', () => rethink());
dlg.addEventListener('click', e => { if (e.target === dlg || e.target === wrap) closePlayer(); });
ui.close.addEventListener('click', closePlayer);
ui.play.addEventListener('click', togglePlay);
ui.mute.addEventListener('click', () => { if (vid && item.files[idx].audio) { vid.muted = soundOff = !vid.muted; } });
ui.vol.addEventListener('input', () => setVolume(ui.vol.value / 100));
ui.seek.addEventListener('input', () => {
  if (!vid) return;
  const d = dur(), t = d * ui.seek.value / 1000;
  ui.seek.style.setProperty('--f', (ui.seek.value / 10) + '%');
  ui.time.textContent = fmt(t) + ' / ' + fmt(d);
  if (vid.readyState >= 1) vid.currentTime = t;
  else { vid.addEventListener('loadedmetadata', () => { vid.currentTime = t; }, { once: true }); vid.load(); }
});
ui.hd.addEventListener('click', () => {
  if (!vid || !item) return;
  const f = item.files[idx]; if (!f.sm) return;
  const v = vid, t = v.currentTime || 0, playing = !!v.pending || (!v.paused && !v.ended);
  hd = !hd; paintHd(f);
  v.pause();
  if (t > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true });
  setFilm(v,f,()=>{
  if (playing) v.play().catch(() => {}); else if (t > 0) { v.preload = 'metadata'; v.load(); }
  });
});
const canFs = !!(frame.requestFullscreen || document.createElement('video').webkitEnterFullscreen);
ui.fs.hidden = !canFs;
ui.zoom.addEventListener('click', () => ui.fs.click());
ui.fs.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (frame.requestFullscreen) frame.requestFullscreen().catch(() => {});
  else if (vid && vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
});
document.addEventListener('fullscreenchange', () => {
  const on = document.fullscreenElement === frame;
  for (const b of [ui.fs, ui.zoom]) { b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Fullscreen'); }
  if (item) { fitTop(); paintZoom(); }
});
addEventListener('resize', () => { if (dlg.open && item) { fitTop(); paintZoom(); } });
ui.zi.addEventListener('click', () => zoomStep(1));
ui.zo.addEventListener('click', () => zoomStep(-1));
ui.zv.addEventListener('click', () => setZoom(1));
document.addEventListener('keydown', e => {
  if (!dlg.open || !item || e.altKey || e.ctrlKey || e.metaKey) return;
  const onSeek = e.target === ui.seek || e.target === ui.vol, onButton = e.target.closest && e.target.closest('button');
  const many = item.files.length > 1;
  if (e.key === ' ' || e.key === 'k') { if (onButton && e.key === ' ') return; e.preventDefault(); togglePlay(); }
  else if (isImg() && (e.key === '+' || e.key === '=')) { e.preventDefault(); zoomStep(1); }
  else if (isImg() && (e.key === '-' || e.key === '_')) { e.preventDefault(); zoomStep(-1); }
  else if (isImg() && e.key === '0') { e.preventDefault(); setZoom(1); }
  else if (Z.z > 1 && /^Arrow/.test(e.key)) {  /* zoomed in: the arrow keys move the image */
    e.preventDefault();
    Z.x += e.key === 'ArrowLeft' ? 90 : e.key === 'ArrowRight' ? -90 : 0;
    Z.y += e.key === 'ArrowUp' ? 90 : e.key === 'ArrowDown' ? -90 : 0;
    paintZoom(false);
  }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (onSeek) return;
    const dir = e.key === 'ArrowLeft' ? -1 : 1;
    e.preventDefault();
    if (many) step(dir);
    else if (vid && vid.readyState >= 1) vid.currentTime = Math.min(dur(), Math.max(0, vid.currentTime + dir * 5));
  }
  else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && vid && item.files[idx].audio) {  /* volume, one tenth a press */
    if (onSeek) return;
    e.preventDefault(); setVolume((vid.muted ? 0 : vid.volume) + (e.key === 'ArrowUp' ? 0.1 : -0.1));
  }
  else if (e.key === 'm') ui.mute.click();
  else if (e.key === 'f' && canFs) ui.fs.click();
});
/* one finger or the mouse: swipe to the next slide, or drag a zoomed image; two fingers: pinch */
const pts = new Map();
let sx = 0, sy = 0, tracking = false, drag = null, pinch = null, lastTap = 0, tapX = 0, tapY = 0, tapZoomAt = 0, wheelT = 0;
const spread = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  if (e.pointerType === 'mouse') pts.clear();
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (isImg()) { try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
  if (isImg() && pts.size === 2) {
    pinch = { d: spread()[0], z: Z.z }; drag = null; tracking = false;
    frame.classList.add('dragging');
    return;
  }
  tracking = pts.size === 1; sx = e.clientX; sy = e.clientY;
  if (isImg() && Z.z > 1 && tracking) {
    drag = { tx: Z.x, ty: Z.y };
    frame.classList.add('dragging');
    if (e.pointerType === 'mouse') e.preventDefault();
  }
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && pts.size === 2) {
    const [d, mx, my] = spread(), r = stage.getBoundingClientRect();
    setZoom(pinch.z * d / pinch.d, mx - r.left - r.width / 2, my - r.top - r.height / 2, false);
  } else if (drag) {
    Z.x = drag.tx + e.clientX - sx; Z.y = drag.ty + e.clientY - sy; paintZoom(false);
  }
});
function pointerEnd(e, cancelled) {
  if (!pts.delete(e.pointerId)) return;
  if (pinch) {
    if (pts.size < 2) { pinch = null; tracking = false; frame.classList.remove('dragging'); paintZoom(); }
    return;
  }
  const dx = e.clientX - sx, dy = e.clientY - sy, far = Math.hypot(dx, dy) > 12, was = tracking, dragged = drag;
  tracking = false; drag = null; frame.classList.remove('dragging');
  if (!was || !item || cancelled || (dragged && far)) return;
  if (Z.z <= 1 && item.files.length > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) { step(dx < 0 ? 1 : -1); return; }
  /* touch screens: a double tap zooms in on that point, and back out */
  if (e.pointerType !== 'mouse' && isImg() && !far) {
    const now = performance.now();
    if (now - lastTap < 320 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 36) { lastTap = 0; tapZoomAt = now; toggleZoomAt(e); }
    else { lastTap = now; tapX = e.clientX; tapY = e.clientY; }
  }
}
stage.addEventListener('pointerup', e => pointerEnd(e, false));
stage.addEventListener('pointercancel', e => pointerEnd(e, true));
addEventListener('pointerup', e => { pts.delete(e.pointerId); });
addEventListener('pointercancel', e => { pts.delete(e.pointerId); });
stage.addEventListener('dblclick', e => {
  if (!isImg() || e.target.closest('button') || performance.now() - tapZoomAt < 700) return;
  toggleZoomAt(e);
});
stage.addEventListener('wheel', e => {
  if (!isImg() || !item) return;
  const zooming = e.ctrlKey || e.metaKey;
  if (!zooming && Z.z <= 1) return;
  e.preventDefault();
  frame.classList.add('dragging');
  if (zooming) { const [cx, cy] = fromCentre(e); setZoom(Z.z * Math.exp(-e.deltaY / 220), cx, cy, false); }
  else { Z.x -= e.deltaX; Z.y -= e.deltaY; paintZoom(false); }
  clearTimeout(wheelT); wheelT = setTimeout(() => { frame.classList.remove('dragging'); paintZoom(); }, 180);
}, { passive: false });

document.addEventListener('click', e => {
  const t = e.target.closest('[data-open]');
  if (t) { e.preventDefault(); openItem(t.dataset.open, t, +t.dataset.index || 0); }
});
window.PortfolioPlayer = { open: openItem, close: closePlayer };

/* ---------- archive page: category filters, links that open on one category, and tiles shown in batches ---------- */
const grid = $('#arc-grid');
if (grid) {
  const filters = $$('[data-filter]'), tiles = $$('.arc-tile', grid), more = $('#arc-more'), status = $('#arc-status');
  const BATCH = Math.max(1, +grid.dataset.batch || 24);
  let cat = 'all', shown = BATCH;
  function render(focusNew) {
    const list = tiles.filter(t => cat === 'all' || t.dataset.cat === cat), fresh = [];
    for (const t of tiles) {
      const on = list.indexOf(t) > -1 && list.indexOf(t) < shown;
      if (on && t.hidden) fresh.push(t);
      t.hidden = !on;
    }
    for (const t of tiles) t.classList.remove('arc-in');
    if (!reduced.matches) fresh.forEach(t => { void t.offsetWidth; t.classList.add('arc-in'); });
    const n = Math.min(shown, list.length);
    more.hidden = n >= list.length;
    if (!more.hidden) more.textContent = 'Show ' + Math.min(BATCH, list.length - n) + ' more';
    status.textContent = 'Showing ' + n + ' of ' + list.length + (cat === 'all' ? '' : ' · ' + cat);
    if (focusNew && fresh[0]) { const b = $('button, a', fresh[0]); if (b) b.focus({ preventScroll: true }); }
  }
  function setCat(c, push) {
    if (!filters.some(b => b.dataset.filter === c)) c = 'all';
    cat = c; shown = BATCH;
    for (const b of filters) b.setAttribute('aria-pressed', String(b.dataset.filter === c));
    for (const t of tiles) t.hidden = true;  /* so the whole set fades in again */
    render(false);
    if (push) {
      const b = filters.find(x => x.dataset.filter === c), slug = b && b.dataset.slug;
      history.replaceState(null, '', slug ? '#' + slug : location.pathname + location.search);
    }
  }
  const fromHash = () => {
    const b = filters.find(x => x.dataset.slug && x.dataset.slug === decodeURIComponent(location.hash.slice(1)));
    return b ? b.dataset.filter : 'all';
  };
  for (const b of filters) b.addEventListener('click', () => {
    setCat(b.dataset.filter, true);
    if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
  });
  more.addEventListener('click', () => { shown += BATCH; render(true); });
  addEventListener('hashchange', () => setCat(fromHash(), false));
  /* the next batch also arrives on its own as the end of the grid comes near */
  if ('IntersectionObserver' in window) new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting) && !more.hidden) { shown += BATCH; render(false); }
  }, { rootMargin: '0px 0px 420px 0px' }).observe(more.parentElement);
  if (fromHash() !== 'all') {
    setCat(fromHash(), false);
    const act = filters.find(b => b.getAttribute('aria-pressed') === 'true');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'center' });
  } else render(false);
}

/* ---------- carousel cards and project blocks: swipe (native scroll snap), arrows, dots, page thumbnails, keyboard; a slide opens the viewer ---------- */
for (const car of $$('.vd-car')) {
  const track = $('.vd-track', car), btns = $$('.vd-slide button', car), dots = $$('.vd-dot', car), thumbs = $$('.vd-thumb', car);
  const prev = $('.vd-arrow.prev', car), next = $('.vd-arrow.next', car), num = $('.vd-i', car), exp = $$('.vd-expand, .vd-open', car);
  const n = btns.length; let cur = -1, raf = 0, aim = -1, aimT = 0;
  const here = () => Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
  /* while an animated move is on its way, the dots stay on the slide asked for instead of flickering through the slides passed */
  const release = () => { aim = -1; clearTimeout(aimT); };
  const paintCar = i => {
    if (i === cur) return; cur = i;
    prev.disabled = i <= 0; next.disabled = i >= n - 1;
    for (const set of [dots, thumbs]) set.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    btns.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; });
    if (num) num.textContent = i + 1;
    for (const b of exp) b.dataset.index = i;
  };
  const go = (i, smooth = true) => {
    i = Math.max(0, Math.min(n - 1, i));
    const anim = smooth && !reduced.matches;
    release();
    if (anim && i !== here()) { aim = i; aimT = setTimeout(() => { aim = -1; paintCar(here()); }, 1600); }
    track.scrollTo({ left: i * track.clientWidth, behavior: anim ? 'smooth' : 'auto' });
    paintCar(i);
  };
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { const k = here(); if (aim >= 0) { if (k !== aim) return; release(); } paintCar(k); });
  }, { passive: true });
  /* a swipe, drag or wheel takes over from an animated move at once */
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) track.addEventListener(ev, release, { passive: true });
  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  for (const set of [dots, thumbs]) set.forEach((d, k) => d.addEventListener('click', () => go(k)));
  car.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); go(cur + (e.key === 'ArrowLeft' ? -1 : 1));
    if (track.contains(document.activeElement)) btns[cur].focus({ preventScroll: true });
  });
  addEventListener('resize', () => { track.scrollLeft = cur * track.clientWidth; });
  car.goTo = i => go(i, false);
  paintCar(0);
}
})();
