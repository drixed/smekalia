// Ход игры: карта, уровни, задание дня, марафон, управление.
let root = null, cur = null, won = false, ruleT = 0, mar = null, tick = 0;
const isTall = () => innerWidth / innerHeight < .72;
const count = id => P() ? Store.solvedOf(P(), id) : 0;
const clean = () => { flush(); TW = []; if (root) scene.remove(root); root = new THREE.Group(); scene.add(root); $('win').hidden = true; won = false; drag = null; };
const enter = () => { if (calm) return; root.children.forEach(o => { if (o.keep) return; const s = o.scale.clone(), y = o.position.y; tw(.45, k => { o.scale.copy(s).multiplyScalar(Math.max(.001, k)); }, { ease: E.back, delay: .051 + (o.position.x + o.position.z + Math.max(0, y)) * .025 }); o.scale.setScalar(.001); }); };
const say = (t, warn) => { clearTimeout(ruleT); $('rule').textContent = t; $('rule').classList.toggle('warn', !!warn); if (warn) ruleT = setTimeout(() => cur && say(INFO[cur.id].rule), 2800); };
const now = () => cur.hist[cur.hist.length - 1];
const moves = () => cur.hist.length - 1;
const bar = () => { $('lv').innerHTML = LEVELS[cur.id].map((_, i) => { const s = P().stars[cur.id][i]; return `<button aria-label="Уровень ${i + 1}, звёзд: ${s}" class="s${s}" ${i === cur.i ? 'aria-current="true"' : ''} data-i="${i}">${i + 1}<i>${'<b></b>'.repeat(s)}</i></button>`; }).join(''); };
const goalText = () => {
  if (!cur) return; const L = cur.L, g = L.time || moveGoal(L), v = L.time ? cur.time : moves();
  $('goal').textContent = L.time ? `Время ${clockText(v)}, цель ${clockText(g)}` : `Ходы ${v}, цель ${g}`; $('goal').classList.toggle('over', v > g);
};

/* ---------- Карта ---------- */
const showHub = () => {
  clean(); cur = null; mar = null; document.body.className = 'hub'; document.body.style.backgroundColor = '#17b3bd'; Music.key(0);
  const p = P(), n = p ? Store.totalSolved(p) : 0;
  $('title').textContent = 'Смекалия'; $('sub').textContent = n === 72 ? 'Все 72 головоломки решены. Маяк сияет!' : 'Двенадцать островов, на каждом своя головоломка';
  if (p) {
    const s = Store.streak(p), done = p.days[Store.dayKey()];
    $('me').innerHTML = `${ava(p)}<span><strong>${esc(p.name)}</strong><small>${ICON.star}${Store.starsOf(p)} ${ICON.coin}${p.coins}</small></span>`;
    $('daySub').textContent = done ? `Решено! ${plural(s, 'день', 'дня', 'дней')} подряд` : s ? `${plural(s, 'день', 'дня', 'дней')} подряд, не прерви` : 'Новая каждый день'; $('day').classList.toggle('fresh', !done);
  }
  tall = isTall(); buildHub(root, p, count); hemi.intensity = .62;
  $('pins').innerHTML = HUB.map(([id]) => { const st = p ? Store.starsOf(p, id) : 0; return `<button data-id="${id}" class="${st === 18 ? 'full' : ''}" aria-label="${INFO[id].n}, звёзд ${st} из 18">${INFO[id].n}<i>${ICON.star}${st}/18</i></button>`; }).join('');
  const gs = [...HUB.map(([id]) => isl[id].position), V(...(([x, z]) => [x * GAP, 0, z * GAP])(spot('base', 0, 0)))], ex = (f, k) => f(...gs.map(q => q[k]));
  bounds = [V(ex(Math.min, 'x'), 0, ex(Math.min, 'z')), V(ex(Math.max, 'x'), 0, ex(Math.max, 'z'))];
  pts = gs.flatMap(q => [[-1.9, 0, -1.9], [1.9, -.8, 1.9], [-1.9, 0, 1.9], [1.9, 0, -1.9], [0, 1.4, -.8]].map(([x, y, z]) => V(q.x + x, y, q.z + z)));
  resize();
};

/* ---------- Уровень. mode: lvl обычный, day задание дня, mar марафон ---------- */
const play = (id, i, o = {}) => {
  clean(); const mode = o.mode || 'lvl', L = o.L || LEVELS[id][i], g = GAMES[id]; if (mode !== 'mar') mar = null;
  cur = { mode, id, i, L, g, day: o.day, hist: o.hist || [g.init(L)], hints: o.hints || 0, time: o.time || 0, sel: -1 };
  document.body.className = 'play ' + mode + (g.move ? ' move' : ''); document.body.style.backgroundColor = INFO[id].bg; $('pins').innerHTML = ''; Music.key(IDS.indexOf(id) + 1);
  $('title').textContent = INFO[id].n; $('sub').textContent = mode === 'day' ? `Задание дня, ${new Date().toLocaleDateString('ru', { day: 'numeric', month: 'long' })}` : ''; if (mode === 'lvl') bar(); if (mode === 'mar') marText();
  cur.v = V3[id](L, root); cur.v.sync(now()); hemi.intensity = id === 'lights' ? .5 : .62; say(INFO[id].rule); goalText();
  const top = id === 'towers' ? L.w * .3 : id === 'roll' ? 1.2 : id === 'donuts' ? 1.3 : .7, e = { ice: 1.05, towers: 1.35, garden: 1, tiles: .6, roll: .6, donuts: .95 }[id] || .9;
  let r = e, d = e; if (id === 'garden') { const c = GAMES.garden.clues(L), len = a => Math.max(...a.map(q => q.length)) * .58 + .75; r = len(c.slice(0, L.h)); d = len(c.slice(L.h)); }
  pts = null; bounds = [V(-e, -.6, -e), V(L.w - 1 + r, top, L.h - 1 + d)]; resize(); enter();
};
const commit = (n, s) => {
  SND[cur.id](); cur.v.sync(n, s); goalText();
  if (cur.g.won(cur.L, n)) { drag = null; win(); return; }
  if (cur.id === 'tiles' && [0, 1, 2, 3].every(d => !cur.g.act(cur.L, n, d))) say('Дальше прыгать некуда. Вернись на несколько ходов назад.', true);
  if (cur.id === 'donuts' && !cur.g.moves(cur.L, n).length) say('Ходов больше нет. Вернись на несколько ходов назад.', true);
};
const act = a => {
  if (!cur || won) return; flush(); const s = now(), n = cur.g.act(cur.L, s, a);
  if (!n) { SND.no(); if (cur.g.move) { turn(cur.v.hero, cur.id === 'roll' ? cur.v.hero.rotation.y : FACE[a]); jiggle(cur.v.hero); } else if (cur.v.bad) cur.v.bad(a); return; }
  cur.hist.push(n); commit(n, s);
};
const undo = () => { if (!cur || won || cur.hist.length < 2) return; flush(); cur.sel = -1; const p = cur.hist.pop(); cur.v.sync(now(), { ...p, undo: true }); goalText(); beep(300, .08, 'sine', .08, 220); };
const again = () => { if (cur && !(won && cur.mode === 'mar')) play(cur.id, cur.i, { mode: cur.mode, L: cur.L, day: cur.day, hints: won ? 0 : cur.hints, time: won ? 0 : cur.time }); };
const hint = () => {
  if (!cur || won) return; const { g, L } = cur; cur.hints++; cur.sel = -1; if (mar) { mar.left -= 15; marText(); }
  if (g.pair) cur.v.select(-1);
  if (g.hint) return act(g.hint(L, now()));
  let k = cur.hist.length, r = null; while (k > 0 && !(r = findPath(g, L, cur.hist[k - 1]))) k--;
  if (!r) return again();
  if (k < cur.hist.length) { flush(); cur.hist.length = k; cur.v.sync(now()); goalText(); say('Отсюда было не выиграть. Вернул туда, где ещё можно.', true); return; }
  act(r[0]);
};
const confetti = () => {
  if (calm) return; const c = bounds[0].clone().add(bounds[1]).multiplyScalar(.5), g = new THREE.PlaneGeometry(.16, .24), k5 = [0xff5d5d, 0xffd23f, 0x4cc9d9, 0x7ddb5b, 0xffffff].map(x => new THREE.MeshBasicMaterial({ color: x, side: THREE.DoubleSide }));
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(g, k5[i % 5]), a = Math.random() * 6.3, v = 1 + Math.random() * 3.5, h = 3 + Math.random() * 3; m.keep = true; root.add(m); tw(1.8 + Math.random(), k => { m.position.set(c.x + Math.cos(a) * v * k, .5 + h * 4 * k * (1 - k) - 3 * k * k, c.z + Math.sin(a) * v * k); m.rotation.set(k * 9 + i, k * 7, i); m.scale.setScalar(k > .8 ? Math.max(.001, (1 - k) * 5) : 1); }, { ease: E.lin }); }
};
const win = () => {
  won = true; const me = cur, { id, i, L, mode } = cur, p = P(), n = moves();
  if (mode === 'mar') { mar.n++; marText(); p.stat.solved++; Store.save(); setTimeout(() => { if (cur === me && mar) { SND.win(); confetti(); } }, 250); setTimeout(() => { if (cur === me && mar) nextMarathon(); }, 1150); return; }
  const goal = cur.hints < 3 && (L.time ? cur.time <= L.time : n <= moveGoal(L)), r = Store.record(p, { mode, id, i, day: cur.day, hints: cur.hints, moves: n, par: L.par, time: cur.time, goal });
  Store.save(); Online.later(); if (mode === 'lvl') bar();
  setTimeout(() => { if (cur !== me) return; SND.win(); confetti(); if (cur.v.hero && id !== 'roll') { const h = cur.v.hero; tw(.9, k => { h.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * .4; }, { ease: E.lin }); } }, 420);
  setTimeout(() => {
    if (cur !== me) return; const last = mode !== 'lvl' || i === 5;
    $('wh').textContent = mode === 'day' ? 'Задание дня решено!' : count(id) === 6 && i === 5 ? 'Остров пройден!' : r.stars === 3 ? 'Блестяще!' : 'Получилось!';
    $('ws').innerHTML = [0, 1, 2].map(k => `<span class="${k < r.stars ? 'on' : ''}" style="animation-delay:${k * .18}s">${ICON.star}</span>`).join('');
    $('wl').innerHTML = [[true, 'Головоломка решена'], [!me.hints, 'Без подсказок'], [goal, L.time ? `Быстрее ${clockText(L.time)} (${clockText(me.time)})` : `Не больше ${plural(moveGoal(L), 'хода', 'ходов', 'ходов')} (${n})`]].map(([y, t], k) => [y, k === 2 && me.hints > 2 ? t + ', до 2 подсказок' : t]).map(([y, t]) => `<li class="${y ? 'yes' : ''}">${ICON.star}${t}</li>`).join('');
    $('wp').innerHTML = [r.coins ? `${ICON.coin} +${r.coins}` : '', r.gain ? `Рейтинг +${r.gain}` : ''].filter(Boolean).join('<span></span>'); if (r.coins) SND.coin(); celebrate(r);
    for (let k = 0; k < r.stars; k++) setTimeout(() => SND.star(k), k * 180);
    $('wnext').hidden = last; $('wagain').hidden = r.stars === 3; $('win').hidden = false; (last ? $('wmap') : $('wnext')).focus({ preventScroll: true });
  }, id === 'cars' ? 1700 : 1400);
};

/* ---------- Задание дня и марафон ---------- */
const startDay = () => {
  const day = Store.dayKey(), seed = +day.replace(/-/g, ''), h = Math.imul(seed ^ 0x5bd1e995, 0x9E3779B1) >>> 0, id = IDS[h % 12], d = 2 + (h >>> 8) % 3;
  play(id, d, { mode: 'day', day, L: maker(seed, .15)(id, d) || LEVELS[id][d] });
};
const marText = () => { $('sub').textContent = `${clockText(Math.max(0, mar.left))}, решено: ${mar.n}`; $('sub').classList.toggle('hurry', mar.left < 20); };
const startMarathon = () => { mar = { left: 180, n: 0, bag: [] }; Music.start(); nextMarathon(); };
const nextMarathon = () => {
  if (!mar.bag.length) mar.bag = [...IDS].sort(() => Math.random() - .5); const id = mar.bag.pop(), d = Math.min(4, Math.floor(mar.n / 3));
  play(id, d, { mode: 'mar', L: maker(Math.random() * 2 ** 31 | 0, .15)(id, d) || LEVELS[id][d] });
};
const endMarathon = () => {
  const n = mar.n, r = Store.recordMarathon(P(), n); Store.save(); Online.later(); mar = null; won = true; SND.win();
  $('wh').textContent = r.best && n ? 'Новый рекорд!' : 'Время вышло!'; $('ws').innerHTML = `<b>${n}</b>`; $('wl').innerHTML = `<li>${plural(n, 'головоломка решена', 'головоломки решены', 'головоломок решено')}</li><li>Рекорд: ${P().mar}</li>`;
  $('wp').innerHTML = r.coins ? `${ICON.coin} +${r.coins}` : ''; celebrate(r); $('wnext').hidden = true; $('wagain').hidden = true; $('win').hidden = false; $('wmap').focus({ preventScroll: true });
};

/* ---------- Управление ---------- */
const ray = new THREE.Raycaster(), floor = new THREE.Plane(V(0, 1, 0), 0), aim = (x, y) => ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam);
const hitAt = (e, k) => { aim(e.clientX, e.clientY); const h = ray.intersectObjects(root.children, true).find(o => o.object.userData[k] !== undefined); return h && h.object.userData[k]; };
const ground = (x, y) => { aim(x, y); return ray.ray.intersectPlane(floor, V(0, 0, 0)) || V(-9, 0, -9); };
const firstLevel = id => { const s = P().stars[id], k = s.indexOf(0), m = s.findIndex(v => v < 3); return k >= 0 ? k : Math.max(0, m); };
let down = null, drag = null;
const grab = e => {
  const c = hitAt(e, 'c'); if (c === undefined) return; const { id, L } = cur, s = now(); flush();
  if (id === 'cars') { const [lo, hi] = GAMES.cars.range(L, s, c); drag = { i: c, lo, hi, from: s.a[c], v: s.a[c], k: L.cars[c][3] ? 'z' : 'x', g: ground(e.clientX, e.clientY) }; return; }
  let k = L.e.findIndex(q => q.includes(c)); const base = s; drag = { x: e.clientX, y: e.clientY, last: c, base, pushed: false };
  if (k >= 0) { drag.k = k; const q = s.p[k]; if (!(q.length > 1 && q[q.length - 1] === c && !GAMES.flow.linked(L, s, k)) && !(q.length === 1 && q[0] === c)) lay({ k, c, start: true }); }
  else { k = s.p.findIndex(q => q.includes(c)); if (k < 0) { drag = null; return; } drag.k = k; lay({ k, c }); }
};
// Пока палец не отпущен, вся линия считается одним ходом
const lay = a => { const s = now(), n = GAMES.flow.act(cur.L, s, a); if (!n) return; if (drag.pushed) cur.hist[cur.hist.length - 1] = n; else { cur.hist.push(n); drag.pushed = true; } commit(n, s); };
const pull = e => {
  if (drag.k === 'x' || drag.k === 'z') { const d = ground(e.clientX, e.clientY)[drag.k] - drag.g[drag.k]; drag.v = Math.min(drag.hi, Math.max(drag.lo, drag.from + d)); cur.v.slide(drag.i, drag.v); return; }
  const n = Math.max(1, Math.ceil(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) / 8)), { x, y } = drag;
  for (let i = 1; i <= n && drag; i++) { const g = ground(x + (e.clientX - x) * i / n, y + (e.clientY - y) * i / n), a = Math.round(g.x), b = Math.round(g.z); if (a < 0 || b < 0 || a >= cur.L.w || b >= cur.L.h) continue; const c = a + b * cur.L.w; if (c !== drag.last) { drag.last = c; lay({ k: drag.k, c }); } }
  if (drag) { drag.x = e.clientX; drag.y = e.clientY; }
};
const drop = () => {
  const d = drag; drag = null; if (!d || won) return;
  if (d.i !== undefined) { const to = Math.round(d.v); if (to !== d.from) act({ i: d.i, to }); else { cur.v.slide(d.i, d.from); if (Math.abs(d.v - d.from) < .05) cur.v.bad(d.i); } return; }
  if (d.pushed && JSON.stringify(now().p.map(q => q.length > 1 ? q : [])) === JSON.stringify(d.base.p.map(q => q.length > 1 ? q : []))) { cur.hist.pop(); cur.v.sync(now()); goalText(); }
};
const peg = c => { const s = now(); if (cur.sel < 0) { if (!s.c[c].length) return; cur.sel = c; cur.v.select(c); beep(560, .07, 'sine', .08); return; } const a = cur.sel; flush(); if (a === c) { cur.sel = -1; cur.v.select(-1); return; } if (cur.g.act(cur.L, s, [a, c])) { cur.sel = -1; act([a, c]); } else { SND.no(); cur.sel = s.c[c].length ? c : -1; cur.v.select(cur.sel); } };
const cv = $('c');
cv.addEventListener('pointerdown', e => { Music.start(); down = { x: e.clientX, y: e.clientY }; if (cur && cur.g.drag && !won) { try { cv.setPointerCapture(e.pointerId); } catch (x) { /* не критично */ } grab(e); } });
cv.addEventListener('pointermove', e => {
  if (drag && !won) return pull(e);
  if (e.pointerType === 'mouse' && !down) cv.style.cursor = !cur ? (hitAt(e, 'id') ? 'pointer' : '') : cur.g.move ? '' : hitAt(e, 'c') !== undefined ? (cur.g.drag ? 'grab' : 'pointer') : '';
});
cv.addEventListener('pointerup', e => {
  if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
  if (!cur) { const id = hitAt(e, 'id'); if (id && P()) play(id, firstLevel(id)); return; }
  if (cur.g.drag) return drop(); if (won) return;
  const by = (x, y) => act(x > 0 ? (y > 0 ? 0 : 3) : (y > 0 ? 1 : 2));
  if (cur.g.move) { if (Math.hypot(dx, dy) > 22) return by(dx, dy); const p = cur.v.hero.position.clone().project(cam); by(e.clientX - (p.x + 1) / 2 * innerWidth, e.clientY - (1 - p.y) / 2 * innerHeight); }
  else if (Math.hypot(dx, dy) < 22) { const c = hitAt(e, 'c'); if (c !== undefined) cur.g.pair ? peg(c) : act(c); }
});
cv.addEventListener('pointercancel', () => { down = null; if (drag) drop(); });
const KEYS = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 };
addEventListener('keydown', e => {
  if (!cur || sheet.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code in KEYS && cur.g.move) { e.preventDefault(); act(KEYS[e.code]); }
  else if (e.code === 'KeyZ' || e.code === 'Backspace') undo(); else if (e.code === 'KeyR') again(); else if (e.code === 'KeyH') hint(); else if (e.code === 'Escape') leave();
});
const on = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); Music.start(); if (b) f(b); });
const leave = () => mar && !won ? endMarathon() : showHub();
on('pins', b => play(b.dataset.id, firstLevel(b.dataset.id))); on('lv', b => play(cur.id, +b.dataset.i)); on('pad', b => act(+b.dataset.d));
on('undo', undo); on('again', again); on('hint', hint); on('skip', () => { if (mar && !won) { mar.left -= 10; nextMarathon(); } }); on('back', leave); on('wmap', showHub); on('wnext', () => play(cur.id, cur.i + 1)); on('wagain', again);
on('gear', () => openSheet('set')); on('me', () => openSheet('profile')); on('nav', b => b.id === 'day' ? startDay() : openSheet(b.dataset.open));
const resize = () => {
  if (!cur && root && tall !== isTall()) return showHub();
  const t = $('top').getBoundingClientRect().bottom, b = innerHeight - (cur ? $('bottom') : $('nav')).getBoundingClientRect().top; pad = { t: Math.max(t, $('head').getBoundingClientRect().bottom) + 14, b: b + 12 }; fit();
};
addEventListener('resize', resize);

/* ---------- Запуск ---------- */
let lastT = performance.now();
const frame = t0 => {
  requestAnimationFrame(frame); const raw = Math.min(1, Math.max(0, (t0 - lastT) / 1000)), t = t0 / 1000; lastT = t0; stepTw(Math.min(.05, raw));
  if (cur && !won && !(sheet.open && !mar)) { cur.time += raw; if (mar) mar.left -= raw; if (Math.floor(t) !== tick) { tick = Math.floor(t); if (cur.L.time) goalText(); if (mar) { marText(); if (mar.left < 6 && mar.left > 0) SND.tick(); if (mar.left <= 0) { closeSheet(); endMarathon(); } } } }
  if (!calm) {
    if (cur && cur.v.spin) cur.v.spin.forEach((g, i) => { g.spin.rotation.y = t * 1.3 + i; });
    if (cur && cur.v.hero && cur.id !== 'roll' && !TW.length) cur.v.hero.scale.set(1 + Math.sin(t * 3.2) * .015, 1 - Math.sin(t * 3.2) * .025, 1 + Math.sin(t * 3.2) * .015);
    if (!cur) { HUB.forEach(([id], i) => { isl[id].position.y = Math.sin(t * 1.1 + i * 1.3) * .09; }); if (beacon) beacon.rotation.y = t * .6; if (hubHero) hubHero.position.y = Math.abs(Math.sin(t * 2.4)) * .12; }
  }
  renderer.render(scene, cam);
};
Store.load(); applySettings(); hatNow = () => P() ? P().hat : '';
// При обновлении страницы в Claude вернуть начатый уровень и недописанное имя
const start = d => {
  d = d || {}; const L = LEVELS[d.id];
  if (P() && L && L[d.i]) play(d.id, d.i, { hist: d.hist, hints: d.hints, time: d.time }); else showHub();
  if (!P()) { openSheet('hello'); if (typeof d.name === 'string') $('heroName').value = d.name; }
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => cur && !won && cur.mode === 'lvl' ? { id: cur.id, i: cur.i, hist: cur.hist, hints: cur.hints, time: cur.time } : $('heroName') ? { name: $('heroName').value } : {});
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
requestAnimationFrame(frame);
if (document.fonts) document.fonts.load('800 78px "Shantell Sans"', '123 Башни').then(resize, () => {});
