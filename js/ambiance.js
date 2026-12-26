/*
 * Musique originale du jeu, écrite pour lui et jouée par le code (aucun fichier son, aucun air repris).
 * Volume et coupure : ligne « Musique » du menu Pause (Salle.volume). Elle démarre au premier geste.
 */
(function () {
  'use strict';
  const THEMES = {
    titre: { bpm: 84, root: 220.0, lead: 'triangle', drum: false,
      bass: [0, -4, -7, -2, 0, -4, -5, -5],
      melody: [0, null, 7, null, 12, null, 10, 7, 8, null, null, 7, 3, null, null, null, 5, null, 8, null, 12, null, 15, null, 14, null, 10, null, null, null, null, null, 0, null, 7, null, 12, null, 14, 15, 12, null, 8, null, 3, null, null, null, 7, null, 10, null, 14, null, 12, 10, 11, null, null, null, 7, null, null, null] },
    match: { bpm: 126, root: 196.0, lead: 'square', drum: true,
      bass: [0, 0, -5, -5, -4, -2, -7, -5],
      melody: [0, 3, 7, null, 7, null, 10, 7, 12, null, 10, null, 7, null, null, null, 2, 5, 9, null, 9, null, 12, 9, 14, null, 12, null, 9, null, null, null, 8, null, 8, 7, 3, null, 7, 8, 10, null, 10, 8, 5, null, null, null, 5, 8, 12, null, 15, null, 12, 8, 7, null, 11, null, 14, null, null, null] }
  };

  function choose() {
    if (typeof sfx !== 'undefined' && sfx.muted) return null;
    const playing = typeof match !== 'undefined' && match && document.getElementById('view-menu').classList.contains('hidden');
    return playing ? 'match' : 'titre';
  }

  let ctx = null;
  let bus = null;
  let name = null;
  let step = 0;
  let next = 0;

  const hz = (root, semi) => root * Math.pow(2, semi / 12);

  function note(freq, at, length, type, level) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }

  function drum(at) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(110, at);
    osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(at);
    osc.stop(at + 0.16);
  }

  // Eight eighth notes per bar; the melody has two parts, then loops
  function play(theme, i, at) {
    const beat = 30 / theme.bpm;
    const n = theme.melody[i];
    if (n !== null) {
      let held = 1;
      while (held < 4 && theme.melody[(i + held) % theme.melody.length] === null) held++;
      note(hz(theme.root, n), at, beat * held * 0.95, theme.lead, theme.lead === 'triangle' || theme.lead === 'sine' ? 0.07 : 0.028);
    }
    const low = theme.bass[Math.floor(i / 8) % theme.bass.length];
    if (i % 4 === 0) note(hz(theme.root, low - 24), at, beat * 3.6, 'triangle', 0.09);
    if (i % 8 === 0) {
      [12, 12 + 7].forEach((up) => note(hz(theme.root, low + up - 24), at, beat * 7.8, 'sine', 0.025));
    }
    if (theme.drum && i % 4 === 0) drum(at);
  }

  function tick() {
    if (!ctx) return;
    const level = window.Salle ? window.Salle.volume().music : 0.8;
    const wanted = level > 0 && !document.hidden ? choose() : null;
    bus.gain.value = wanted ? level : 0;
    if (wanted !== name) { name = wanted; step = 0; next = 0; }
    if (!name || ctx.state !== 'running') return;
    const theme = THEMES[name];
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.3) {
      play(theme, step, next);
      step = (step + 1) % theme.melody.length;
      next += 30 / theme.bpm;
    }
  }

  // Browsers only allow sound after a first gesture: click, key, finger or pad button
  function wake() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      bus = ctx.createGain();
      bus.gain.value = 0;
      bus.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((type) => window.addEventListener(type, wake, true));
  let padDown = false;
  setInterval(() => {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const down = pads.some((p) => p && p.connected && p.buttons.some((b) => b.pressed));
    if (down && !padDown) wake();
    padDown = down;
    tick();
  }, 90);

  window.Ambiance = { current: () => name, themes: () => THEMES };
})();
