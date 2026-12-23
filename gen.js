// node gen.js: дописывает недостающие уровни в levels.js. Готовые не меняет, чтобы не сбить прогресс игроков.
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const { LEVELS, SPEC, maker, setGoal } = new Function(read('core.js') + read('make.js') + read('levels.js') + ';return {LEVELS,SPEC,maker,setGoal}')();
const make = maker(20261224);
for (const id in SPEC) LEVELS[id] = LEVELS[id] ? LEVELS[id].map(L => setGoal(id, L)) : SPEC[id].map((_, d) => make(id, d));
fs.writeFileSync(path.join(__dirname, 'levels.js'), 'const LEVELS = {\n' + Object.keys(LEVELS).map(id => `  ${id}: [\n${LEVELS[id].map(L => '    ' + JSON.stringify(L)).join(',\n')}\n  ]`).join(',\n') + '\n};\n');
console.log(Object.values(LEVELS).flat().length, 'levels');
