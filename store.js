// Профили, звёзды, рейтинг, достижения и настройки. Графики здесь нет.
const IDS = ['push', 'ice', 'tiles', 'roll', 'lights', 'pipes', 'rays', 'towers', 'flow', 'garden', 'cars', 'donuts'];
const AVATARS = ['penguin', 'bear', 'bunny', 'cat', 'frog', 'fox'];
const HATS = [['', 'Без шапки', 0], ['cap', 'Кепка', 30], ['flower', 'Цветочек', 50], ['phones', 'Наушники', 80], ['chef', 'Колпак повара', 120], ['wizard', 'Шляпа мага', 180], ['crown', 'Корона', 300]];
const RANKS = [[0, 'Новичок'], [80, 'Любопытный ум'], [250, 'Смекалистый'], [600, 'Знаток'], [1100, 'Мастер'], [1800, 'Мудрец'], [2600, 'Гений архипелага']];

const Store = (() => {
  const KEY = 'smekalia-2', OLD = 'smekalia-1';
  const num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
  const int = (v, max = 1e6) => Math.floor(num(v, 0, max, 0));
  const pick = (v, list, d) => list.includes(v) ? v : d;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const cleanName = v => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 16);
  const isDay = k => /^\d{4}-\d\d-\d\d$/.test(k);

  // Приводит любые данные (старые, чужие, испорченные) к правильному профилю
  const profile = v => {
    v = obj(v); const st = obj(v.stat), hats = Array.isArray(v.hats) ? v.hats : [];
    const p = {
      id: typeof v.id === 'string' && /^p[a-z0-9]{4,24}$/.test(v.id) ? v.id : uid(), name: cleanName(v.name) || 'Игрок', ava: pick(v.ava, AVATARS, 'penguin'),
      coins: int(v.coins), hats: ['', ...HATS.map(h => h[0]).filter(h => h && hats.includes(h))], stars: {}, days: {}, mar: int(v.mar, 999), online: v.online === true, ach: [],
      stat: { solved: int(st.solved), hints: int(st.hints), time: int(st.time, 1e9), clean: int(st.clean), perfect: int(st.perfect) },
    };
    p.hat = pick(v.hat, p.hats, '');
    IDS.forEach(id => { const a = obj(v.stars)[id]; p.stars[id] = [0, 1, 2, 3, 4, 5].map(i => int(Array.isArray(a) ? a[i] : 0, 3)); });
    Object.entries(obj(v.days)).forEach(([k, n]) => { if (isDay(k)) p.days[k] = int(n, 3); });
    p.ach = ACH.map(a => a[0]).filter(a => Array.isArray(v.ach) && v.ach.includes(a));
    return p;
  };
  const settings = v => { v = obj(v); return { sfx: num(v.sfx, 0, 1, .8), mus: num(v.mus, 0, 1, .35), calm: v.calm === true, shadow: v.shadow !== false, pad: pick(v.pad, ['right', 'left', 'off'], 'right') }; };

  const solvedOf = (p, id) => p.stars[id].filter(Boolean).length;
  const starsOf = (p, id) => (id ? [id] : IDS).reduce((n, k) => n + p.stars[k].reduce((a, b) => a + b, 0), 0);
  const totalSolved = p => IDS.reduce((n, id) => n + solvedOf(p, id), 0);
  const rating = p => IDS.reduce((n, id) => n + p.stars[id].reduce((a, s, i) => a + s * (5 + 2 * (i + 1)), 0), 0)
    + Object.values(p.days).reduce((a, s) => a + s * 15, 0) + p.mar * 20 + p.ach.length * 25;
  const rank = r => { let i = 0; while (RANKS[i + 1] && r >= RANKS[i + 1][0]) i++; const to = RANKS[i + 1]; return { i, name: RANKS[i][1], from: RANKS[i][0], next: to ? to[0] : null, k: to ? (r - RANKS[i][0]) / (to[0] - RANKS[i][0]) : 1 }; };
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // Серия дней подряд; сегодняшний день ещё можно не успеть сыграть
  const streak = (p, now = new Date()) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12); let n = 0; if (!p.days[dayKey(d)]) d.setDate(d.getDate() - 1); while (p.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };

  const ACH = [
    ['first', 'Первый шаг', 'Реши первую головоломку', p => totalSolved(p) >= 1],
    ['taste', 'Путешественник', 'Реши по уровню на каждом острове', p => IDS.every(id => solvedOf(p, id))],
    ['isle', 'Хозяин острова', 'Пройди любой остров целиком', p => IDS.some(id => solvedOf(p, id) === 6)],
    ['gold', 'Золотой остров', 'Собери все 18 звёзд на острове', p => IDS.some(id => starsOf(p, id) === 18)],
    ['half', 'Полпути', 'Реши 36 уровней', p => totalSolved(p) >= 36],
    ['all', 'Маяк сияет', 'Реши все 72 уровня', p => totalSolved(p) === 72],
    ['s50', 'Звездочёт', 'Собери 50 звёзд', p => starsOf(p) >= 50],
    ['s216', 'Всё небо', 'Собери все 216 звёзд', p => starsOf(p) === 216],
    ['clean', 'Своим умом', 'Реши 10 головоломок подряд без подсказок', p => p.stat.clean >= 10],
    ['perfect', 'Ни шагу лишнего', '5 раз пройди уровень кратчайшим путём', p => p.stat.perfect >= 5],
    ['day3', 'Привычка', 'Реши задание дня 3 дня подряд', (p, now) => streak(p, now) >= 3],
    ['day7', 'Неделя смекалки', 'Реши задание дня 7 дней подряд', (p, now) => streak(p, now) >= 7],
    ['mar5', 'Разгон', 'Реши 5 головоломок за один марафон', p => p.mar >= 5],
    ['mar10', 'Марафонец', 'Реши 10 головоломок за один марафон', p => p.mar >= 10],
    ['hat', 'Модник', 'Купи первую шапку', p => p.hats.length > 1],
  ];
  const awards = (p, before, now) => {
    const ach = ACH.filter(a => !p.ach.includes(a[0]) && a[3](p, now)); ach.forEach(a => { p.ach.push(a[0]); p.coins += 20; });
    const a = rank(before), b = rank(rating(p)); return { ach: ach.map(x => x[1]), rank: b.i > a.i ? b.name : null, gain: rating(p) - before, achCoins: ach.length * 20 };
  };
  // r: {mode, id, i, day, hints, moves, par, time, goal}
  const starsFor = r => 1 + (r.hints ? 0 : 1) + (r.goal ? 1 : 0);
  const record = (p, r, now = new Date()) => {
    const before = rating(p), stars = starsFor(r); let coins = 0;
    p.stat.solved++; p.stat.hints += r.hints; p.stat.time += Math.round(r.time); p.stat.clean = r.hints ? 0 : p.stat.clean + 1;
    if (r.par && r.moves <= r.par && !r.hints) p.stat.perfect++;
    if (r.mode === 'lvl') { const old = p.stars[r.id][r.i]; if (stars > old) { coins = (stars - old) * 5; p.stars[r.id][r.i] = stars; } }
    if (r.mode === 'day') { const old = p.days[r.day] || 0; if (stars > old) { coins = (stars - old) * 10; p.days[r.day] = stars; } }
    p.coins += coins; const a = awards(p, before, now); return { stars, coins: coins + a.achCoins, ...a };
  };
  const recordMarathon = (p, n, now = new Date()) => { const before = rating(p), best = n > p.mar; p.mar = Math.max(p.mar, n); p.coins += n * 2; const a = awards(p, before, now); return { best, coins: n * 2 + a.achCoins, ...a }; };
  const buy = (p, h) => { const x = HATS.find(v => v[0] === h); if (!x || p.hats.includes(h) || p.coins < x[2]) return null; const before = rating(p); p.coins -= x[2]; p.hats.push(h); p.hat = h; return awards(p, before, new Date()); };

  const S = { list: [], cur: null, set: settings() };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, cur: S.cur && S.cur.id, set: S.set, list: S.list })); return true; } catch (e) { return false; } };
  const load = () => {
    const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, d = obj(read(KEY));
    S.set = settings(d.set); S.list = (Array.isArray(d.list) ? d.list : []).slice(0, 12).map(profile); S.cur = S.list.find(p => p.id === d.cur) || S.list[0] || null; S.old = read(OLD);
  };
  const create = (name, ava) => {
    const p = profile({ name, ava });
    // Прогресс из первой версии игры: по одной звезде за решённый уровень
    if (!S.list.length && S.old) IDS.forEach(id => { const a = obj(S.old)[id]; if (Array.isArray(a)) a.forEach(i => { if (Number.isInteger(i) && i >= 0 && i < 6) p.stars[id][i] = 1; }); });
    S.list.push(p); S.cur = p; save(); return p;
  };
  const remove = id => { S.list = S.list.filter(p => p.id !== id); if (S.cur && S.cur.id === id) S.cur = S.list[0] || null; save(); };
  const exportCode = p => btoa(unescape(encodeURIComponent(JSON.stringify(p))));
  const importCode = t => { let v; try { v = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); } catch (e) { return null; } if (!v || !v.stars) return null; const p = profile(v), i = S.list.findIndex(q => q.id === p.id); if (i >= 0) S.list[i] = p; else if (S.list.length < 12) S.list.push(p); else return null; S.cur = p; save(); return p; };

  const test = assert => {
    const p = profile({ name: ' Тест\u202e ', hats: ['crown', 'нет'], hat: 'wizard', coins: -5, stars: { push: [9, 'x'] } });
    assert.equal(p.name, 'Тест'); assert.deepEqual(p.hats, ['', 'crown']); assert.equal(p.hat, ''); assert.equal(p.coins, 0); assert.deepEqual(p.stars.push, [3, 0, 0, 0, 0, 0]);
    const q = profile({ name: 'А' }), now = new Date(2026, 0, 1, 10);
    let r = record(q, { mode: 'lvl', id: 'ice', i: 0, hints: 1, moves: 3, par: 3, time: 5, goal: true }, now); assert.equal(r.stars, 2); assert.equal(r.coins, 10 + 20); assert.equal(rating(q), 14 + 25);
    r = record(q, { mode: 'lvl', id: 'ice', i: 0, hints: 0, moves: 3, par: 3, time: 5, goal: true }, now); assert.equal(r.coins, 5); assert.equal(q.stars.ice[0], 3);
    r = record(q, { mode: 'lvl', id: 'ice', i: 0, hints: 0, moves: 9, par: 3, time: 5, goal: false }, now); assert.equal(q.stars.ice[0], 3); assert.equal(r.gain, 0);
    ['2025-12-30', '2025-12-31'].forEach(k => { q.days[k] = 1; }); assert.equal(streak(q, now), 2); r = record(q, { mode: 'day', day: '2026-01-01', hints: 0, moves: 1, time: 1, goal: true }, now); assert.equal(streak(q, now), 3); assert(r.ach.includes('Привычка'));
    q.coins = 40; assert.equal(buy(q, 'crown'), null); assert(buy(q, 'cap')); assert.equal(q.hat, 'cap'); assert(q.ach.includes('hat'));
    const full = profile({}); IDS.forEach(id => full.stars[id].fill(3)); assert.equal(starsOf(full), 216); assert.equal(rank(rating(full)).i, 5);
    assert.deepEqual(profile(JSON.parse(JSON.stringify(q))), q);
  };
  return { S, ACH, load, save, create, remove, rating, rank, solvedOf, starsOf, totalSolved, streak, dayKey, record, recordMarathon, buy, exportCode, importCode, cleanName, test };
})();
