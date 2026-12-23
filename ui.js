// Окна меню: профиль, рейтинг, награды, шапки, настройки. Общая таблица рекордов.
const P = () => Store.S.cur;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const plural = (n, a, b, c) => { const d = n % 100, e = n % 10; return `${n} ${d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c}`; };
const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ICON = {
  star: '<svg class="fill" viewBox="0 0 24 24"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3-5.5-3-5.5 3 1-6.3L3 9.7l6.200-.9z"/></svg>',
  coin: '<svg class="fill coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3"/></svg>',
};
const ava = (p, cls = '') => `<img class="ava ${cls}" alt="" src="${portrait(p.ava, p.hat || '')}">`;
const toast = (t, icon = '') => { const d = document.createElement('div'); d.innerHTML = icon; d.append(t); $('toasts').append(d); setTimeout(() => d.remove(), 3600); };
const celebrate = a => { a.ach.forEach(n => toast(`Награда: ${n}`, ICON.star)); if (a.rank) toast(`Новый ранг: ${a.rank}!`, ICON.star); };

/* ---------- Общая таблица: на сайте Firebase, на странице Claude её собственная база ---------- */
const Online = (() => {
  // Это открытые данные сайта, а не секрет: записи защищены правилами из firestore.rules
  const FIREBASE = { projectId: 'smekalia-da90', appId: '1:428286773019:web:2f622a8c6a2f164ac335be', apiKey: 'AIzaSyD63imxmzhBxE1X-rb5uOFo5ZToyrn8-Ug', authDomain: 'smekalia-da90.firebaseapp.com' };
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
  let ready = null, timer = 0;
  const limit = (pr, ms = 10000) => Promise.race([pr, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const line = p => ({ name: p.name, ava: p.ava, hat: p.hat, rating: Store.rating(p), stars: Store.starsOf(p), mar: p.mar });
  const inClaude = async () => {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = db && user && await user.id(); if (!id) return null;
    return { push: p => db.doc('scores/' + id).set(line(p)), drop: () => db.doc('scores/' + id).delete(), top: async () => (await db.collection('scores').orderBy('rating', 'desc').limit(50).get()).docs.map(d => [d.id === id, d.data()]) };
  };
  const onSite = async () => {
    const [A, U, F] = await Promise.all(['app', 'auth', 'firestore-lite'].map(m => import(SDK + m + '.js'))), app = A.initializeApp(FIREBASE), auth = U.getAuth(app), db = F.getFirestore(app);
    await auth.authStateReady(); const key = p => auth.currentUser.uid + '_' + p.id, ref = p => F.doc(db, 'scores', key(p));
    return {
      // Скрытый номер игрока появляется только у тех, кто сам включил общую таблицу
      push: async p => { if (!auth.currentUser) await U.signInAnonymously(auth); await F.setDoc(ref(p), { ...line(p), at: F.serverTimestamp() }); },
      drop: async p => { if (auth.currentUser) await F.deleteDoc(ref(p)); },
      top: async () => (await F.getDocs(F.query(F.collection(db, 'scores'), F.orderBy('rating', 'desc'), F.limit(50)))).docs.map(d => [!!auth.currentUser && !!P() && d.id === key(P()), d.data()]),
    };
  };
  const open = () => ready = ready || (window.claude && window.claude.use ? inClaude() : onSite()).catch(e => { ready = null; throw e; });
  const push = async p => { const o = await limit(open()); if (!o) return false; await limit(o.push(p)); return true; };
  return {
    push,
    later() { const p = P(); if (!p || !p.online) return; clearTimeout(timer); timer = setTimeout(() => push(p).catch(() => {}), 1500); },
    async drop(p) { clearTimeout(timer); const o = await limit(open()); if (o) await limit(o.drop(p)); },
    async top() {
      const o = await limit(open()); if (!o) return null; const n = v => Math.max(0, Math.floor(+v) || 0);
      return (await limit(o.top())).map(([me, v]) => ({ me, name: Store.cleanName((v || {}).name) || 'Игрок', ava: AVATARS.includes(v.ava) ? v.ava : 'penguin', hat: HATS.some(h => h[0] === v.hat) ? v.hat : '', rating: n(v.rating), stars: n(v.stars) }));
    },
  };
})();

/* ---------- Окна ---------- */
let sheetId = '', boardTab = 'local', formAva = 'penguin';
const sheet = $('sheet');
const openSheet = (id, focus) => {
  sheetId = id; const v = SHEETS[id](); $('sh').textContent = v.title; $('sb').innerHTML = v.html; $('sx').hidden = !!v.must; if (!sheet.open) sheet.showModal(); $('sb').scrollTop = 0;
  if (v.after) v.after(); const f = focus && $(focus); if (f) f.focus();
};
const closeSheet = () => { if (sheet.open) sheet.close(); };
const row = (p, i, me) => `<li class="${me ? 'me' : ''}"><b>${i + 1}</b>${ava(p)}<span><strong>${esc(p.name)}</strong><small>${Store.rank(p.rating).name}, ${plural(p.stars, 'звезда', 'звезды', 'звёзд')}</small></span><em>${p.rating}</em></li>`;
const heroForm = (btn, name = '') => `<form id="heroForm"><label for="heroName">Имя</label><input id="heroName" maxlength="16" autocomplete="off" required value="${esc(name)}" placeholder="Например, Пончик">
  <fieldset><legend>Герой</legend><div class="grid heroes">${AVATARS.map(a => `<label><input type="radio" name="ava" id="ava-${a}" value="${a}" ${a === formAva ? 'checked' : ''}><img alt="${{ penguin: 'Пингвин', bear: 'Мишка', bunny: 'Зайчик', cat: 'Кот', frog: 'Лягушонок', fox: 'Лисёнок' }[a]}" src="${portrait(a, '')}"></label>`).join('')}</div></fieldset><button class="go">${btn}</button></form>`;

const SHEETS = {
  hello: () => { formAva = 'penguin'; return { title: 'Кто играет?', must: !P(), html: heroForm('Начать приключение') }; },
  edit: () => { formAva = P().ava; return { title: 'Изменить героя', html: heroForm('Сохранить', P().name) }; },
  profile: () => {
    const p = P(), r = Store.rating(p), k = Store.rank(r), st = p.stat;
    return { title: 'Профиль', html: `<div class="hero">${ava(p, 'big')}<div><h3>${esc(p.name)}</h3><p>${k.name}</p><div class="barline"><i style="width:${Math.round(k.k * 100)}%"></i></div><small>${k.next ? `Рейтинг ${r}, до следующего ранга ещё ${k.next - r}` : `Рейтинг ${r}, высший ранг`}</small></div></div>
      <dl class="stats"><div><dt>Уровни</dt><dd>${Store.totalSolved(p)} из 72</dd></div><div><dt>Звёзды</dt><dd>${Store.starsOf(p)} из 216</dd></div><div><dt>Монеты</dt><dd>${p.coins}</dd></div><div><dt>Дней подряд</dt><dd>${Store.streak(p)}</dd></div><div><dt>Марафон</dt><dd>${p.mar}</dd></div><div><dt>В игре</dt><dd>${st.time < 3600 ? Math.round(st.time / 60) + ' мин' : (st.time / 3600).toFixed(1).replace('.', ',') + ' ч'}</dd></div></dl>
      <div class="btns"><button data-do="open:edit">Изменить героя</button><button data-do="open:hats">Шапки</button></div>
      <h3>Игроки на этом устройстве</h3><ul class="players">${Store.S.list.map(q => `<li><button data-do="use:${q.id}" ${q === p ? 'aria-current="true"' : ''}>${ava(q)}<span>${esc(q.name)}</span>${q === p ? ICON.check : ''}</button></li>`).join('')}</ul>
      <div class="btns">${Store.S.list.length < 12 ? '<button data-do="open:hello">Добавить игрока</button>' : ''}<button class="danger" data-do="del" data-sure="Точно удалить?">Удалить профиль ${esc(p.name)}</button></div>` };
  },
  top: () => {
    const l = Store.S.list.map(p => ({ p, name: p.name, ava: p.ava, hat: p.hat, rating: Store.rating(p), stars: Store.starsOf(p) })).sort((a, b) => b.rating - a.rating), on = boardTab === 'online';
    return { title: 'Рейтинг', html: `<div class="tabs"><button data-do="tab:local" aria-pressed="${!on}">Это устройство</button><button data-do="tab:online" aria-pressed="${on}">Общий</button></div>
      <ol class="board" id="board">${on ? '<li class="note">Загружаю таблицу…</li>' : l.map((q, i) => row(q, i, q.p === P())).join('')}</ol>
      ${on ? `<label class="switch"><input type="checkbox" id="online" ${P().online ? 'checked' : ''}><span>Показывать меня в общей таблице<small>Имя, герой и рейтинг увидят все, кто открывает игру</small></span></label>` : '<p class="note">Рейтинг растёт за звёзды, задания дня, рекорд марафона и награды. Чем дальше уровень, тем дороже его звёзды.</p>'}`,
      after: on ? loadBoard : null };
  },
  ach: () => ({ title: `Награды: ${P().ach.length} из ${Store.ACH.length}`, html: `<ul class="ach">${Store.ACH.map(([id, n, d]) => { const y = P().ach.includes(id); return `<li class="${y ? 'yes' : ''}">${y ? ICON.star : ICON.lock}<span><strong>${n}</strong><small>${d}</small></span></li>`; }).join('')}</ul><p class="note">За каждую награду дают 20 монет и 25 очков рейтинга.</p>` }),
  hats: () => ({ title: 'Шапки', html: `<p class="purse">${ICON.coin} ${plural(P().coins, 'монета', 'монеты', 'монет')}</p><ul class="grid hats">${HATS.map(([id, n, c]) => { const has = P().hats.includes(id), on = P().hat === id; return `<li class="${on ? 'on' : ''}"><img alt="" src="${portrait(P().ava, id)}"><strong>${n}</strong><button data-do="hat:${id}" ${on || (!has && P().coins < c) ? 'disabled' : ''}>${on ? 'Надето' : has ? 'Надеть' : `${ICON.coin} ${c}`}</button></li>`; }).join('')}</ul><p class="note">Монеты дают за новые звёзды, задания дня, марафон и награды. Шапку носят все герои игры.</p>` }),
  mar: () => ({ title: 'Марафон', html: `<p>Три минуты, случайные головоломки с разных островов. Чем больше решишь, тем сложнее следующие.</p><ul class="rules"><li>Пропустить головоломку: минус 10 секунд</li><li>Подсказка: минус 15 секунд</li><li>За каждую решённую: 2 монеты</li></ul><p class="purse">${ICON.star} Твой рекорд: ${P().mar}</p><button class="go" data-do="marathon">Старт</button>` }),
  set: () => { const s = Store.S.set, sw = (k, t, d) => `<label class="switch"><input type="checkbox" id="set-${k}" ${s[k] ? 'checked' : ''}><span>${t}<small>${d}</small></span></label>`; return { title: 'Настройки', html: `
      <label class="range" for="set-sfx">Звуки<input type="range" id="set-sfx" min="0" max="1" step=".05" value="${s.sfx}"></label><label class="range" for="set-mus">Музыка<input type="range" id="set-mus" min="0" max="1" step=".05" value="${s.mus}"></label>
      ${sw('shadow', 'Тени', 'Выключи, если игра подтормаживает')}${sw('calm', 'Меньше анимации', 'Без конфетти и плавных движений')}
      <fieldset><legend>Кнопки-стрелки</legend><div class="tabs">${[['right', 'Справа'], ['left', 'Слева'], ['off', 'Скрыть']].map(([v, t]) => `<button data-do="pad:${v}" aria-pressed="${s.pad === v}">${t}</button>`).join('')}</div></fieldset>
      <h3>Клавиши</h3><p class="note">Стрелки или WASD: ход. Z: назад. R: заново. H: подсказка. Esc: к островам.</p>
      ${P() ? `<h3>Перенос на другое устройство</h3><p class="note">Скопируй код профиля и вставь его в этом же окне на другом устройстве.</p><div class="btns"><button data-do="copy">Скопировать код</button></div><label for="code">Код профиля</label><textarea id="code" rows="2" spellcheck="false" autocomplete="off"></textarea><div class="btns"><button data-do="import">Загрузить профиль</button></div><p id="codeMsg" class="note" role="status"></p>` : ''}` }; },
};
const loadBoard = async () => {
  let l; try { l = await Online.top(); } catch (e) { l = undefined; }
  const b = $('board'); if (!b || sheetId !== 'top' || boardTab !== 'online') return;
  b.innerHTML = l === null ? '<li class="note">Чтобы открыть общую таблицу, войди в аккаунт Claude.</li>' : !l ? '<li class="note">Таблица не загрузилась. Проверь интернет и открой её ещё раз.</li>' : l.length ? l.map((p, i) => row(p, i, p.me)).join('') : '<li class="note">Здесь пока пусто. Включи переключатель ниже и стань первым.</li>';
  if (l === null) { const o = $('online'); if (o) o.closest('label').hidden = true; }
};

const applySettings = () => { const s = Store.S.set; calm = prefersCalm || s.calm; sun.castShadow = s.shadow; document.body.dataset.pad = s.pad; };
const DO = {
  open: id => openSheet(id), tab: t => { boardTab = t; openSheet('top'); }, use: id => { Store.S.cur = Store.S.list.find(p => p.id === id) || P(); Store.save(); showHub(); openSheet('profile'); },
  del: () => { if (P().online) Online.drop(P()).catch(() => {}); Store.remove(P().id); showHub(); openSheet(P() ? 'profile' : 'hello'); },
  hat: id => { const p = P(); if (p.hats.includes(id)) p.hat = id; else { const a = Store.buy(p, id); if (!a) return; SND.coin(); celebrate(a); } Store.save(); Online.later(); if (!cur) showHub(); openSheet('hats'); },
  marathon: () => { closeSheet(); startMarathon(); }, pad: v => { Store.S.set.pad = v; Store.save(); applySettings(); openSheet('set'); if (cur) resize(); },
  copy: async () => { const c = Store.exportCode(P()); $('code').value = c; try { await navigator.clipboard.writeText(c); $('codeMsg').textContent = 'Код скопирован.'; } catch (e) { $('code').select(); $('codeMsg').textContent = 'Код в поле выше: скопируй его вручную.'; } },
  import: () => { const had = Store.S.list.map(p => p.id), p = Store.importCode($('code').value); if (!p) { $('codeMsg').textContent = 'Код не подошёл. Скопируй его целиком, без лишних символов.'; return; } if (!had.includes(p.id)) { p.online = false; Store.save(); } showHub(); openSheet('profile'); toast(`Профиль загружен: ${p.name}`); },
};
sheet.addEventListener('click', e => {
  if (e.target === sheet) { if (!$('sx').hidden) closeSheet(); return; }
  const b = e.target.closest('[data-do]'); if (!b) return; e.preventDefault();
  if (b.dataset.sure && !b.dataset.armed) { b.dataset.armed = 1; b.textContent = b.dataset.sure; return; }
  const [k, v] = b.dataset.do.split(':'); DO[k](v);
});
$('sx').onclick = closeSheet;
sheet.addEventListener('cancel', e => { if ($('sx').hidden) e.preventDefault(); });
sheet.addEventListener('submit', e => {
  e.preventDefault(); const name = Store.cleanName($('heroName').value), a = (sheet.querySelector('[name=ava]:checked') || {}).value; if (!name) { $('heroName').value = ''; $('heroName').reportValidity(); return; }
  if (sheetId === 'edit') { Object.assign(P(), { name, ava: a }); Store.save(); Online.later(); showHub(); openSheet('profile'); } else { Store.create(name, a); Music.start(); closeSheet(); showHub(); toast(`Привет, ${name}! Выбирай любой остров`); }
});
sheet.addEventListener('input', e => { const k = e.target.id, s = Store.S.set; if (k === 'set-sfx') s.sfx = +e.target.value; if (k === 'set-mus') { s.mus = +e.target.value; Music.start(); } Store.save(); });
sheet.addEventListener('change', async e => {
  const k = e.target.id, s = Store.S.set; if (k === 'set-sfx') SND.towers(); if (k === 'set-shadow') s.shadow = e.target.checked; if (k === 'set-calm') s.calm = e.target.checked; applySettings(); Store.save();
  if (k === 'online') { const p = P(), on = e.target.checked; e.target.disabled = true; try { if (on) { if (!await Online.push(p)) throw new Error('no db'); } else await Online.drop(p); p.online = on; Store.save(); } catch (err) { toast('Не получилось связаться с общей таблицей'); } if (sheetId === 'top') openSheet('top'); }
});
