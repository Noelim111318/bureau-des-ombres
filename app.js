/* Le Bureau des ombres trouvées — écran, doigt, bulles et animations.
 * Les règles sont dans game.js, l'histoire dans data.js, le dessin dans art.js.
 */
(function () {
  'use strict';
  var APP_VERSION = 'v1.0.0';
  const E = window.AppEngine, D = window.APP_DATA, Art = window.Art, Son = window.Son, A = window.Aventure.create(D);
  const $ = (id) => document.getElementById(id);

  E.boot({ id: 'le-bureau-des-ombres-trouvees', version: APP_VERSION, updateWhen: true, install: { snoozeDays: 7 } });

  /* ---------------------------------------------------------------- État */
  let s = null, room = '', busy = false, sel = null, reveal = false, tok = 0, tap = null, fade = 0, talker = null;
  let started = 0, spent = 0, session = 0; // session : un script d'une partie quittée s'arrête
  const act = { odile: { x: 0, y: 0, dir: 1, f: 0 }, ombre: { x: 0, y: 0, dir: 1, f: 0 } };
  const npcs = { bureau: [], cafe: [['soizic', 297, 108], ['chat', 174, 134]], quai: [['theodule', 445, 150], ['goeland', 347, 40]], phare: [['barnabe', 304, 143]] };
  const COLOR = { odile: '#ffd873', ombre: '#c3b2ff', soizic: '#ffa387', theodule: '#9cc8ff', barnabe: '#bdf0e0', goeland: '#ffffff' };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const typo = (t) => t.replace(/'/g, '’').replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/\.\.\./g, '…');

  function save() {
    for (const w in act) s.pos[w] = [Math.round(act[w].x), Math.round(act[w].y)];
    spent += Date.now() - started; started = Date.now();
    E.store.save('partie', s); E.store.save('temps', spent);
  }

  /* ------------------------------------------------------------- Affichage */
  const cv = $('view'), cx = cv.getContext('2d'), stage = $('stage');
  let scale = 2, vw = 300, camX = 0, pan = null, bgKey = '', bg = null;
  const effects = [];
  const W = () => D.rooms[room].w;

  function size() {
    if (!room) return;
    const portrait = innerHeight > innerWidth;
    const w = stage.clientWidth || innerWidth, h = portrait ? innerHeight * 0.56 : stage.clientHeight;
    if (!w || !h) return;
    scale = portrait ? Math.min(h / 180, w / 200) : Math.min(h / 180, w / 200);
    vw = Math.min(W(), Math.ceil(w / scale));
    if (cv.width !== vw || cv.height !== 180) { cv.width = vw; cv.height = 180; }
    cv.style.width = vw * scale + 'px'; cv.style.height = 180 * scale + 'px';
    if (portrait) stage.style.height = 180 * scale + 'px'; else stage.style.height = '';
    camX = clamp(camX, 0, W() - vw);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const offX = () => (stage.clientWidth - vw * scale) / 2;
  const toX = (x) => (x - Math.round(camX)) * scale + offX(), toY = (y) => y * scale;

  function paintBg() {
    const k = room + Object.keys(s.f).sort().join();
    if (k === bgKey) return; bgKey = k;
    bg = Art.mk(W(), 180); Art.rooms[room].bg(Art.pen(bg.getContext('2d')), s);
  }
  function drawRoom(ctx, t, x) {
    const R = Art.rooms[room], p = Art.pen(ctx), f = s.f;
    ctx.setTransform(1, 0, 0, 1, -x, 0); ctx.drawImage(bg, 0, 0);
    if (R.anim) R.anim(p, s, t);
    for (const e of effects) if (!e.front) e.draw(p, (t - e.t) / e.d, t);
    const L = [];
    for (const [id, nx, ny] of npcs[room]) {
      if (id === 'goeland' && f.keyFell) continue;
      const st = id === 'barnabe' && f.phareOn;
      L.push({ id, x: st ? 262 : nx, y: st ? 150 : ny, dir: id === 'barnabe' ? 1 : id === 'theodule' ? 1 : 1, o: { t, glasses: !!f.glasses, stand: st } });
    }
    if (room === 'bureau' && f.boxOpen && !s.team) L.push({ id: 'ombre', x: 317, y: 74 + Math.sin(t / 500) * 1.5, dir: -1, o: { t } });
    for (const w of ['odile', 'ombre']) if ((w === 'odile' || (s.team && !(f.phareOn))) && s.room[w] === room) {
      const c = act[w]; L.push({ id: w, x: c.x, y: c.y, dir: c.dir, f: c.f, o: { t, lantern: A.has(s, 'lanterne'), alpha: c.alpha } });
    }
    L.sort((a, b) => a.y - b.y);
    let mid = false;
    for (const c of L) {
      if (R.mid && !mid && c.y > 110) { R.mid(p, s, t); mid = true; }
      if (!['ombre', 'soizic', 'goeland', 'chat'].includes(c.id)) p.a(0.32, () => p.e(c.x, c.y, c.id === 'barnabe' && !f.phareOn ? 20 : 11, 2, '#05060c'));
      Art.person(ctx, c.id, c.x, c.y, c.dir, c.f || 0, talker === c.id && Math.floor(t / 130) % 2 === 0, c.o);
      if (c.id === 'odile' && A.has(s, 'lanterne')) p.glow(c.x + 6 * c.dir, c.y - 10, 34 + Math.sin(t / 110) * 2, '#3a240c', 0.28);
    }
    if (R.mid && !mid) R.mid(p, s, t);
    if (R.front) R.front(p, s, t);
    for (const e of effects) if (e.front) e.draw(p, (t - e.t) / e.d, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(50, now - last); last = now;
    if (!s || !room || E.screens.current() !== 'screen-play' || document.hidden) return;
    for (const w in act) move(act[w], dt, w);
    follow();
    for (let i = effects.length; i--;) if (now - effects[i].t > effects[i].d) effects.splice(i, 1);
    const me = act[s.who], goal = clamp(me.x - vw / 2, 0, W() - vw);
    if (pan == null) camX += (clamp(focusX == null ? goal : focusX - vw / 2, 0, W() - vw) - camX) * Math.min(1, dt / 260);
    paintBg(); drawRoom(cx, now, Math.round(camX));
    if (fade > 0) { cx.fillStyle = 'rgba(7,8,15,' + fade + ')'; cx.fillRect(0, 0, vw, 180); }
    if (!$('speech').hidden) placeSpeech();
    if (reveal) placeDots();
  }
  let focusX = null;

  function move(c, dt, w) {
    if (c.tx == null) { c.f = 0; return; }
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), v = (c.fast ? 0.3 : 0.135) * dt;
    if (d <= v) { c.x = c.tx; c.y = c.ty; c.tx = null; c.f = 0; const r = c.done; c.done = null; if (r) r(true); return; }
    c.x += dx / d * v; c.y += dy / d * v; if (Math.abs(dx) > 1) c.dir = dx > 0 ? 1 : -1;
    c.ph = (c.ph || 0) + v; const f = 1 + Math.floor(c.ph / 7) % 4; if (f !== c.f && f % 2 && w === 'odile') Son.play('step'); c.f = f;
  }
  function walk(w, x, y) {
    const c = act[w], t = performance.now(), twice = c.tx != null && t - c.t0 < 450; if (c.done) c.done(false);
    c.tx = clamp(x, 14, W() - 14); c.ty = clamp(y, 144, 172); c.fast = twice; c.t0 = t; pan = null; // deux appuis : elle court
    return new Promise((r) => { c.done = r; });
  }
  // L'Ombre flâne derrière Odile.
  function follow() {
    if (!s.team || s.who !== 'odile' || s.room.ombre !== s.room.odile || busy) return;
    const a = act.odile, b = act.ombre;
    if (b.tx == null && Math.abs(a.x - b.x) > 46) { b.tx = clamp(a.x - 24 * Math.sign(a.x - b.x), 14, W() - 14); b.ty = clamp(a.y - 5, 142, 166); }
  }

  /* ---------------------------------------------------------------- Bulles */
  let speechX = null, speechY = 0;
  function head(who) {
    if (who === 'odile' || (who === 'ombre' && s.team && !s.f.phareOn)) { if (s.room[who] === room) return [act[who].x, act[who].y - 58]; return null; }
    if (who === 'ombre' && room === 'bureau') return [317, 18];
    if (who === 'ombre' && s.f.phareOn) return [336, 20];
    const n = (npcs[room] || []).find((q) => q[0] === who);
    if (!n) return null;
    if (who === 'barnabe' && s.f.phareOn) return [262, 88];
    return [n[1], n[2] - (who === 'goeland' ? 26 : who === 'barnabe' ? 56 : 62)];
  }
  function placeSpeech() {
    const el = $('speech'), w = el.offsetWidth, h = el.offsetHeight, sw = stage.clientWidth, sh = stage.clientHeight;
    if (speechX == null) { el.style.left = (sw - w) / 2 + 'px'; el.style.top = Math.max(6, sh * 0.12) + 'px'; return; }
    el.style.left = clamp(toX(speechX) - w / 2, 4, Math.max(4, sw - w - 4)) + 'px';
    el.style.top = clamp(toY(speechY) - h - 2, 4, sh - h - 4) + 'px';
  }
  async function speak(who, t) {
    const el = $('speech'), p = who === 'narr' ? null : head(who);
    el.textContent = typo(t); el.className = 'speech' + (p ? '' : ' narr'); el.style.color = p ? COLOR[who] : who === 'narr' ? '' : COLOR[who];
    speechX = p ? p[0] : null; speechY = p ? p[1] : 0; focusX = p ? p[0] : null; talker = who;
    if (p && (who === 'odile' || who === 'ombre') && who !== s.who) act[who].dir = act[s.who].x > act[who].x ? 1 : -1;
    el.hidden = false; placeSpeech(); Son.play('talk');
    setTimeout(() => { if (talker === who) talker = null; }, Math.min(2600, 300 + t.length * 32));
    await new Promise((r) => { const t0 = performance.now(); tap = () => { if (performance.now() - t0 > 160) r(); }; });
    tap = null; talker = null; el.hidden = true; focusX = null;
  }
  function choose(list) {
    return new Promise((r) => {
      const el = $('choices'); el.replaceChildren();
      list.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = typo(o.t); if (o.seen) b.className = 'seen'; b.onclick = () => { el.hidden = true; r(i); }; el.append(b); });
      el.hidden = false; el.scrollTop = 0; if (matchMedia('(hover:hover)').matches) el.firstChild.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------ Effets */
  function effect(n) {
    const t = performance.now(), add = (d, draw, front) => effects.push({ t, d, draw, front });
    if (n === 'pop') add(900, (p, k) => p.a(1 - k, () => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; p.r(366 + Math.cos(a) * k * 54, 88 + Math.sin(a) * k * 40, 4, 4, i % 2 ? '#1b1236' : '#9a88e0'); } }), true);
    if (n === 'tigre') { focusX = 340; add(2400, (p, k) => p.a(0.62 * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.8 + 0.2), () => { const c = '#0b0816', z = 0.6 + Math.min(1, k * 3) * 0.4, x = 420, y = 116, q = (a) => p.poly(a.map((v, i) => (i % 2 ? y + v * z : x + v * z)), c);
      p.e(x, y - 42 * z, 40 * z, 30 * z, c).e(x + 56 * z, y - 18 * z, 56 * z, 26 * z, c); q([-38, -52, -36, -92, -12, -68]); q([12, -68, 34, -92, 38, -52]); q([90, -20, 118, -92, 126, -90, 108, -10]); p.e(x - 15 * z, y - 46 * z, 7, 5, '#ffd98a').e(x + 15 * z, y - 46 * z, 7, 5, '#ffd98a').r(x - 16 * z, y - 46 * z - 4, 2, 9, c).r(x + 14 * z, y - 46 * z - 4, 2, 9, c); q([-14, -30, 14, -30, 0, -14]); p.poly([x - 9 * z, y - 29 * z, x - 5 * z, y - 29 * z, x - 7 * z, y - 21 * z], '#ffd98a').poly([x + 5 * z, y - 29 * z, x + 9 * z, y - 29 * z, x + 7 * z, y - 21 * z], '#ffd98a'); })); }
    if (n === 'envol') add(1500, (p, k, q) => { Art.person(p.ctx, 'goeland', 347 - k * 260, 40 - k * 70, 1, 0, true); const w = Math.sin(q / 50) * 9; p.poly([344 - k * 260, 28 - k * 70, 356 - k * 260, 28 - k * 70, 362 - k * 260, 20 - k * 70 - w], '#eef1f2'); if (k < 0.55) p.r(332 - k * 46, 26 + k * k * 330, 2, 6, '#e8bb45'); }, true);
    if (n === 'descente') { const c = act.ombre; add(2200, () => { c.alpha = 0; }); setTimeout(() => { c.alpha = 1; }, 2300); add(700, (p, k) => Art.person(p.ctx, 'ombre', 362, 112 + k * 40, 1, 0, false, { t, alpha: 1 - k })); }
    if (n === 'flash') add(E.reduceMotion ? 1 : 900, (p, k) => p.a(1 - k, () => p.r(0, 0, 560, 180, '#fff2c0')), true);
  }
  async function fadeTo(v) { const a = fade, t0 = performance.now(); for (;;) { const k = Math.min(1, (performance.now() - t0) / 220); fade = a + (v - a) * k; if (k >= 1) return; await sleep(16); } }

  /* --------------------------------------------------------- Changer de lieu */
  function enterRoom(first) {
    room = s.room[s.who]; bgKey = ''; pan = null; focusX = null; effects.length = 0;
    for (const w in act) { const c = act[w]; if (c.done) c.done(false); c.done = null; c.tx = null; c.x = s.pos[w][0]; c.y = s.pos[w][1]; c.alpha = 1; if (!first) c.dir = c.x < W() / 2 ? 1 : -1; }
    $('play-title').textContent = D.rooms[room].n; size(); camX = clamp(act[s.who].x - vw / 2, 0, W() - vw); music(); refresh();
  }
  function music() {
    Son.theme(s.f.aube ? 'aube' : room === 'cafe' && !s.f.jukeOff ? 'bulot' : room === 'phare' ? 'phare' : 'nuit');
  }

  /* ------------------------------------------------------ Dérouler un script */
  async function exec(cmds) {
    busy = true; tok++; closeMenu(); select(null); setReveal(false); document.body.classList.add('busy');
    const mine = session, g = A.run(s, cmds); let r = g.next(), end = false;
    const sync = () => { for (const w in act) if (act[w].tx == null) s.pos[w] = [act[w].x, act[w].y]; };
    while (!r.done) {
      const c = r.value; let v;
      if (c.say) await speak(c.say, c.t);
      else if (c.choose) v = await choose(c.choose);
      else if (c.wait) await sleep(c.wait);
      else if (c.sfx) Son.play(c.sfx);
      else if (c.fx) effect(c.fx);
      else if (c.give) { refresh(c.give); Son.play('ok'); }
      else if (c.drop) refresh();
      else if (c.team) { act.ombre.x = c.team[0]; act.ombre.y = c.team[1]; refresh(); }
      else if (c.go) { await fadeTo(1); if (mine !== session) return; enterRoom(); await fadeTo(0); }
      else if (c.who) { if (s.room[c.who] !== room) { await fadeTo(1); if (mine !== session) return; enterRoom(true); await fadeTo(0); if (mine !== session) return; } refresh(); }
      else if (c.end) end = true;
      if (mine !== session) return;
      sync(); music();
      r = g.next(v);
    }
    busy = false; document.body.classList.remove('busy'); refresh();
    if (end) return finish();
    save();
  }

  /* --------------------------------------------------------------- Actions */
  async function doVerb(h, verb, item) {
    const my = ++tok; closeMenu(); select(null); setReveal(false);
    const look = verb === 'look';
    const ok = look ? true : await walk(s.who, h.at[0], h.at[1]);
    if (!ok || my !== tok || busy) return;
    const c = act[s.who]; if (Math.abs(h.x + h.w / 2 - c.x) > 5) c.dir = h.x + h.w / 2 > c.x ? 1 : -1;
    save(); exec(A.act(s, h.id, verb, item));
  }
  function hit(px, py) {
    const x = (px - offX()) / scale + Math.round(camX), y = py / scale; let best = null, bd = 7;
    for (const h of A.spots(s)) {
      const dx = Math.max(h.x - x, 0, x - h.x - h.w), dy = Math.max(h.y - y, 0, y - h.y - h.h), d = Math.hypot(dx, dy) + (h.w * h.h) / 1e5;
      if (d < bd) { bd = d; best = h; }
    }
    return { x, y, h: best };
  }
  function openMenu(h) {
    const el = $('menu'); el.replaceChildren();
    const p = document.createElement('p'); p.textContent = typo(A.name(h, s)); const d = document.createElement('div');
    const verbs = h.person ? [['look', 'Regarder'], ['talk', 'Parler'], ['take', 'Prendre']] : [['look', 'Regarder'], ...(h.talk && A.val(h.talk, s) ? [['talk', 'Parler']] : []), ['take', 'Prendre'], ['use', 'Utiliser']];
    if (h.exit) { verbs.splice(verbs.findIndex((v) => v[0] === 'take'), 1); verbs.push(['exit', 'Y aller']); }
    for (const [v, n] of verbs) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = n; b.onclick = () => doVerb(h, v); d.append(b); }
    el.append(p, d); el.hidden = false;
    const w = el.offsetWidth, hh = el.offsetHeight;
    el.style.left = clamp(toX(h.x + h.w / 2) - w / 2, 4, Math.max(4, stage.clientWidth - w - 4)) + 'px';
    const above = toY(h.y) - hh - 8; el.style.top = (above > 4 ? above : clamp(toY(h.y + h.h) + 8, 4, stage.clientHeight - hh - 4)) + 'px';
    if (matchMedia('(hover:hover)').matches) d.firstChild.focus({ preventScroll: true });
  }
  function closeMenu() { $('menu').hidden = true; $('hover').hidden = true; }

  function onTap(px, py) {
    if (tap) return tap();
    if (busy) return;
    if (!$('menu').hidden) return closeMenu();
    const q = hit(px, py);
    if (q.h) { if (sel) return doVerb(q.h, 'with', sel); if (q.h.exit) return doVerb(q.h, 'exit'); return openMenu(q.h); }
    tok++; walk(s.who, q.x, q.y).then((ok) => { if (ok && !busy) save(); });
  }
  let down = null;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('.menu,.dot')) return; Son.wake(); down = { x: e.clientX, y: e.clientY, cam: camX, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (down) { const dx = e.clientX - down.x; if (!busy && Math.abs(dx) > 12) down.moved = true; if (down.moved) { pan = true; camX = clamp(down.cam - dx / scale, 0, W() - vw); closeMenu(); } return; }
    if (e.pointerType === 'mouse' && s && room && !busy && e.target === cv) { const r = stage.getBoundingClientRect(), q = hit(e.clientX - r.left, e.clientY - r.top); $('hover').hidden = !q.h || !$('menu').hidden; if (q.h) $('hover').textContent = (sel ? 'Utiliser ' + typo(A.name(D.items[sel], s)) + ' avec : ' : '') + typo(A.name(q.h, s)); }
  });
  // Un appui se traite au « click », jamais au relâchement : sinon le clic qui suit tombe sur ce qui vient d'apparaître.
  let dragged = false;
  addEventListener('pointerup', () => { dragged = !!(down && down.moved); down = null; });
  stage.addEventListener('click', (e) => {
    if (e.target.closest('.menu,.dot')) return;
    if (dragged) { dragged = false; return; }
    const r = stage.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top);
  });
  addEventListener('pointercancel', () => { down = null; });
  addEventListener('keydown', (e) => {
    if (E.screens.current() !== 'screen-play') return;
    if (e.key === 'Escape') { if (!$('notes').hidden) closeNotes(); else { closeMenu(); select(null); setReveal(false); } }
    if ((e.key === 'Enter' || e.key === ' ') && tap) { e.preventDefault(); tap(); }
  });

  /* ------------------------------------------------- Inventaire et boutons */
  function refresh(fresh) {
    const el = $('inv'); el.replaceChildren(); el.classList.toggle('shade', s.who === 'ombre');
    for (const it of s.inv[s.who]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'slot' + (it === sel ? ' sel' : '') + (it === fresh ? ' new' : ''); b.setAttribute('aria-label', typo(A.name(D.items[it], s))); b.title = typo(A.name(D.items[it], s));
      b.append(Art.icon(it, s)); b.onclick = () => tapItem(it); el.append(b); if (it === fresh) b.scrollIntoView({ block: 'nearest' });
    }
    const sw = $('switch-btn'), o = A.other(s.who); sw.hidden = !s.team || !!s.f.phareOn;
    if (s.team && sw.dataset.w !== o) { sw.dataset.w = o; sw.setAttribute('aria-label', o === 'ombre' ? "Jouer l'Ombre" : 'Jouer Odile'); const c = Art.mk(26, 26), g = c.getContext('2d'); g.translate(12, 58); Art.person(g, o, 0, 0, 1, 0, false, { t: 0 }); sw.replaceChildren(c); }
  }
  function select(it) {
    sel = it; const h = $('hold'); h.hidden = !it; if (s) refresh();
    if (!it) return;
    h.replaceChildren(); const t = document.createElement('span'), b = document.createElement('button'), x = document.createElement('button');
    t.textContent = typo(A.name(D.items[it], s)) + ' avec…'; b.type = x.type = 'button'; b.textContent = 'Regarder'; x.textContent = '✕'; x.setAttribute('aria-label', 'Reposer');
    b.onclick = () => exec(A.lookItem(s, it)); x.onclick = () => select(null); h.append(t, b, x);
  }
  function tapItem(it) {
    if (tap) return tap(); if (busy) return; closeMenu();
    if (!sel) return select(it);
    if (sel === it) return select(null);
    const a = sel; exec(A.combine(s, a, it));
  }
  async function switchTo() {
    if (busy || !s.team) return; tok++; closeMenu(); select(null); setReveal(false); save(); busy = true;
    const mine = session; s.who = A.other(s.who);
    if (s.room[s.who] !== room) { await fadeTo(1); if (mine !== session) return; enterRoom(true); await fadeTo(0); if (mine !== session) return; }
    const c = act[s.who], t = performance.now(); effects.push({ t, d: 700, front: true, draw: (p, k) => p.a(1 - k, () => p.poly([c.x - 5, c.y - 74 + k * 6, c.x + 5, c.y - 74 + k * 6, c.x, c.y - 66 + k * 6], '#ffe09a')) });
    pan = null; busy = false; refresh(); save();
  }
  function setReveal(v) { reveal = v; $('reveal-btn').setAttribute('aria-pressed', v); const d = $('dots'); d.replaceChildren(); if (!v) return; for (const h of A.spots(s)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', typo(A.name(h, s))); b.h = h; b.onclick = () => { if (busy) return; if (sel) doVerb(h, 'with', sel); else openMenu(h); }; d.append(b); } placeDots(); }
  function placeDots() { for (const b of $('dots').children) { const h = b.h, x = toX(h.x + h.w / 2); b.style.left = x + 'px'; b.style.top = toY(h.y + h.h / 2) + 'px'; b.style.visibility = x < 0 || x > stage.clientWidth ? 'hidden' : ''; } }

  /* ---------------------------------------------------------------- Carnet */
  function openNotes() {
    if (busy) return; closeMenu(); const el = $('goals'); el.replaceChildren();
    for (const g of A.goals(s)) {
      const d = document.createElement('div'); d.className = 'goal'; const b = document.createElement('b'); b.textContent = typo(g.t); d.append(b);
      const n = s.hints[g.id] || 0; g.h.slice(0, n).forEach((t) => { const p = document.createElement('p'); p.textContent = typo(t); d.append(p); });
      if (n < g.h.length) { const q = document.createElement('button'); q.type = 'button'; q.textContent = n === 0 ? 'Un indice' : n === g.h.length - 1 ? 'La solution' : 'Un autre indice'; q.onclick = () => { s.hints[g.id] = n + 1; save(); openNotes(); }; const w = document.createElement('div'); w.append(q); d.append(w); }
      el.append(d);
    }
    if ($('notes').hidden) { $('notes').hidden = false; $('notes-title').focus(); }
  }
  function closeNotes() { $('notes').hidden = true; $('notes-btn').focus({ preventScroll: true }); }
  function sound(v) { Son.set(v); E.store.save('son', v); for (const i of ['sound-btn', 'home-sound']) { $(i).textContent = 'Son : ' + (v ? 'oui' : 'non'); $(i).setAttribute('aria-pressed', v); } }

  /* ---------------------------------------------------- Début, fin, accueil */
  const partie = E.leaveGuard({ button: '#quit-btn', when: () => false, leave: () => { if (!busy && s) save(); home(); } });
  function play(st, fresh) {
    s = st; sel = null; spent = fresh ? 0 : E.store.load('temps', 0); started = Date.now(); Son.wake(); E.history.bumpStreak();
    E.screens.show('screen-play'); partie.enter(); fade = 0; enterRoom(true); act.odile.dir = 1;
    if (fresh) { save(); exec(D.intro); }
  }
  function finish() {
    spent += Date.now() - started; const m = Math.max(1, Math.round(spent / 60000));
    E.store.remove('partie'); E.store.save('fini', true); $('done-sub').textContent = typo('Objet n° 413, une ombre : rendue en ' + m + ' min. Objet n° 414, une voix : à suivre…');
    backdrop('done-art', { aube: 1, phareOn: 1, gateOpen: 1, keyFell: 1, gotKey: 1, doorOpen: 1 }); E.screens.show('screen-done'); Son.theme('aube'); s = null; room = '';
  }
  function home() {
    session++; tok++; s = null; room = ''; busy = false; tap = null; talker = null; sel = null; document.body.classList.remove('busy');
    for (const i of ['speech', 'choices', 'menu', 'hold', 'notes']) $(i).hidden = true; $('dots').replaceChildren(); reveal = false;
    const p = saved(); $('continue-btn').hidden = !p; $('start-btn').classList.toggle('main', !p); Son.theme('nuit'); E.screens.show('screen-home');
  }
  function backdrop(id, f) {
    const c = $(id); c.width = 400; c.height = 180; const g = c.getContext('2d'), o = Art.mk(560, 180), q = Art.pen(o.getContext('2d')), st = { f };
    Art.rooms.quai.bg(q, st); Art.rooms.quai.anim(q, st, 4000);
    Art.person(q.ctx, 'odile', 392, 160, 1, 0, false, { lantern: !f.aube }); if (!f.aube) { Art.person(q.ctx, 'ombre', 424, 156, 1, 0, false, { t: 300 }); Art.person(q.ctx, 'goeland', 347, 40, 1, 0, false); q.glow(398, 150, 36, '#3a240c', 0.35); }
    Art.rooms.quai.front(q, st, 4000); g.drawImage(o, -148, 0);
  }
  function saved() { const p = E.store.load('partie', null); return p && p.v === 1 ? p : null; }
  function fresh() { play(A.newState(), true); }
  $('continue-btn').onclick = () => play(saved(), false);
  E.confirmTap($('start-btn'), fresh, { when: () => !!saved(), label: 'Effacer et recommencer ?' });
  $('again-btn').onclick = fresh; $('home-btn').onclick = () => partie.leave();
  $('notes-btn').onclick = openNotes; $('notes-close').onclick = closeNotes; $('reveal-btn').onclick = () => { if (!busy) { closeMenu(); setReveal(!reveal); } }; $('switch-btn').onclick = switchTo;
  $('sound-btn').onclick = $('home-sound').onclick = () => sound(!Son.on);
  (function tools() {
    const put = (id, f) => { const c = Art.mk(18, 18); f(Art.pen(c.getContext('2d'))); $(id).append(c); };
    put('quit-btn', (p) => p.r(3, 2, 9, 14, '#8a5a3c').r(4, 3, 7, 12, '#6b4030').r(9, 9, 1, 2, '#e8bb45').r(11, 8, 5, 2, '#f3ead2').r(13, 6, 2, 6, '#f3ead2').r(15, 7, 1, 4, '#f3ead2'));
    put('notes-btn', (p) => p.r(3, 2, 12, 14, '#efe3c2').r(3, 2, 3, 14, '#a33c3c').r(8, 5, 5, 1, '#6b4a2a').r(8, 8, 5, 1, '#6b4a2a').r(8, 11, 3, 1, '#6b4a2a'));
    put('reveal-btn', (p) => p.poly([1, 9, 6, 4, 12, 4, 17, 9, 12, 14, 6, 14], '#f3ead2').e(9, 9, 4, 4, '#3f8590').r(8, 8, 2, 2, '#0b0e18').r(7, 6, 2, 2, '#fff'));
  })();
  sound(E.store.load('son', true)); backdrop('home-art', {});
  addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 200));
  document.addEventListener('visibilitychange', () => { Son.pause(document.hidden); if (s && !busy && room) { if (document.hidden) save(); else started = Date.now(); } });
  home(); requestAnimationFrame(frame);
})();
