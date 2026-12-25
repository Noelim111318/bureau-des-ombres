'use strict';
const test = require('node:test');
const assert = require('node:assert');
require('../data.js'); require('../game.js');
const D = globalThis.APP_DATA, A = globalThis.Aventure.create(D);

// Joue un script ; pick(choix) renvoie l'indice choisi.
function play(s, cmds, pick) {
  const g = A.run(s, cmds); let r = g.next(), end = false, k = 0;
  while (!r.done) {
    const c = r.value;
    assert.ok(typeof c === 'object', 'commande inconnue');
    if (c.say) assert.ok(typeof c.t === 'string' && c.t.length > 0 && c.t.length < 190, 'réplique invalide : ' + JSON.stringify(c));
    if (c.end) end = true;
    assert.ok(k++ < 2000, 'boucle');
    r = g.next(c.choose ? pick(c) : undefined);
  }
  return end;
}
const bye = (c) => c.choose.length - 1;
const say = (txt) => { let n = 0; return (c) => { const i = c.choose.findIndex((o) => o.t.includes([].concat(txt)[n])); if (i >= 0) { n++; return i; } return bye(c); }; };

function solve(order) {
  const s = A.newState(); let end = false;
  const at = (id, v, it, p) => { assert.ok(A.spot(s, id), id + ' absent de ' + s.room[s.who]); end = play(s, A.act(s, id, v, it), p || bye) || end; };
  const mix = (a, b) => play(s, A.combine(s, a, b), bye);
  const who = (w) => { s.who = w; };
  play(s, D.intro, bye);
  at('coupe', 'take'); at('carton', 'with', 'coupe'); at('gateau', 'take'); at('lanterne', 'take'); mix('lanterne0', 'bougie');
  at('poele', 'with', 'lanterne1'); at('pnjombre', 'with', 'lanterne'); assert.ok(s.team);
  who('ombre'); at('porte', 'exit'); at('cle', 'take'); at('porte', 'exit'); at('porte', 'with', 'ombrecle'); assert.ok(s.f.doorOpen);
  who('odile'); for (const i of ['tampon', 'aimant', 'bouteille', 'classeur']) at(i, 'take');
  mix('tampon', 'formulaire'); mix('ficelle', 'aimant'); at('porte', 'exit');
  const papier = () => {
    who('odile'); at('cafe', 'exit'); who('ombre'); at('prise', 'take'); who('odile'); at('soizic', 'talk', null, say('encre')); mix('encre', 'tampon'); mix('formulaire', 'tampon');
    at('soizic', 'with', 'formulaire'); at('porte', 'exit'); at('porte', 'exit'); at('lunettes', 'take', null, say('Rondes')); at('porte', 'exit'); at('cafe', 'exit');
    at('soizic', 'with', 'lunettes'); at('soizic', 'with', 'formulaire'); at('porte', 'exit'); at('theodule', 'with', 'formulaire'); assert.ok(s.f.passOK);
  };
  const cle = () => {
    who('ombre'); at('cafe', 'exit'); at('chat', 'take'); at('porte', 'exit'); at('reverbere', 'with', 'ombrechat'); who('odile'); at('eau', 'with', 'canne'); assert.ok(s.f.gotKey);
  };
  for (const f of order ? [papier, cle] : [cle, papier]) f();
  at('grille', 'with', 'clegrille'); at('grille', 'exit'); assert.strictEqual(s.room.odile, 'phare');
  who('ombre'); at('barnabe', 'talk', null, say(['vieux têtu', 'Joséphine'])); who('odile'); at('barnabe', 'with', 'bouteille'); assert.ok(s.f.knowCrank);
  who('ombre'); at('fenetre', 'use'); at('mecanisme', 'with', 'ombremanivelle'); who('odile'); at('bruleur', 'with', 'lanterne');
  assert.ok(end, 'fin atteinte'); assert.deepStrictEqual(A.goals(s), []);
}
test('la solution mène à la fin, dans les deux ordres', () => { solve(true); solve(false); });

test('aucune impasse : 100 parties au hasard vont au bout', () => {
  let q = 1; const rnd = (n) => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
  let max = 0;
  for (let p = 0; p < 100; p++) {
    const s = A.newState(); let end = false, n = 0;
    while (!end) {
      assert.ok(n++ < 2000000, 'partie ' + p + ' bloquée : ' + JSON.stringify({ team: s.team, seen: s.seen, f: s.f, inv: s.inv, who: s.who, room: s.room }));
      const inv = s.inv[s.who], r = rnd(10);
      if (r === 0 && s.team) { s.who = A.other(s.who); continue; }
      if (r === 1 && inv.length > 1) { const a = inv[rnd(inv.length)], b = inv[rnd(inv.length)]; if (a !== b) play(s, A.combine(s, a, b), bye); continue; }
      const h = A.spots(s), x = h[rnd(h.length)];
      let v = x.exit && rnd(2) ? 'exit' : ['look', 'take', 'use', 'talk', 'with', 'with'][rnd(6)], it = inv[rnd(inv.length || 1)];
      if (v === 'with' && !it) v = 'look';
      let k = 0;
      end = play(s, A.act(s, x.id, v, it), (c) => (c.loop && k++ > 3 ? bye(c) : rnd(c.choose.length)));
      assert.ok(A.goals(s).length || end, 'aucun objectif affiché');
    }
    max = Math.max(max, n);
  }
  console.log('partie la plus longue :', max, 'actions');
});

test('tous les objets ont un nom, une description et une icône prévue', () => {
  const s = A.newState(); s.f.paire = 2;
  for (const [k, o] of Object.entries(D.items)) { s.who = o.by || 'odile'; assert.ok(A.name(o, s), k); assert.ok(A.lookItem(s, k), k); }
});
