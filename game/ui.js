/* ==========================================================================
   RATS WARS: GALACTIC SHOWDOWN — screens, animations and effects
   ========================================================================== */
(function () {
  'use strict';
  const RW = window.RW;
  const A = window.RWAudio;
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const src = p => encodeURI(p);
  const STATS = RW.STATS;

  // ── saved progress ──────────────────────────────────────────────────────
  const DEFAULT_PROGRESS = { unlocked: 1, stars: {}, seenCrawl: false, victories: 0, beatGame: false };
  let progress = loadProgress();
  function loadProgress() {
    try { return Object.assign({}, DEFAULT_PROGRESS, JSON.parse(localStorage.getItem('rw-progress') || '{}')); }
    catch (e) { return Object.assign({}, DEFAULT_PROGRESS); }
  }
  function saveProgress() { try { localStorage.setItem('rw-progress', JSON.stringify(progress)); } catch (e) { /* ignore */ } }

  // ════════════════════════════════════════════════════════════════════════
  //  STARFIELD (background canvas) with hyperspace warp
  // ════════════════════════════════════════════════════════════════════════
  const bg = $('bg'), bctx = bg.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const stars = [];
  let starSpeed = 0.0016, warpBoost = 0, starTint = null;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    [bg, fxCanvas].forEach(c => { c.width = W * DPR; c.height = H * DPR; c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0); });
  }
  for (let i = 0; i < 260; i++) stars.push(newStar(true));
  function newStar(any) { return { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: any ? Math.random() : 1, pz: null }; }
  function drawStars() {
    const speed = starSpeed + warpBoost;
    warpBoost *= 0.955;
    bctx.fillStyle = warpBoost > 0.01 ? 'rgba(5,5,15,.35)' : '#05050F';
    bctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, scale = Math.max(W, H) * 0.6;
    for (const s of stars) {
      s.pz = s.z;
      s.z -= speed;
      if (s.z <= 0.02) { Object.assign(s, newStar(false)); s.pz = s.z; continue; }
      const sx = cx + (s.x / s.z) * scale, sy = cy + (s.y / s.z) * scale;
      if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) { Object.assign(s, newStar(false)); s.pz = s.z; continue; }
      const px = cx + (s.x / s.pz) * scale, py = cy + (s.y / s.pz) * scale;
      const b = Math.min(1, (1 - s.z) * 1.3);
      bctx.strokeStyle = starTint ? `rgba(${starTint},${b})` : `rgba(${200 + 55 * b | 0},${220 + 35 * b | 0},255,${b})`;
      bctx.lineWidth = Math.max(0.6, (1 - s.z) * 2.6);
      bctx.beginPath(); bctx.moveTo(px, py); bctx.lineTo(sx + 0.1, sy + 0.1); bctx.stroke();
    }
  }
  function warp(power) { warpBoost = power || 0.05; }

  // ════════════════════════════════════════════════════════════════════════
  //  PARTICLES (effects canvas)
  // ════════════════════════════════════════════════════════════════════════
  const fxCanvas = $('fx'), fctx = fxCanvas.getContext('2d');
  const parts = [];
  function burst(x, y, colors, n, power) {
    n = n || 40; power = power || 7;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * power;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.18, life: 1, decay: 0.012 + Math.random() * 0.02,
        size: 2 + Math.random() * 4, color: colors[i % colors.length], shape: Math.random() < 0.5 ? 'c' : 's', spin: Math.random() * 6 });
    }
  }
  function confetti(n) {
    const colors = ['#FFD700', '#00F0FF', '#FF3344', '#39FF88', '#B266FF', '#FF6B00', '#ffffff'];
    for (let i = 0; i < (n || 160); i++) {
      parts.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, g: 0.04,
        life: 1, decay: 0.004 + Math.random() * 0.004, size: 5 + Math.random() * 6, color: colors[i % colors.length], shape: 'r', spin: Math.random() * 6, wob: Math.random() * 10 });
    }
  }
  function cheeseRain(n) {
    for (let i = 0; i < (n || 30); i++) {
      parts.push({ x: Math.random() * W, y: -30 - Math.random() * 200, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 2, g: 0.06,
        life: 1, decay: 0.006, size: 18 + Math.random() * 10, emoji: '🧀', spin: Math.random() * 6 });
    }
  }
  function drawParts() {
    fctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += p.g; p.x += p.vx + (p.wob ? Math.sin(p.life * p.wob) * 0.8 : 0); p.y += p.vy; p.life -= p.decay; p.spin += 0.15;
      if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }
      fctx.globalAlpha = Math.min(1, p.life * 1.5);
      if (p.emoji) {
        fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.spin * 0.3); fctx.font = p.size + 'px serif'; fctx.textAlign = 'center';
        fctx.fillText(p.emoji, 0, 0); fctx.restore(); continue;
      }
      fctx.fillStyle = p.color;
      if (p.shape === 'c') { fctx.beginPath(); fctx.arc(p.x, p.y, p.size * p.life, 0, 7); fctx.fill(); }
      else if (p.shape === 'r') { fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.spin); fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); fctx.restore(); }
      else { fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.spin); fctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); fctx.restore(); }
    }
    fctx.globalAlpha = 1;
  }
  function frame() { drawStars(); drawParts(); requestAnimationFrame(frame); }
  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  function centerOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function flash(kind) { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = 'go ' + (kind || ''); }
  function shake(big) { const a = $('app'); a.classList.remove('shake', 'shake-big'); void a.offsetWidth; a.classList.add(big ? 'shake-big' : 'shake'); }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function toast(text, kind) {
    const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = text;
    $('toasts').appendChild(t); setTimeout(() => t.remove(), 2700);
  }
  function stamp(html, kind, ms) {
    const s = $('stamp'); s.className = 'stamp ' + kind; s.innerHTML = html; void s.offsetWidth;
    s.classList.remove('hidden'); setTimeout(() => s.classList.add('hidden'), ms || 1300);
  }

  // ════════════════════════════════════════════════════════════════════════
  //  SCREENS + SOUND BUTTONS
  // ════════════════════════════════════════════════════════════════════════
  let screen = 'title';
  const SCREEN_SONG = { title: 'title', map: 'title', briefing: 'title', crawl: 'title' };
  function show(id, song) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    screen = id; warp(0.045); A.sfx('whoosh');
    window.scrollTo(0, 0);
    const s = song !== undefined ? song : SCREEN_SONG[id];
    if (s) A.playSong(s); else if (s === null) A.stopSong();
  }
  function refreshSoundButtons() {
    document.querySelectorAll('.snd-sfx').forEach(b => { b.classList.toggle('off', !A.sfxOn); b.textContent = A.sfxOn ? '🔊' : '🔇'; });
    document.querySelectorAll('.snd-music').forEach(b => b.classList.toggle('off', !A.musicOn));
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.snd-sfx, .snd-music');
    if (!b) return;
    A.init();
    if (b.classList.contains('snd-sfx')) A.setSfx(!A.sfxOn); else A.setMusic(!A.musicOn);
    refreshSoundButtons(); A.sfx('tap');
  });
  // browsers only allow sound after the first tap
  let audioStarted = false;
  function startAudio() {
    if (audioStarted) return; audioStarted = true;
    A.init();
    const s = screen === 'battle' && game ? (game.level.mode === 'boss' ? 'boss' : 'battle') : (SCREEN_SONG[screen] || null);
    if (s) A.playSong(s);
  }
  document.addEventListener('pointerdown', startAudio, { capture: true });
  document.addEventListener('keydown', startAudio, { capture: true });
  refreshSoundButtons();

  // ════════════════════════════════════════════════════════════════════════
  //  TITLE
  // ════════════════════════════════════════════════════════════════════════
  function renderTitle() {
    const picks = RW.shuffle(RW.CHARACTERS, Math.random).slice(0, 5);
    $('title-chars').innerHTML = picks.map(c => `<img src="${src(c.image)}" alt="${c.name}" draggable="false">`).join('');
    const totalStars = Object.values(progress.stars).reduce((s, v) => s + v, 0);
    $('title-record').textContent = totalStars || progress.victories
      ? `★ ${totalStars}/${RW.LEVELS.length * 3} STARS · ${progress.victories} VICTORIES${progress.beatGame ? ' · 👑 GALAXY SAVED' : ''}` : '';
  }
  renderTitle();
  $('btn-play').addEventListener('click', () => {
    A.sfx('select');
    if (!progress.seenCrawl) { progress.seenCrawl = true; saveProgress(); playCrawl('opening', openMap); }
    else openMap();
  });
  $('btn-crawl').addEventListener('click', () => { A.sfx('select'); playCrawl('opening', () => { renderTitle(); show('title'); }); });
  $('btn-howto').addEventListener('click', () => { A.sfx('select'); openHowTo(); });

  // secret: tap the logo 5 times to unlock every level
  let logoTaps = 0, logoTimer = null;
  $('logo').addEventListener('click', () => {
    logoTaps++; clearTimeout(logoTimer); logoTimer = setTimeout(() => { logoTaps = 0; }, 1500);
    A.sfx('tap');
    if (logoTaps >= 5) { logoTaps = 0; unlockAll(); }
  });
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kIdx = 0;
  document.addEventListener('keydown', e => {
    kIdx = (e.key === KONAMI[kIdx]) ? kIdx + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (kIdx === KONAMI.length) { kIdx = 0; unlockAll(); }
  });
  function unlockAll() {
    progress.unlocked = RW.LEVELS.length; saveProgress();
    A.sfx('power'); flash('gold'); confetti(80);
    toast('🔓 CHEAT ACTIVATED: ALL LEVELS UNLOCKED!', 'purple');
    if (screen === 'map') renderMap();
  }

  // ════════════════════════════════════════════════════════════════════════
  //  CRAWL
  // ════════════════════════════════════════════════════════════════════════
  const CRAWLS = {
    opening: `<h3>EPISODE 4½</h3><h2>A NEW CHEESE</h2>
      <p>It is a period of civil war in the sewers. Rebel rodents, striking from a hidden cheese cellar, have won their first victory against the evil NEW GALACTIC ORDER.</p>
      <p>During the battle, Rebel spies stole secret plans to the Order's ultimate weapon, the CHEDDAR STAR, a space station with enough cheese power to melt an entire planet.</p>
      <p>Pursued by the sinister agents of KING PROCUTTO, the galaxy's bravest rats must battle from the grimy bars of THUGS ROW to the frozen wastes of ICE PLANET CUBE... and finally to the throne of the King himself.</p>
      <p>Choose your stats. Trust your Ju-Ju. The fate of the galaxy is in your paws....</p>`,
    ending: `<h3>EPISODE 4¾</h3><h2>THE KING IS SLICED</h2>
      <p>Against all odds, the Rebel squad has toppled KING PROCUTTO. His throne lies in crumbs and the CHEDDAR STAR drifts powerless through the void.</p>
      <p>Across the galaxy, sewer folk dance in the streets. TUB O THE GUT has gone suspiciously quiet. BISCOTTI & HAM have already sold the throne room carpets.</p>
      <p>YOLO says the Ju-Ju is balanced... for now. But deep in the darkest drainpipe, DADDIO is still sulking, and he has unresolved issues.</p>
      <p>Thank you for playing RATS WARS. May the Ju-Ju be with you....</p>`
  };
  let crawlDone = null, crawlTimer = null, crawlRaf = 0, crawlRun = 0;
  function playCrawl(which, done) {
    crawlDone = done;
    const run = ++crawlRun;
    show('crawl', 'title');
    const intro = $('crawl-intro'), logo = $('crawl-logo'), text = $('crawl-text');
    [intro, logo].forEach(el => el.classList.remove('go'));
    cancelAnimationFrame(crawlRaf);
    text.innerHTML = CRAWLS[which];
    text.style.visibility = 'hidden';
    text.style.transform = 'translateX(-50%) rotateX(28deg) translateY(0px)';
    intro.textContent = which === 'ending' ? 'Meanwhile, in a galactic sewer slightly closer to you....' : 'Not that long ago, in a galactic sewer near you....';
    void intro.offsetWidth;
    intro.classList.add('go');
    clearTimeout(crawlTimer);
    crawlTimer = setTimeout(() => {
      logo.classList.add('go'); A.sfx('fanfare'); warp(0.03);
      crawlTimer = setTimeout(() => scrollCrawl(run), 1500);
    }, 3800);
  }
  // Move the text up a little every frame until it has faded into the distance.
  function scrollCrawl(run) {
    const text = $('crawl-text');
    text.style.visibility = 'visible';
    const speed = Math.max(42, window.innerHeight * 0.075); // pixels per second (in the tilted plane)
    let y = 0, last = performance.now(), goneFor = 0;
    function step(now) {
      if (run !== crawlRun || screen !== 'crawl') return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      y -= speed * dt;
      text.style.transform = `translateX(-50%) rotateX(28deg) translateY(${y.toFixed(1)}px)`;
      const r = text.getBoundingClientRect();
      if (r.bottom < window.innerHeight * 0.2) goneFor += dt; // the last line has drifted away
      if (goneFor > 1.2) { finishCrawl(); return; }
      crawlRaf = requestAnimationFrame(step);
    }
    crawlRaf = requestAnimationFrame(step);
  }
  function finishCrawl() {
    clearTimeout(crawlTimer); cancelAnimationFrame(crawlRaf); crawlRun++;
    const d = crawlDone; crawlDone = null; if (d) d();
  }
  $('btn-skip').addEventListener('click', () => { A.sfx('tap'); finishCrawl(); });

  // ════════════════════════════════════════════════════════════════════════
  //  GALAXY MAP
  // ════════════════════════════════════════════════════════════════════════
  function openMap() { renderMap(); show('map'); }
  function renderMap() {
    $('level-list').innerHTML = RW.LEVELS.map((l, i) => {
      const locked = l.id > progress.unlocked;
      const st = progress.stars[l.id] || 0;
      const isNext = !locked && !st;
      const starHtml = [1, 2, 3].map(n => `<span class="${n <= st ? '' : 'dim'}">⭐</span>`).join('');
      return `<button class="level-tile${locked ? ' locked' : ''}${l.mode === 'boss' ? ' boss' : ''}${isNext ? ' next' : ''}" data-level="${l.id}"
          style="background-image:url('${src(l.bg)}');animation-delay:${i * 0.08}s">
        <div class="lt-inner">
          <div class="lt-num">${l.mode === 'boss' ? '☠ FINAL MISSION' : 'MISSION ' + l.id}</div>
          <div class="lt-name">${l.name}</div>
          <div class="lt-sub">${l.subtitle}</div>
          <div class="lt-tag">${l.tag}</div>
        </div>
        ${locked ? '<div class="lt-lock">🔒</div>' : `<div class="lt-stars">${starHtml}</div>`}
      </button>`;
    }).join('');
  }
  $('level-list').addEventListener('click', e => {
    const t = e.target.closest('.level-tile'); if (!t) return;
    const id = +t.dataset.level;
    if (id > progress.unlocked) { A.sfx('lose'); toast('🔒 Win the previous mission to unlock this one', 'red'); return; }
    A.sfx('select'); openBriefing(id);
  });
  $('map-back').addEventListener('click', () => { A.sfx('tap'); renderTitle(); show('title'); });

  // ════════════════════════════════════════════════════════════════════════
  //  BRIEFING (story dialog)
  // ════════════════════════════════════════════════════════════════════════
  let briefLevel = null, briefQueue = [], typing = null;
  function openBriefing(id) {
    briefLevel = RW.LEVELS.find(l => l.id === id);
    $('brief-bg').style.backgroundImage = `url('${src(briefLevel.bg)}')`;
    $('brief-level').textContent = briefLevel.mode === 'boss' ? '☠ FINAL MISSION' : 'MISSION ' + briefLevel.id;
    $('brief-name').textContent = briefLevel.name;
    $('brief-tag').textContent = briefLevel.tag;
    briefQueue = briefLevel.briefing.lines.map(line => ({ who: briefLevel.briefing.speaker, line, enemy: false }))
      .concat([{ who: briefLevel.taunt.speaker, line: briefLevel.taunt.line, enemy: true }]);
    show('briefing');
    nextLine();
  }
  function nextLine() {
    const item = briefQueue.shift();
    const d = $('dialog');
    if (!item) { d.classList.add('done'); return; }
    const c = RW.BY_ID[item.who];
    d.classList.toggle('enemy', item.enemy); d.classList.remove('done');
    $('dialog-portrait').style.backgroundImage = `url('${src(c.image)}')`;
    $('dialog-speaker').textContent = c.name;
    if (item.enemy) { A.sfx('alarm'); shake(); }
    typeText($('dialog-text'), item.line);
  }
  function typeText(el, text) {
    clearInterval(typing && typing.timer);
    let i = 0; el.textContent = '';
    typing = { el, text, timer: setInterval(() => {
      i++; el.textContent = text.slice(0, i);
      if (i % 2 === 0) A.sfx('type');
      if (i >= text.length) { clearInterval(typing.timer); typing = null; }
    }, 24) };
  }
  $('dialog').addEventListener('click', () => {
    if (typing) { clearInterval(typing.timer); typing.el.textContent = typing.text; typing = null; return; }
    A.sfx('tap'); nextLine();
  });
  $('brief-back').addEventListener('click', () => { A.sfx('tap'); openMap(); });
  $('brief-go').addEventListener('click', () => { A.sfx('select'); startLevel(briefLevel.id); });

  // ════════════════════════════════════════════════════════════════════════
  //  BATTLE
  // ════════════════════════════════════════════════════════════════════════
  let game = null, busy = true, pendingStat = null, token = 0;
  let finalWarned = false, lastStandWarned = { player: false, cpu: false };

  // Tension: warnings for the last rounds and when someone is down to one card.
  function tensionPrefix() {
    const g = game, L = g.level;
    let prefix = '';
    if (L.roundLimit && g.round <= L.roundLimit) {
      const left = L.roundLimit - g.round + 1;
      if (left <= 3) {
        prefix = left === 1 ? '⏳ LAST ROUND! ' : `⏳ ${left} ROUNDS LEFT! `;
        $('battle').classList.add('final');
        A.setSpeed(1.18); A.sfx('heartbeat');
        if (!finalWarned) {
          finalWarned = true;
          const diff = g.player.length - g.cpu.length;
          toast(diff > 0 ? `⏳ FINAL ROUNDS — you lead by ${diff}. Hold on!` : diff < 0 ? `⏳ FINAL ROUNDS — you're behind by ${-diff}. Fight back!` : '⏳ FINAL ROUNDS — dead even!', 'red');
        }
      }
    }
    if (L.mode !== 'boss') {
      if (g.player.length <= L.teamSize && !lastStandWarned.player) { lastStandWarned.player = true; A.sfx('heartbeat'); toast(L.teamSize > 1 ? '😰 LAST STAND! These are your final fighters!' : '😰 LAST STAND! This is your final card!', 'red'); }
      if (g.cpu.length <= L.teamSize && !lastStandWarned.cpu) { lastStandWarned.cpu = true; toast(L.teamSize > 1 ? '🎯 They are down to their LAST fighters. Finish them!' : '🎯 They are down to their LAST card. Finish them!'); }
      if (g.player.length > L.teamSize) lastStandWarned.player = false;
      if (g.cpu.length > L.teamSize) lastStandWarned.cpu = false;
    } else if (g.player.length === 1 && !lastStandWarned.player) { lastStandWarned.player = true; A.sfx('heartbeat'); toast('😰 ONE HERO LEFT! Make it count!', 'red'); }
    return prefix;
  }

  // Enemy trash talk
  const QUIPS = {
    default: {
      win: ['Heh heh. Mine now.', 'Is that all you got?', 'Too slow, rookie!', 'Another one for my collection!', 'You fight like a hamster!', 'This is MY bar, pal.'],
      lose: ['Lucky shot!', 'Hey! That was my favorite!', "Grrr... you'll pay for that.", "That doesn't count!", 'Beginner\'s luck, I tell ya.'],
      tie: ['Huh. Nobody blinks.', 'Even steven... for now.']
    },
    catcat: {
      win: ['BZZT. TARGET NEUTRALIZED. MEOW.', 'RESISTANCE IS... PURR-TILE.', 'CALCULATED. BZZT.'],
      lose: ['ERROR. ERROR. HISSSS.', 'RECALIBRATING... BZZT.', 'THIS UNIT IS DISPLEASED.'],
      tie: ['STALEMATE DETECTED. BZZT.']
    },
    procutto: {
      win: ['Kneel, rebel scum!', 'You are no match for my cunning.', 'Into the dungeon with you!', 'Delicious. Like a fine aged ham.'],
      lose: ['Impossible! GUARDS!', 'A mere scratch...', 'You will regret that, rodent!', 'Who let these rebels in here?!'],
      tie: ['You stall the inevitable.']
    }
  };
  function quip(outcome) {
    if (Math.random() > 0.5) return;
    const who = game.level.taunt.speaker, c = RW.BY_ID[who];
    const pool = (QUIPS[who] || QUIPS.default)[outcome];
    const line = pool[Math.floor(Math.random() * pool.length)];
    const t = document.createElement('div'); t.className = 'toast quip';
    t.innerHTML = `<img src="${src(c.image)}" alt=""><div><b>${c.name}</b>${line}</div>`;
    $('toasts').appendChild(t); setTimeout(() => t.remove(), 2700);
  }

  function startLevel(id) {
    game = RW.createGame(id);
    token++;
    const L = game.level;
    $('battle-bg').style.backgroundImage = `url('${src(L.bg)}')`;
    $('battle-bg').classList.remove('enraged');
    $('b-level').textContent = L.name;
    const boss = L.mode === 'boss';
    $('scoreboard').classList.toggle('hidden', boss);
    $('bossbar').classList.toggle('hidden', !boss);
    $('battle').classList.toggle('has-events', !!L.events);
    $('battle').classList.toggle('solo', L.teamSize === 1);
    if (boss) $('boss-pips').innerHTML = '<i></i>'.repeat(game.boss.maxHp);
    $('enemy-label').innerHTML = (L.id === 1 ? 'THUGS' : L.id === 2 ? "TUB O'S GANG" : 'THE ORDER') + (L.homeTurf ? `<span class="turf">🏠 HOME TURF +${L.homeTurf}</span>` : '');
    $('tug').classList.toggle('hidden', boss);
    $('battle').classList.remove('final');
    finalWarned = false; lastStandWarned = { player: false, cpu: false };
    $('event-banner').classList.add('hidden');
    $('enemy-row').innerHTML = ''; $('player-row').innerHTML = '';
    show('battle', boss ? 'boss' : 'battle');
    A.setSpeed(1);
    renderScore(false);
    if (boss) { setTimeout(() => { A.sfx('roar'); shake(true); flash('red'); }, 400); }
    beginRound(token);
  }

  function factionLabel(c) { return c.boss ? '👑 BOSS' : c.faction === 'rebel' ? 'REBEL' : c.faction === 'order' ? 'ORDER' : 'PIRATE'; }

  function statsHTML(card, opts) {
    return STATS.map(s => {
      const v = RW.cardStat(game, card, s);
      const known = !opts.unknown;
      const mod = v !== card[s] && !card.boss;
      return `<div class="cs-row${opts.hl === s ? ' hl' : ''}" data-stat="${s}">
        <span class="cs-ico">${RW.STAT_ICONS[s]}</span><span class="cs-name">${RW.STAT_LABELS[s]}</span>
        <span class="cs-bar"><i style="width:${known ? Math.min(100, v * 10) : 0}%"></i></span>
        <span class="cs-val"${mod && known ? ' style="color:var(--green)"' : ''}>${known ? v : '?'}</span></div>`;
    }).join('');
  }

  function cardEl(card, opts) {
    const el = document.createElement('div');
    el.className = `card ${card.faction}${card.boss ? ' boss' : ''}${opts.facedown ? ' facedown' : ''}${opts.unknown ? ' unknown' : ''}${opts.deal ? ' deal' : ''}`;
    if (opts.delay) el.style.animationDelay = opts.delay + 'ms';
    el.innerHTML = `<div class="card-inner">
        <div class="face front">
          <div class="card-art"><img src="${src(card.image)}" alt="${card.name}" draggable="false"><span class="fac">${factionLabel(card)}</span></div>
          <div class="card-name">${card.name}</div>
          <div class="card-stats">${statsHTML(card, opts)}</div>
        </div>
        <div class="face back"><div class="back-logo">🐀</div><div class="back-text">NEW GALACTIC<br>ORDER</div></div>
      </div>`;
    return el;
  }

  function blackout() { return game.event && game.event.id === 'blackout'; }
  function topsy() { return game.event && game.event.id === 'topsy'; }

  function renderEnemy(deal) {
    const row = $('enemy-row'); row.innerHTML = '';
    RW.fighters(game, 'cpu').forEach((c, i) => {
      const reveal = game.visionActive;
      row.appendChild(cardEl(c, { facedown: !reveal && !c.boss, unknown: !reveal, deal, delay: i * 110 }));
    });
  }
  function renderPlayer(deal) {
    const row = $('player-row'); row.innerHTML = '';
    RW.fighters(game, 'player').forEach((c, i) => {
      row.appendChild(cardEl(c, { unknown: blackout(), deal, delay: 200 + i * 110 }));
    });
    renderSynergy();
  }
  function renderSynergy() {
    const syn = RW.synergies(RW.fighters(game, 'player'));
    $('synergy-line').innerHTML = syn.map(s => s.combo
      ? `<span class="chip combo">⚡ ${s.label}: +${s.amount} ${RW.STAT_LABELS[s.stat]}</span>`
      : `<span class="chip">🤝 ${s.label}: +${s.amount} ALL</span>`).join('');
  }

  function renderStatButtons(mode) {
    // mode: 'choose' (your turn), 'locked' (enemy turn) or 'off'
    const totals = {};
    STATS.forEach(s => { totals[s] = RW.teamTotal(game, 'player', s).total; });
    const vals = Object.values(totals);
    const best = topsy() ? Math.min(...vals) : Math.max(...vals);
    const fighters = RW.fighters(game, 'player');
    const comboStats = RW.synergies(fighters).filter(x => x.combo).map(x => x.stat);
    const bo = blackout();
    const wrap = $('stat-buttons');
    wrap.className = 'stat-buttons' + (mode === 'choose' ? ' yourturn' : '') + (mode === 'locked' ? ' locked' : '');
    wrap.innerHTML = STATS.map(s => `<button class="stat-btn${!bo && totals[s] === best && mode === 'choose' ? ' best' : ''}" data-stat="${s}" ${mode === 'choose' ? '' : 'disabled'}>
        ${comboStats.includes(s) ? '<span class="sb-combo">COMBO</span>' : ''}
        <span class="sb-ico">${RW.STAT_ICONS[s]}</span><span class="sb-name">${RW.STAT_LABELS[s]}</span>
        <span class="sb-val">${bo ? '?' : totals[s]}</span></button>`).join('');
  }

  function renderPowerups() {
    $('powerups').innerHTML = Object.keys(RW.POWERUPS).map(k => {
      const p = RW.POWERUPS[k];
      const armed = (k === 'boost' && game.boostArmed) || (k === 'vision' && game.visionActive);
      const usable = !busy && RW.canUse(game, k);
      return `<button class="pu-btn${armed ? ' armed' : ''}" data-pu="${k}" ${usable ? '' : 'disabled'} title="${p.name}: ${p.text}">
        <span class="pu-count">${game.power[k]}</span><span class="pu-ico">${p.icon}</span><span class="pu-name">${p.name.split(' ')[1]}</span></button>`;
    }).join('');
  }

  function renderScore(animate) {
    const g = game;
    if (g.level.mode === 'boss') {
      $('boss-fill').style.width = (g.boss.hp / g.boss.maxHp * 100) + '%';
      $('squad-count').textContent = g.player.length;
      $('dungeon-count').textContent = g.dungeon.length;
      $('boss-rage').textContent = g.boss.enraged ? '🔥 ENRAGED' : '';
    } else {
      const pc = $('player-count'), cc = $('cpu-count'), pot = $('pot-count');
      if (animate && pc.textContent !== String(g.player.length)) bump(pc);
      if (animate && cc.textContent !== String(g.cpu.length)) bump(cc);
      if (animate && pot.textContent !== String(g.pot.length)) bump($('pot-box'));
      pc.textContent = g.player.length; cc.textContent = g.cpu.length; pot.textContent = g.pot.length;
      const share = g.player.length + g.cpu.length ? g.player.length / (g.player.length + g.cpu.length) : 0.5;
      $('tug-fill').style.width = (share * 100) + '%';
      $('tug').classList.toggle('hot', Math.abs(g.player.length - g.cpu.length) <= 2);
      $('pot-box').classList.toggle('empty', g.pot.length === 0);
    }
    const L = g.level;
    $('b-round').textContent = L.roundLimit
      ? (g.round > L.roundLimit ? '⚡ SUDDEN DEATH ⚡' : `ROUND ${g.round} / ${L.roundLimit}`)
      : `ROUND ${g.round}`;
  }

  function announce(html, kind) {
    const a = $('announcer'); a.className = 'announcer ' + (kind || ''); a.innerHTML = html;
    a.classList.remove('hidden'); $('tally').classList.add('hidden');
  }

  async function beginRound(t) {
    busy = true; pendingStat = null;
    $('next-btn').classList.add('hidden'); $('fight-btn').classList.add('hidden');
    renderScore(false);
    // galactic event
    const eb = $('event-banner');
    if (game.event) {
      $('event-icon').textContent = game.event.icon; $('event-name').textContent = game.event.name; $('event-text').textContent = game.event.text;
      eb.classList.remove('hidden', 'drop'); void eb.offsetWidth; eb.classList.add('drop');
      A.sfx(game.event.id === 'calm' ? 'tap' : 'alarm');
      if (game.event.id === 'cheddar') cheeseRain(18);
      if (game.event.id === 'blackout') flash('');
    } else eb.classList.add('hidden');

    announce('', '');
    renderEnemy(true); renderPlayer(true);
    renderStatButtons('off'); renderPowerups();
    A.sfx('flip');
    await sleep(650); if (t !== token) return;

    const prefix = (game.round > (game.level.roundLimit || 1e9) ? '⚡ SUDDEN DEATH! ' : '') + tensionPrefix();
    if (game.picker === 'player') {
      busy = false;
      announce(`${prefix ? prefix + '<br>' : ''}YOUR MOVE — PICK A STAT${topsy() ? ' (LOWEST WINS!)' : ''}`, 'you');
      renderStatButtons('choose'); renderPowerups();
    } else {
      announce(`${prefix ? prefix + '<br>' : ''}ENEMY IS CHOOSING<span class="dots"></span>`, 'enemy');
      renderStatButtons('locked');
      await sleep(1100); if (t !== token) return;
      pendingStat = RW.cpuChooseStat(game);
      A.sfx('alarm');
      markChosen(pendingStat, false);
      announce(`ENEMY CHOSE ${RW.STAT_ICONS[pendingStat]} ${RW.STAT_LABELS[pendingStat]}!<br><small style="font-size:.6rem;color:#aab">Use a power-up — or FIGHT!</small>`, 'enemy');
      busy = false;
      renderPowerups();
      $('fight-btn').classList.remove('hidden');
    }
  }

  function markChosen(stat, mine) {
    const wrap = $('stat-buttons');
    wrap.classList.toggle('mine', mine);
    wrap.querySelectorAll('.stat-btn').forEach(b => b.classList.toggle('chosen', b.dataset.stat === stat));
    document.querySelectorAll('#player-row .cs-row, #enemy-row .cs-row').forEach(r => r.classList.toggle('hl', r.dataset.stat === stat));
  }

  $('stat-buttons').addEventListener('click', e => {
    const b = e.target.closest('.stat-btn'); if (!b || b.disabled || busy || game.picker !== 'player') return;
    clash(b.dataset.stat, token);
  });
  $('fight-btn').addEventListener('click', () => { if (busy || !pendingStat) return; clash(pendingStat, token); });
  $('next-btn').addEventListener('click', () => { if (!game || game.over) return; A.sfx('tap'); beginRound(token); });
  $('battle-quit').addEventListener('click', () => { token++; A.sfx('tap'); A.setSpeed(1); openMap(); });

  // ── power-ups ───────────────────────────────────────────────────────────
  $('powerups').addEventListener('click', async e => {
    const b = e.target.closest('.pu-btn'); if (!b || b.disabled || busy) return;
    const k = b.dataset.pu;
    if (!RW.usePower(game, k)) return;
    const t = token;
    A.sfx('power'); A.buzz(30);
    const c = centerOf(b); burst(c.x, c.y, ['#B266FF', '#e3c6ff', '#FFD700'], 30, 5);
    if (k === 'vision') {
      toast('👁️ JU-JU VISION — the enemy is revealed!', 'purple');
      renderEnemy(false);
      if (pendingStat) markChosen(pendingStat, false);
    } else if (k === 'boost') {
      toast(`🧀 CHEDDAR BOOST ARMED: +${RW.BOOST_AMOUNT} this round!`);
      flash('gold');
    } else if (k === 'swap') {
      busy = true; renderPowerups();
      document.querySelectorAll('#player-row .card').forEach(el => el.classList.add('swap-out'));
      A.sfx('whoosh');
      await sleep(380); if (t !== token) return;
      renderPlayer(true);
      toast('🔀 TRICKSTER SWAP — fresh fighters!', 'purple');
      busy = false;
    }
    renderStatButtons(game.picker === 'player' ? 'choose' : 'locked');
    if (pendingStat) markChosen(pendingStat, false);
    renderPowerups();
  });

  function countUp(el, to, ms) {
    const start = performance.now();
    return new Promise(res => {
      (function step(now) {
        const k = Math.min(1, (now - start) / ms);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step); else res();
      })(start);
    });
  }

  // ── THE CLASH ───────────────────────────────────────────────────────────
  async function clash(stat, t) {
    busy = true;
    $('fight-btn').classList.add('hidden');
    const mine = game.picker === 'player';
    markChosen(stat, mine);
    $('stat-buttons').querySelectorAll('.stat-btn').forEach(b => { b.disabled = true; });
    renderPowerups();
    A.sfx('select');
    const boss = game.level.mode === 'boss';
    const wasEvent = game.event;
    const wasEnraged = boss && game.boss.enraged;

    const res = RW.resolve(game, stat); // rules decide the winner
    if (mine) $('stat-buttons').classList.remove('yourturn');

    // 1. flip the enemy cards
    const enemyEls = Array.from(document.querySelectorAll('#enemy-row .card'));
    const playerEls = Array.from(document.querySelectorAll('#player-row .card'));
    enemyEls.forEach((el, i) => {
      const card = res.cpu.parts[i].card;
      el.classList.remove('unknown');
      el.querySelector('.card-stats').innerHTML = statsHTMLFor(card, stat, wasEvent, wasEnraged);
      setTimeout(() => el.classList.remove('facedown'), i * 120);
    });
    playerEls.forEach((el, i) => {
      if (el.classList.contains('unknown')) {
        el.classList.remove('unknown');
        el.querySelector('.card-stats').innerHTML = statsHTMLFor(res.player.parts[i].card, stat, wasEvent, wasEnraged);
      }
    });
    A.sfx('flip');
    announce(`${RW.STAT_ICONS[stat]} ${RW.STAT_LABELS[stat]} SHOWDOWN!`, '');
    await sleep(700); if (t !== token) return;

    // 2. lunge + impact
    playerEls.forEach(el => el.classList.add('lunge-up'));
    enemyEls.forEach(el => el.classList.add('lunge-down'));
    await sleep(160); if (t !== token) return;
    A.sfx('clash'); flash(''); shake(); A.buzz(40);
    const mid = centerOf($('tally').parentElement);
    burst(mid.x, mid.y, ['#ffffff', '#FFD700', '#00F0FF', '#FF6B00'], 50, 9);

    // 3. tally the totals
    $('announcer').classList.add('hidden');
    const tally = $('tally'); tally.classList.remove('hidden');
    const chip = (b) => `<span class="chip${b.combo ? ' combo' : ''}">${b.label} +${b.amount}</span>`;
    $('chips-you').innerHTML = res.player.bonuses.map(chip).join('');
    $('chips-cpu').innerHTML = res.cpu.bonuses.map(chip).join('') + (topsy0(wasEvent) ? '<span class="chip combo">🙃 LOWEST WINS</span>' : '');
    await Promise.all([countUp($('tally-you'), res.player.total, 650), countUp($('tally-cpu'), res.cpu.total, 650)]);
    if (t !== token) return;
    await sleep(250); if (t !== token) return;

    // 4. outcome
    playerEls.forEach(el => el.classList.remove('lunge-up'));
    enemyEls.forEach(el => el.classList.remove('lunge-down'));
    const youWin = res.winner === 'player', youLose = res.winner === 'cpu';
    const winEls = youWin ? playerEls : youLose ? enemyEls : [];
    const loseEls = youWin ? enemyEls : youLose ? playerEls : [];
    winEls.forEach(el => el.classList.add('winner'));
    loseEls.forEach(el => el.classList.add('loser'));
    if (youWin) {
      const crit = boss && res.bossDamage >= 2;
      stamp(crit ? 'CRITICAL!<small>DOUBLE DAMAGE</small>' : `VICTORY!<small>${res.player.total} BEATS ${res.cpu.total}</small>`, 'win');
      A.sfx('win'); flash(''); A.buzz([30, 40, 30]);
      playerEls.forEach(el => { const c = centerOf(el); burst(c.x, c.y, ['#00F0FF', '#ffffff', '#39FF88', '#FFD700'], 45, 8); });
    } else if (youLose) {
      stamp(`DEFEAT!<small>${res.cpu.total} BEATS ${res.player.total}</small>`, 'lose');
      A.sfx('lose'); flash('red'); shake(true); A.buzz([80, 50, 120]);
      enemyEls.forEach(el => { const c = centerOf(el); burst(c.x, c.y, ['#FF3344', '#FF6B00', '#000000'], 35, 7); });
    } else {
      stamp(boss ? 'STALEMATE!<small>EVERYONE REGROUPS</small>' : 'STANDOFF!<small>CARDS GO TO THE CHEDDAR POT</small>', 'tie');
      A.sfx('tie'); flash('gold');
    }

    setTimeout(() => { if (t === token) quip(youWin ? 'lose' : youLose ? 'win' : 'tie'); }, 700);

    // boss damage
    if (boss && youWin) {
      await sleep(350); if (t !== token) return;
      A.sfx('boom'); shake(true);
      const bb = centerOf($('bossbar'));
      const d = document.createElement('div'); d.className = 'dmg'; d.textContent = '-' + res.bossDamage + (res.bossDamage > 1 ? '!!' : '');
      d.style.left = (bb.x - 20) + 'px'; d.style.top = (bb.y - 10) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
      burst(bb.x, bb.y, ['#FF3344', '#FF6B00', '#FFD700'], 40, 7);
    }
    renderScore(true);
    await sleep(1050); if (t !== token) return;

    // 5. cards fly to their new owners
    if (boss) {
      if (youWin) { enemyEls.slice(1).forEach(el => el.classList.add('fly-up')); playerEls.forEach(el => el.classList.add('fly-down')); }
      else if (youLose) { playerEls[0] && playerEls[0].classList.add('fly-pot'); playerEls.slice(1).forEach(el => el.classList.add('fly-down')); }
      else { playerEls.forEach(el => el.classList.add('fly-down')); enemyEls.slice(1).forEach(el => el.classList.add('fly-up')); }
    } else {
      const all = playerEls.concat(enemyEls);
      all.forEach(el => el.classList.add(youWin ? 'fly-down' : youLose ? 'fly-up' : 'fly-pot'));
    }
    A.sfx('whoosh');
    await sleep(550); if (t !== token) return;
    renderScore(true);

    // 6. rewards + news
    if (res.potTaken) { A.sfx('coin'); toast(`🧀 ${youWin ? 'YOU' : 'THEY'} RAIDED THE POT: +${res.potTaken} CARDS!`, youWin ? '' : 'red'); }
    if (res.captured.length && boss && youLose) toast(`⛓ ${res.captured[0].name} was thrown in the dungeon!`, 'red');
    if (res.streakReward) {
      const p = RW.POWERUPS[res.streakReward];
      A.sfx('power'); toast(`🔥 ${game.streak} WIN STREAK! BONUS ${p.icon} ${p.name}`, 'purple');
    }
    res.rewards.forEach(k => { const p = RW.POWERUPS[k]; A.sfx('coin'); toast(`🧀 CHEDDAR RAIN! FREE ${p.icon} ${p.name}`); });
    if (game.streak >= 2 && youWin && !res.streakReward) toast(`🔥 ${game.streak} IN A ROW!`);

    if (res.enragedNow) {
      await sleep(500); if (t !== token) return;
      A.sfx('roar'); flash('red'); shake(true); A.buzz([200, 100, 200]);
      stamp('KING PROCUTTO IS ENRAGED!<small>+2 TO ALL HIS STATS</small>', 'rage', 2000);
      $('battle-bg').classList.add('enraged'); A.setSpeed(1.25); starTint = '255,90,90';
      setTimeout(() => { starTint = null; }, 2500);
      await sleep(1600); if (t !== token) return;
    }

    if (res.over) {
      await sleep(600); if (t !== token) return;
      endGame();
      return;
    }
    $('tally').classList.add('hidden');
    announce(game.picker === 'player' ? 'NEXT: YOUR CHOICE' : 'NEXT: THE ENEMY CHOOSES', game.picker === 'player' ? 'you' : 'enemy');
    renderStatButtons('off'); renderPowerups();
    $('next-btn').classList.remove('hidden');
  }
  function topsy0(ev) { return ev && ev.id === 'topsy'; }
  function statsHTMLFor(card, hl, ev, enraged) {
    // values as they were during the clash (that round's event and boss mood, not the next one)
    const saved = game.event, savedRage = game.boss && game.boss.enraged;
    game.event = ev; if (game.boss) game.boss.enraged = enraged;
    const h = statsHTML(card, { hl });
    game.event = saved; if (game.boss) game.boss.enraged = savedRage;
    return h;
  }

  // ════════════════════════════════════════════════════════════════════════
  //  RESULT
  // ════════════════════════════════════════════════════════════════════════
  const WIN_TEXT = {
    1: 'Thugs Row has been cleaned out. The bartender owes you a free cheese shake.',
    2: "Tub O's palace is in ruins and his gang is fleeing in every direction. Nice teamwork!",
    3: 'You survived the chaos of Ice Planet Cube. The road to the King is open!',
    4: 'KING PROCUTTO HAS FALLEN! The New Galactic Order crumbles like stale crackers. The galaxy is free!'
  };
  const LOSE_TEXT = {
    1: "The thugs took your cards and your lunch money. Shake it off and try again!",
    2: "Tub O swallowed your squad whole. He didn't even chew. Try a different strategy!",
    3: 'Frozen solid on Ice Planet Cube. Watch those Galactic Events!',
    4: 'King Procutto has frozen you in Cheddarite. The Rebellion needs you to try again!'
  };
  function endGame() {
    const g = game, L = g.level, win = g.over === 'win';
    const st = RW.stars(g);
    if (win) {
      progress.victories++;
      progress.stars[L.id] = Math.max(progress.stars[L.id] || 0, st);
      progress.unlocked = Math.max(progress.unlocked, Math.min(RW.LEVELS.length, L.id + 1));
      if (L.mode === 'boss') progress.beatGame = true;
      saveProgress();
    }
    const art = $('result-art');
    art.className = 'result-art' + (win ? '' : ' lose');
    art.style.backgroundImage = `url('${src(win ? (L.mode === 'boss' ? 'images/gallery/Hero Journey 1.webp' : L.bg) : 'images/gallery/Cheddarite 1.webp')}')`;
    const title = $('result-title');
    title.className = 'result-title ' + (win ? 'win' : 'lose');
    title.textContent = win ? (L.mode === 'boss' ? 'GALAXY SAVED!' : 'MISSION COMPLETE!') : (L.mode === 'boss' || L.id === 3 ? 'FROZEN IN CHEDDARITE!' : 'DEFEATED!');
    $('result-msg').textContent = win ? WIN_TEXT[L.id] : LOSE_TEXT[L.id];
    $('result-stars').innerHTML = win ? '<span>⭐</span><span>⭐</span><span>⭐</span>' : '';
    const rows = [['ROUNDS', g.round], ['WON', g.won], ['LOST', g.lost], ['TIES', g.ties], ['BEST STREAK', g.bestStreak], ['POWER-UPS', g.powerUsed]];
    if (L.mode === 'boss') rows.push(['HEROES LEFT', g.player.length], ['BOSS HP', g.boss.hp + '/' + g.boss.maxHp]);
    $('result-stats').innerHTML = rows.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
    const btns = [];
    const nextL = RW.LEVELS.find(l => l.id === L.id + 1);
    if (win && L.mode === 'boss') btns.push('<button class="btn primary big pulse" data-act="ending">🎬 THE ENDING</button>');
    else if (win && nextL) btns.push(`<button class="btn primary big pulse" data-act="next">NEXT MISSION ▶</button>`);
    btns.push(`<button class="btn ${win ? 'cyan' : 'primary big pulse'}" data-act="retry">↻ ${win ? 'PLAY AGAIN' : 'TRY AGAIN'}</button>`);
    btns.push('<button class="btn" data-act="map">🌌 GALACTIC MAP</button>');
    $('result-buttons').innerHTML = btns.join('');

    show('result', win ? 'victory' : null);
    A.setSpeed(1);
    if (win) {
      A.sfx('fanfare'); confetti(L.mode === 'boss' ? 260 : 150);
      if (L.mode === 'boss') setTimeout(() => cheeseRain(40), 900);
      const spans = $('result-stars').querySelectorAll('span');
      for (let i = 0; i < st; i++) setTimeout(() => { spans[i].classList.add('on'); A.sfx('star', i); const c = centerOf(spans[i]); burst(c.x, c.y, ['#FFD700', '#FFF6B0'], 24, 5); }, 900 + i * 450);
    } else {
      A.sfx('doom'); flash('red');
    }
  }
  $('result-buttons').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    A.sfx('select');
    const L = game.level;
    if (b.dataset.act === 'next') openBriefing(L.id + 1);
    else if (b.dataset.act === 'retry') startLevel(L.id);
    else if (b.dataset.act === 'ending') playCrawl('ending', () => { renderTitle(); show('title'); });
    else openMap();
  });

  // ════════════════════════════════════════════════════════════════════════
  //  HOW TO PLAY
  // ════════════════════════════════════════════════════════════════════════
  function openHowTo() {
    const P = RW.POWERUPS;
    $('howto-body').innerHTML = `
      <p>Every character card has five stats: ${STATS.map(s => `${RW.STAT_ICONS[s]} <b>${RW.STAT_LABELS[s]}</b>`).join(', ')}.</p>
      <h3>THE BASICS</h3>
      <ul class="rule-list">
        <li>You and the enemy <b>take turns</b> choosing a stat. Your numbers are shown on the buttons. The <b style="color:var(--green)">green</b> one is your best.</li>
        <li>Higher total wins, and the winner <b>captures</b> the loser's cards.</li>
        <li>On a tie, the cards go into the <b>🧀 Cheddar Pot</b>. The next winner grabs the whole pot.</li>
        <li>Capture every card, or have the most when the rounds run out. If it's tied, it's <b>SUDDEN DEATH</b>.</li>
        <li>🏠 <b>HOME TURF</b>: enemies fighting on their own turf get <b>+1</b> on every clash, so a tie on paper is a loss.</li>
      </ul>
      <h3>POWER-UPS (TAP BEFORE A CLASH)</h3>
      <ul class="rule-list">${Object.values(P).map(p => `<li>${p.icon} <b>${p.name}</b>: ${p.text}</li>`).join('')}
        <li>🔥 Win <b>${RW.STREAK_REWARD} in a row</b> to earn a bonus power-up.</li></ul>
      <h3>TAG TEAM (2 VS 2)</h3>
      <ul class="rule-list">
        <li>Two fighters per side, and their stats <b>add together</b>.</li>
        <li>Two cards from the same faction get <b>+${RW.FACTION_BOND} BOND</b> on every stat.</li>
        <li>Famous duos unlock <b>COMBOS</b>:</li>
        ${RW.COMBOS.map(c => `<li>⚡ <b>${c.name}</b>: ${RW.BY_ID[c.a].name} + ${RW.BY_ID[c.b].name} → +${c.bonus} ${RW.STAT_LABELS[c.stat]}</li>`).join('')}
      </ul>
      <h3>GALACTIC EVENTS (ICE PLANET CUBE)</h3>
      <ul class="rule-list">${RW.EVENTS.map(e => `<li>${e.icon} <b>${e.name}</b>: ${e.text}</li>`).join('')}</ul>
      <h3>BOSS BATTLE</h3>
      <ul class="rule-list">
        <li>King Procutto fights beside one of his guards. Win rounds to drain his shield bar. Win by 6 or more for a <b>CRITICAL</b> double hit.</li>
        <li>Lose a round and your lead hero goes to the dungeon. Lose them all and it's over.</li>
        <li>Below a third of his health he becomes <b>ENRAGED</b>.</li>
      </ul>
      <p style="margin-top:14px;font-size:.85rem;color:#778">Psst... tap the RATS WARS logo five times on the title screen.</p>`;
    $('howto').classList.remove('hidden');
  }
  $('howto-close').addEventListener('click', () => { A.sfx('tap'); $('howto').classList.add('hidden'); });
  $('howto').addEventListener('click', e => { if (e.target.id === 'howto') $('howto').classList.add('hidden'); });

  // handy for testing from the browser console
  window.RWDebug = { get game() { return game; }, startLevel, unlockAll, progress: () => progress };
})();
