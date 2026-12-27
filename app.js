'use strict';
/* ===== きほんの どうぐ ===== */
const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  for (const c of kids) if (c != null) e.append(c);
  return e;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function S(tag, attrs) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ===== ほぞん・おと ===== */
const store = {
  get(k, d) { try { const v = localStorage.getItem('asobi.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('asobi.' + k, JSON.stringify(v)); } catch (e) {} }
};
let stars = store.get('stars', 0);
let sound = false; // しんかんせん なので さいしょは おと なし
function showStars() { $('#stars').textContent = '⭐ ' + stars; $('#homeStars').textContent = '⭐ ' + stars; }
function addStar(n = 1) { stars += n; store.set('stars', stars); showStars(); }

let actx = null;
function beep(freq, dur, when = 0, type = 'sine', vol = 0.15) {
  if (!sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
  } catch (e) {}
}
const sfx = {
  ok() { beep(660, .12); beep(990, .2, .1); },
  ng() { beep(200, .2, 0, 'triangle'); },
  pop() { beep(500 + rnd(400), .08, 0, 'square', .08); },
  tap() { beep(440, .05); },
  win() { [523, 659, 784, 1047].forEach((f, i) => beep(f, .25, i * .13)); }
};
function speak(t) {
  if (!sound || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {}
}

/* ===== がめんの きりかえ ===== */
let ctx = null; // いまの あそびの あとしまつ係
function newCtx() {
  const c = { dead: false, timers: [], rafs: new Set(), resizers: [] };
  c.later = (fn, ms) => { const id = setTimeout(() => { if (!c.dead) fn(); }, ms); c.timers.push(id); return id; };
  c.every = (fn, ms) => { const id = setInterval(() => { if (!c.dead) fn(); }, ms); c.timers.push(id); return id; };
  c.loop = fn => { let last = performance.now(); const step = t => { if (c.dead) return; const dt = Math.min(50, t - last); last = t; fn(dt); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  c.onResize = fn => c.resizers.push(fn);
  c.kill = () => { c.dead = true; c.timers.forEach(id => { clearTimeout(id); clearInterval(id); }); document.querySelectorAll('.ghost').forEach(g => g.remove()); };
  return c;
}
window.addEventListener('resize', () => { if (ctx && !ctx.dead) ctx.resizers.forEach(f => f()); });

const stage = $('#stage');
function resetStage() { if (ctx) ctx.kill(); ctx = newCtx(); stage.innerHTML = ''; return ctx; }
function setModes(list, active, onPick) {
  const box = $('#modes'); box.innerHTML = '';
  list.forEach((label, i) => box.append(h('button', { class: i === active ? 'on' : '', onclick: () => { sfx.tap(); onPick(i); } }, label)));
}
function toast(text, ms = 1700) {
  stage.querySelectorAll('.toast').forEach(t => t.remove());
  const t = h('div', { class: 'toast' }, text); stage.append(t);
  setTimeout(() => t.remove(), ms);
}
function celebrate(text, again, sub) {
  addStar(1); sfx.win();
  const w = h('div', { class: 'win' });
  for (let i = 0; i < 24; i++) w.append(h('span', { class: 'conf', style: `left:${rnd(100)}%;animation-duration:${2 + Math.random() * 3}s;animation-delay:${-Math.random() * 4}s` }, pick(['🎉', '⭐', '🌟', '🎊', '🎈'])));
  w.append(h('div', { class: 'big' }, text || 'できた！'), h('div', { class: 'sub' }, sub || '⭐ ほしを 1こ ゲット！'),
    h('div', { class: 'btns' }, h('button', { onclick: () => { w.remove(); again(); } }, 'もういっかい'), h('button', { class: 'sec', onclick: goHome }, '🏠')));
  stage.append(w);
}

const GAMES = [
  { id: 'map', em: '🗾', name: 'にほんちず', color: '#4db6ac', start: startMap },
  { id: 'mem', em: '🃏', name: 'えあわせ', color: '#4fb3f6', start: startMemory },
  { id: 'draw', em: '🎨', name: 'おえかき', color: '#f06292', start: startDraw },
  { id: 'maze', em: '🚄', name: 'めいろ', color: '#9575cd', start: startMaze },
  { id: 'bal', em: '🎈', name: 'ふうせん', color: '#ff8a65', start: startBalloon },
  { id: 'num', em: '🔢', name: 'かず・もじ', color: '#8bc34a', start: startNumbers }
];
function goHome() {
  if (ctx) ctx.kill(); ctx = null; stage.innerHTML = '';
  $('#game').classList.add('hidden'); $('#home').classList.remove('hidden'); showStars();
}
function openGame(g) {
  $('#home').classList.add('hidden'); $('#game').classList.remove('hidden');
  $('#ttl').textContent = g.em + ' ' + g.name; showStars();
  g.start(store.get('mode.' + g.id, 0));
}
function initHome() {
  const box = $('#tiles');
  GAMES.forEach(g => box.append(h('button', { class: 'tile', style: 'background:' + g.color, onclick: () => { sfx.tap(); openGame(g); } }, h('span', { class: 'em' }, g.em), g.name)));
  $('#homeBtn').addEventListener('click', goHome);
  $('#sndBtn').addEventListener('click', () => { sound = !sound; $('#sndBtn').textContent = sound ? '🔊 おと あり' : '🔇 おと なし'; sfx.ok(); });
  showStars();
}

/* ===== 1. にほんちず ===== */
const MAPD = window.JPMAP;
// [id, よみ, ちほう, えもじ, めいぶつ]
const PREFS = [
  ['hokkaido', 'ほっかいどう', 0, '🐄', 'ぎゅうにゅう'],
  ['aomori', 'あおもりけん', 1, '🍎', 'りんご'], ['iwate', 'いわてけん', 1, '🍜', 'わんこそば'], ['miyagi', 'みやぎけん', 1, '🎋', 'たなばた'],
  ['akita', 'あきたけん', 1, '🐕', 'あきたいぬ'], ['yamagata', 'やまがたけん', 1, '🍒', 'さくらんぼ'], ['fukushima', 'ふくしまけん', 1, '🍑', 'もも'],
  ['ibaraki', 'いばらきけん', 2, '🍈', 'メロン'], ['tochigi', 'とちぎけん', 2, '🍓', 'いちご'], ['gunma', 'ぐんまけん', 2, '♨️', 'おんせん'],
  ['saitama', 'さいたまけん', 2, '🍠', 'おいも'], ['chiba', 'ちばけん', 2, '🥜', 'らっかせい'], ['tokyo', 'とうきょうと', 2, '🗼', 'とうきょうタワー'], ['kanagawa', 'かながわけん', 2, '🚢', 'みなと'],
  ['niigata', 'にいがたけん', 3, '🍚', 'おこめ'], ['toyama', 'とやまけん', 3, '🦑', 'ほたるいか'], ['ishikawa', 'いしかわけん', 3, '🦀', 'かに'], ['fukui', 'ふくいけん', 3, '🦕', 'きょうりゅう'],
  ['yamanashi', 'やまなしけん', 3, '🍇', 'ぶどう'], ['nagano', 'ながのけん', 3, '🏔️', 'たかい やま'], ['gifu', 'ぎふけん', 3, '🏠', 'がっしょうづくり'], ['shizuoka', 'しずおかけん', 3, '🗻', 'ふじさん'], ['aichi', 'あいちけん', 3, '🚗', 'くるま'],
  ['mie', 'みえけん', 4, '🦞', 'いせえび'], ['shiga', 'しがけん', 4, '🌊', 'びわこ'], ['kyoto', 'きょうとふ', 4, '⛩️', 'おてら・じんじゃ'], ['osaka', 'おおさかふ', 4, '🐙', 'たこやき'],
  ['hyogo', 'ひょうごけん', 4, '🏯', 'ひめじじょう'], ['nara', 'ならけん', 4, '🦌', 'しか'], ['wakayama', 'わかやまけん', 4, '🍊', 'みかん'],
  ['tottori', 'とっとりけん', 5, '🐪', 'さきゅう'], ['shimane', 'しまねけん', 5, '🐚', 'しじみ'], ['okayama', 'おかやまけん', 5, '🍑', 'ももたろう'], ['hiroshima', 'ひろしまけん', 5, '🍁', 'もみじ'], ['yamaguchi', 'やまぐちけん', 5, '🐡', 'ふぐ'],
  ['tokushima', 'とくしまけん', 6, '🌀', 'うずしお'], ['kagawa', 'かがわけん', 6, '🍜', 'うどん'], ['ehime', 'えひめけん', 6, '🍊', 'みかん'], ['kochi', 'こうちけん', 6, '🐟', 'かつお'],
  ['fukuoka', 'ふくおかけん', 7, '🍜', 'ラーメン'], ['saga', 'さがけん', 7, '🏺', 'やきもの'], ['nagasaki', 'ながさきけん', 7, '🍰', 'カステラ'], ['kumamoto', 'くまもとけん', 7, '🐻', 'くまもとじょう'],
  ['oita', 'おおいたけん', 7, '♨️', 'おんせん'], ['miyazaki', 'みやざきけん', 7, '🥭', 'マンゴー'], ['kagoshima', 'かごしまけん', 7, '🌋', 'さくらじま'], ['okinawa', 'おきなわけん', 7, '🌺', 'うみ']
].map(a => ({ id: a[0], kana: a[1], reg: a[2], em: a[3], word: a[4] }));
const REGS = ['ほっかいどう', 'とうほく', 'かんとう', 'ちゅうぶ', 'きんき', 'ちゅうごく', 'しこく', 'きゅうしゅう'];
const PAL = ['#ff8a80', '#ffb74d', '#ffd54f', '#aed581', '#4db6ac', '#4fc3f7', '#9575cd', '#f06292', '#a1887f'];
// けんパズル・クイズで つかう まとまり（ほっかいどうは とうほくと いっしょ）
const GROUPS = [
  { name: 'ほっかいどう・とうほく', regs: [0, 1], em: '🍎' }, { name: 'かんとう', regs: [2], em: '🗼' }, { name: 'ちゅうぶ', regs: [3], em: '🗻' },
  { name: 'きんき', regs: [4], em: '🦌' }, { name: 'ちゅうごく', regs: [5], em: '🍁' }, { name: 'しこく', regs: [6], em: '🍊' }, { name: 'きゅうしゅう', regs: [7], em: '🌋' }
];
GROUPS.forEach(g => g.prefs = PREFS.filter(p => g.regs.includes(p.reg)));
const groupOf = pf => GROUPS.find(g => g.regs.includes(pf.reg));

let PB = null; // けんごとの わく
function ensureBB() {
  if (PB) return; PB = {};
  const s = S('svg', { width: 10, height: 10, style: 'position:absolute;left:-99px;top:-99px' }); document.body.append(s);
  for (const id in MAPD.p) { const p = S('path', { d: MAPD.p[id] }); s.append(p); const b = p.getBBox(); PB[id] = { x: b.x, y: b.y, w: b.width, h: b.height }; }
  s.remove();
}
function union(ids) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  ids.forEach(id => { const b = PB[id]; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
function padBox(b, r) { const p = Math.max(b.w, b.h) * r; return { x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p }; }
const vbStr = b => `${b.x} ${b.y} ${b.w} ${b.h}`;

function startMap(mode) {
  store.set('mode.map', mode);
  const c = resetStage(); ensureBB();
  setModes(['やさしい', 'けん', 'どこ？', 'かたち'], mode, startMap);
  if (mode === 0) {
    const pieces = REGS.map((name, i) => ({ name, ids: PREFS.filter(p => p.reg === i).map(p => p.id), color: PAL[i], say: name, toast: name + ' ちほう' }));
    mapPuzzle(c, pieces, true, () => startMap(0));
  } else if (mode === 1) mapPicker(c);
  else if (mode === 2) mapWhere(c);
  else mapShape(c);
}
function mapPicker(c) {
  const box = h('div', { class: 'picker' });
  const go = (prefs) => {
    const cc = resetStage();
    const pieces = prefs.map((p, i) => ({ name: p.kana, ids: [p.id], color: PAL[(i * 4 + p.reg) % PAL.length], say: p.kana, toast: `${p.em} ${p.kana}（${p.word}）` }));
    mapPuzzle(cc, pieces, false, () => startMap(1));
  };
  GROUPS.forEach((g, i) => box.append(h('button', { style: 'background:' + PAL[i], onclick: () => { sfx.tap(); go(g.prefs); } }, h('span', { style: 'font-size:2em;text-shadow:none' }, g.em), g.name, h('small', null, g.prefs.length + ' ピース'))));
  box.append(h('button', { style: 'background:#7e6b5a', onclick: () => { sfx.tap(); go(PREFS); } }, h('span', { style: 'font-size:2em;text-shadow:none' }, '🗾'), 'ぜんぶ', h('small', null, '47 ピース')));
  stage.append(box);
}

function mapPuzzle(c, pieces, easy, again) {
  const allIds = pieces.flatMap(p => p.ids), inSet = new Set(allIds);
  const full = allIds.length >= 40;
  const vb = full ? { x: MAPD.vb[0], y: MAPD.vb[1], w: MAPD.vb[2], h: MAPD.vb[3] } : padBox(union(allIds), 0.06);
  const svg = S('svg', { viewBox: vbStr(vb), class: 'mapsvg' });
  const bg = S('g', { class: 'bgland' });
  for (const id in MAPD.p) if (!inSet.has(id)) bg.append(S('path', { d: MAPD.p[id] }));
  svg.append(bg);
  pieces.forEach(pc => {
    pc.bb = union(pc.ids); pc.miss = 0;
    pc.g = S('g', { class: 'hole' }); pc.ids.forEach(id => { const p = S('path', { d: MAPD.p[id] }); if (easy) { p.style.fill = pc.color + '40'; p.style.stroke = pc.color; } pc.g.append(p); }); svg.append(pc.g);
  });
  const labels = S('g'); svg.append(labels);
  const board = h('div', { class: 'board' }, svg), tray = h('div', { class: 'tray' });
  stage.append(h('div', { class: 'mapwrap' }, board, tray));

  const queue = shuffle(pieces); let done = 0, dragging = false;
  const K = 4;
  function fill() { while (tray.children.length < K && queue.length) addPiece(queue.shift()); }
  function drawInto(s, pc) { pc.ids.forEach(id => s.append(S('path', { d: MAPD.p[id], fill: pc.color, stroke: easy ? pc.color : '#fff' }))); }
  function addPiece(pc) {
    const s = S('svg', { viewBox: vbStr(padBox(pc.bb, 0.05)) }); drawInto(s, pc);
    const t = h('div', { class: 'pc' }, s, h('span', null, pc.name));
    t.addEventListener('pointerdown', e => drag(e, pc, t));
    tray.append(t);
  }
  function place(pc, t) {
    pc.g.classList.remove('hint'); pc.g.classList.add('placed');
    pc.g.querySelectorAll('path').forEach(p => { p.style.fill = pc.color; p.style.stroke = easy ? pc.color : '#fff'; });
    if (easy || !full) {
      const tx = S('text', { x: pc.bb.x + pc.bb.w / 2, y: pc.bb.y + pc.bb.h / 2, class: 'maplabel', 'font-size': vb.w / (easy ? 22 : 26), 'stroke-width': vb.w / 130 });
      tx.textContent = pc.name; labels.append(tx);
    }
    t.remove(); done++; toast(pc.toast); sfx.ok(); speak(pc.say); fill();
    if (done === pieces.length) c.later(() => celebrate('できた！', again), 1100);
  }
  function drag(e, pc, t) {
    if (dragging || c.dead) return; e.preventDefault(); dragging = true;
    const m = svg.getScreenCTM(), sc = m.a, bb = pc.bb;
    const gs = Math.max(sc, 64 / Math.max(bb.w, bb.h));
    const gw = bb.w * gs, gh = bb.h * gs;
    const ghost = S('svg', { viewBox: vbStr(bb), class: 'ghost' }); drawInto(ghost, pc);
    ghost.style.width = gw + 'px'; ghost.style.height = gh + 'px'; document.body.append(ghost);
    const lift = e.pointerType === 'mouse' ? 0 : Math.min(gh / 2 + 20, 70);
    let cx = 0, cy = 0;
    const pos = (x, y) => { cx = x; cy = y - lift; ghost.style.transform = `translate(${cx - gw / 2}px,${cy - gh / 2}px)`; };
    pos(e.clientX, e.clientY);
    t.style.visibility = 'hidden';
    try { t.setPointerCapture(e.pointerId); } catch (err) {}
    if (easy || pc.miss >= 2) pc.g.classList.add('hint');
    const move = ev => { if (ev.pointerId === e.pointerId) pos(ev.clientX, ev.clientY); };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      t.removeEventListener('pointermove', move); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up);
      const m2 = svg.getScreenCTM();
      const tx = m2.a * (bb.x + bb.w / 2) + m2.e, ty = m2.d * (bb.y + bb.h / 2) + m2.f;
      const tw = bb.w * m2.a, th = bb.h * m2.d;
      const d = Math.hypot(cx - tx, cy - ty);
      const tol = easy ? Math.max(80, Math.max(tw, th) * 0.55) : Math.max(46, Math.max(tw, th) * 0.4);
      ghost.style.transition = 'transform .2s,width .2s,height .2s';
      if (d < tol && ev.type === 'pointerup') {
        ghost.style.width = tw + 'px'; ghost.style.height = th + 'px';
        ghost.style.transform = `translate(${tx - tw / 2}px,${ty - th / 2}px)`;
        setTimeout(() => { ghost.remove(); dragging = false; if (!c.dead) place(pc, t); }, 210);
      } else {
        pc.miss++; sfx.ng();
        const r = t.getBoundingClientRect();
        ghost.style.transform = `translate(${r.left + r.width / 2 - gw / 2}px,${r.top + r.height / 2 - gh / 2}px) scale(.5)`;
        setTimeout(() => { ghost.remove(); t.style.visibility = ''; dragging = false; if (!easy && pc.miss < 2) pc.g.classList.remove('hint'); if (easy) pc.g.classList.remove('hint'); }, 210);
      }
    };
    t.addEventListener('pointermove', move); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  }
  fill();
}

function mapWhere(c) {
  const order = shuffle(PREFS).slice(0, 10); let q = 0;
  const board = h('div', { class: 'board', style: 'position:absolute;inset:56px 0 0 0' });
  const bar = h('div', { class: 'qbar' }), cnt = h('div', { class: 'qcount' });
  stage.append(bar, board, cnt);
  function next() {
    if (q >= order.length) return celebrate('ぜんぶ せいかい！', () => startMap(2));
    const pf = order[q], g = groupOf(pf), ids = g.prefs.map(p => p.id), inSet = new Set(ids);
    const vb = padBox(union(ids), 0.05);
    const svg = S('svg', { viewBox: vbStr(vb), class: 'mapsvg' });
    const bg = S('g', { class: 'bgland' }); for (const id in MAPD.p) if (!inSet.has(id)) bg.append(S('path', { d: MAPD.p[id] })); svg.append(bg);
    const labels = S('g'); let locked = false;
    g.prefs.forEach((p, i) => {
      const el = S('path', { d: MAPD.p[p.id], class: 'qp', fill: PAL[(i * 4 + p.reg) % PAL.length] });
      el.addEventListener('click', () => {
        if (locked || el.classList.contains('wrong')) return;
        const b = PB[p.id];
        const tx = S('text', { x: b.x + b.w / 2, y: b.y + b.h / 2, class: 'maplabel', 'font-size': vb.w / 26, 'stroke-width': vb.w / 130 }); tx.textContent = p.kana; labels.append(tx);
        if (p === pf) {
          locked = true; el.classList.add('right'); sfx.ok(); speak(p.kana); toast(`⭕ ${p.em} ${p.word}`);
          q++; c.later(next, 1600);
        } else { el.classList.add('wrong'); sfx.ng(); bar.firstChild.classList.remove('shake'); void bar.offsetWidth; bar.firstChild.classList.add('shake'); }
      });
      svg.append(el);
    });
    svg.append(labels);
    board.innerHTML = ''; board.append(svg);
    bar.innerHTML = ''; bar.append(h('span', null, `${pf.em} ${pf.kana} は どこ？`));
    cnt.textContent = `${q + 1} / ${order.length}`; speak(pf.kana + 'は、どこ？');
  }
  next();
}

function mapShape(c) {
  const order = shuffle(PREFS).slice(0, 10); let q = 0;
  function next() {
    if (q >= order.length) return celebrate('ぜんぶ せいかい！', () => startMap(3));
    const pf = order[q];
    const others = shuffle(groupOf(pf).prefs.filter(p => p !== pf)).slice(0, 2);
    const svg = S('svg', { viewBox: vbStr(padBox(PB[pf.id], 0.06)) });
    svg.append(S('path', { d: MAPD.p[pf.id], fill: PAL[q % PAL.length] }));
    const show = h('div', { class: 'show' }, svg);
    const ch = h('div', { class: 'choices' });
    let locked = false;
    shuffle([pf, ...others]).forEach(p => {
      const b = h('button', { class: 'kana' }, p.kana);
      b.addEventListener('click', () => {
        if (locked || b.classList.contains('ng')) return;
        if (p === pf) { locked = true; b.classList.add('ok'); sfx.ok(); speak(p.kana); toast(`⭕ ${p.em} ${p.word}`); q++; c.later(next, 1500); }
        else { b.classList.add('ng', 'shake'); sfx.ng(); }
      });
      ch.append(b);
    });
    stage.innerHTML = '';
    stage.append(h('div', { class: 'quiz' }, h('div', { class: 'ask' }, 'この かたちは どこ？'), show, ch), h('div', { class: 'qcount' }, `${q + 1} / ${order.length}`));
  }
  next();
}

/* ===== 2. えあわせ ===== */
const MEM_EMO = ['🚄', '🚗', '🐶', '🐱', '🍎', '🍌', '🐘', '🦁', '🐼', '🐸', '🚒', '✈️', '🚀', '🐧', '🍓', '🐙', '🌻', '⚽', '🍙', '🚌'];
function startMemory(mode) {
  store.set('mode.mem', mode);
  const c = resetStage();
  setModes(['6まい', '12まい', '20まい', 'ふたりで'], mode, startMemory);
  const n = [6, 12, 20, 16][mode], two = mode === 3;
  const dims = { 6: [3, 2], 12: [4, 3], 16: [4, 4], 20: [5, 4] }[n];
  const deck = shuffle(shuffle(MEM_EMO).slice(0, n / 2).flatMap(e => [e, e]));
  const grid = h('div', { class: 'memgrid' });
  const turnBar = two ? h('div', { class: 'turn' }, h('span', null, ''), h('span', null, '')) : null;
  const wrap = h('div', { class: 'memwrap' }, turnBar, grid); stage.append(wrap);
  let first = null, lock = false, found = 0, turn = 0; const score = [0, 0];
  function showTurn() {
    if (!two) return;
    turnBar.children[0].textContent = '🔴 あか ' + score[0]; turnBar.children[1].textContent = '🔵 あお ' + score[1];
    turnBar.children[0].classList.toggle('on', turn === 0); turnBar.children[1].classList.toggle('on', turn === 1);
  }
  deck.forEach(e => {
    const card = h('button', { class: 'card', 'data-e': e });
    card.addEventListener('click', () => {
      if (lock || card.classList.contains('open')) return;
      card.classList.add('open'); sfx.tap();
      if (!first) { first = card; return; }
      const a = first; first = null;
      if (a.dataset.e === e) {
        a.classList.add('matched'); card.classList.add('matched'); found++; score[turn]++; sfx.ok(); showTurn();
        if (found === n / 2) c.later(() => {
          if (two) celebrate(score[0] === score[1] ? 'ひきわけ！' : (score[0] > score[1] ? '🔴 あかの かち！' : '🔵 あおの かち！'), () => startMemory(mode), `🔴 ${score[0]}　🔵 ${score[1]}`);
          else celebrate('できた！', () => startMemory(mode));
        }, 700);
      } else {
        lock = true;
        c.later(() => { a.classList.remove('open'); card.classList.remove('open'); lock = false; turn = two ? 1 - turn : 0; showTurn(); }, 1000);
      }
    });
    grid.append(card);
  });
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight - (two ? 50 : 0), gap = 10;
    let [cols, rows] = dims; if (H > W) [cols, rows] = [rows, cols];
    const size = Math.floor(Math.min((W - gap * (cols + 1)) / cols, (H - gap * (rows + 1)) / rows));
    grid.style.gridTemplateColumns = `repeat(${cols},${size}px)`; grid.style.gridAutoRows = size + 'px'; grid.style.fontSize = Math.floor(size * 0.6) + 'px';
  }
  layout(); c.onResize(layout); showTurn();
}

/* ===== 3. おえかき ===== */
const COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#f06292', '#6d4c41', '#212121'];
const STAMPS = ['⭐', '❤️', '🌸', '🚄', '🐶', '🐱', '🍎'];
function startDraw(mode) {
  store.set('mode.draw', mode);
  const c = resetStage();
  setModes(['おえかき', 'ちず ぬりえ'], mode, startDraw);
  let color = COLORS[0], rainbow = false, size = 10, stamp = null, eraser = false, hue = 0;
  const box = h('div', { class: 'cvbox' }), tools = h('div', { class: 'tools' });
  stage.append(h('div', { class: 'drawwrap' }, box, tools));
  const btns = [];
  const sel = (group, b) => { btns.filter(x => x.g === group).forEach(x => x.b.classList.remove('on')); if (b) b.classList.add('on'); };
  const add = (group, content, style, fn, on) => { const b = h('button', { style: style || '' }, content); b.addEventListener('click', () => { sfx.tap(); fn(b); }); if (on) b.classList.add('on'); btns.push({ g: group, b }); tools.append(b); return b; };
  const curColor = () => rainbow ? `hsl(${hue = (hue + 47) % 360},90%,55%)` : color;
  COLORS.forEach((col, i) => add('pen', '', 'background:' + col, b => { color = col; rainbow = false; eraser = false; stamp = null; sel('pen', b); }, i === 0));
  add('pen', '🌈', '', b => { rainbow = true; eraser = false; stamp = null; sel('pen', b); });

  if (mode === 1) {
    add('pen', '⬜', '', b => { color = '#fff'; rainbow = false; sel('pen', b); });
    const svg = S('svg', { viewBox: MAPD.vb.join(' '), class: 'mapsvg colormap' });
    PREFS.forEach(p => {
      const el = S('path', { d: MAPD.p[p.id] });
      el.addEventListener('click', () => { el.style.fill = curColor(); sfx.pop(); toast(`${p.em} ${p.kana}`, 1200); speak(p.kana); });
      svg.append(el);
    });
    box.append(svg);
    return;
  }

  const cv = h('canvas'); box.append(cv); const g = cv.getContext('2d');
  add('pen', '🧽', '', b => { eraser = true; stamp = null; sel('pen', b); });
  tools.append(h('span', { class: 'sep' }));
  [[6, 8], [14, 16], [28, 26]].forEach(([s, d], i) => add('size', h('span', { class: 'dot', style: `width:${d}px;height:${d}px` }), '', b => { size = s; sel('size', b); }, i === 1));
  size = 14;
  tools.append(h('span', { class: 'sep' }));
  STAMPS.forEach(s => add('pen', s, '', b => { stamp = s; eraser = false; sel('pen', b); }));
  tools.append(h('span', { class: 'sep' }));
  let armed = 0;
  const clr = add('x', '🗑️', '', b => {
    if (Date.now() - armed < 2500) { g.clearRect(0, 0, cv.width, cv.height); b.textContent = '🗑️'; armed = 0; }
    else { armed = Date.now(); b.textContent = '❓'; c.later(() => { b.textContent = '🗑️'; }, 2500); }
  });
  let dpr = 1;
  function fit() {
    const W = box.clientWidth, H = box.clientHeight; dpr = window.devicePixelRatio || 1;
    if (!W || !H) return;
    const old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height;
    if (cv.width && cv.height) old.getContext('2d').drawImage(cv, 0, 0);
    const ow = cv.width / dpr, oh = cv.height / dpr;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (old.width && old.height) g.drawImage(old, 0, 0, ow, oh);
    g.lineCap = 'round'; g.lineJoin = 'round';
  }
  fit(); c.onResize(fit);
  const pts = new Map();
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); const [x, y] = xy(e);
    if (stamp) { g.globalCompositeOperation = 'source-over'; g.font = `${size * 4 + 16}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stamp, x, y); sfx.pop(); return; }
    pts.set(e.pointerId, [x, y, curColor()]); seg(x, y, x + .1, y + .1, pts.get(e.pointerId)[2]);
  });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const [x, y] = xy(e);
    if (rainbow) p[2] = `hsl(${hue = (hue + 3) % 360},90%,55%)`;
    seg(p[0], p[1], x, y, p[2]); p[0] = x; p[1] = y;
  });
  const end = e => pts.delete(e.pointerId);
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
  function seg(x0, y0, x1, y1, col) {
    g.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    g.strokeStyle = col; g.lineWidth = eraser ? size * 2.5 : size;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
}

/* ===== 4. めいろ ===== */
function startMaze(mode) {
  store.set('mode.maze', mode);
  const c = resetStage();
  setModes(['やさしい', 'ふつう', 'むずかしい'], mode, startMaze);
  const cv = h('canvas', { class: 'mazecv' }); stage.append(cv); const g = cv.getContext('2d');
  const W0 = stage.clientWidth, H0 = stage.clientHeight, short = [4, 7, 11][mode];
  let cols, rows;
  if (W0 >= H0) { rows = short; cols = Math.max(short, Math.min(Math.round(short * W0 / H0), short * 2)); }
  else { cols = short; rows = Math.max(short, Math.min(Math.round(short * H0 / W0), short * 2)); }
  // かべ: bit 1=うえ 2=みぎ 4=した 8=ひだり が あいている
  const open = new Uint8Array(cols * rows), seen = new Uint8Array(cols * rows);
  const DIRS = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  const st = [0]; seen[0] = 1;
  while (st.length) {
    const cur = st[st.length - 1], x = cur % cols, y = (cur - x) / cols;
    const opts = DIRS.filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx]; });
    if (!opts.length) { st.pop(); continue; }
    const [dx, dy, b, ob] = pick(opts), n = (y + dy) * cols + x + dx;
    open[cur] |= b; open[n] |= ob; seen[n] = 1; st.push(n);
  }
  const goal = cols * rows - 1; let player = 0, trail = [0], won = false, cell = 10, ox = 0, oy = 0;
  function neighbors(i) { const x = i % cols, y = (i - x) / cols, out = []; DIRS.forEach(([dx, dy, b]) => { if (open[i] & b) out.push((y + dy) * cols + x + dx); }); return out; }
  function pathTo(t) {
    const prev = new Map([[player, -1]]); let fr = [player];
    for (let d = 0; d < 6 && fr.length; d++) {
      const nx = [];
      for (const i of fr) for (const n of neighbors(i)) if (!prev.has(n)) { prev.set(n, i); if (n === t) { const p = []; let k = t; while (k !== player) { p.unshift(k); k = prev.get(k); } return p; } nx.push(n); }
      fr = nx;
    }
    return null;
  }
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight, dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = Math.floor(Math.min((W - 20) / cols, (H - 20) / rows)); ox = (W - cell * cols) / 2; oy = (H - cell * rows) / 2; draw();
  }
  const cx = i => ox + (i % cols + .5) * cell, cy = i => oy + (Math.floor(i / cols) + .5) * cell;
  function draw() {
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#fff'; g.fillRect(ox, oy, cell * cols, cell * rows);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#9fd8ff'; g.lineWidth = cell * 0.45; g.beginPath();
    trail.forEach((i, k) => k ? g.lineTo(cx(i), cy(i)) : g.moveTo(cx(i), cy(i))); g.stroke();
    g.strokeStyle = '#6b4f3a'; g.lineWidth = Math.max(3, cell * 0.09); g.beginPath();
    for (let i = 0; i < cols * rows; i++) {
      const x = ox + (i % cols) * cell, y = oy + Math.floor(i / cols) * cell;
      if (!(open[i] & 1)) { g.moveTo(x, y); g.lineTo(x + cell, y); }
      if (!(open[i] & 8)) { g.moveTo(x, y); g.lineTo(x, y + cell); }
    }
    g.moveTo(ox + cols * cell, oy); g.lineTo(ox + cols * cell, oy + rows * cell); g.lineTo(ox, oy + rows * cell); g.stroke();
    g.font = `${cell * 0.62}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🏠', cx(goal), cy(goal)); g.fillText('🚄', cx(player), cy(player));
  }
  function at(e) {
    const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - ox) / cell), y = Math.floor((e.clientY - r.top - oy) / cell);
    return (x < 0 || y < 0 || x >= cols || y >= rows) ? -1 : y * cols + x;
  }
  function go(e) {
    if (won) return; const t = at(e); if (t < 0 || t === player) return;
    const p = pathTo(t); if (!p) return;
    for (const n of p) { if (trail.length > 1 && trail[trail.length - 2] === n) trail.pop(); else trail.push(n); player = n; if (n === goal) break; }
    draw();
    if (player === goal) { won = true; c.later(() => celebrate('ついた！', () => startMaze(mode)), 400); }
  }
  let down = false;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); down = true; go(e); });
  cv.addEventListener('pointermove', e => { if (down) go(e); });
  const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  layout(); c.onResize(layout);
  toast('🚄 を ゆびで うごかして 🏠 へ！', 2500);
}

/* ===== 5. ふうせん ===== */
const BCOL = [['あか', '#e53935'], ['あお', '#1e88e5'], ['きいろ', '#fbc02d'], ['みどり', '#43a047'], ['むらさき', '#8e24aa'], ['ピンク', '#f06292']];
function startBalloon(mode) {
  store.set('mode.bal', mode);
  const c = resetStage();
  setModes(['じゆうに', 'いろ', '1から 10'], mode, startBalloon);
  const sky = h('div', { class: 'sky' }), bar = h('div', { class: 'skybar' }, h('span')); sky.append(bar); stage.append(sky);
  const bals = new Set(); let count = 0, target = rnd(BCOL.length), next = 1, sinceTarget = 0;
  function showBar() {
    const s = bar.firstChild; s.innerHTML = '';
    if (mode === 0) s.append('🎈 ' + count);
    else if (mode === 1) s.append(h('i', { style: 'background:' + BCOL[target][1] }), BCOL[target][0] + ' を タッチ！  ' + count);
    else s.append('つぎは ', h('b', { style: 'color:#ff6a3d;font-size:1.3em' }, String(next)));
  }
  function spawn() {
    if (bals.size >= (mode === 0 ? 9 : 8)) return;
    const W = sky.clientWidth, H = sky.clientHeight;
    const size = Math.max(70, Math.min(W, H) * (mode === 0 ? 0.24 : 0.2)) * (0.85 + Math.random() * 0.3);
    let ci = rnd(BCOL.length), num = 0;
    if (mode === 1) { sinceTarget++; if (sinceTarget >= 3 || ![...bals].some(b => b.ci === target)) { ci = target; sinceTarget = 0; } }
    if (mode === 2) { const have = [...bals].some(b => b.num === next); num = have ? Math.min(10, next + rnd(4)) : next; }
    const el = h('div', { class: 'bl', style: `width:${size}px;height:${size * 1.15}px;background:${BCOL[ci][1]};font-size:${size * 0.5}px` }, num ? String(num) : '');
    const b = { el, ci, num, x: Math.random() * (W - size), y: H + 10, v: (mode === 0 ? 0.05 : 0.065) * (0.8 + Math.random() * 0.5) * (H / 600 + 0.5), sw: Math.random() * 6, size };
    el.addEventListener('pointerdown', e => { e.preventDefault(); hit(b); });
    bals.add(b); sky.append(el);
  }
  function burst(b) {
    for (let i = 0; i < 8; i++) {
      const p = h('div', { class: 'bit', style: `background:${BCOL[b.ci][1]};left:${b.x + b.size / 2}px;top:${b.y + b.size / 2}px` }); sky.append(p);
      const a = i / 8 * Math.PI * 2; requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * 90}px,${Math.sin(a) * 90}px) scale(.3)`; p.style.opacity = 0; });
      setTimeout(() => p.remove(), 500);
    }
  }
  function hit(b) {
    if (!bals.has(b)) return;
    const good = mode === 0 || (mode === 1 && b.ci === target) || (mode === 2 && b.num === next);
    if (!good) { sfx.ng(); b.x += (Math.random() < .5 ? -1 : 1) * 24; b.el.style.opacity = .6; setTimeout(() => { b.el.style.opacity = 1; }, 250); return; }
    bals.delete(b); b.el.remove(); burst(b); sfx.pop(); count++;
    if (mode === 0 && count % 10 === 0) { addStar(1); toast(`🎉 ${count}こ！ ⭐`); sfx.ok(); }
    if (mode === 1 && count % 5 === 0) { addStar(1); sfx.ok(); let t; do t = rnd(BCOL.length); while (t === target); target = t; toast('⭐ つぎの いろ！'); }
    if (mode === 2) {
      speak(String(next)); next++;
      if (next > 10) { bals.forEach(x => x.el.remove()); bals.clear(); next = 99; c.later(() => celebrate('10まで できた！', () => startBalloon(2)), 500); return; }
    }
    showBar();
  }
  c.loop(dt => {
    const t = performance.now() / 600;
    bals.forEach(b => {
      b.y -= b.v * dt;
      if (b.y < -b.size * 1.6) { bals.delete(b); b.el.remove(); return; }
      b.el.style.transform = `translate(${b.x + Math.sin(t + b.sw) * 10}px,${b.y}px)`;
    });
  });
  c.every(() => { if (next <= 10) spawn(); }, mode === 0 ? 650 : 800);
  spawn(); showBar();
}

/* ===== 6. かず・もじ ===== */
const FRUITS = ['🍎', '🍊', '🍓', '🐟', '⭐', '🚗', '🐸', '🍩', '🌸', '🐥'];
const WORDS = [['いぬ', '🐶'], ['ねこ', '🐱'], ['りんご', '🍎'], ['さかな', '🐟'], ['くるま', '🚗'], ['でんしゃ', '🚃'], ['ひこうき', '✈️'], ['うさぎ', '🐰'], ['ぞう', '🐘'], ['きりん', '🦒'],
  ['らいおん', '🦁'], ['ぱんだ', '🐼'], ['いちご', '🍓'], ['みかん', '🍊'], ['すいか', '🍉'], ['ぶどう', '🍇'], ['とけい', '⏰'], ['かさ', '☂️'], ['ほし', '⭐'], ['つき', '🌙'],
  ['はな', '🌸'], ['くつ', '👟'], ['ほん', '📖'], ['ふね', '🚢'], ['かえる', '🐸'], ['たこ', '🐙'], ['かに', '🦀'], ['とり', '🐦'], ['くま', '🐻'], ['さる', '🐵'],
  ['ぶた', '🐷'], ['うし', '🐮'], ['うま', '🐴'], ['へび', '🐍'], ['かめ', '🐢'], ['ねずみ', '🐭'], ['ぺんぎん', '🐧'], ['おにぎり', '🍙'], ['めがね', '👓'], ['かぎ', '🔑'],
  ['はさみ', '✂️'], ['えんぴつ', '✏️'], ['たまご', '🥚'], ['きのこ', '🍄'], ['にんじん', '🥕'], ['しんかんせん', '🚄'], ['ふじさん', '🗻'], ['おしろ', '🏯']];
const KANA = [...new Set(WORDS.flatMap(w => [...w[0]]))];
function startNumbers(mode) {
  store.set('mode.num', mode);
  const c = resetStage();
  setModes(['かぞえる', 'たしざん', 'ひきざん', 'ひらがな'], mode, startNumbers);
  let q = 0; const TOTAL = 8; let lastKey = '';
  function numChoices(ans, n, max) {
    const set = new Set([ans]);
    while (set.size < n) { const v = ans + rnd(7) - 3; if (v >= 0 && v <= max && v !== ans) set.add(v); }
    return shuffle([...set]);
  }
  function next() {
    if (q >= TOTAL) return celebrate('ぜんぶ できた！', () => startNumbers(mode));
    const show = h('div', { class: 'show' }), ask = h('div', { class: 'ask' }), ch = h('div', { class: 'choices' });
    let ans, opts, sayOk = '', key;
    const em = pick(FRUITS);
    do {
      if (mode === 0) { ans = 1 + rnd(q < 4 ? 5 : 10); key = ans; }
      else if (mode === 1) { const max = q < 4 ? 5 : 10; const a = 1 + rnd(max - 1), b = 1 + rnd(max - a); ans = a + b; key = a + '+' + b; }
      else if (mode === 2) { const a = 2 + rnd(q < 4 ? 4 : 9), b = 1 + rnd(a - 1); ans = a - b; key = a + '-' + b; }
      else { const w = pick(WORDS); key = w[0]; }
    } while (key === lastKey);
    lastKey = key;
    if (mode === 0) {
      for (let i = 0; i < ans; i++) show.append(h('span', null, em));
      ask.textContent = 'いくつ あるかな？'; opts = numChoices(ans, 3, 10);
    } else if (mode === 1) {
      const [a, b] = key.split('+').map(Number);
      show.append(h('span', null, em.repeat(a)), h('span', { class: 'op' }, '＋'), h('span', null, em.repeat(b)));
      ask.append(`${a} ＋ ${b} ＝ `, h('b', null, '？')); opts = numChoices(ans, 4, 10);
    } else if (mode === 2) {
      const [a, b] = key.split('-').map(Number);
      for (let i = 0; i < a; i++) show.append(h('span', { class: i >= a - b ? 'faded' : '' }, em));
      ask.append(`${a} － ${b} ＝ `, h('b', null, '？')); opts = numChoices(ans, 4, 10);
    } else {
      const w = WORDS.find(x => x[0] === key), chars = [...w[0]], bi = rnd(chars.length); ans = chars[bi];
      const word = h('div', { class: 'word' }); chars.forEach((ch2, i) => word.append(i === bi ? h('span', { class: 'blank' }, '　') : ch2));
      show.append(h('span', { style: 'font-size:2.8em' }, w[1])); ask.append(word);
      const set = new Set([ans]); while (set.size < 4) set.add(pick(KANA)); opts = shuffle([...set]); sayOk = w[0];
      ask._fill = () => { word.querySelector('.blank').textContent = ans; };
    }
    let locked = false;
    opts.forEach(o => {
      const b = h('button', null, String(o));
      b.addEventListener('click', () => {
        if (locked || b.classList.contains('ng')) return;
        if (o === ans) { locked = true; b.classList.add('ok'); sfx.ok(); if (ask._fill) ask._fill(); speak(sayOk || String(ans)); q++; c.later(next, 1100); }
        else { b.classList.add('ng', 'shake'); sfx.ng(); }
      });
      ch.append(b);
    });
    stage.innerHTML = '';
    stage.append(h('div', { class: 'quiz' }, show, ask, ch), h('div', { class: 'qcount' }, `${q + 1} / ${TOTAL}`));
  }
  next();
}

/* ===== はじまり ===== */
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('#modes')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
initHome();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('#offline').textContent = '✅ オフラインで あそべます';
  }).catch(() => { $('#offline').textContent = ''; });
}
