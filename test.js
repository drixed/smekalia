// node test.js [игра ...]: каждый уровень и генераторы проходимы ходами самой игры, рейтинг и сохранения считаются верно
const fs = require('fs'), path = require('path'), assert = require('assert');
const read = f => fs.existsSync(path.join(__dirname, f)) ? fs.readFileSync(path.join(__dirname, f), 'utf8') : '';
const M = new Function(read('core.js') + read('make.js') + read('levels.js') + read('store.js') + ';return {GAMES,LEVELS,SPEC,maker,findPath,moveGoal,Store:typeof Store==="undefined"?null:Store}')();
const { GAMES, LEVELS, SPEC, maker, findPath, moveGoal, Store } = M;
const only = process.argv.slice(2), use = id => !only.length || only.includes(id);
const check = (id, L, name) => {
  const g = GAMES[id]; let s = g.init(L), n = 0;
  assert(!g.won(L, s), name + ' решён на старте');
  if (g.hint) while (!g.won(L, s) && n++ < 120) { s = g.act(L, s, g.hint(L, s)); assert(s, name); }
  else { const r = findPath(g, L, s); assert(r, name + ' не решается'); n = r.length; r.forEach(a => { s = g.act(L, s, a); assert(s, name); }); }
  assert(g.won(L, s), name + ' не пройден');
  assert(L.time || L.par > 0, name + ' без цели');
  if (!g.hint && !g.h) assert(n <= moveGoal(L), name + ' цель недостижима');
  return n;
};
for (const id in LEVELS) if (use(id)) { assert.equal(LEVELS[id].length, 6); console.log(id.padEnd(7), LEVELS[id].map((L, i) => { check(id, L, id + i); return L.par || L.time + 'с'; }).join(' ')); }
let worst = [0];
for (const id in SPEC) if (use(id)) for (let d = 0; d < 6; d++) for (let k = 0; k < 3; k++) { const t = Date.now(), L = maker(k * 991 + d * 7 + 5, .15)(id, d); const ms = Date.now() - t; assert(L, `генератор ${id} ${d}`); if (ms > worst[0]) worst = [ms, id, d]; check(id, L, `ген ${id} ${d}`); }
console.log('генератор, худшее время:', worst.join(' '));
if (Store && !only.length || only.includes('store')) Store.test(assert);
console.log('ok');
