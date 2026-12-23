// Правила всех игр: чистые функции без графики. Используются и страницей, и генератором уровней.
// Направления: 0 = +x, 1 = +z, 2 = -x, 3 = -z. Клетка = x + z * w.
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const next = (L, c, d) => {
  const x = c % L.w + DIRS[d][0], z = (c / L.w | 0) + DIRS[d][1];
  return x < 0 || z < 0 || x >= L.w || z >= L.h ? -1 : x + z * L.w;
};
const swap = (a, i, v) => { const b = a.slice(); b[i] = v; return b; };
const rotMask = (m, q) => ((m << q) | (m >> (4 - q))) & 15;

const GAMES = {
  // t: строка клеток, '#' стена, '.' пол
  push: {
    move: true,
    init: L => ({ p: L.s, b: L.b.slice() }),
    act(L, s, d) {
      const n = next(L, s.p, d);
      if (n < 0 || L.t[n] === '#') return null;
      const i = s.b.indexOf(n);
      if (i < 0) return { p: n, b: s.b };
      const m = next(L, n, d);
      if (m < 0 || L.t[m] === '#' || s.b.includes(m)) return null;
      return { p: n, b: swap(s.b, i, m) };
    },
    won: (L, s) => s.b.every(c => L.g.includes(c)),
    key: s => s.p + '|' + s.b.slice().sort((a, b) => a - b),
  },
  ice: {
    move: true,
    init: L => ({ p: L.s, f: L.f.map(() => 1) }),
    act(L, s, d) {
      let p = s.p, f = s.f;
      for (;;) {
        const n = next(L, p, d);
        if (n < 0 || L.t[n] === '#') break;
        p = n;
        const i = L.f.indexOf(p);
        if (i >= 0 && f[i]) f = swap(f, i, 0);
      }
      return p === s.p ? null : { p, f };
    },
    won: (L, s) => s.f.every(v => !v),
    key: s => s.p + '|' + s.f,
  },
  // c: сколько раз ещё можно наступить на плиту
  tiles: {
    move: true,
    init: L => ({ p: L.s, c: [...L.t].map(Number) }),
    act(L, s, d) {
      const n = next(L, s.p, d);
      if (n < 0 || !s.c[n]) return null;
      return { p: n, c: swap(s.c, s.p, s.c[s.p] - 1) };
    },
    won: (L, s) => s.c.reduce((a, b) => a + b) === 1,
    key: s => s.p + '|' + s.c.join(''),
  },
  // o: 0 стоит, 1 лежит вдоль x, 2 лежит вдоль z
  roll: {
    move: true,
    init: L => ({ x: L.s % L.w, z: L.s / L.w | 0, o: 0 }),
    act(L, s, d) {
      const { x, z, o } = s;
      const n = [
        [[1, 0, 1], [0, 1, 2], [-2, 0, 1], [0, -2, 2]],
        [[2, 0, 0], [0, 1, 1], [-1, 0, 0], [0, -1, 1]],
        [[1, 0, 2], [0, 2, 0], [-1, 0, 2], [0, -1, 0]],
      ][o][d];
      const r = { x: x + n[0], z: z + n[1], o: n[2] };
      const at = (a, b) => a < 0 || b < 0 || a >= L.w || b >= L.h ? ' ' : L.t[a + b * L.w];
      const A = at(r.x, r.z), B = r.o === 1 ? at(r.x + 1, r.z) : r.o === 2 ? at(r.x, r.z + 1) : A;
      if (A === ' ' || B === ' ' || (r.o === 0 && A === '~')) return null;
      return r;
    },
    won: (L, s) => s.o === 0 && s.x + s.z * L.w === L.g,
    key: s => s.x + ',' + s.z + ',' + s.o,
  },
  // need: какие дома осталось нажать; подсказка берёт любой из них
  lights: {
    init: L => {
      let s = { on: [...L.t].map(c => c === '#' ? 0 : 1), need: [] };
      L.k.forEach(c => { s = GAMES.lights.act(L, s, c); });
      return s;
    },
    act(L, s, c) {
      if (L.t[c] === '#') return null;
      const on = s.on.slice();
      [c, ...[0, 1, 2, 3].map(d => next(L, c, d))].forEach(n => { if (n >= 0 && L.t[n] !== '#') on[n] ^= 1; });
      return { on, need: s.need.includes(c) ? s.need.filter(v => v !== c) : [...s.need, c] };
    },
    won: (L, s) => s.on.every((v, i) => v || L.t[i] === '#'),
    hint: (L, s) => s.need[0],
  },
  pipes: {
    init: L => ({ q: L.q.slice() }),
    act: (L, s, a) => Array.isArray(a) ? { q: swap(s.q, a[0], a[1]) } : { q: swap(s.q, a, (s.q[a] + 1) % 4) },
    wet(L, s) {
      const wet = L.m.map(() => false), st = [L.s];
      wet[L.s] = true;
      while (st.length) {
        const c = st.pop(), m = rotMask(L.m[c], s.q[c]);
        for (let d = 0; d < 4; d++) {
          const n = next(L, c, d);
          if ((m >> d & 1) && n >= 0 && !wet[n] && (rotMask(L.m[n], s.q[n]) >> (d + 2) % 4 & 1)) { wet[n] = true; st.push(n); }
        }
      }
      return wet;
    },
    won: (L, s) => GAMES.pipes.wet(L, s).every(Boolean),
    hint(L, s) {
      const wet = GAMES.pipes.wet(L, s);
      const bad = L.m.map((m, c) => c).filter(c => rotMask(L.m[c], s.q[c]) !== L.m[c]);
      return [bad.find(c => wet[c]) ?? bad[0], 0];
    },
  },
  // t: '#' камень, '*' кристалл, 'm' зеркало; o: 0 = '/', 1 = '\'
  rays: {
    init: L => ({ o: L.o.slice() }),
    act(L, s, c) { const i = L.ms.indexOf(c); return i < 0 ? null : { o: swap(s.o, i, s.o[i] ^ 1) }; },
    trace(L, s) {
      let c = L.s, d = L.d;
      const path = [c], hit = new Set();
      for (let i = 0; i < 150; i++) {
        const n = next(L, c, d);
        if (n < 0) return { path, hit, out: d };
        path.push(n);
        if (L.t[n] === '#' || n === L.s) return { path, hit, out: -1 };
        if (L.t[n] === '*') hit.add(n);
        if (L.t[n] === 'm') d = s.o[L.ms.indexOf(n)] ? d ^ 1 : 3 - d;
        c = n;
      }
      return { path, hit, out: -1 };
    },
    won: (L, s) => GAMES.rays.trace(L, s).hit.size === [...L.t].filter(c => c === '*').length,
    key: s => s.o.join(''),
    moves: L => L.ms,
  },
  towers: {
    init: L => ({ v: L.sol.map((v, i) => L.giv.includes(i) ? v : 0) }),
    act(L, s, a) {
      if (Array.isArray(a)) return { v: swap(s.v, a[0], a[1]) };
      return L.giv.includes(a) ? null : { v: swap(s.v, a, (s.v[a] + 1) % (L.w + 1)) };
    },
    // Линии, видимые спереди: строки со стороны +x, столбцы со стороны +z
    lines(L) {
      const n = L.w, r = [];
      for (let i = 0; i < n; i++) r.push([...Array(n).keys()].map(k => (n - 1 - k) + i * n));
      for (let i = 0; i < n; i++) r.push([...Array(n).keys()].map(k => i + (n - 1 - k) * n));
      return r;
    },
    seen: a => { let m = 0, k = 0; a.forEach(v => { if (v > m) { m = v; k++; } }); return k; },
    clues: L => GAMES.towers.lines(L).map(l => GAMES.towers.seen(l.map(c => L.sol[c]))),
    // Для каждой линии: 0 не заполнена, 1 верно, -1 ошибка
    status(L, s) {
      const cl = GAMES.towers.clues(L);
      return GAMES.towers.lines(L).map((l, i) => {
        const v = l.map(c => s.v[c]);
        if (v.includes(0)) return 0;
        return new Set(v).size === L.w && GAMES.towers.seen(v) === cl[i] ? 1 : -1;
      });
    },
    won: (L, s) => GAMES.towers.status(L, s).every(v => v === 1),
    hint: (L, s) => { const c = s.v.findIndex((v, i) => v !== L.sol[i]); return [c, L.sol[c]]; },
  },
  // Тропинки. e: пары клеток-друзей, p: путь каждого цвета
  flow: {
    drag: true,
    init: L => ({ p: L.e.map(() => []) }),
    act(L, s, a) {
      const { k, c } = a, q = s.p[k];
      let np;
      if (a.full) np = a.full;
      else if (a.start) { if (!L.e[k].includes(c)) return null; np = [c]; }
      else {
        const i = q.indexOf(c), last = q[q.length - 1];
        if (i === q.length - 1) return null;
        if (i >= 0) np = q.slice(0, i + 1);
        else {
          if (![0, 1, 2, 3].some(d => next(L, last, d) === c)) return null;
          if (q.length > 1 && L.e[k].includes(last)) return null;
          if (L.e.some((e, j) => j !== k && e.includes(c))) return null;
          np = [...q, c];
        }
      }
      return { p: s.p.map((o, j) => { if (j === k) return np; const i = o.findIndex(v => np.includes(v)); return i < 0 ? o : o.slice(0, i); }) };
    },
    linked: (L, s, k) => { const q = s.p[k]; return q.length > 1 && L.e[k].includes(q[0]) && L.e[k].includes(q[q.length - 1]); },
    won: (L, s) => L.e.every((_, k) => GAMES.flow.linked(L, s, k)) && s.p.reduce((n, q) => n + q.length, 0) === L.w * L.h,
    hint(L, s) { const k = L.sol.findIndex((p, i) => { const q = s.p[i].join(); return q !== p.join() && q !== p.slice().reverse().join(); }); return { k, full: L.sol[k] }; },
  },
  // Грядки (нонограмма). v: 0 пусто, 1 морковка, 2 камешек-пометка
  garden: {
    init: L => ({ v: [...L.sol].map(() => 0) }),
    act: (L, s, a) => Array.isArray(a) ? { v: swap(s.v, a[0], a[1]) } : { v: swap(s.v, a, (s.v[a] + 1) % 3) },
    lines: L => [...Array(L.h).keys()].map(z => [...Array(L.w).keys()].map(x => x + z * L.w)).concat([...Array(L.w).keys()].map(x => [...Array(L.h).keys()].map(z => x + z * L.w))),
    runs: a => { const r = []; let n = 0; [...a, 0].forEach(v => { if (v) n++; else if (n) { r.push(n); n = 0; } }); return r.length ? r : [0]; },
    clues: L => GAMES.garden.lines(L).map(l => GAMES.garden.runs(l.map(c => +L.sol[c]))),
    status(L, s) { const cl = GAMES.garden.clues(L); return GAMES.garden.lines(L).map((l, i) => GAMES.garden.runs(l.map(c => s.v[c] === 1 ? 1 : 0)).join() === cl[i].join()); },
    won: (L, s) => GAMES.garden.status(L, s).every(Boolean),
    hint(L, s) { const c = s.v.findIndex((v, i) => (v === 1) !== (L.sol[i] === '1')); return [c, +L.sol[c]]; },
  },
  // Парковка. cars: [x, z, длина, 0 вдоль x | 1 вдоль z], первая машина выезжает в сторону +x
  cars: {
    drag: true,
    init: L => ({ a: L.cars.map(c => c[c[3]]) }),
    range(L, s, i) {
      const busy = new Set();
      L.cars.forEach(([x, z, n, d], j) => { if (j !== i) for (let k = 0; k < n; k++) busy.add(d ? x + (s.a[j] + k) * L.w : s.a[j] + k + z * L.w); });
      const [x, z, n, d] = L.cars[i], at = p => d ? x + p * L.w : p + z * L.w;
      let lo = s.a[i], hi = lo;
      while (lo > 0 && !busy.has(at(lo - 1))) lo--;
      while (hi + n < (d ? L.h : L.w) && !busy.has(at(hi + n))) hi++;
      return [lo, hi];
    },
    act(L, s, a) { const [lo, hi] = GAMES.cars.range(L, s, a.i); return a.to === s.a[a.i] || a.to < lo || a.to > hi ? null : { a: swap(s.a, a.i, a.to) }; },
    moves: (L, s) => L.cars.flatMap((_, i) => { const [lo, hi] = GAMES.cars.range(L, s, i), r = []; for (let to = lo; to <= hi; to++) if (to !== s.a[i]) r.push({ i, to }); return r; }),
    won: (L, s) => s.a[0] + L.cars[0][2] === L.w,
    key: s => s.a.join(''),
  },
  // Пончики. c: стопки снизу вверх, ход [откуда, куда] переносит все верхние одного цвета
  donuts: {
    pair: true,
    init: L => ({ c: L.c }),
    act(L, s, [a, b]) {
      const A = s.c[a], B = s.c[b];
      if (a === b || !A.length || B.length >= 4 || (B.length && B[B.length - 1] !== A[A.length - 1])) return null;
      let n = 0; while (n < A.length && A[A.length - 1 - n] === A[A.length - 1]) n++;
      n = Math.min(n, 4 - B.length);
      return { c: s.c.map((p, i) => i === a ? A.slice(0, A.length - n) : i === b ? [...B, ...A.slice(A.length - n)] : p) };
    },
    moves: (L, s) => {
      const r = [], empty = s.c.findIndex(p => !p.length);
      s.c.forEach((p, a) => { const same = p.every(v => v === p[0]); if (p.length && !(same && p.length === 4)) s.c.forEach((q, b) => { if (a !== b && (q.length || (b === empty && !same))) r.push([a, b]); }); });
      return r;
    },
    won: (L, s) => s.c.every(p => !p.length || (p.length === 4 && p.every(v => v === p[0]))),
    key: s => s.c.map(p => p.join('')).sort().join('|'),
    h: s => s.c.reduce((n, p) => n + p.filter((v, i) => i && v !== p[i - 1]).length, 0),
  },
};

// A* для игр с оценкой h; weight 1 даёт кратчайший путь, больше даёт скорость
function astar(g, L, from, weight = 1, cap = 60000) {
  const best = new Map([[g.key(from), 0]]), open = [[{ s: from, n: 0 }]];
  let count = 0;
  for (let f = 0; f < open.length; f++) {
    const q = open[f];
    while (q && q.length) {
      const t = q.pop();
      if (best.get(g.key(t.s)) < t.n) continue;
      if (g.won(L, t.s)) { const r = []; for (let u = t; u.up; u = u.up) r.unshift(u.a); return r; }
      if (++count > cap) return null;
      for (const a of g.moves(L, t.s)) {
        const s = g.act(L, t.s, a); if (!s) continue;
        const k = g.key(s), n = t.n + 1;
        if (best.has(k) && best.get(k) <= n) continue;
        best.set(k, n);
        const e = Math.max(f, n + weight * g.h(s)); (open[e] = open[e] || []).push({ s, n, a, up: t });
      }
    }
  }
  return null;
}
const findPath = (g, L, s) => g.h ? astar(g, L, s, 3) : solve(g, L, s);

// Поиск кратчайшего решения в ширину
function solve(g, L, from, cap = 60000) {
  const seen = new Set([g.key(from)]);
  let q = [{ s: from, a: null, up: null }];
  if (g.won(L, from)) return [];
    while (q.length && seen.size < cap) {
    const nq = [];
    for (const n of q) for (const a of g.moves ? g.moves(L, n.s) : [0, 1, 2, 3]) {
      const s = g.act(L, n.s, a);
      if (!s) continue;
      const k = g.key(s);
      if (seen.has(k)) continue;
      seen.add(k);
      const m = { s, a, up: n };
      if (g.won(L, s)) { const r = []; for (let t = m; t.up; t = t.up) r.unshift(t.a); return r; }
      nq.push(m);
    }
    q = nq;
  }
  return null;
}
