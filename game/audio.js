/* ==========================================================================
   RATS WARS — sound effects and music, all synthesized live in the browser
   (no sound files to download).
   ========================================================================== */
(function (root) {
  'use strict';
  let ctx = null, master = null, sfxBus = null, musicBus = null;
  let sfxOn = true, musicOn = true;
  try {
    const saved = JSON.parse(localStorage.getItem('rw-audio') || '{}');
    if (saved.sfx === false) sfxOn = false;
    if (saved.music === false) musicOn = false;
  } catch (e) { /* storage unavailable */ }

  function save() {
    try { localStorage.setItem('rw-audio', JSON.stringify({ sfx: sfxOn, music: musicOn })); } catch (e) { /* ignore */ }
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.55 : 0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.22 : 0; musicBus.connect(master);
  }

  function tone(freq, dur, opts) {
    if (!ctx) return;
    opts = opts || {};
    const t = ctx.currentTime + (opts.delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opts.type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t + dur);
    const vol = opts.vol == null ? 0.3 : opts.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(opts.bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, opts) {
    if (!ctx) return;
    opts = opts || {};
    const t = ctx.currentTime + (opts.delay || 0);
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = opts.filter || 'lowpass';
    f.frequency.setValueAtTime(opts.freq || 1200, t);
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(opts.vol || 0.4, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(opts.bus || sfxBus);
    src.start(t); src.stop(t + dur);
  }

  const N = n => 440 * Math.pow(2, (n - 69) / 12); // midi note -> Hz

  const SFX = {
    tap() { tone(880, 0.06, { type: 'square', vol: 0.12 }); },
    select() { tone(660, 0.08, { vol: 0.15 }); tone(990, 0.1, { vol: 0.15, delay: 0.06 }); },
    flip() { noise(0.18, { filter: 'bandpass', freq: 3000, sweep: 600, vol: 0.25 }); },
    whoosh() { noise(0.5, { filter: 'bandpass', freq: 400, sweep: 4000, vol: 0.3 }); },
    clash() {
      noise(0.35, { freq: 2500, sweep: 200, vol: 0.5 });
      tone(120, 0.3, { type: 'sawtooth', slide: 40, vol: 0.35 });
    },
    laser() { tone(1400, 0.25, { type: 'sawtooth', slide: 150, vol: 0.2 }); },
    win() { [72, 76, 79, 84].forEach((n, i) => tone(N(n), 0.18, { type: 'square', vol: 0.18, delay: i * 0.08 })); },
    lose() { [67, 63, 60, 55].forEach((n, i) => tone(N(n), 0.22, { type: 'sawtooth', vol: 0.15, delay: i * 0.11 })); },
    tie() { tone(N(69), 0.3, { type: 'triangle', vol: 0.25 }); tone(N(70), 0.3, { type: 'triangle', vol: 0.25 }); },
    power() { for (let i = 0; i < 6; i++) tone(N(72 + i * 3), 0.1, { type: 'triangle', vol: 0.18, delay: i * 0.04 }); },
    coin() { tone(N(83), 0.08, { vol: 0.15 }); tone(N(88), 0.25, { vol: 0.15, delay: 0.08 }); },
    alarm() { for (let i = 0; i < 3; i++) tone(520, 0.18, { type: 'sawtooth', slide: 260, vol: 0.18, delay: i * 0.22 }); },
    roar() { noise(1.0, { freq: 300, sweep: 80, vol: 0.6 }); tone(70, 1.0, { type: 'sawtooth', slide: 35, vol: 0.4 }); },
    boom() { noise(0.9, { freq: 900, sweep: 60, vol: 0.7 }); tone(60, 0.8, { type: 'sine', slide: 25, vol: 0.6 }); },
    heartbeat() { tone(55, 0.14, { type: 'sine', vol: 0.6 }); tone(50, 0.16, { type: 'sine', vol: 0.5, delay: 0.2 }); },
    type() { tone(1200 + Math.random() * 300, 0.025, { type: 'square', vol: 0.04 }); },
    star(i) { tone(N(76 + i * 4), 0.35, { type: 'triangle', vol: 0.25 }); tone(N(88 + i * 4), 0.2, { type: 'sine', vol: 0.12, delay: 0.05 }); },
    fanfare() {
      const seq = [[67, 0, .15], [67, .15, .15], [67, .3, .15], [72, .45, .6], [79, 1.05, .6], [77, 1.65, .15], [76, 1.8, .15], [74, 1.95, .15], [84, 2.1, .6], [79, 2.7, .5]];
      seq.forEach(([n, d, l]) => { tone(N(n), l, { type: 'square', vol: 0.15, delay: d }); tone(N(n - 12), l, { type: 'triangle', vol: 0.2, delay: d }); });
    },
    doom() {
      [[55, 0], [54, .5], [53, 1.0], [48, 1.5]].forEach(([n, d]) => tone(N(n), 0.6, { type: 'sawtooth', vol: 0.2, delay: d }));
    }
  };

  // ── music: tiny step sequencer ────────────────────────────────────────────
  const SONGS = {
    // bass line, arpeggio pattern (relative notes), root progression, tempo
    title: { bpm: 104, roots: [57, 53, 55, 52], arp: [0, 7, 12, 7, 15, 12, 7, 12], bass: [0, null, 0, null, 0, 0, null, 0], lead: true },
    battle: { bpm: 132, roots: [45, 45, 48, 43], arp: [12, 7, 12, 15, 12, 7, 19, 15], bass: [0, 0, 12, 0, 0, 12, 0, 10] },
    boss: { bpm: 150, roots: [45, 46, 45, 44], arp: [12, 13, 12, 7, 12, 13, 15, 13], bass: [0, 0, 0, 12, 0, 0, 1, 0] },
    victory: { bpm: 120, roots: [60, 65, 67, 60], arp: [0, 4, 7, 12, 7, 4, 7, 12], bass: [0, null, 7, null, 0, null, 7, null] }
  };
  let song = null, step = 0, nextTime = 0, timer = null, speed = 1;

  function scheduler() {
    if (!ctx || !song) return;
    const stepDur = 60 / (song.bpm * speed) / 2; // eighth notes
    while (nextTime < ctx.currentTime + 0.15) {
      const bar = Math.floor(step / 8) % song.roots.length;
      const root = song.roots[bar];
      const i = step % 8;
      const delay = Math.max(0, nextTime - ctx.currentTime);
      const a = song.arp[i];
      tone(N(root + 12 + a), stepDur * 0.9, { type: 'square', vol: 0.07, bus: musicBus, delay });
      const b = song.bass[i];
      if (b != null) tone(N(root - 12 + b), stepDur * 0.95, { type: 'triangle', vol: 0.32, bus: musicBus, delay });
      if (i % 4 === 0) noise(0.08, { freq: 140, vol: 0.35, bus: musicBus, delay });
      if (i % 4 === 2) noise(0.06, { filter: 'highpass', freq: 5000, vol: 0.12, bus: musicBus, delay });
      if (song.lead && i === 0 && bar % 2 === 0) tone(N(root + 24), stepDur * 6, { type: 'sine', vol: 0.06, bus: musicBus, delay });
      nextTime += stepDur;
      step++;
    }
  }

  function playSong(name) {
    if (!ctx) return;
    if (song === SONGS[name]) return;
    song = SONGS[name] || null; step = 0; speed = 1;
    nextTime = ctx.currentTime + 0.05;
    if (!timer) timer = setInterval(scheduler, 50);
  }
  function stopSong() { song = null; }
  function setSpeed(s) { speed = s; }

  function setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.value = on ? 0.55 : 0; save(); }
  function setMusic(on) { musicOn = on; if (musicBus) musicBus.gain.value = on ? 0.22 : 0; save(); }

  function buzz(pattern) { try { if (sfxOn && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* ignore */ } }

  root.RWAudio = {
    init, playSong, stopSong, setSpeed, buzz,
    sfx(name, arg) { if (ctx && sfxOn && SFX[name]) SFX[name](arg); },
    get sfxOn() { return sfxOn; }, get musicOn() { return musicOn; },
    setSfx, setMusic
  };
})(this);
