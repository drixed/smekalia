// Графика: предметы, герои, сцены двенадцати игр и карта островов.
const $ = id => document.getElementById(id);
const prefersCalm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let calm = prefersCalm, hatNow = () => '';
const INFO = {
  push: { n: 'Склад', bg: '#f79a4b', rule: 'Затолкай все ящики на красные метки. Мишка умеет только толкать, тянуть не может.' },
  ice: { n: 'Льдинка', bg: '#5cb8ee', rule: 'Собери всю рыбу. Пингвин скользит по льду, пока во что-нибудь не упрётся.' },
  tiles: { n: 'Плитки', bg: '#f2789b', rule: 'Обойди все плиты: белая падает после первого шага, жёлтая выдержит два.' },
  roll: { n: 'Брусок', bg: '#2fae8f', rule: 'Перекатывай брусок и поставь его стоймя в люк. На оранжевых плитах стоять нельзя, только лежать.' },
  lights: { n: 'Огоньки', bg: '#2c3a7d', rule: 'Зажги свет во всех домах. Нажатие переключает дом и его соседей.' },
  pipes: { n: 'Ручей', bg: '#8cc63f', rule: 'Поворачивай каналы нажатием, чтобы вода из фонтана дошла до каждого цветка.' },
  rays: { n: 'Лучи', bg: '#5a3270', rule: 'Поворачивай зеркала нажатием. Луч должен пройти через все кристаллы.' },
  towers: { n: 'Башни', bg: '#f5c02e', rule: 'В каждом ряду все высоты разные. Число у края: сколько башен видно с этой стороны. Нажимай на клетку, чтобы строить.' },
  flow: { n: 'Тропинки', bg: '#e8685a', rule: 'Проведи тропинку между друзьями одного цвета. Тропинки не пересекаются и занимают все клетки.' },
  garden: { n: 'Грядки', bg: '#c08a52', rule: 'Числа: сколько морковок растёт в ряду подряд, группами. Ближнее к полю число про ближнюю группу. Одно нажатие сажает, второе кладёт камешек «здесь пусто».' },
  cars: { n: 'Парковка', bg: '#6d82a8', rule: 'Освободи дорогу красной машинке к выезду. Машины ездят только вперёд и назад, тяни их пальцем или мышкой.' },
  donuts: { n: 'Пончики', bg: '#7fd4c1', rule: 'Собери на каждой палочке пончики одного цвета. Класть можно только на такой же цвет или на пустую палочку.' },
};

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true }); }
catch (e) { $('err').hidden = false; $('top').hidden = true; throw e; }
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200);
const hemi = new THREE.HemisphereLight(0xffffff, 0xb9a6d8, .62), sun = new THREE.DirectionalLight(0xfff2d8, .55);
sun.position.set(-7, 16, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 });
scene.add(hemi, sun, sun.target);

/* ---------- Кирпичики ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const memo = f => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; };
const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.LuminanceFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toon = memo(c => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp }));
const flat = memo((c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 }));
const boxG = memo((w, h, d, r) => {
  const b = Math.min(r, h / 2 - .001, w / 2 - .002, d / 2 - .002), x = w / 2 - b, z = d / 2 - b, k = Math.min(b * 1.5, x, z), s = new THREE.Shape();
  s.moveTo(-x + k, -z); s.lineTo(x - k, -z); s.quadraticCurveTo(x, -z, x, -z + k); s.lineTo(x, z - k); s.quadraticCurveTo(x, z, x - k, z);
  s.lineTo(-x + k, z); s.quadraticCurveTo(-x, z, -x, z - k); s.lineTo(-x, -z + k); s.quadraticCurveTo(-x, -z, -x + k, -z);
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, b, 0);
});
const ballG = new THREE.SphereGeometry(1, 24, 18);
const cylG = memo((a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0));
const add = (p, g, m, x = 0, y = 0, z = 0, sh = true) => {
  const o = new THREE.Mesh(g, typeof m === 'object' ? m : toon(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; p.add(o); return o;
};
const box = (p, c, w, h, d, x, y, z, r = .06) => add(p, boxG(w, h, d, r), c, x, y, z);
const ball = (p, c, r, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = add(p, ballG, c, x, y, z); o.scale.set(r * sx, r * sy, r * sz); return o; };
const cyl = (p, c, a, b, h, x, y, z, n = 24) => add(p, cylG(a, b, h, n), c, x, y, z);
const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const numT = memo((t, bg, fg) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d');
  k.fillStyle = bg; k.strokeStyle = '#2a2350'; k.lineWidth = 9; k.beginPath(); k.arc(64, 64, 56, 0, 7); k.fill(); k.stroke();
  k.fillStyle = fg; k.font = '800 78px "Shantell Sans","Trebuchet MS",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 64, 70);
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false });
});
const badge = (p, t, bg, fg, x, y, z, s = .5) => { const o = new THREE.Sprite(numT(t, bg, fg)); o.position.set(x, y, z); o.scale.set(s, s, 1); o.renderOrder = 5; p.add(o); return o; };

/* ---------- Анимации ---------- */
let TW = [];
const E = { out: t => 1 - (1 - t) ** 3, in: t => t * t, io: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, lin: t => t };
const tw = (dur, f, { ease = E.out, delay = 0, done } = {}) => { if (delay <= 0) f(0); TW.push({ t: -delay, dur: calm ? .01 : dur, f, ease, done }); };
const flush = () => { for (let i = 0; TW.length && i < 9; i++) { const a = TW; TW = []; a.forEach(w => { w.f(1); w.done && w.done(); }); } };
const stepTw = dt => { const a = TW; TW = []; a.forEach(w => { w.t += dt; if (w.t < 0) { TW.push(w); return; } const k = Math.min(1, w.t / w.dur); w.f(w.ease(k)); if (k < 1) TW.push(w); else w.done && w.done(); }); };
const moveTo = (o, x, y, z, dur = .2, opt) => { const a = o.position.clone(); tw(dur, k => o.position.set(a.x + (x - a.x) * k, a.y + (y - a.y) * k, a.z + (z - a.z) * k), opt); };
const jiggle = o => { const x = o.position.x; tw(.3, k => { o.position.x = x + Math.sin(k * 18) * .06 * (1 - k); }, { ease: E.lin }); };
const pulse = o => { const s = o.scale.x || 1; tw(.3, k => o.scale.setScalar(s * (1 + .18 * Math.sin(k * Math.PI))), { ease: E.lin }); };

/* ---------- Герои и предметы ---------- */
const FACE = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
const eyes = (g, y, z, gap, r) => [-1, 1].forEach(s => {
  ball(g, 0xffffff, r, s * gap, y, z, 1, 1.15, .6); ball(g, 0x241d45, r * .58, s * gap * .94, y, z + r * .42, 1, 1.15, .6); ball(g, 0xffffff, r * .2, s * gap * .94 + r * .2, y + r * .3, z + r * .78);
});
const critter = (p, kind, x, y, z, wear = '') => {
  const g = G(p, x, y, z), pair = f => [-1, 1].forEach(f);
  if (kind === 'penguin') {
    ball(g, 0x2f3e7c, .33, 0, .4, 0, 1, 1.2, .95); ball(g, 0xffffff, .26, 0, .33, .11, 1, 1.15, .85);
    eyes(g, .57, .24, .11, .08); const b = add(g, new THREE.ConeGeometry(.07, .17, 12).rotateX(Math.PI / 2), 0xff9a2e, 0, .46, .38); b.scale.x = 1.3;
    pair(s => { ball(g, 0x2f3e7c, .1, s * .33, .36, 0, .5, 1.9, 1).rotation.z = s * .35; ball(g, 0xff9a2e, .1, s * .14, .04, .1, 1, .45, 1.5); });
    const t = add(g, new THREE.TorusGeometry(.27, .06, 10, 24).rotateX(Math.PI / 2), 0xff4f5e, 0, .43, .02); t.scale.z = .95; box(g, 0xff4f5e, .11, .22, .06, .17, .2, .27, .03);
  } else if (kind === 'bear') {
    ball(g, 0xa9673a, .3, 0, .3, 0, 1, 1, .92); ball(g, 0xe9bf8d, .2, 0, .28, .14, 1, 1, .8);
    ball(g, 0xa9673a, .29, 0, .66, 0, 1.05, .95, .95); ball(g, 0xe9bf8d, .13, 0, .59, .22, 1.15, .85, .9); ball(g, 0x3b2234, .05, 0, .64, .34, 1.3, 1, 1);
    eyes(g, .72, .22, .11, .07); pair(s => { ball(g, 0xa9673a, .1, s * .24, .86, 0, 1, 1, .6); ball(g, 0xa9673a, .1, s * .29, .36, .1, .8, 1.3, 1); ball(g, 0x7c4726, .11, s * .15, .07, .06, 1, .6, 1.3); });
    if (!wear) { ball(g, 0xffd23f, .24, 0, .85, -.01, 1, .62, 1); cyl(g, 0xffd23f, .3, .3, .035, 0, .83, .03); }
  } else if (kind === 'cat' || kind === 'fox') {
    const c = kind === 'cat' ? 0x8f8bb5 : 0xff8038, w = kind === 'cat' ? 0xe9e6f7 : 0xfff3e2;
    ball(g, c, .27, 0, .27, 0, 1, 1, .95); ball(g, w, .18, 0, .26, .13, 1, 1.05, .8); ball(g, c, .28, 0, .62, 0, 1.08, .92, .95);
    eyes(g, .67, .22, .115, .075); ball(g, w, .1, -.07, .55, .21, 1, .8, .8); ball(g, w, .1, .07, .55, .21, 1, .8, .8); ball(g, kind === 'cat' ? 0xff7fa0 : 0x3b2234, .035, 0, .6, .3, 1.2, .9, 1);
    pair(s => { const e = add(g, new THREE.ConeGeometry(.11, .22, 4), c, s * .18, .9, 0); e.rotation.z = -s * .18; const n = add(g, new THREE.ConeGeometry(.06, .13, 4), kind === 'cat' ? 0xff9db4 : 0x3b2234, s * .18, .88, .055); n.rotation.z = -s * .18; ball(g, kind === 'cat' ? c : 0x3b2234, .1, s * .13, .05, .1, 1, .55, 1.5); });
    const t = ball(g, c, .12, .1, .34, -.32, .8, 2, .8); t.rotation.x = -.5; ball(g, w, .08, .1, .56, -.42);
  } else if (kind === 'frog') {
    ball(g, 0x58c24a, .3, 0, .26, 0, 1.05, .88, .95); ball(g, 0xd9f5b0, .22, 0, .22, .12, 1.05, .9, .8); ball(g, 0x58c24a, .29, 0, .52, .02, 1.15, .8, .95);
    pair(s => { ball(g, 0x58c24a, .13, s * .17, .74, .05); ball(g, 0xffffff, .095, s * .17, .76, .12, 1, 1, .7); ball(g, 0x241d45, .055, s * .165, .765, .18, 1, 1.1, .6); ball(g, 0xff9db4, .05, s * .23, .5, .2, 1.2, .8, .5); ball(g, 0x46a83c, .12, s * .2, .05, .12, 1.2, .5, 1.4); });
    const m = add(g, new THREE.TorusGeometry(.12, .017, 6, 16, Math.PI).rotateZ(Math.PI), 0x24602a, 0, .53, .285); m.castShadow = false;
  } else {
    ball(g, 0xfdf6ff, .27, 0, .27, 0, 1, 1, .95); ball(g, 0xfdf6ff, .26, 0, .6, .02, 1.05, .95, .95);
    eyes(g, .63, .21, .11, .075); ball(g, 0xff6f91, .04, 0, .55, .28); ball(g, 0xfdf6ff, .1, 0, .22, -.26);
    pair(s => { ball(g, 0xfdf6ff, .09, s * .13, .98, -.02, 1, 2.8, .6).rotation.z = -s * .16; ball(g, 0xff9db4, .055, s * .13, .98, .03, 1, 3, .5).rotation.z = -s * .16; ball(g, 0xff9db4, .05, s * .2, .53, .2, 1.2, .8, .5); ball(g, 0xfdf6ff, .1, s * .14, .05, .1, 1, .55, 1.6); });
  }
  if (wear) hat(g, wear, { penguin: .74, bear: .86, bunny: .8, cat: .83, fox: .83, frog: .72 }[kind]);
  return g;
};
const hat = (p, id, y) => {
  const g = G(p, 0, y, -.01);
  if (id === 'cap') { ball(g, 0x3d8bff, .23, 0, .01, 0, 1, .75, 1); box(g, 0x2f6fd6, .3, .035, .24, 0, .01, .24, .015); ball(g, 0xffffff, .03, 0, .18, 0); }
  if (id === 'flower') { for (let i = 0; i < 6; i++) ball(g, 0xff7fb0, .075, .12 + Math.cos(i * 1.047) * .1, .09 + Math.sin(i * 1.047) * .1, .13, 1, 1, .5); ball(g, 0xffe45c, .07, .12, .09, .16, 1, 1, .7); }
  if (id === 'phones') { const t = add(g, new THREE.TorusGeometry(.31, .035, 8, 24, Math.PI), 0x2a2350, 0, -.12, 0); t.castShadow = true; [-1, 1].forEach(s => ball(g, 0xff5d8f, .1, s * .32, -.13, 0, .7, 1.2, 1.1)); }
  if (id === 'chef') { cyl(g, 0xffffff, .19, .18, .16, 0, 0, 0); [[0, 0], [.12, .02], [-.12, .02], [0, .12], [0, -.12]].forEach(([a, b]) => ball(g, 0xffffff, .14, a, .23, b)); }
  if (id === 'wizard') { cyl(g, 0x5b46c9, .34, .34, .03, 0, .01, 0); cyl(g, 0x6a55dc, .02, .22, .5, 0, .03, 0); cyl(g, 0xffd23f, .215, .222, .06, 0, .04, 0); ball(g, 0xffd23f, .05, .1, .24, .1); ball(g, 0xffd23f, .035, -.07, .33, .08); }
  if (id === 'crown') { cyl(g, 0xffc928, .21, .19, .12, 0, .01, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047, c = add(g, new THREE.ConeGeometry(.06, .15, 8), 0xffc928, Math.cos(a) * .17, .19, Math.sin(a) * .17); c.castShadow = true; ball(g, i % 2 ? 0xff4f5e : 0x4cc9d9, .035, Math.cos(a) * .205, .07, Math.sin(a) * .205); } }
  return g;
};
const tree = (p, x, y, z, s = 1, c = 0x4fb84a) => { const g = G(p, x, y, z); g.scale.setScalar(s); cyl(g, 0x9a6238, .07, .1, .35, 0, 0, 0, 10); ball(g, c, .33, 0, .62, 0, 1, 1.05, 1); ball(g, c, .22, .2, .46, .1); ball(g, c, .2, -.2, .5, .06); return g; };
const pine = (p, x, y, z, s = 1, c = 0x3f9e8c) => { const g = G(p, x, y, z); g.scale.setScalar(s); cyl(g, 0x9a6238, .07, .08, .25, 0, 0, 0, 10); [[.36, .2], [.28, .45], [.19, .7]].forEach(([r, h]) => cyl(g, c, .02, r, .4, 0, h, 0, 14)); ball(g, 0xffffff, .09, 0, 1.06, 0); return g; };
const crate = (p, x, y, z) => {
  const g = G(p, x, y, z); g.m = []; box(g, 0xd9964f, .74, .74, .74, 0, 0, 0, .05);
  [-1, 1].forEach(a => [-1, 1].forEach(b => { g.m.push(box(g, 0x9c5a2c, .13, .8, .13, a * .345, -.0, b * .345, .03)); }));
  [0, .68].forEach(h => [-1, 1].forEach(a => { g.m.push(box(g, 0x9c5a2c, .8, .12, .13, 0, h, a * .345, .03), box(g, 0x9c5a2c, .13, .12, .8, a * .345, h, 0, .03)); }));
  g.ok = v => g.m.forEach(m => { m.material = toon(v ? 0x4cc35a : 0x9c5a2c); }); return g;
};
const rock = (p, x, y, z, c = 0x8a94b8, cap = 0xffffff, seed = 1) => { const g = G(p, x, y, z); g.rotation.y = seed * 1.7; box(g, c, .8, .5, .74, 0, 0, 0, .16); box(g, c, .5, .42, .48, .05, .32, -.04, .14); if (cap) { box(g, cap, .54, .16, .52, .05, .64, -.04, .07); box(g, cap, .3, .1, .6, -.26, .45, 0, .05); } return g; };
const fish = (p, x, y, z) => { const g = G(p, x, y, z), i = G(g); ball(i, 0xff8b3d, .2, 0, 0, 0, 1.35, .85, .55); const t = add(i, new THREE.ConeGeometry(.15, .2, 4).rotateZ(-Math.PI / 2), 0xffb347, -.32, 0, 0); t.scale.z = .45; [-1, 1].forEach(s => { ball(i, 0xffffff, .05, .15, .04, s * .09); ball(i, 0x241d45, .03, .17, .045, s * .125); }); g.spin = i; return g; };
const house = (p, x, y, z) => {
  const g = G(p, x, y, z), b = box(g, 0xffc98a, .62, .5, .62, 0, 0, 0, .05), r = add(g, new THREE.ConeGeometry(.56, .42, 4).rotateY(Math.PI / 4).translate(0, .21, 0), 0xff5d5d, 0, .5, 0); box(g, 0x8d5a4a, .1, .28, .1, .14, .6, -.14, .02);
  const w = [-.14, .14].flatMap(k => [box(g, flat(0xffe45c), .15, .17, .03, k, .2, .31, .01), box(g, flat(0xffe45c), .03, .17, .15, .31, .2, k, .01)]);
  const glow = add(g, new THREE.CircleGeometry(.66, 28).rotateX(-Math.PI / 2), flat(0xffe27a, .38), 0, .012, 0, false);
  g.ok = v => { b.material = toon(v ? 0xffc98a : 0x56619c); r.material = toon(v ? 0xff5d5d : 0x3d4682); w.forEach(m => { m.material = flat(v ? 0xffe45c : 0x232c5e); }); glow.visible = !!v; }; return g;
};
const TC = [0, 0x4cc9d9, 0x62c462, 0xff9f43, 0xff6b81, 0x8a6be0];
const tower = (p, n, x, y, z) => { const g = G(p, x, y, z); for (let i = 0; i < n; i++) { const w = .74 - i * .035; box(g, TC[n], w, .3, w, 0, i * .3, 0, .04); box(g, 0xfff6d8, w * .62, .11, .03, 0, i * .3 + .1, w / 2, .01); box(g, 0xfff6d8, .03, .11, w * .62, w / 2, i * .3 + .1, 0, .01); } return g; };
const gem = (p, x, y, z) => { const g = G(p, x, y, z), m = add(g, new THREE.OctahedronGeometry(.27), 0x4d5fae, 0, .42, 0); m.scale.y = 1.35; cyl(g, 0x8e63a8, .2, .27, .1, 0, 0, 0, 8); g.spin = m; g.ok = v => { m.material = v ? flat(0x7dfff0) : toon(0x5b78cc); m.scale.set(v ? 1.15 : 1, v ? 1.55 : 1.35, v ? 1.15 : 1); }; g.ok(0); return g; };
const mirror = (p, x, y, z) => { const g = G(p, x, y, z); cyl(g, 0xffc24a, .36, .4, .09, 0, 0, 0); const t = G(g); box(t, 0xffc24a, .9, .62, .17, 0, .07, 0, .04); [-1, 1].forEach(s => box(t, 0xc9f4ff, .74, .5, .03, 0, .13, s * .085, .014)); g.t = t; return g; };
const lamp = (p, x, y, z, d) => { const g = G(p, x, y, z); g.rotation.y = FACE[d]; ball(g, 0xff5d8f, .32, 0, .34, -.04, 1, 1, 1); cyl(g, 0xffd23f, .13, .2, .2, 0, 0, 0).geometry; const n = add(g, new THREE.CylinderGeometry(.15, .12, .2, 18).rotateX(Math.PI / 2), 0xffd23f, 0, .34, .3); n.castShadow = true; [-1, 1].forEach(s => { ball(g, 0xffffff, .09, s * .13, .57, .1); ball(g, 0x241d45, .05, s * .13, .59, .17); }); return g; };
const brick = p => { const g = G(p), b = G(g, 0, -1, 0); box(b, 0xffd23f, .92, 1.92, .92, 0, .04, 0, .12); const face = (r) => { const f = G(b); f.rotation.y = r; eyes(f, 1.42, .45, .19, .13); ball(f, 0xc7472f, .1, 0, 1.12, .455, 1.3, .7, .3); [-1, 1].forEach(s => ball(f, 0xff9a5a, .08, s * .32, 1.18, .45, 1.2, .8, .25)); }; face(0); return g; };
const bloom = (p, x, y, z, c) => { const g = G(p, x, y, z); cyl(g, 0x3f8f3a, .035, .035, .28, 0, 0, 0, 8); const h = G(g, 0, .34, 0); for (let i = 0; i < 6; i++) ball(h, c, .1, Math.cos(i * 1.047) * .14, 0, Math.sin(i * 1.047) * .14, 1, .55, 1); ball(h, 0xffe45c, .09, 0, .03, 0); g.h = h; return g; };

/* ---------- Сцены игр: build(L, root) возвращает {sync, pick, hero} ---------- */
const FLOWC = [0xffd23f, 0x3fa9f5, 0x62c462, 0xff7fb0, 0x8a6be0, 0xffffff, 0x3a3560];
const pal = (p, c, x, y, z) => { const g = G(p, x, y, z); ball(g, c, .27, 0, .24, 0, 1, .95, 1); eyes(g, .32, .2, .1, .075); ball(g, 0xff8f8f, .035, 0, .2, .26, 1.4, .8, .5); [-1, 1].forEach(s => { cyl(g, c, .02, .025, .16, s * .09, .44, 0, 8); ball(g, c, .05, s * .1, .62, 0); }); return g; };
const carrot = (p, x, y, z) => { const g = G(p, x, y, z); add(g, new THREE.ConeGeometry(.2, .42, 14).rotateX(Math.PI), 0xff8a2e, 0, .12, 0); ball(g, 0xff8a2e, .2, 0, .32, 0, 1, .45, 1); [-1, 0, 1].forEach(s => { ball(g, 0x4fb84a, .07, s * .08, .52, s * .03, .8, 2.4, .8).rotation.z = -s * .4; }); return g; };
const CARC = [0xff4f5e, 0x3fa9f5, 0xffd23f, 0x62c462, 0xff9f43, 0x8a6be0, 0xff8fc0, 0x4cc9d9, 0xffffff, 0xb0d94a, 0xc98a55, 0x5b6bb5];
const car = (p, c, n, d, x, y, z) => {
  const g = G(p, x, y, z), b = G(g); b.rotation.y = d ? 0 : Math.PI / 2; const l = n - .16, m = G(b, 0, 0, (n - 1) / 2);
  box(m, c, .74, .34, l, 0, .1, 0, .1); box(m, c, .64, .3, n === 2 ? .95 : 2, 0, .4, n === 2 ? -.18 : -.22, .1); const f = l / 2;
  box(m, 0xcdf3ff, .52, .2, .04, 0, .45, n === 2 ? .3 : .78, .015); box(m, 0xcdf3ff, .67, .17, n === 2 ? .6 : 1.6, 0, .46, n === 2 ? -.18 : -.22, .02);
  [-1, 1].forEach(s => { [-1, 1].forEach(k => add(m, new THREE.CylinderGeometry(.14, .14, .1, 16).rotateZ(Math.PI / 2), 0x2a2350, s * .34, .14, k * (f - .32))); ball(m, 0xffffff, .09, s * .2, .32, f, 1, 1, .5); ball(m, 0x241d45, .05, s * .19, .32, f + .035, 1, 1, .5); });
  return g;
};
const DOC = [0xff6f9f, 0x7a4a2b, 0x58c8e8, 0xffd23f, 0x7ed957, 0x9b7bea, 0xff8a3d, 0xfff4e8], TOR = new THREE.TorusGeometry(.24, .125, 12, 26).rotateX(Math.PI / 2);
const donut = (p, c, x, y, z) => { const g = G(p, x, y, z); add(g, TOR, 0xe0a35e).scale.y = .8; const t = add(g, TOR, DOC[c], 0, .04, 0); t.scale.set(1.03, .72, 1.03); for (let i = 0; i < 7; i++) { const a = i * .9 + c, s = box(g, c % 2 ? 0xffffff : 0xfff3a0, .06, .025, .025, Math.cos(a) * .25, .125, Math.sin(a) * .25, .01); s.rotation.y = a * 2; s.castShadow = false; } return g; };
const TILE = (p, L, c, a, b, y = -.3, h = .3) => { const x = c % L.w, z = c / L.w | 0, m = box(p, (x + z) % 2 ? a : b, .97, h, .97, x, y, z, .05); m.userData.c = c; return m; };
const XZ = (L, c) => [c % L.w, c / L.w | 0];
const slab = (p, L, c1, c2, m = .35) => { const w = L.w - 1 + 1 + 2 * m, h = L.h + 2 * m, x = (L.w - 1) / 2, z = (L.h - 1) / 2; box(p, c1, w, .34, h, x, -.5, z, .12); box(p, c2, w - .3, .55, h - .3, x, -.98, z, .2); box(p, c2, w * .7, .4, h * .7, x, -1.3, z, .18); };
const turn = (o, r) => { const a = o.rotation.y; let d = (r - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; tw(.14, k => { o.rotation.y = a + d * k; }); };
const dirOf = (L, a, b) => { const [x, z] = XZ(L, a), [u, v] = XZ(L, b); return u > x ? 0 : v > z ? 1 : u < x ? 2 : 3; };
const walk = (o, x, z, h = .12, y = 0) => { const a = o.position.clone(); tw(.18, k => o.position.set(a.x + (x - a.x) * k, y + Math.sin(k * Math.PI) * h, a.z + (z - a.z) * k), { ease: E.io }); };
const V3 = {
  push(L, R) {
    slab(R, L, 0xc96f3b, 0x8d4a35);
    [...L.t].forEach((t, c) => { const [x, z] = XZ(L, c); TILE(R, L, c, 0xffe2b0, 0xffd394); if (t === '#') { const g = G(R, x, 0, z); if ((x * 3 + z) % 2) { tree(g, 0, 0, 0, .95); } else { cyl(g, 0x3f8fd0, .32, .32, .7, 0, 0, 0); [.12, .5].forEach(h => cyl(g, 0xffffff, .335, .335, .07, 0, h, 0)); } } });
    L.g.forEach(c => { const [x, z] = XZ(L, c); const a = add(R, new THREE.RingGeometry(.24, .4, 32).rotateX(-Math.PI / 2), flat(0xff4f5e), x, .012, z, false); const b = add(R, new THREE.CircleGeometry(.12, 24).rotateX(-Math.PI / 2), flat(0xff4f5e), x, .012, z, false); a.receiveShadow = b.receiveShadow = false; });
    const [hx, hz] = XZ(L, L.s), hero = critter(R, 'bear', hx, 0, hz, hatNow()), bs = L.b.map(c => { const [x, z] = XZ(L, c); return crate(R, x, 0, z); });
    return { hero, sync(s, p) {
      const [x, z] = XZ(L, s.p); if (p && p.p !== s.p) { turn(hero, FACE[p.undo ? dirOf(L, s.p, p.p) : dirOf(L, p.p, s.p)]); }
      p ? walk(hero, x, z) : hero.position.set(x, 0, z);
      s.b.forEach((c, i) => { const [u, v] = XZ(L, c); p ? moveTo(bs[i], u, 0, v, .18, { ease: E.io }) : bs[i].position.set(u, 0, v); bs[i].ok(L.g.includes(c)); });
    } };
  },
  ice(L, R) {
    slab(R, L, 0xffffff, 0x4a86c9, .5);
    [...L.t].forEach((t, c) => { const [x, z] = XZ(L, c); TILE(R, L, c, 0xc4efff, 0xa9e2fb); if (t === '#') (x + z) % 3 ? rock(R, x, 0, z, 0x7c8fc4, 0xffffff, c) : pine(R, x, 0, z, .95); });
    const fs = L.f.map(c => { const [x, z] = XZ(L, c); return fish(R, x, .42, z); });
    const [hx, hz] = XZ(L, L.s), hero = critter(R, 'penguin', hx, 0, hz, hatNow());
    return { hero, spin: fs, sync(s, p) {
      const [x, z] = XZ(L, s.p);
      if (p) {
        const n = Math.abs(x - hero.position.x) + Math.abs(z - hero.position.z), dur = .08 + n * .075, a = hero.position.clone();
        if (p.p !== s.p) turn(hero, FACE[p.undo ? dirOf(L, s.p, p.p) : dirOf(L, p.p, s.p)]);
        tw(dur, k => { hero.position.set(a.x + (x - a.x) * k, 0, a.z + (z - a.z) * k); hero.rotation.z = Math.sin(k * Math.PI) * .12; }, { ease: E.lin });
        s.f.forEach((v, i) => { const f = fs[i]; if (v && !p.f[i]) f.scale.setScalar(1); if (!v && p.f[i]) { const [u, w] = XZ(L, L.f[i]), at = dur * (Math.abs(u - a.x) + Math.abs(w - a.z)) / (n || 1); tw(.35, k => { f.position.y = .42 + k; f.scale.setScalar(Math.max(.001, 1 - k)); }, { delay: at, done: () => { f.position.y = .42; } }); setTimeout(() => beep(880, .15, 'triangle', .1, 1400), at * 1000); } });
      } else { hero.position.set(x, 0, z); s.f.forEach((v, i) => fs[i].scale.setScalar(v ? 1 : .001)); }
    } };
  },
  tiles(L, R) {
    const ts = [...L.t].map((t, c) => { if (t === '0') return null; const [x, z] = XZ(L, c), g = G(R, x, 0, z); const m = box(g, 0xffffff, .9, .3, .9, 0, -.3, 0, .07); m.userData.c = c; box(g, 0xc64a78, .62, .22, .62, 0, -.5, 0, .08); g.m = m; return g; });
    const [hx, hz] = XZ(L, L.s), hero = critter(R, 'bunny', hx, 0, hz, hatNow());
    return { hero, sync(s, p) {
      const [x, z] = XZ(L, s.p); if (p && p.p !== s.p) turn(hero, FACE[p.undo ? dirOf(L, s.p, p.p) : dirOf(L, p.p, s.p)]);
      p ? walk(hero, x, z, .42) : hero.position.set(x, 0, z);
      ts.forEach((g, c) => { if (!g) return; const v = s.c[c]; if (v) g.m.material = toon(v === 2 ? 0xffd23f : 0xfff4f7);
        if (!p) { g.position.y = v ? 0 : -9; g.visible = !!v; } else if (!v && p.c[c]) tw(.55, k => { g.position.y = -7 * k; g.rotation.z = k * .8; g.rotation.x = k * .5; }, { ease: E.in, delay: .1, done: () => { g.visible = false; } }); else if (v && !p.c[c]) { g.visible = true; g.rotation.set(0, 0, 0); tw(.25, k => { g.position.y = -4 * (1 - k); }); } });
    } };
  },
  roll(L, R) {
    [...L.t].forEach((t, c) => { if (t === ' ') return; const [x, z] = XZ(L, c);
      if (c === L.g) { box(R, 0x14263f, .97, .06, .97, x, -.3, z, .02); [[0, -.44, 1], [0, .44, 1], [-.44, 0, 0], [.44, 0, 0]].forEach(([a, b, h]) => box(R, 0xffffff, h ? .97 : .1, .3, h ? .1 : .97, x + a, -.3, z + b, .03)); }
      else t === '~' ? TILE(R, L, c, 0xff8a3d, 0xff8a3d, -.2, .2) : TILE(R, L, c, 0xf3fff2, 0xcdf3dc); });
    const b = brick(R), pose = s => { b.position.set(s.x + (s.o === 1 ? .5 : 0), s.o ? .5 : 1, s.z + (s.o === 2 ? .5 : 0)); b.rotation.set(s.o === 2 ? Math.PI / 2 : 0, 0, s.o === 1 ? -Math.PI / 2 : 0); };
    return { hero: b, sync(s, p) {
      if (!p) return pose(s);
      const d = [0, 1, 2, 3].find(k => { const r = GAMES.roll.act(L, p, k); return r && r.x === s.x && r.z === s.z && r.o === s.o; }); if (d === undefined) return pose(s);
      const ex = p.x + (p.o === 1 ? 1 : 0), ez = p.z + (p.o === 2 ? 1 : 0), pv = V(d === 0 ? ex + .5 : d === 2 ? p.x - .5 : 0, 0, d === 1 ? ez + .5 : d === 3 ? p.z - .5 : 0), ax = [V(0, 0, -1), V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0)][d];
      const q0 = b.quaternion.clone(), p0 = b.position.clone().sub(pv), q = new THREE.Quaternion();
      tw(.24, k => { q.setFromAxisAngle(ax, k * Math.PI / 2); b.quaternion.copy(q).multiply(q0); b.position.copy(p0).applyQuaternion(q).add(pv); }, { ease: E.io, done: () => { if (GAMES.roll.won(L, s)) tw(.5, k => { b.position.y = 1 - 5 * k; if (k === 1) b.visible = false; }, { ease: E.in, delay: .1 }); } });
      b.visible = true;
    } };
  },
  lights(L, R) {
    slab(R, L, 0x3f7f6d, 0x3a2f63);
    const hs = [...L.t].map((t, c) => { const [x, z] = XZ(L, c); TILE(R, L, c, 0x57a07c, 0x4a9272); if (t === '#') { tree(R, x, 0, z, 1, 0x2f7f64); return null; } const h = house(R, x, 0, z); h.traverse(o => { o.userData.c = c; }); return h; });
    return { sync(s, p) { hs.forEach((h, i) => { if (!h) return; h.ok(s.on[i]); if (p && p.on[i] !== s.on[i]) pulse(h); }); }, bad: c => hs[c] && jiggle(hs[c]) };
  },
  pipes(L, R) {
    slab(R, L, 0x9b6a3f, 0x74482f);
    const FC = [0xff6b9d, 0xffffff, 0xff8a3d, 0xc77dff], ps = L.m.map((m, c) => {
      const [x, z] = XZ(L, c), g = G(R, x, 0, z), t = box(g, (x + z) % 2 ? 0x7ccc4e : 0x6cbf45, .95, .3, .95, 0, -.3, 0, .06); g.w = []; g.wave = [];
      const leaf = [0, 1, 2, 3].filter(d => m >> d & 1).length === 1;
      [0, 1, 2, 3].forEach(d => { if (!(m >> d & 1)) return; const a = G(g); a.rotation.y = -d * Math.PI / 2; box(a, 0xd8c9a8, .5, .06, .42, .24, -.005, 0, .02); g.w.push(box(a, 0xb39c78, .5, .05, .24, .24, .02, 0, .015)); });
      cyl(g, 0xd8c9a8, .24, .24, .055, 0, 0, 0); g.w.push(cyl(g, 0xb39c78, .15, .15, .076, 0, 0, 0));
      if (c === L.s) { const f = G(g); cyl(f, 0xe9eefc, .3, .34, .24, 0, 0, 0); cyl(f, 0x39b7f2, .24, .24, .26, 0, 0, 0); cyl(f, 0xe9eefc, .07, .1, .5, 0, 0, 0); ball(f, 0x7fd8ff, .15, 0, .56, 0); g.f = f; }
      else if (leaf) g.b = bloom(g, 0, .05, 0, FC[c % 4]);
      g.traverse(o => { o.userData.c = c; }); return g;
    });
    return { sync(s, p) {
      const wet = GAMES.pipes.wet(L, s);
      ps.forEach((g, c) => {
        const r = -s.q[c] * Math.PI / 2; p && p.q[c] !== s.q[c] ? turn(g, r) : !p && (g.rotation.y = r);
        g.w.forEach(m => { m.material = toon(wet[c] ? 0x39b7f2 : 0xb39c78); });
        if (g.b) { const v = wet[c] ? 1 : .45, a = g.b.h.scale.x; if (a !== v) p ? tw(.4, k => g.b.h.scale.setScalar(a + (v - a) * k), { ease: E.back }) : g.b.h.scale.setScalar(v); }
      });
    } };
  },
  rays(L, R) {
    slab(R, L, 0x3a2150, 0x2c183f);
    const ms = [], gs = {}; [...L.t].forEach((t, c) => { const [x, z] = XZ(L, c); TILE(R, L, c, 0x8a5aa6, 0x7c4e98);
      if (t === '#') rock(R, x, 0, z, 0xb58ac9, 0, c); if (t === '*') gs[c] = gem(R, x, 0, z); if (t === 'E') lamp(R, x, 0, z, L.d);
      if (t === 'm') { const m = ms[L.ms.indexOf(c)] = mirror(R, x, 0, z); m.traverse(o => { o.userData.c = c; }); } });
    const beam = G(R); beam.keep = true;
    return { spin: Object.values(gs), bad() {}, sync(s, p) {
      s.o.forEach((o, i) => { const r = o ? -Math.PI / 4 : Math.PI / 4; p && p.o[i] !== s.o[i] ? turn(ms[i].t, r) : !p && (ms[i].t.rotation.y = r); });
      const { path, hit, out } = GAMES.rays.trace(L, s); beam.clear();
      const pts = path.map(c => XZ(L, c)); if (out >= 0) { const e = pts[pts.length - 1]; pts.push([e[0] + DIRS[out][0] * .9, e[1] + DIRS[out][1] * .9]); }
      for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [u, v] = pts[i], w = Math.abs(u - a), h = Math.abs(v - b); [[.07, 0xfff7c2, 1], [.18, 0xff6bd6, .4]].forEach(([t, c, o]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w + t, t, h + t), flat(c, o)); m.position.set((a + u) / 2, .36, (b + v) / 2); beam.add(m); }); }
      for (const c in gs) gs[c].ok(hit.has(+c));
    } };
  },
  towers(L, R) {
    slab(R, L, 0x5fae57, 0x9b6a3f, .75);
    const n = L.w, cl = GAMES.towers.clues(L), ts = [], cur = Array(n * n).fill(0), caps = [];
    L.sol.forEach((v, c) => { const m = TILE(R, L, c, 0xfff1cf, 0xffe4ad); if (L.giv.includes(c)) m.material = toon(0xc9bfa6); });
    const sg = cl.map((k, i) => { const x = i < n ? n - .05 : i - n, z = i < n ? i : n - .05; cyl(R, 0x9a6238, .04, .04, .3, x, -.16, z, 8); return badge(R, k, '#fffdf6', '#2a2350', x, .3, z, .58); });
    return { bad: c => ts[c] && jiggle(ts[c]), sync(s, p) {
      const st = GAMES.towers.status(L, s); sg.forEach((b, i) => { b.material = numT(cl[i], ['#ff6b6b', '#fffdf6', '#7ddb5b'][st[i] + 1], '#2a2350'); });
      s.v.forEach((v, c) => {
        const [x, z] = XZ(L, c), r = z * n, dup = v && s.v.some((u, k) => k !== c && u === v && (k % n === x || (k / n | 0) === z));
        if (cur[c] !== v) { if (ts[c]) R.remove(ts[c]); ts[c] = null; if (v) { const t = ts[c] = tower(R, v, x, 0, z); t.traverse(o => { o.userData.c = c; }); if (p) tw(.25, k => t.scale.set(1, Math.max(.01, .4 + .6 * k), 1), { ease: E.back }); } cur[c] = v; }
        if (caps[c]) R.remove(caps[c]); caps[c] = v ? badge(R, v, dup ? '#ff6b6b' : '#ffffff', '#2a2350', x, v * .3 + .02, z, .34) : null; if (caps[c]) caps[c].userData.c = c;
      });
    } };
  },
  flow(L, R) {
    slab(R, L, 0xb8463f, 0x7f2f35);
    L.sol.flat().forEach(c => TILE(R, L, c, 0xffe9d6, 0xffdcc2));
    const pals = L.e.map((e, k) => e.map(c => { const [x, z] = XZ(L, c), g = pal(R, FLOWC[k], x, 0, z); g.rotation.y = .75; g.traverse(o => { o.userData.c = c; }); return g; }));
    const ways = G(R); ways.keep = true; let was = [];
    return { sync(s, p) {
      ways.clear();
      s.p.forEach((q, k) => q.forEach((c, i) => { const [x, z] = XZ(L, c); add(ways, cylG(.17, .17, .05, 20), FLOWC[k], x, .001, z, false); if (i) { const [u, v] = XZ(L, q[i - 1]); add(ways, boxG(Math.abs(u - x) + .3, .05, Math.abs(v - z) + .3, .02), FLOWC[k], (x + u) / 2, 0, (z + v) / 2, false); } }));
      const now = L.e.map((_, k) => GAMES.flow.linked(L, s, k)); if (p) now.forEach((v, k) => { if (v && !was[k]) pals[k].forEach(g => { tw(.4, t => { g.position.y = Math.sin(t * Math.PI) * .35; }, { ease: E.lin }); }); }); was = now;
    } };
  },
  garden(L, R) {
    slab(R, L, 0x7cc552, 0x8d5a34, .5);
    const it = [], cur = [...L.sol].map(() => 0), cl = GAMES.garden.clues(L), sg = cl.map((r, i) => r.map((n, k) => { const o = .02 + (r.length - 1 - k) * .58, x = i < L.h ? L.w + o : i - L.h, z = i < L.h ? i : L.h + o; return badge(R, n, '#fffdf6', '#2a2350', x, .12, z, .48); }));
    [...L.sol].forEach((_, c) => { const [x, z] = XZ(L, c); TILE(R, L, c, 0x9b6238, 0x8a5530); [-.24, 0, .24].forEach(k => { const m = box(R, 0x7a4728, .8, .04, .1, x, -.01, z + k, .015); m.userData.c = c; m.castShadow = false; }); });
    return { sync(s, p) {
      GAMES.garden.status(L, s).forEach((ok, i) => sg[i].forEach((b, k) => { b.material = numT(cl[i][k], ok ? '#7ddb5b' : '#fffdf6', '#2a2350'); }));
      s.v.forEach((v, c) => { if (cur[c] === v) return; cur[c] = v; if (it[c]) R.remove(it[c]); it[c] = null; if (!v) return; const [x, z] = XZ(L, c), g = it[c] = v === 1 ? carrot(R, x, .02, z) : G(R, x, 0, z); if (v === 2) ball(g, 0xd9dcee, .13, 0, .08, 0, 1.2, .7, 1); g.traverse(o => { o.userData.c = c; }); if (p) tw(.28, k => g.scale.setScalar(Math.max(.01, k)), { ease: E.back }); });
    } };
  },
  cars(L, R) {
    slab(R, L, 0xe9eefc, 0x4b5a85, .4); const zr = L.cars[0][1], n0 = L.cars[0][2];
    for (let c = 0; c < L.w * L.h; c++) TILE(R, L, c, 0x9aa7c7, 0x8f9dc0);
    box(R, 0x8f9dc0, 1.1, .3, .97, L.w - .02, -.295, zr, .05); [0, .32].forEach(k => [-1, 1].forEach(s => { const a = box(R, 0xffd23f, .34, .02, .1, L.w - .2 + k, .006, zr + s * .11, .008); a.rotation.y = s * .75; a.castShadow = false; }));
    const cs = L.cars.map(([x, z, n, d], i) => { const g = car(R, CARC[i % 12], n, d, x, 0, z); g.traverse(o => { o.userData.c = i; }); return g; }), ax = i => L.cars[i][3] ? 'z' : 'x';
    return { cars: cs, slide(i, v) { cs[i].position[ax(i)] = v; }, bad: i => cs[i] && pulse(cs[i]), sync(s, p) {
      s.a.forEach((v, i) => { const g = cs[i], k = ax(i), a = g.position[k]; if (Math.abs(a - v) < .001) return; p ? tw(.14, t => { g.position[k] = a + (v - a) * t; }) : (g.position[k] = v); });
      if (p && !p.undo && s.a[0] + n0 === L.w) { const a = s.a[0]; tw(.8, t => { cs[0].position.x = a + 3.2 * t; cs[0].position.y = t > .55 ? -(t - .55) * 9 : 0; }, { ease: E.in, delay: .15, done: () => { cs[0].visible = false; } }); }
    } };
  },
  donuts(L, R) {
    slab(R, L, 0xfff1df, 0xe08fae); const H = .21, xy = i => [i % L.w + (i >= L.w && L.c.length % 2 ? .5 : 0), i / L.w | 0], ps = [], st = L.c.map(() => []); let sel = -1;
    L.c.forEach((q, i) => { const [x, z] = xy(i), g = ps[i] = G(R, x, 0, z); cyl(g, i % 2 ? 0x9fe3d3 : 0xf7a8c9, .42, .45, .07, 0, 0, 0, 30); cyl(g, 0xc98a55, .05, .05, 1.02, 0, .07, 0, 12); ball(g, 0xffd23f, .08, 0, 1.1, 0); const hit = add(g, cylG(.45, .45, 1.1, 10), flat(0xffffff, .001), 0, 0, 0, false); g.traverse(o => { o.userData.c = i; }); hit.renderOrder = -1; });
    const top = i => { const m = st[i], c = m.length && m[m.length - 1].col; let n = 0; while (n < m.length && m[m.length - 1 - n].col === c) n++; return m.slice(m.length - n); };
    const lift = (i, up) => top(i).forEach(m => moveTo(m, m.position.x, m.home + (up ? .32 : 0), m.position.z, .12));
    return { select(i) { if (sel >= 0) lift(sel, false); sel = i; if (i >= 0) lift(i, true); }, bad: i => ps[i] && jiggle(ps[i]), sync(s, p) {
      sel = -1; const from = p ? s.c.findIndex((q, i) => q.length < st[i].length) : -1, to = p ? s.c.findIndex((q, i) => q.length > st[i].length) : -1;
      if (from >= 0 && to >= 0) { const n = st[from].length - s.c[from].length, mv = st[from].splice(st[from].length - n).reverse(), [x, z] = xy(to); mv.forEach((m, k) => { const a = m.position.clone(), y = .13 + st[to].length * H; st[to].push(m); m.home = y; tw(.34, t => { m.position.set(a.x + (x - a.x) * t, a.y + (y - a.y) * t + Math.sin(t * Math.PI) * 1.25, a.z + (z - a.z) * t); }, { ease: E.io, delay: k * .07 }); m.traverse(o => { o.userData.c = to; }); }); }
      else if (from < 0 && to < 0 && p) return;
      else { st.flat().forEach(m => R.remove(m)); s.c.forEach((q, i) => { const [x, z] = xy(i); st[i] = q.map((c, k) => { const m = donut(R, c, x, .13 + k * H, z); m.home = .13 + k * H; m.col = c; m.traverse(o => { o.userData.c = i; }); return m; }); }); }
    } };
  },
};

/* ---------- Карта островов ---------- */
const HUB = [['tiles', -2, 0], ['push', -1, -1], ['ice', 0, -2], ['cars', -1, 0], ['roll', 0, -1], ['garden', -1, 1], ['towers', 1, -1], ['flow', 0, 1], ['lights', 1, 0], ['rays', 0, 2], ['donuts', 1, 1], ['pipes', 2, 0]];
const GAP = 4.5;
// На узком экране острова стоят зигзагом: один, пара, один. Колонка и ряд считаются на экране.
const TALL = { push: [0, 0], ice: [-1, 1], tiles: [1, 1], roll: [0, 2], lights: [-1, 3], cars: [1, 3], base: [0, 4], rays: [-1, 5], towers: [1, 5], flow: [0, 6], garden: [-1, 7], donuts: [1, 7], pipes: [0, 8] };
let tall = false;
const spot = (id, x, z) => { if (!tall) return [x, z]; const [c, r] = TALL[id]; return [(r + c) / 2, (r - c) / 2]; };
const DIO = {
  push(g) { critter(g, 'bear', .1, 0, .55).rotation.y = .7; crate(g, -.65, 0, -.6); crate(g, .2, 0, -.7); crate(g, -.25, .76, -.65).ok(1); tree(g, 1, 0, -.9); crate(g, -.8, 0, .6).ok(1); },
  ice(g) { critter(g, 'penguin', .35, 0, .5).rotation.y = .6; pine(g, -.8, 0, -.8, 1.2); pine(g, .1, 0, -1, .9); rock(g, 1, 0, -.6, 0x7c8fc4); fish(g, -.65, .4, .6); },
  tiles(g) { [[-.8, -.7, 0], [.1, -.7, .1], [1, -.7, .25], [-.8, .2, .1], [.1, .2, .35], [-.8, 1, 0], [1, .9, .1]].forEach(([x, z, y], i) => box(g, i % 3 ? 0xfff4f7 : 0xffd23f, .78, .22, .78, x, y, z, .06)); critter(g, 'bunny', .1, .57, .2).rotation.y = .7; },
  roll(g) { [-.95, 0, .95].forEach((x, i) => [-.95, 0, .95].forEach((z, j) => (i + j) % 3 !== 1 && box(g, (i + j) % 2 ? 0xcdf3dc : 0xf3fff2, .88, .16, .88, x, 0, z, .04))); const b = brick(g); b.position.set(0, .98, 0); b.scale.setScalar(.82); },
  lights(g) { [[-.7, -.7, 1], [.5, -.8, 0], [-.8, .6, 1], [.55, .45, 1]].forEach(([x, z, v]) => { const h = house(g, x, 0, z); h.scale.setScalar(1.15); h.ok(v); }); tree(g, 1.15, 0, -.1, .7, 0x2f7f64); },
  pipes(g) { box(g, 0xd8c9a8, 2.6, .05, .5, 0, 0, 0, .02); box(g, 0x39b7f2, 2.5, .06, .3, 0, .01, 0, .02); box(g, 0xd8c9a8, .5, .05, 1.4, 0, 0, .65, .02); box(g, 0x39b7f2, .3, .062, 1.3, 0, .01, .65, .02); cyl(g, 0xe9eefc, .42, .48, .3, 0, 0, 0); cyl(g, 0x39b7f2, .34, .34, .33, 0, 0, 0); cyl(g, 0xe9eefc, .09, .12, .75, 0, 0, 0); ball(g, 0x7fd8ff, .2, 0, .82, 0); bloom(g, -.9, 0, .7, 0xff6b9d); bloom(g, .8, 0, .85, 0xc77dff); bloom(g, .9, 0, -.8, 0xff8a3d); tree(g, -.8, 0, -.85, .9); },
  rays(g) { lamp(g, -.95, 0, .6, 0); mirror(g, .85, 0, .6).t.rotation.y = Math.PI / 4; const k = gem(g, .85, 0, -.75); k.ok(1); k.scale.setScalar(1.3); [[.07, 0xfff7c2, 1], [.18, 0xff6bd6, .4]].forEach(([t, c, o]) => { add(g, new THREE.BoxGeometry(1.8, t, t), flat(c, o), -.05, .36, .6, false); add(g, new THREE.BoxGeometry(t, t, 1.35), flat(c, o), .85, .36, -.08, false); }); rock(g, -.7, 0, -.7, 0xb58ac9, 0); },
  towers(g) { [[-.8, -.8, 5], [0, -.8, 3], [.8, -.8, 4], [-.8, 0, 2], [0, 0, 1], [-.8, .8, 4], [.8, .1, 2], [.1, .8, 3], [.85, .85, 1]].forEach(([x, z, n]) => tower(g, n, x, 0, z)); },
  flow(g) { [[-1, 0], [-1, 1], [0, 1]].forEach(([x, z], i, a) => { cyl(g, FLOWC[1], .17, .17, .05, x * .85, 0, z * .85); if (i) box(g, FLOWC[1], Math.abs(x - a[i - 1][0]) * .85 + .3, .05, Math.abs(z - a[i - 1][1]) * .85 + .3, (x + a[i - 1][0]) * .425, 0, (z + a[i - 1][1]) * .425, .02); }); box(g, FLOWC[0], 1.9, .05, .3, .1, 0, -.85, .02); [[1, -.85, 0, 0], [1, .9, 0, -.85], [1, 0, 0, .85], [0, -.85, 0, -.85]].forEach(([k, x, y, z], i) => { if (i === 1) { pal(g, FLOWC[0], .95, 0, -.85).rotation.y = .75; return; } const m = pal(g, FLOWC[k], x, y, z); m.rotation.y = .75; m.scale.setScalar(1.25); }); tree(g, .95, 0, .5, .8); },
  garden(g) { [-.85, 0, .85].forEach((z, i) => { box(g, 0x8a5530, 2.5, .12, .6, 0, 0, z, .05); [-.9, -.3, .3, .9].forEach((x, k) => (i + k) % 3 && carrot(g, x, .12, z).scale.setScalar(1.15)); }); },
  cars(g) { box(g, 0x8f9dc0, 2.8, .03, 2.8, 0, 0, 0, .01); [-.7, 0, .7].forEach(x => box(g, 0xffffff, .06, .02, 1.1, x, .025, -.75, .008)); car(g, CARC[0], 2, 0, -.6, .03, .7); car(g, CARC[1], 2, 1, -1.05, .03, -1.15); car(g, CARC[2], 2, 1, .35, .03, -1.15); },
  donuts(g) { [[-.75, -.6, [0, 0, 2]], [.55, -.75, [1, 1, 1, 1]], [-.65, .75, [3]], [.7, .5, [2, 0, 3]]].forEach(([x, z, q]) => { cyl(g, 0xf7a8c9, .5, .54, .08, x, 0, z); cyl(g, 0xc98a55, .05, .05, 1.15, x, .08, z, 12); ball(g, 0xffd23f, .08, x, 1.25, z); q.forEach((c, i) => donut(g, c, x, .16 + i * .25, z).scale.setScalar(1.2)); }); },
};
const TOP = { push: 0xffd394, ice: 0xdaf5ff, tiles: 0xf2789b, roll: 0x2fae8f, lights: 0x3f7f6d, pipes: 0x7ccc4e, rays: 0x8a5aa6, towers: 0xffe4ad, flow: 0xffcdb0, garden: 0x7cc552, cars: 0xb9c4dd, donuts: 0xfff1df };
let isl = {}, beacon;
let hubHero = null;
// me: профиль игрока, count(id): сколько уровней решено на острове
const buildHub = (R, me, count) => {
  isl = {};
  const base = (x, z, c, s) => {
    const g = G(R, x * GAP, 0, z * GAP);
    box(g, c, s, .35, s, 0, -.35, 0, .16); box(g, 0xc98a55, s - .25, .5, s - .25, 0, -.8, 0, .2);
    [[s + 1, .22], [s + .45, .4]].forEach(([w, o], i) => { const f = add(g, boxG(w, .04, w, .02), flat(0xffffff, o), 0, -.86 + i * .02, 0, false); f.renderOrder = i; }); return g;
  };
  HUB.forEach(([id, x, z]) => { const g = isl[id] = base(...spot(id, x, z), TOP[id], 3.1); DIO[id](g); g.traverse(o => { o.userData.id = id; }); if (count(id) === 6) { cyl(g, 0x9a6238, .04, .04, 1.9, -1.35, 0, -1.35, 8); box(g, 0xff4f5e, .7, .42, .04, -.98, 1.42, -1.35, .015); } });
  const isle = base(...spot('base', 0, 0), 0x8fd45a, 3), c = G(isle), lit = IDS.filter(i => count(i) === 6).length;
  c.scale.setScalar(.74); cyl(c, 0xd9dcee, 1, 1.12, .3, 0, 0, 0); [0, 1, 2, 3, 4].forEach(i => cyl(c, i % 2 ? 0xff5d5d : 0xffffff, .66 - i * .055, .715 - i * .055, .5, 0, .3 + i * .5, 0)); cyl(c, 0x3d4682, .62, .62, .1, 0, 2.8, 0);
  cyl(c, flat(lit ? 0xffe45c : 0x9fb2d6), .33, .33, .45, 0, 2.9, 0); cyl(c, 0xff5d5d, .02, .5, .4, 0, 3.35, 0); ball(c, 0xffd23f, .09, 0, 3.8, 0);
  IDS.forEach((id, i) => { const a = i * Math.PI / 6; ball(c, count(id) === 6 ? flat(0xffe45c) : 0x7f88ad, .11, Math.cos(a) * 1.05, .38, Math.sin(a) * 1.05); });
  tree(c, -1.35, 0, .2, .8); tree(c, .3, 0, -1.45, .75);
  if (me) { const h = critter(isle, me.ava, .75, 0, 1.05, me.hat); h.rotation.y = .5; h.scale.setScalar(1.15); hubHero = h; }
  beacon = null; if (lit) { beacon = G(c, 0, 3.1, 0); [0, Math.PI].forEach(r => { const b = add(beacon, new THREE.CylinderGeometry(.75, .16, 4, 20, 1, true).rotateZ(-Math.PI / 2).translate(2.2, 0, 0), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false); b.rotation.y = r; }); }
};

/* ---------- Камера ---------- */
let bounds, pts, pad = { t: 120, b: 30 };
const fit = () => {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
  if (!bounds) return;
  const [a, b] = bounds, m = a.clone().add(b).multiplyScalar(.5); cam.position.copy(m).add(V(30, 33, 30)); cam.lookAt(m); cam.updateMatrixWorld();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const q of pts || [0, 1, 2, 3, 4, 5, 6, 7].map(i => V(i & 1 ? a.x : b.x, i & 2 ? a.y : b.y, i & 4 ? a.z : b.z))) { const p = q.clone().applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const ah = Math.max(140, h - pad.t - pad.b), s = Math.min((w - 24) / (x1 - x0), ah / (y1 - y0), 105);
  cam.left = (x0 + x1) / 2 - w / 2 / s; cam.right = cam.left + w / s; cam.top = (y0 + y1) / 2 + (pad.t + ah / 2) / s; cam.bottom = cam.top - h / s; cam.updateProjectionMatrix();
  sun.target.position.copy(m); sun.position.copy(m).add(V(-7, 16, 9)); pins();
};
const pins = () => { if (!$('pins').children.length) return; for (const b of $('pins').children) { const g = isl[b.dataset.id], over = b.dataset.id === (tall ? 'roll' : 'push'), p = V(g.position.x + (over ? -.1 : 1.5), -.5, g.position.z + 1.5).project(cam), r = b.offsetWidth / 2 + 4; b.style.transform = `translate(${Math.max(r, Math.min(innerWidth - r, (p.x + 1) / 2 * innerWidth))}px,${(1 - p.y) / 2 * innerHeight}px) translate(-50%,-55%)`; } };

/* ---------- Портреты для меню: рендерим героя в картинку ---------- */
const portrait = memo((kind, wear) => {
  const s = new THREE.Scene(), l = new THREE.DirectionalLight(0xfff2d8, .55), c = new THREE.OrthographicCamera(-.57, .57, .68, -.46, .1, 20), n = 176;
  l.position.set(-3, 5, 6); s.add(new THREE.HemisphereLight(0xffffff, 0xb9a6d8, .65), l); critter(s, kind, 0, 0, 0, wear).rotation.y = .35;
  c.position.set(0, 2.6, 6); c.lookAt(0, .55, 0); renderer.setPixelRatio(1); renderer.setSize(n, n, false); renderer.render(s, c);
  const o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').drawImage(renderer.domElement, 0, 0); fit(); renderer.render(scene, cam); return o.toDataURL();
});
