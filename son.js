/* Musique et bruitages, synthétisés. Aucun fichier audio. */
(function (root) {
  'use strict';
  let ac = null, out = null, mus = null, sea = null, on = true, theme = null, step = 0, next = 0, timer = 0;
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function wake() {
    if (!on) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination);
        mus = ac.createGain(); mus.gain.value = 0.55; mus.connect(out);
        const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let l = 0;
        for (let i = 0; i < d.length; i++) { l = l * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = l * 5; }
        const n = ac.createBufferSource(), lfo = ac.createOscillator(), lg = ac.createGain(); n.buffer = b; n.loop = true;
        sea = ac.createGain(); sea.gain.value = 0.03; lfo.frequency.value = 0.11; lg.gain.value = 0.015; lfo.connect(lg).connect(sea.gain); n.connect(sea).connect(out); n.start(); lfo.start();
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
      if (!timer) { next = ac.currentTime + 0.1; timer = setInterval(tick, 120); }
    } catch (e) { ac = null; }
  }
  function note(f, t, d, type, v, to, dest) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(dest || out); o.start(t); o.stop(t + d + 0.03);
  }
  function hiss(t, d, v, freq) {
    const b = ac.createBuffer(1, Math.max(1, ac.sampleRate * d), ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(out); s.start(t);
  }
  // Valses originales : mélodie (0 = silence) et basse par mesure de trois temps.
  const themes = {
    nuit: { beat: 0.46, type: 'triangle', v: 0.05, mel: [74, 0, 77, 76, 0, 0, 72, 0, 74, 69, 0, 0, 70, 0, 74, 72, 0, 70, 69, 0, 0, 0, 0, 0, 74, 0, 77, 81, 0, 79, 77, 0, 76, 74, 0, 0, 73, 0, 76, 74, 0, 0, 0, 0, 0, 0, 0, 0], bass: [50, 45, 53, 50, 46, 48, 45, 45, 50, 53, 48, 50, 45, 50, 50, 45], ch: 'm' },
    phare: { beat: 0.7, type: 'sine', v: 0.06, mel: [69, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 74, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 0], bass: [38, 45, 41, 45, 38, 43, 45, 38], ch: 'm' },
    bulot: { beat: 0.24, type: 'square', v: 0.028, mel: [79, 79, 81, 79, 76, 0, 79, 79, 81, 79, 76, 0, 77, 77, 79, 77, 74, 0, 77, 74, 71, 72, 0, 0], bass: [48, 48, 48, 48, 53, 55, 55, 48], ch: 'M' },
    aube: { beat: 0.42, type: 'triangle', v: 0.06, mel: [74, 0, 78, 81, 0, 78, 79, 0, 83, 81, 0, 0, 83, 0, 81, 79, 0, 76, 78, 0, 74, 74, 0, 0], bass: [50, 50, 55, 50, 55, 45, 50, 50], ch: 'M' },
  };
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      const T = themes[theme];
      if (T) {
        const m = T.mel[step % T.mel.length], b = T.bass[Math.floor(step / 3) % T.bass.length];
        if (m) note(hz(m), next, T.beat * 1.7, T.type, T.v, 0, mus);
        if (step % 3 === 0) note(hz(b), next, T.beat * 2, 'triangle', T.v * 1.3, 0, mus);
        else { note(hz(b + 12 + (T.ch === 'm' ? 3 : 4)), next, T.beat * 0.6, 'sine', T.v * 0.5, 0, mus); note(hz(b + 19), next, T.beat * 0.6, 'sine', T.v * 0.5, 0, mus); }
      }
      step++; next += T ? T.beat : 0.4;
    }
  }
  const fx = {
    ok: (t) => [72, 76, 79].forEach((n, i) => note(hz(n), t + i * 0.08, 0.25, 'triangle', 0.12)),
    stamp: (t) => { hiss(t, 0.12, 0.7, 300); note(90, t, 0.18, 'sine', 0.4, 40); },
    key: (t) => { for (let i = 0; i < 3; i++) hiss(t + i * 0.09, 0.05, 0.4, 3200 + i * 500); },
    cut: (t) => hiss(t, 0.18, 0.5, 5000), pop: (t) => { note(180, t, 0.2, 'square', 0.1, 700); hiss(t, 0.3, 0.4, 900); },
    knock: (t) => { for (const d of [0, 0.18, 0.5]) note(130, t + d, 0.12, 'sine', 0.45, 60); },
    fire: (t) => { hiss(t, 0.6, 0.35, 900); note(300, t, 0.4, 'triangle', 0.06, 900); },
    shadow: (t) => { note(520, t, 0.5, 'sine', 0.12, 130); note(260, t + 0.1, 0.6, 'sine', 0.1, 80); },
    off: (t) => note(500, t, 0.9, 'sawtooth', 0.08, 40), join: (t) => [62, 69, 74, 77].forEach((n, i) => note(hz(n), t + i * 0.14, 0.6, 'triangle', 0.1)),
    horn: (t) => { note(110, t, 1.1, 'sawtooth', 0.09); note(138, t, 1.1, 'sawtooth', 0.06); }, splash: (t) => { hiss(t, 0.5, 0.6, 1200); note(400, t, 0.2, 'sine', 0.1, 120); },
    meow: (t) => { note(300, t, 0.35, 'sawtooth', 0.09, 620); note(620, t + 0.33, 0.7, 'sawtooth', 0.09, 170); }, gears: (t) => { for (let i = 0; i < 8; i++) hiss(t + i * 0.14, 0.04, 0.4, i % 2 ? 1800 : 1200); },
    phare: (t) => { [50, 57, 62, 66, 69, 74].forEach((n, i) => note(hz(n), t + i * 0.12, 3, 'triangle', 0.09)); }, step: (t) => hiss(t, 0.03, 0.06, 500), talk: (t) => note(240, t, 0.04, 'triangle', 0.03),
  };
  root.Son = {
    wake, play(n) { if (on && ac && fx[n]) try { fx[n](ac.currentTime + 0.01); } catch (e) { /* silencieux */ } },
    theme(t) { if (t !== theme) { theme = t; step = 0; } },
    set(v) { on = v; if (!v) { clearInterval(timer); timer = 0; if (ac) ac.suspend().catch(() => {}); } else if (ac) wake(); }, get on() { return on; },
    pause(v) { if (!ac || !on) return; if (v) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); },
  };
})(window);
