/* Règles du jeu d'aventure, sans aucun affichage.
 * Un script est une liste de commandes. run() est un générateur : il modifie
 * l'état et rend la main (yield) pour tout ce qui doit se voir ou s'entendre.
 */
(function (root) {
  'use strict';

  function create(data) {
    const other = (w) => (w === 'odile' ? 'ombre' : 'odile');

    function newState() {
      const p = data.start;
      return { v: 1, who: 'odile', team: false, n: 0, f: {}, seen: {}, hints: {},
        room: { odile: p.room, ombre: p.room }, pos: { odile: p.pos.slice(), ombre: p.pos.slice() },
        inv: { odile: [], ombre: [] } };
    }
    // Un contenu peut être une valeur, une fonction de l'état, ou { odile, ombre }.
    function val(v, s) {
      for (let i = 0; i < 9; i++) {
        if (typeof v === 'function') v = v(s);
        else if (typeof v === 'string' && data.scenes[v]) v = data.scenes[v];
        else if (v && !Array.isArray(v) && typeof v === 'object' && ('odile' in v || 'ombre' in v)) v = v[s.who];
        else break;
      }
      return v;
    }
    const list = (v, s) => { v = val(v, s); return v == null ? null : Array.isArray(v) ? v : [v]; };
    const name = (o, s) => val(o.n, s);
    const has = (s, it) => s.inv.odile.includes(it) || s.inv.ombre.includes(it);
    const spots = (s) => data.rooms[s.room[s.who]].spots.filter((h) => !h.if || h.if(s));
    const spot = (s, id) => spots(s).find((h) => h.id === id);

    function fallback(s, kind) {
      const l = data.fallback[s.who][kind];
      return [l[s.n++ % l.length]];
    }
    // Commandes d'une action. verb : look | take | use | talk | with | exit
    function act(s, id, verb, item) {
      const h = spot(s, id);
      if (!h) return [];
      if (verb === 'exit') {
        const no = h.no && list(h.no, s);
        return no || [{ go: h.exit, at: h.to }];
      }
      if (verb === 'with') {
        return (h.with && list(h.with[item], s)) || (h.with && list(h.with['*'], s)) || fallback(s, 'with');
      }
      return list(h[verb], s) || fallback(s, verb);
    }
    function combine(s, a, b) {
      const c = data.combine[[a, b].sort().join('+')];
      return (c && list(c, s)) || fallback(s, 'with');
    }
    const lookItem = (s, it) => list(data.items[it].look, s);

    function* run(s, cmds) {
      for (let c of cmds || []) {
        if (typeof c === 'function' || data.scenes[c]) { yield* run(s, list(c, s)); continue; }
        if (c == null || c === false) continue;
        if (Array.isArray(c)) { yield* run(s, c); continue; }
        if (typeof c === 'string') c = { say: s.who, t: c };
        if (c.set) for (const k of [].concat(c.set)) s.f[k] = 1;
        else if (c.unset) delete s.f[c.unset];
        else if (c.val) Object.assign(s.f, c.val);
        else if (c.give) {
          const w = data.items[c.give].by || 'odile';
          if (!s.inv[w].includes(c.give)) s.inv[w].push(c.give);
          yield c;
        } else if (c.drop) {
          for (const w of ['odile', 'ombre']) s.inv[w] = s.inv[w].filter((i) => i !== c.drop);
          yield c;
        } else if (c.go) {
          const w = c.all ? 'odile' : s.who;
          s.room[w] = c.go; s.pos[w] = c.at.slice();
          if (w === 'odile' && s.team) { s.room.ombre = c.go; s.pos.ombre = [c.at[0] + (c.at[0] < 200 ? -14 : 14), c.at[1] - 6]; }
          yield c;
          const e = data.rooms[c.go].enter;
          if (e && !c.quiet) yield* run(s, list(e, s));
        } else if (c.team) { s.team = true; s.room.ombre = s.room.odile; s.pos.ombre = c.team.slice(); yield c; }
        else if (c.who) { s.who = c.who; yield c; }
        else if (c.talk) yield* talk(s, c.talk);
        else if (c.choose) {
          const o = c.choose.filter((x) => !x.if || x.if(s));
          const i = yield { choose: o.map((x) => ({ t: val(x.t, s) })) };
          yield* run(s, list(o[i].do, s));
        } else yield c;
      }
    }
    function* talk(s, id) {
      const d = data.talks[id];
      if (d.hello) yield* run(s, list(d.hello, s));
      for (;;) {
        const o = d.topics.filter((x) => (!x.if || x.if(s)) && !(x.once && s.seen[id + x.id]));
        o.push({ id: 'bye', t: d.byeText || { odile: 'Je vous laisse.', ombre: "Je m'éclipse." }, bye: true, do: d.bye });
        if (o.length === 1) { yield* run(s, list(d.empty || d.bye, s)); return; }
        const i = yield { choose: o.map((x) => ({ t: val(x.t, s), seen: !!s.seen[id + x.id], bye: x.bye })), loop: true };
        const x = o[i];
        s.seen[id + x.id] = 1;
        if (!x.mute) yield { say: s.who, t: val(x.t, s) };
        yield* run(s, list(x.do, s));
        if (x.bye || x.end) return;
      }
    }
    const goals = (s) => data.goals.filter((g) => g.when(s) && !g.done(s));

    return { newState, spots, spot, act, combine, lookItem, run, goals, name, has, val, other, data };
  }
  root.Aventure = { create };
})(typeof window !== 'undefined' ? window : globalThis);
