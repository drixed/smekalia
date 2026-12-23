// Звуки и музыка: всё синтезируется на лету, аудиофайлов нет.
/* ---------- Звук ---------- */
let ac;
const beep = (f, d = .12, type = 'triangle', v = .12, to = f, at = 0) => {
  const k = v * Store.S.set.sfx; if (k < .001) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(k, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) { /* без звука игра работает */ }
};
const SND = {
  push: () => beep(190, .1, 'triangle', .16, 130), ice: () => beep(900, .25, 'sine', .07, 420), tiles: () => beep(420, .12, 'sine', .14, 700), roll: () => beep(150, .13, 'triangle', .22, 80),
  lights: () => beep(640, .12, 'triangle', .1, 900), pipes: () => beep(330, .12, 'sine', .14, 520), rays: () => beep(1100, .14, 'sine', .07, 1500), towers: () => beep(260, .08, 'square', .05, 330),
  flow: () => beep(520, .07, 'sine', .07, 640), garden: () => beep(300, .1, 'triangle', .13, 480), cars: () => beep(120, .16, 'sawtooth', .05, 170), donuts: () => beep(480, .1, 'sine', .13, 380),
  coin: () => [988, 1319].forEach((f, i) => beep(f, .16, 'square', .04, f, i * .07)), star: i => beep(660 * 1.25 ** i, .22, 'triangle', .14), tick: () => beep(1000, .04, 'square', .04),
  no: () => beep(140, .14, 'square', .05, 95), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, .25, 'triangle', .13, f, i * .09)),
};

/* ---------- Музыка: калимба на пентатонике, мелодия сочиняется случайно ---------- */
const Music = (() => {
  const SCALE = [0, 2, 4, 7, 9]; let next = 0, step = 0, deg = 5, root = 262, on = false;
  const note = (f, at, d, v, type = 'sine') => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + d + .02);
  };
  const hz = d => root * 2 ** ((SCALE[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);
  setInterval(() => {
    const v = Store.S.set.mus * .16; if (!on || !ac || ac.state !== 'running' || document.hidden || v < .001) { next = 0; return; }
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .4) {
      const s = step % 32;
      if (s % 8 === 0) note(hz([0, 3, 1, 2][s / 8 | 0] - 5), next, 1.7, v * .9, 'triangle');
      if (s % 2 === 0 && Math.random() < .62) { deg = Math.max(1, Math.min(10, deg + Math.floor(Math.random() * 5) - 2)); note(hz(deg), next, .8, v); note(hz(deg) * 3, next, .16, v * .2); }
      if (s % 8 === 4) note(hz(deg - 3), next, .6, v * .45);
      next += .21; step++;
    }
  }, 120);
  return { start() { on = true; beep(20, .01, 'sine', .002); if (!ac && Store.S.set.mus) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* нет звука */ } if (ac && ac.state === 'suspended') ac.resume(); }, key(i) { root = 220 * 2 ** ((i * 5 % 12) / 12); } };
})();
