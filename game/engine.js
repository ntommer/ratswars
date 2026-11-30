/* ==========================================================================
   RATS WARS: GALACTIC SHOWDOWN — game rules ("the engine")
   This file has no visuals. It only knows the cards, the levels and the
   rules, so it can also be tested on its own.
   ========================================================================== */
(function (root) {
  'use strict';

  const STATS = ['juju', 'combat', 'cunning', 'weapons', 'trickster'];
  const STAT_LABELS = { juju: 'JU-JU', combat: 'COMBAT', cunning: 'CUNNING', weapons: 'WEAPONS', trickster: 'TRICKSTER' };
  const STAT_ICONS = { juju: '🌀', combat: '👊', cunning: '🧠', weapons: '💥', trickster: '🃏' };

  const CHARACTERS = [
    { id: 'b3vr', name: 'B3VR', image: 'images/characters/hero_1769630536998.webp',
      desc: 'Long on intellect, short on social graces', faction: 'rebel',
      juju: 2, combat: 3, cunning: 9, weapons: 4, trickster: 8 },
    { id: 'daddio', name: 'DADDIO', image: 'images/characters/DADDIO 2.webp',
      desc: 'Universal personification of Daddy Issues', faction: 'order',
      juju: 8, combat: 10, cunning: 5, weapons: 8, trickster: 3 },
    { id: 'jack', name: 'JACK PAINTSCRAPER', image: 'images/characters/Jack Paintscraper.webp',
      desc: 'Boyish good looks, depths of his shallowness', faction: 'rebel',
      juju: 3, combat: 7, cunning: 8, weapons: 7, trickster: 9 },
    { id: 'lima', name: 'PRINCESS LIMA BEANS', image: 'images/characters/Princess Lima Beans.webp',
      desc: 'Always sassy, always fun to watch', faction: 'rebel',
      juju: 5, combat: 9, cunning: 7, weapons: 8, trickster: 6 },
    { id: 'tubo', name: 'TUB O THE GUT', image: 'images/characters/Tubo 2.webp',
      desc: 'Ruthless kingpin, always hungry for more', faction: 'order',
      juju: 1, combat: 4, cunning: 8, weapons: 6, trickster: 9 },
    { id: 'procutto', name: 'KING PROCUTTO', image: 'images/characters/King Procutto 2.webp',
      desc: 'Devilish King of the New Galactic Order', faction: 'order',
      juju: 7, combat: 4, cunning: 10, weapons: 5, trickster: 7 },
    { id: 'catcat', name: 'CAT CAT WALKER', image: 'images/characters/CAT CAT Walker.webp',
      desc: 'Deadly mechanical beasts of Ice Planet Cube', faction: 'order',
      juju: 0, combat: 8, cunning: 2, weapons: 10, trickster: 1 },
    { id: 'biscotti', name: 'BISCOTTI & HAM', image: 'images/characters/Biscotti and Ham 3.webp',
      desc: 'Space pirates — any job if the cheddar is right', faction: 'neutral',
      juju: 2, combat: 7, cunning: 7, weapons: 9, trickster: 8 },
    { id: 'r4t5', name: 'R4T5', image: 'images/characters/R4T5 4.webp',
      desc: 'Helpful if nervous — key to galactic history', faction: 'rebel',
      juju: 3, combat: 2, cunning: 6, weapons: 3, trickster: 10 },
    { id: 'yolo', name: 'YOLO', image: 'images/characters/Yolo 2.webp',
      desc: 'Sensei to the stars. Handy with the Ju-Ju', faction: 'rebel',
      juju: 10, combat: 8, cunning: 7, weapons: 3, trickster: 7 },
    { id: 'okie', name: 'OKIE JUAN DOKIE', image: 'images/characters/Okie.webp',
      desc: 'Teacher of the Ju-Ju Knights', faction: 'rebel',
      juju: 9, combat: 7, cunning: 8, weapons: 5, trickster: 5 },
    { id: 'gutter', name: 'GUTTER BRIGADE', image: 'images/characters/Gutter Brigade 1.webp',
      desc: 'Tip of the spear for the New Galactic Order', faction: 'order',
      juju: 1, combat: 6, cunning: 3, weapons: 9, trickster: 2 }
  ];
  const BY_ID = {};
  CHARACTERS.forEach(c => { BY_ID[c.id] = c; });

  // Famous duos get a bonus on one stat when they fight side by side (2-vs-2 levels).
  const COMBOS = [
    { a: 'yolo', b: 'okie', name: 'JU-JU MASTERS', stat: 'juju', bonus: 4 },
    { a: 'jack', b: 'lima', name: 'ROYAL RESCUE', stat: 'combat', bonus: 4 },
    { a: 'b3vr', b: 'r4t5', name: 'NERD ALERT', stat: 'cunning', bonus: 4 },
    { a: 'daddio', b: 'procutto', name: 'DARK DYNASTY', stat: 'juju', bonus: 4 },
    { a: 'tubo', b: 'biscotti', name: 'SHADY DEAL', stat: 'trickster', bonus: 4 },
    { a: 'catcat', b: 'gutter', name: 'SHOCK & PAW', stat: 'weapons', bonus: 4 },
    { a: 'jack', b: 'biscotti', name: "SMUGGLER'S RUN", stat: 'weapons', bonus: 4 }
  ];
  const FACTION_BOND = 2;

  // Random "Galactic Events" (Level 3). Each round one is drawn.
  const EVENTS = [
    { id: 'calm', name: 'CALM SPACE', icon: '✨', text: 'No disturbances. Fight fair... for once.', weight: 3 },
    { id: 'jujustorm', name: 'JU-JU STORM', icon: '🌀', text: 'Ju-Ju counts DOUBLE this round!', weight: 2 },
    { id: 'rebelrally', name: 'REBEL RALLY', icon: '🔵', text: 'Rebel cards get +2 to every stat!', weight: 2 },
    { id: 'crackdown', name: 'ORDER CRACKDOWN', icon: '🔴', text: 'Order cards get +2 to every stat!', weight: 2 },
    { id: 'pirate', name: 'PIRATE RADIO', icon: '🏴‍☠️', text: 'Neutral scoundrels get +4!', weight: 1 },
    { id: 'topsy', name: 'TOPSY-TURVY', icon: '🙃', text: 'Gravity flipped — LOWEST total wins!', weight: 2 },
    { id: 'blackout', name: 'BLACKOUT', icon: '🌑', text: 'Power cut! Your own stats are hidden!', weight: 1 },
    { id: 'cheddar', name: 'CHEDDAR RAIN', icon: '🧀', text: 'Round winner grabs a free power-up!', weight: 2 }
  ];
  const EVENT_BY_ID = {};
  EVENTS.forEach(e => { EVENT_BY_ID[e.id] = e; });

  const LEVELS = [
    { id: 1, name: 'THUGS ROW', subtitle: 'The Cantina Duel', mode: 'duel', teamSize: 1,
      roundLimit: 15, cpuSkill: 0.5, homeTurf: 1, bg: 'images/gallery/Thugs Row.webp',
      tag: '1 VS 1 DUEL',
      briefing: { speaker: 'yolo', lines: [
        'Young one, every legend begins in a dive bar.',
        'Duel the thugs of Thugs Row one card at a time. You can see YOUR stats — choose wisely.',
        'You and the thugs take turns choosing the stat. Higher number wins both cards. Ties go into the Cheddar Pot.',
        'Careful: this is THEIR bar. HOME TURF gives them +1 on every clash, so a tie on paper is a loss. Save your power-ups for the big moments!'
      ] },
      taunt: { speaker: 'tubo', line: 'Heh heh heh... another sucker walks into my bar.' } },
    { id: 2, name: "TUB O'S PALACE", subtitle: 'Tag-Team Mayhem', mode: 'tag', teamSize: 2,
      roundLimit: 16, cpuSkill: 0.8, homeTurf: 1, bg: 'images/gallery/TUBOs Palace.webp',
      tag: '2 VS 2 TAG TEAM',
      briefing: { speaker: 'jack', lines: [
        "Tub O's palace. Smells like old cheese and bad decisions. I love it.",
        'In here we fight in PAIRS. Your two cards add their stats together.',
        'Two cards from the same faction get +2 FACTION BOND. Famous duos unlock secret COMBOS. Winner takes all four cards!'
      ] },
      taunt: { speaker: 'tubo', line: 'Bring your friends. I am VERY hungry.' } },
    { id: 3, name: 'ICE PLANET CUBE', subtitle: 'Storms of Chaos', mode: 'tag', teamSize: 2, events: true,
      roundLimit: 16, cpuSkill: 0.95, homeTurf: 1, bg: 'images/gallery/Frozen Ham.webp',
      tag: '2 VS 2 + GALACTIC EVENTS',
      briefing: { speaker: 'lima', lines: [
        'Ice Planet Cube. Cold enough to freeze your whiskers off.',
        'The weather here is CHAOS. Every round a Galactic Event changes the rules.',
        'Watch the event banner before you pick. Sometimes the LOWEST total wins. Sometimes you fight in the dark.'
      ] },
      taunt: { speaker: 'catcat', line: 'BZZT. TARGETS ACQUIRED. MEOW. BZZT.' } },
    { id: 4, name: 'THRONE OF PROCUTTO', subtitle: 'The Final Showdown', mode: 'boss', teamSize: 2,
      bossHP: 5, cpuSkill: 1, bg: 'images/gallery/Proscutto Standing.webp',
      tag: 'BOSS BATTLE',
      briefing: { speaker: 'okie', lines: [
        'This is it. The throne room of King Procutto himself.',
        'You command the Rebel squad. The King fights beside one of his guards — their stats combine.',
        'Win a round to crack his shields. Lose, and one of your heroes is thrown in the dungeon. When he is wounded, he gets ANGRY.'
      ] },
      taunt: { speaker: 'procutto', line: 'Kneel before the New Galactic Order... or be sliced thin.' } }
  ];

  const BOSS_BONUS = 1;     // King Procutto's stat boost in his own throne room
  const ENRAGE_BONUS = 2;   // extra boost once he is badly wounded
  const BOOST_AMOUNT = 3;   // Cheddar Boost power-up
  const STREAK_REWARD = 3;  // win this many in a row to earn a power-up
  const MAX_POWER = 3;
  const POWERUPS = {
    vision: { name: 'JU-JU VISION', icon: '👁️', text: "Peek at the enemy's stats this round" },
    swap: { name: 'TRICKSTER SWAP', icon: '🔀', text: 'Send your fighters to the back of your deck' },
    boost: { name: 'CHEDDAR BOOST', icon: '🧀', text: '+' + BOOST_AMOUNT + ' to your total this round' }
  };

  // ── helpers ──────────────────────────────────────────────────────────────
  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickWeighted(list, rng) {
    const total = list.reduce((s, e) => s + e.weight, 0);
    let r = rng() * total;
    for (const e of list) { r -= e.weight; if (r < 0) return e; }
    return list[list.length - 1];
  }
  function bossCard() {
    const k = BY_ID.procutto;
    const c = Object.assign({}, k, { boss: true });
    STATS.forEach(s => { c[s] = k[s] + BOSS_BONUS; });
    return c;
  }

  // ── setup ────────────────────────────────────────────────────────────────
  function createGame(levelId, rng) {
    rng = rng || Math.random;
    const level = LEVELS.find(l => l.id === levelId) || LEVELS[0];
    const g = {
      level, rng,
      player: [], cpu: [], pot: [], dungeon: [],
      round: 0, picker: 'player', event: null,
      power: { vision: 1, swap: 1, boost: 1 },
      boostArmed: false, visionActive: false,
      streak: 0, bestStreak: 0, won: 0, lost: 0, ties: 0, powerUsed: 0,
      boss: null, over: null, suddenDeath: false
    };
    if (level.mode === 'boss') {
      g.player = shuffle(CHARACTERS.filter(c => c.faction !== 'order'), rng);
      g.boss = { card: bossCard(), hp: level.bossHP, maxHp: level.bossHP, enraged: false,
        guards: shuffle(CHARACTERS.filter(c => c.faction === 'order' && c.id !== 'procutto'), rng) };
    } else {
      const deck = shuffle(CHARACTERS, rng);
      g.player = deck.slice(0, 6);
      g.cpu = deck.slice(6, 12);
    }
    startRound(g);
    return g;
  }

  function startRound(g) {
    g.round++;
    g.visionActive = false;
    g.event = g.level.events ? pickWeighted(EVENTS, g.rng) : null;
    return g;
  }

  // ── who is fighting ──────────────────────────────────────────────────────
  function fighters(g, side) {
    if (side === 'cpu' && g.level.mode === 'boss') return [g.boss.card, g.boss.guards[0]];
    const deck = side === 'player' ? g.player : g.cpu;
    return deck.slice(0, g.level.teamSize);
  }

  function cardStat(g, card, stat) {
    let v = card[stat];
    const ev = g.event && g.event.id;
    if (ev === 'jujustorm' && stat === 'juju') v *= 2;
    if (ev === 'rebelrally' && card.faction === 'rebel') v += 2;
    if (ev === 'crackdown' && card.faction === 'order') v += 2;
    if (ev === 'pirate' && card.faction === 'neutral') v += 4;
    if (card.boss && g.boss && g.boss.enraged) v += ENRAGE_BONUS;
    return v;
  }

  function synergies(cards, stat) {
    const out = [];
    if (cards.length < 2) return out;
    const [a, b] = cards;
    if (a.faction === b.faction && a.faction !== 'neutral') {
      out.push({ label: (a.faction === 'rebel' ? 'REBEL' : 'ORDER') + ' BOND', amount: FACTION_BOND });
    }
    COMBOS.forEach(c => {
      const ids = [a.id, b.id];
      if (ids.includes(c.a) && ids.includes(c.b) && (!stat || c.stat === stat)) {
        out.push({ label: c.name, amount: c.bonus, stat: c.stat, combo: true });
      }
    });
    return out;
  }

  // Full breakdown of one side's total for a stat.
  function teamTotal(g, side, stat, opts) {
    opts = opts || {};
    const cards = fighters(g, side);
    const parts = cards.map(c => ({ card: c, value: cardStat(g, c, stat) }));
    const bonuses = synergies(cards, stat).slice();
    if (side === 'player' && g.boostArmed && !opts.ignoreBoost) bonuses.push({ label: 'CHEDDAR BOOST', amount: BOOST_AMOUNT });
    if (side === 'cpu' && g.level.homeTurf) bonuses.push({ label: 'HOME TURF', amount: g.level.homeTurf });
    const total = parts.reduce((s, p) => s + p.value, 0) + bonuses.reduce((s, b) => s + b.amount, 0);
    return { parts, bonuses, total };
  }

  // Which stat would the computer choose?
  function cpuChooseStat(g) {
    const low = !!(g.event && g.event.id === 'topsy');
    const ranked = STATS.map(s => ({ s, t: teamTotal(g, 'cpu', s).total + g.rng() * 0.01 }))
      .sort((x, y) => low ? x.t - y.t : y.t - x.t);
    if (g.rng() < g.level.cpuSkill) return ranked[0].s;
    return ranked[Math.floor(g.rng() * 3)].s;
  }

  // ── power-ups ────────────────────────────────────────────────────────────
  function canUse(g, kind) {
    if (g.over || g.power[kind] <= 0) return false;
    if (kind === 'swap') return g.player.length > g.level.teamSize;
    if (kind === 'boost') return !g.boostArmed;
    if (kind === 'vision') return !g.visionActive;
    return false;
  }
  function usePower(g, kind) {
    if (!canUse(g, kind)) return false;
    g.power[kind]--; g.powerUsed++;
    if (kind === 'vision') g.visionActive = true;
    if (kind === 'boost') g.boostArmed = true;
    if (kind === 'swap') {
      const n = g.level.teamSize;
      g.player = g.player.slice(n).concat(g.player.slice(0, n));
    }
    return true;
  }
  function grantRandomPower(g) {
    const open = Object.keys(POWERUPS).filter(k => g.power[k] < MAX_POWER);
    if (!open.length) return null;
    const k = open[Math.floor(g.rng() * open.length)];
    g.power[k]++;
    return k;
  }

  // ── a clash! ─────────────────────────────────────────────────────────────
  function resolve(g, stat) {
    const p = teamTotal(g, 'player', stat);
    const c = teamTotal(g, 'cpu', stat);
    const low = !!(g.event && g.event.id === 'topsy');
    let winner = 'tie';
    if (p.total !== c.total) winner = ((p.total > c.total) !== low) ? 'player' : 'cpu';
    const margin = Math.abs(p.total - c.total);
    const res = { stat, winner, player: p, cpu: c, margin, event: g.event, rewards: [], potTaken: 0,
      captured: [], bossDamage: 0, enragedNow: false, streakReward: null };

    const n = g.level.teamSize;
    g.boostArmed = false;

    if (g.level.mode === 'boss') {
      if (winner === 'player') {
        const dmg = margin >= 6 ? 2 : 1;
        g.boss.hp = Math.max(0, g.boss.hp - dmg);
        res.bossDamage = dmg;
        g.player = g.player.slice(n).concat(g.player.slice(0, n));
        g.boss.guards.push(g.boss.guards.shift());
        if (!g.boss.enraged && g.boss.hp > 0 && g.boss.hp <= Math.ceil(g.boss.maxHp / 3)) {
          g.boss.enraged = true; res.enragedNow = true;
        }
      } else if (winner === 'cpu') {
        const lead = g.player.shift();
        g.dungeon.push(lead); res.captured = [lead];
        if (g.player.length > 1) g.player.push(g.player.shift());
      } else {
        // stalemate: everyone regroups
        g.player = g.player.slice(n).concat(g.player.slice(0, n));
        g.boss.guards.push(g.boss.guards.shift());
      }
    } else {
      const pCards = g.player.splice(0, n);
      const cCards = g.cpu.splice(0, n);
      if (winner === 'tie') {
        g.pot.push(...pCards, ...cCards);
      } else {
        // winner's own cards go to the back first, then the captured ones (shuffled)
        const winnerFirst = winner === 'player' ? pCards.concat(shuffle(cCards, g.rng)) : cCards.concat(shuffle(pCards, g.rng));
        const potCards = g.pot.splice(0);
        res.potTaken = potCards.length;
        res.captured = winner === 'player' ? cCards : pCards;
        if (winner === 'player') g.player.push(...winnerFirst, ...potCards);
        else g.cpu.push(...winnerFirst, ...potCards);
      }
    }

    if (winner === 'player') {
      g.won++; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
      if (g.streak > 0 && g.streak % STREAK_REWARD === 0) res.streakReward = grantRandomPower(g);
    } else if (winner === 'cpu') {
      g.lost++; g.streak = 0;
    } else {
      g.ties++;
    }
    if (g.event && g.event.id === 'cheddar' && winner === 'player') {
      const k = grantRandomPower(g); if (k) res.rewards.push(k);
    }

    g.over = checkEnd(g);
    res.over = g.over;
    if (!g.over) {
      g.picker = g.picker === 'player' ? 'cpu' : 'player'; // take turns choosing
      if (g.level.roundLimit && g.round >= g.level.roundLimit && g.player.length === g.cpu.length) g.suddenDeath = true;
      startRound(g);
    }
    return res;
  }

  function checkEnd(g) {
    if (g.level.mode === 'boss') {
      if (g.boss.hp <= 0) return 'win';
      if (g.player.length === 0) return 'lose';
      return null;
    }
    if (g.cpu.length === 0) return 'win';
    if (g.player.length === 0) return 'lose';
    if (g.level.roundLimit && g.round >= g.level.roundLimit && g.player.length !== g.cpu.length) {
      return g.player.length > g.cpu.length ? 'win' : 'lose';
    }
    return null;
  }

  function stars(g) {
    if (g.over !== 'win') return 0;
    if (g.level.mode === 'boss') {
      const left = g.player.length;
      return left >= 5 ? 3 : left >= 3 ? 2 : 1;
    }
    const played = g.won + g.lost;
    const rate = played ? g.won / played : 1;
    return rate >= 0.7 ? 3 : rate >= 0.55 ? 2 : 1;
  }

  const api = { STATS, STAT_LABELS, STAT_ICONS, CHARACTERS, BY_ID, COMBOS, EVENTS, EVENT_BY_ID, LEVELS, POWERUPS,
    BOOST_AMOUNT, STREAK_REWARD, FACTION_BOND,
    createGame, fighters, cardStat, synergies, teamTotal, cpuChooseStat, canUse, usePower, resolve, stars, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RW = api;
})(this);
