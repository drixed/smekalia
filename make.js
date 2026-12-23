// Генераторы уровней. Одно и то же зерно всегда даёт один и тот же уровень.
const SPEC = {
  push: [[4, 4, 1, 1, 7], [5, 4, 3, 1, 14], [5, 5, 5, 2, 18], [5, 5, 5, 2, 28], [6, 5, 7, 2, 38], [6, 6, 10, 3, 48]],
  ice: [[4, 4, 2, 1, 3], [5, 5, 4, 1, 5], [5, 5, 4, 2, 7], [6, 6, 6, 2, 9], [6, 6, 7, 3, 12], [7, 7, 9, 3, 15]],
  tiles: [[3, 3, 6, 0, 50], [4, 4, 10, 0, 25], [4, 4, 13, 1, 12], [5, 4, 15, 2, 6], [5, 5, 19, 2, 2], [5, 5, 22, 3, 1]],
  roll: [[5, 4, 1, 0, 5], [6, 5, 7, 0, 10], [6, 6, 10, 1, 14], [7, 6, 13, 2, 19], [8, 6, 16, 4, 25], [8, 7, 20, 4, 32]],
  lights: [[3, 2, 0, 2], [3, 3, 0, 3], [4, 3, 1, 4], [4, 4, 0, 5], [5, 4, 2, 6], [5, 5, 3, 7]],
  pipes: [[3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 6]],
  rays: [[4, 4, 2, 0, 1, 2], [5, 5, 4, 1, 2, 3], [5, 5, 5, 2, 2, 4], [6, 6, 7, 3, 3, 5], [6, 6, 8, 3, 3, 6], [7, 7, 9, 4, 4, 7]],
  towers: [[3, 1], [3, 0], [4, 2], [4, 0], [5, 3], [5, 0]],
  flow: [[4, 4, 3], [5, 5, 4], [5, 5, 5], [6, 6, 5], [6, 6, 6], [7, 7, 7]],
  garden: [[4, 4], [5, 5], [5, 5], [6, 6], [6, 6], [7, 7]],
  cars: [[5, 5, 5, 4], [6, 6, 7, 6], [6, 6, 8, 9], [6, 6, 9, 12], [6, 6, 10, 15], [6, 6, 11, 19]],
  donuts: [[3], [4], [5], [6], [7], [8]],
};

// Цель на третью звезду: ходы (par, кратчайшее решение) или секунды (time)
const setGoal = (id, L) => {
  if (id === 'towers') L.time = [0, 0, 0, 60, 150, 300][L.w];
  else if (id === 'garden') L.time = [0, 0, 0, 0, 40, 75, 120, 200][L.w];
  else if (id === 'pipes') L.par = L.m.reduce((n, m, c) => n + [0, 1, 2, 3].find(k => rotMask(m, (L.q[c] + k) % 4) === m), 0);
  else if (id === 'lights') L.par = L.k.length;
  else if (id === 'rays') L.par = solve(GAMES.rays, L, GAMES.rays.init(L)).length;
  else if (id === 'flow') L.par = L.e.length;
  else if (id === 'tiles') L.par = [...L.t].reduce((a, b) => a + +b, 0) - 1;
  return L;
};
const moveGoal = L => L.par + Math.max(1, Math.round(L.par * .25));

// maker(зерно, fast)(игра, сложность 0..5). Если такой уровень не нашёлся, сложность постепенно снижается.
// fast < 1: меньше попыток, для генерации прямо в браузере
const maker = (seed, fast = 1) => {
  const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ri = n => Math.floor(R() * n);
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = n => [...Array(n).keys()];
  // Лучший кандидат: оценка ближе всего к цели
  const best = (tries, make, target) => {
    let b = null, bs = Infinity;
    for (let i = 0; i < tries * fast; i++) { const c = make(); if (!c) continue; const e = Math.abs(c.score - target); if (e < bs) { bs = e; b = c.L; } if (!e) break; }
    if (!b) throw new Error('no level');
    return b;
  };
  const connected = (L, ok) => { const all = range(L.w * L.h).filter(ok), seen = new Set([all[0]]), st = [all[0]]; while (st.length) { const c = st.pop(); for (let d = 0; d < 4; d++) { const n = next(L, c, d); if (n >= 0 && ok(n) && !seen.has(n)) { seen.add(n); st.push(n); } } } return seen.size === all.length; };

  const mk = {
    push: (w, h, walls, boxes, target) => best(1500, () => {
      const cs = shuf(range(w * h)), wl = cs.slice(0, walls), t = range(w * h).map(c => wl.includes(c) ? '#' : '.').join('');
      const L = { w, h, t };
      if (!connected(L, c => t[c] === '.')) return;
      const f = cs.slice(walls);
      L.s = f[0]; L.b = f.slice(1, 1 + boxes); L.g = f.slice(1 + boxes, 1 + 2 * boxes);
      const r = solve(GAMES.push, L, GAMES.push.init(L), 40000);
      if (!r) return; L.par = r.length;
      return { L, score: r.length };
    }, target),
    ice: (w, h, rocks, fish, target) => best(3000, () => {
      const cs = shuf(range(w * h)), wl = cs.slice(0, rocks), L = { w, h, t: range(w * h).map(c => wl.includes(c) ? '#' : '.').join('') };
      L.s = cs[rocks]; L.f = cs.slice(rocks + 1, rocks + 1 + fish);
      const r = solve(GAMES.ice, L, GAMES.ice.init(L));
      if (!r) return; L.par = r.length;
      return { L, score: r.length };
    }, target),
    tiles: (w, h, steps, doubles, target) => best(2500, () => {
      const L = { w, h }, c = Array(w * h).fill(0);
      let p = ri(w * h), dbl = 0; L.s = p; c[p] = 1;
      for (let i = 0; i < steps; i++) {
        const o = [0, 1, 2, 3].map(d => next(L, p, d)).filter(n => n >= 0 && (c[n] === 0 || (c[n] === 1 && dbl < doubles)));
        if (!o.length) return;
        p = o[ri(o.length)]; if (c[p]) dbl++; c[p]++;
      }
      if (dbl !== doubles) return;
      L.t = c.join('');
      // Доля случайных прохождений: чем меньше, тем сложнее
      let win = 0;
      for (let k = 0; k < 150; k++) { let s = GAMES.tiles.init(L); for (;;) { const o = [0, 1, 2, 3].map(d => GAMES.tiles.act(L, s, d)).filter(Boolean); if (!o.length) break; s = o[ri(o.length)]; if (GAMES.tiles.won(L, s)) { win++; break; } } }
      return { L, score: Math.round(win / 1.5) };
    }, target),
    roll: (w, h, holes, soft, target) => best(3000, () => {
      const cs = shuf(range(w * h)), a = Array(w * h).fill('.');
      cs.slice(0, holes).forEach(c => a[c] = ' '); cs.slice(holes, holes + soft).forEach(c => a[c] = '~');
      const L = { w, h, t: a.join('') };
      if (!connected(L, c => a[c] !== ' ')) return;
      L.s = cs[holes + soft]; L.g = cs[holes + soft + 1];
      const r = solve(GAMES.roll, L, GAMES.roll.init(L));
      if (!r) return; L.par = r.length;
      return { L, score: r.length };
    }, target),
    lights: (w, h, gaps, presses) => best(200, () => {
      const cs = shuf(range(w * h)), L = { w, h, t: range(w * h).map(c => cs.slice(0, gaps).includes(c) ? '#' : '.').join('') };
      if (!connected(L, c => L.t[c] === '.')) return;
      L.k = cs.slice(gaps, gaps + presses);
      const off = GAMES.lights.init(L).on.filter((v, i) => !v && L.t[i] === '.').length;
      return off ? { L, score: off } : null;
    }, Math.round((w * h - gaps) * .6)),
    pipes: (w, h) => best(60, () => {
      const L = { w, h }, m = Array(w * h).fill(0); L.s = (w >> 1) + (h >> 1) * w;
      const inn = new Set([L.s]);
      while (inn.size < w * h) {
        const e = []; inn.forEach(c => { for (let d = 0; d < 4; d++) { const n = next(L, c, d); if (n >= 0 && !inn.has(n) && [0, 1, 2, 3].filter(k => m[c] >> k & 1).length < 3) e.push([c, d, n]); } });
        if (!e.length) return;
        const [c, d, n] = e[ri(e.length)]; m[c] |= 1 << d; m[n] |= 1 << (d + 2) % 4; inn.add(n);
      }
      L.m = m; L.q = m.map(() => ri(4));
      const bad = m.filter((v, i) => rotMask(v, L.q[i]) !== v).length;
      return { L, score: bad };
    }, w * h),
    rays: (w, h, k, rocks, gems, target) => best(6000, () => {
      const cs = shuf(range(w * h)), ms = cs.slice(1, 1 + k), rk = cs.slice(1 + k, 1 + k + rocks);
      const L = { w, h, s: cs[0], d: ri(4), ms, t: range(w * h).map(c => ms.includes(c) ? 'm' : rk.includes(c) ? '#' : '.').join('') };
      L.t = L.t.slice(0, L.s) + 'E' + L.t.slice(L.s + 1);
      const good = ms.map(() => ri(2)), p = GAMES.rays.trace(L, { o: good }).path;
      if (new Set(p.filter(c => L.t[c] === 'm')).size < Math.min(k, target)) return;
      const first = p.findIndex(c => L.t[c] === 'm'), free = [...new Set(p.slice(first + 1))].filter(c => L.t[c] === '.');
      if (free.length < gems) return;
      const gs = [free[free.length - 1], ...shuf(free.slice(0, -1)).slice(0, gems - 1)];
      L.t = [...L.t].map((c, i) => gs.includes(i) ? '*' : c).join('');
      let wins = 0, far = null, fd = -1;
      const all = range(1 << k).map(b => ms.map((_, i) => b >> i & 1)), ws = all.filter(o => GAMES.rays.won(L, { o }));
      wins = ws.length;
      all.forEach(o => { const d = Math.min(...ws.map(v => v.filter((x, i) => x !== o[i]).length)); if (d > fd) { fd = d; far = o; } });
      L.o = far;
      return { L, score: fd - wins / (1 << k) };
    }, target),
    towers: (n, extra) => {
      const base = range(n * n).map(i => (i % n + (i / n | 0)) % n + 1), rp = shuf(range(n)), cp = shuf(range(n)), sp = shuf(range(n));
      const L = { w: n, h: n, giv: [], sol: range(n * n).map(i => sp[base[cp[i % n] + rp[i / n | 0] * n] - 1] + 1) };
      const T = GAMES.towers, lines = T.lines(L), cl = T.clues(L);
      const other = () => { // решение, отличное от sol, либо null
        const v = L.sol.map((x, i) => L.giv.includes(i) ? x : 0); let res = null;
        const ok = i => lines.every((l, k) => { if (!l.includes(i)) return true; const a = l.map(c => v[c]), f = a.filter(Boolean); if (new Set(f).size < f.length) return false; return a.includes(0) || T.seen(a) === cl[k]; });
        const go = i => { if (res) return; if (i === n * n) { if (v.some((x, j) => x !== L.sol[j])) res = v.slice(); return; } if (L.giv.includes(i)) return ok(i) && go(i + 1); for (let x = 1; x <= n; x++) { v[i] = x; if (ok(i)) go(i + 1); } v[i] = 0; };
        go(0); return res;
      };
      for (let o; (o = other());) { const df = o.map((x, i) => x !== L.sol[i] ? i : -1).filter(i => i >= 0); L.giv.push(df[ri(df.length)]); }
      shuf(range(n * n)).filter(i => !L.giv.includes(i)).slice(0, extra).forEach(i => L.giv.push(i));
      return L;
    },
    flow: (w, h, k) => best(400, () => {
      // Случайный путь через все клетки («перекусывание» концов), разрезанный на k частей
      const L = { w, h };
      let p = range(h).flatMap(z => { const r = range(w).map(x => x + z * w); return z % 2 ? r.reverse() : r; });
      for (let i = 0; i < w * h * 12; i++) {
        if (R() < .5) p.reverse();
        const n = next(L, p[p.length - 1], ri(4)), j = p.indexOf(n);
        if (n >= 0 && j < p.length - 2) p = [...p.slice(0, j + 1), ...p.slice(j + 1).reverse()];
      }
      const cuts = [0, ...shuf(range(w * h - 1).map(i => i + 1)).slice(0, k - 1).sort((a, b) => a - b), w * h];
      L.sol = range(k).map(i => p.slice(cuts[i], cuts[i + 1]));
      if (L.sol.some(q => q.length < 3)) return;
      L.e = L.sol.map(q => [q[0], q[q.length - 1]]);
      const near = L.e.filter(([a, b]) => range(4).some(d => next(L, a, d) === b)).length;
      return { L, score: near };
    }, 0),
    garden: (w, h) => best(300, () => {
      const L = { w, h, sol: range(w * h).map(() => R() < .56 ? 1 : 0).join('') }, g = GAMES.garden, lines = g.lines(L), cl = g.clues(L);
      if (cl.some(c => c[0] === 0 || c.length > 3)) return;
      // Решается ли поле чистой логикой, строка за строкой
      const v = Array(w * h).fill(-1);
      for (let go = true; go;) {
        go = false;
        lines.forEach((l, i) => {
          const fit = []; for (let b = 0; b < 1 << l.length; b++) { const a = l.map((_, k) => b >> k & 1); if (a.every((x, k) => v[l[k]] < 0 || v[l[k]] === x) && g.runs(a).join() === cl[i].join()) fit.push(a); }
          l.forEach((c, k) => { if (v[c] < 0 && fit.every(a => a[k] === fit[0][k])) { v[c] = fit[0][k]; go = true; } });
        });
      }
      return v.includes(-1) ? null : { L, score: 0 };
    }, 0),
    cars: (w, h, n, target) => best(fast < 1 ? 200 : 500, () => {
      const L = { w, h, cars: [] }, busy = new Set(), row = 1 + ri(h - 2);
      const put = (x, z, len, d) => { const cs = range(len).map(k => d ? x + (z + k) * w : x + k + z * w); if (cs.some(c => busy.has(c))) return; cs.forEach(c => busy.add(c)); L.cars.push([x, z, len, d]); };
      put(ri(2), row, 2, 0);
      for (let i = 0; i < 90 && L.cars.length < n; i++) { const len = R() < .3 ? 3 : 2, d = R() < .55 ? 1 : 0; if (!d) { const z = ri(h); if (z !== row) put(ri(w - len + 1), z, len, 0); } else put(ri(w), ri(h - len + 1), len, 1); }
      const r = solve(GAMES.cars, L, GAMES.cars.init(L), fast < 1 ? 2500 : 9000);
      if (!r || r.length < 2) return; L.par = r.length;
      return { L, score: r.length };
    }, target),
    donuts: k => best(20, () => {
      const all = shuf(range(k * 4).map(i => i % k)), L = { w: Math.ceil((k + 2) / 2), h: 2, c: range(k + 2).map(i => all.slice(i * 4, i * 4 + 4)) };
      if (L.c.some(p => p.length && p.every(v => v === p[0]))) return;
      const r = astar(GAMES.donuts, L, L.c && GAMES.donuts.init(L), k > 5 ? 2 : 1, 40000);
      if (!r) return; L.par = r.length;
      return { L, score: 0 };
    }, 0),
  };
  return (id, d) => {
    for (let i = 0; i < 25; i++) try { return setGoal(id, mk[id](...SPEC[id][Math.max(0, d - (i / 5 | 0))])); } catch (e) { if (e.message !== 'no level') throw e; }
    return null;
  };
};
