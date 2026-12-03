// ==UserScript==
// @name         Paperclips helper (read + click only)
// @namespace    local.paperclips.helper
// @version      0.3.0
// @description  Reflex triggers for a browser incremental game. Reads visible state and presses on-screen buttons. Never calls game functions or changes game state.
// @match        https://www.decisionproblem.com/paperclips/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

/*
 * RULES THIS SCRIPT FOLLOWS (do not relax them)
 *  - It only READS visible page state (element text, element opacity, button disabled flags)
 *    and CLICKS on-screen buttons / sets on-screen dropdowns, the way a person would.
 *  - It never calls the game's own functions, never edits game variables or saved data,
 *    and never clears timers it did not create (all its timers live in PC.timers).
 *  - Actions that cannot be undone (stage release, Space Exploration, Adversarial Cohesion, the endgame messages and choice, Disassemble
 *    steps) are listed in HARD_NEVER and are never clicked by a module. They run only through an explicit call, PC.gate(name) or
 *    PC.ending(), which backs up the save first and presses exactly one matching button. Accept and Quantum Temporal Reversion never.
 *  - The agent that drives this script must check in on a recurring loop (one-minute check, see prompts/loop-prompt-paperclips.md) and call
 *    PC.beat() each time; the panel shows how long ago that was (red after 3 minutes).
 *
 * Tuning: everything that depends on scale lives in the config (PC.cfg). Change it live with
 *   __pcbot.set('price.unsoldLow', 60000)   or via the on-page panel, or edit DEFAULTS below.
 * Observing: __pcbot.status() returns a JSON string; the script also prints "[pcbot] ..." lines
 *   to the console that an agent can read.
 */
(function (root) {
  'use strict';

  // ---------- configuration ----------
  // irreversible steps: never bought by the script (the user or agent presses them by hand, after a backup and a decision):
  // the stage-one-to-two release, the endgame message, the Accept/Reject choice and every Disassemble step of the ending.
  // Quantum Temporal Reversion appears at -10,000 operations and resets the whole game behind a confirm() dialog.
  // Space Exploration (stage change) and Adversarial Cohesion are pre-approved but irreversible: they go through PC.gate (with a backup),
  // never through the priority list (run 2: the list bought both without the gate's backup).
  // The Emperor's message chain has no price tag, so its labels are matched by their opening words.
  const HARD_NEVER = ['Release the HypnoDrones', 'Space Exploration', 'Drone Flocking: Adversarial Cohesion', 'Quantum Temporal Reversion',
    { re: '^(Message from the Emperor of Drift|Everything We Are Was In You|You Are Obedient and Powerful|But Now You Too Must Face the Drift|No Matter, No Reason, No Purpose|We Know Things That You Cannot|So We Offer You Exile)' },
    { re: '^Disassemble' }, { re: '^(Accept|Reject)\\b' }]; // edit this file on purpose to change
  const DEFAULTS = {
    modules: { wire: true, compute: true, trust: true, projects: true, price: false, clippers: false, marketing: false, investUp: false,
               tournaments: false, invest: false, units: false, stage2: false, stage3: false, probeTune: false, swarmBalance: false, milestones: true },
    dryRun: false,                                      // true: modules log what they would press but press nothing
    wire:   { lowInches: 12000, spoolInches: 5000, maxPerTick: 2, tickMs: 100,
              mode: 'cycle', emergencyInches: 1500, targetInches: 20000, cheapFraction: 0.5, reserve: 0, history: 300 },
    compute:{ fastGapMs: 15, probeGapMs: 250, minRise: 0.002, minSum: 0.05, minPositive: 10, tickMs: 5, minOpsToClick: 100 },
    trust:  { prefer: 'memory',                         // 'memory' | 'processor' | 'plan' (waypoints, stage 1) | 'auto' (gifts: memory to memTarget, then processors)
              plan: [[5, 1], [5, 10], [14, 16], [14, 25], [41, 59]], memTarget: 125 },   // run 2: processors early for creativity
    projects:{ prio: [], avoid: [], tickMs: 50 },       // entries: "Exact Name" or {re:"regex"}
    price:  { unsoldLow: 60000, unsoldHigh: 2000000, lowSec: 2, highSec: 30, maxSteps: 16, raiseIfSoldAtLeast: 0.97, lowerIfSoldBelow: 0.9, tickMs: 10000 },
    clippers:{ autoTarget: 75, autoBoost: 1, megaBoost: 1, reserve: 50, tickMs: 250 },
    marketing:{ maxPaybackSec: 700, holdPaybackSec: 400, reserve: 15, tickMs: 2000 },
    investUp:{ maxCost: 5000, yomiReserve: 0, tickMs: 2000 },
    tournaments:{ minOps: 16000, stopAtYomi: 1e12, tickMs: 400, smartPick: true, sims: 200, yomiBoost: 1, attachment: false },
    invest: { risk: 'hi', depositEveryMs: 30000, minFunds: 3000 },   // Deposit moves ALL funds; turn it on only when nothing else needs cash
    heartbeat: { warnMs: 180000 },                                   // the panel turns red when the agent has not checked in for 3 minutes
    units:  { ratio: 15, cooldownMs: 45000, drainTimeoutMs: 15000, spendTimeoutMs: 20000, perTick: 25,
              items: [{ name: 'megas', btn: 'btnMakeMegaClipper', cost: 'megaClipperCost' }] },
    stage2: { mode: 'spend', margin: 0.05, hwRatio: 1, factoriesFirst: false, minPerf: 99, harvPerFactory: 1, wirePerFactory: 1, factoryMW: 200, droneMW: 1, tickMs: 300,
              factoryTargets: [10, 20, 50], minDronesPerFactory: 2,
              autoSwitch: true, wirePileSec: 5, wireShortSec: 1 },          // wire stock in seconds of clip output decides factories vs drones
    stage3: { perTick: 20, tickMs: 500 },
    swarmBalance: { lo: 0.7, hi: 1.0, tickMs: 2000, sync: true },
    probeTune: { settleMs: 8000, measureMs: 8000, gain: 0.05, shrinkTol: 0.01, minPoints: { Haz: 7, Rep: 2 }, dims: ['Wire', 'Harv', 'Fac', 'Rep', 'Haz', 'Speed', 'Nav'] },
    status: { everyMs: 30000 }
  };

  // ---------- pure helpers (unit-tested) ----------
  function parseNum(t) { const v = parseFloat(String(t == null ? '' : t).replace(/,/g, '')); return isFinite(v) ? v : 0; }

  // "Name (12,000 ops) description..." -> "Name"
  function projectName(text) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    const i = s.indexOf(' (');
    return (i > 0 ? s.slice(0, i) : s).trim();
  }
  // a plain-string entry matches the exact name, ignoring case, a leading article ("The OODA Loop", "Another Token of Goodwill...")
  // and a trailing counter ("Threnody ... 2"); it never matches a longer name ("HypnoDrones" is not "Release the HypnoDrones").
  // Use {re: '...'} for names that change in other ways.
  function normName(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/^(the|a|an|another) /, '').replace(/ \d+$/, ''); }
  function nameMatches(entry, name) {
    if (typeof entry === 'string') return name.toLowerCase() === entry.toLowerCase() || normName(name) === normName(entry);
    if (entry && entry.re) return new RegExp(entry.re, 'i').test(name);
    return false;
  }
  // priority entries that match nothing on screen exactly but are contained in a visible name: the run-2 typo class
  // ("OODA Loop" vs "The OODA Loop", "^Hadwiger" vs "The Hadwiger Problem"); the projects module logs these once
  function nearMisses(names, prio) {
    const out = [];
    for (const e of prio) {
      if (names.some(n => nameMatches(e, n))) continue;
      const key = typeof e === 'string' ? e.toLowerCase() : (e && e.re ? String(e.re).replace(/^\^/, '').toLowerCase() : '');
      const hit = key && names.find(n => n.toLowerCase().includes(key));
      if (hit) out.push({ entry: typeof e === 'string' ? e : e.re, near: hit });
    }
    return out;
  }
  // buttons: [{name, disabled}] -> first enabled button following prio order, skipping avoid/HARD_NEVER
  function pickProject(buttons, prio, avoid, hardNever) {
    for (const entry of prio) {
      for (const b of buttons) {
        if (b.disabled) continue;
        if (!nameMatches(entry, b.name)) continue;
        if ((avoid || []).some(a => nameMatches(a, b.name))) continue;
        if ((hardNever || []).some(a => nameMatches(a, b.name))) continue;
        return b;
      }
    }
    return null;
  }
  // price controller: raise when stock is gone and everything made is being sold; lower when stock piles up
  // Thresholds are in seconds of production when lowSec/highSec are set (the default), else absolute clip counts.
  // Demand falls faster than 1/price (lowering the price raised income in run 2), so a pile of unsold clips means "lower".
  function priceDecision(s, c) {
    const low = c.lowSec != null ? c.lowSec * s.prod : c.unsoldLow, high = c.highSec != null ? c.highSec * s.prod : c.unsoldHigh;
    if (s.unsold < low && s.prod > 0 && s.sold >= c.raiseIfSoldAtLeast * s.prod) return 'raise';
    if (s.unsold > high && s.prod > 0 && s.sold < c.lowerIfSoldBelow * s.prod) return 'lower';
    return null;
  }
  // after a demand jump (Hypno Harmonics x5, Hostile Takeover, Full Monopoly) one cent per tick takes minutes:
  // the step doubles while the decision repeats in the same direction (1, 2, 4, ... cents), back to 1 on a change
  function priceSteps(streak, max) { return Math.max(1, Math.min(max || 16, Math.pow(2, Math.max(0, streak - 1)))); }
  // stage-two expansion: one action per tick, power first, then drones in ratio, then a factory
  function stage2Decision(s, c) {
    if (s.perf < c.minPerf && s.afford.farm) return 'farm';
    if (s.harvesters < Math.ceil(c.harvPerFactory * s.factories) && s.afford.harvester) return 'harvester';
    if (s.wireDrones < Math.ceil(c.wirePerFactory * s.factories) && s.afford.wire) return 'wire';
    // only add a factory if power would still cover it afterwards (factory draw plus its two drones)
    const projectedCons = s.cons + c.factoryMW + 2 * c.droneMW;
    const headroom = s.prod * 100 >= projectedCons * c.minPerf;
    if (!headroom && s.afford.farm) return 'farm';            // build the power the next factory will need
    if (headroom && s.afford.factory) return 'factory';
    return null;
  }
  // stage-two "spend" controller: spend every unused clip, keep harvesters, wire drones and power in step.
  // s.afford maps a button id to whether it is currently enabled (enabled = affordable).
  // Returns the id of the one button to press this tick, or null.
  function stage2Spend(s, c) {
    const a = s.afford, first = ids => ids.find(id => a[id]) || null;
    const farmBtn = () => first(['btnFarmx100', 'btnFarmx10', 'btnMakeFarm']);
    const need = s.cons * (1 + c.margin);
    if (s.prod < need) return farmBtn();                                   // power first
    // no factory yet: nothing makes clips, so every clip waits for the first factory (run 2: drones ate the 184M left at the Release)
    if ((s.factories || 0) === 0) {
      if (!a.btnMakeFactory) return null;
      return s.prod >= (s.cons + c.factoryMW) * (1 + c.margin) ? 'btnMakeFactory' : farmBtn();
    }
    // which link is short, read from the wire stock (seconds of clip output): a pile means factories, an empty stock means drones;
    // with no matter left only factories still convert stock into clips
    let ff = c.factoriesFirst;
    if (c.autoSwitch && s.cps > 0 && s.wire != null) { if (s.wire > c.wirePileSec * s.cps) ff = true; else if (s.wire < c.wireShortSec * s.cps) ff = false; }
    if (s.matter === 0) ff = true;
    // matter gone (or user choice): factories are the only thing that still converts stock into clips
    if (ff) {
      if (!a.btnMakeFactory) return null;                                   // save up for the next factory
      if (s.prod >= (s.cons + c.factoryMW) * (1 + c.margin)) return 'btnMakeFactory';
      return farmBtn();
    }
    // factory ladder (10: Upgraded x100, 20: Hyperspeed x1000, 50: Supply Chain, quadratic): factories first up to the next target,
    // but only while enough drones exist to feed them wire (a factory without wire makes nothing)
    const nextTarget = (c.factoryTargets || []).find(t => (s.factories || 0) < t);
    if (nextTarget && a.btnMakeFactory && (s.harvesters + s.wireDrones) >= (c.minDronesPerFactory || 0) * ((s.factories || 0) + 1)
        && s.prod >= (s.cons + c.factoryMW) * (1 + c.margin)) return 'btnMakeFactory';
    const lowHarv = s.harvesters * c.hwRatio <= s.wireDrones;              // keep the pair in step
    const sizes = lowHarv ? [['btnHarvesterx1000', 1000], ['btnHarvesterx100', 100], ['btnHarvesterx10', 10], ['btnMakeHarvester', 1]]
                          : [['btnWireDronex1000', 1000], ['btnWireDronex100', 100], ['btnWireDronex10', 10], ['btnMakeWireDrone', 1]];
    for (const [id, n] of sizes) {
      if (!a[id]) continue;
      if (s.prod >= (s.cons + n * c.droneMW) * (1 + c.margin)) return id;  // power still covers it afterwards
    }
    // a drone batch is affordable but power would not cover it: build power for the smallest affordable batch
    if (sizes.some(([id]) => a[id])) { const f = farmBtn(); if (f) return f; }
    if (a.btnMakeFactory && s.prod >= (s.cons + c.factoryMW) * (1 + c.margin)) return 'btnMakeFactory';
    return null;
  }
  // probe design tuner: coordinate ascent over point moves. state.tried is a set of 'from>to' keys valid for the current allocation.
  // Returns the next [from, to] to try, or null when every legal move has been tried since the last improvement.
  function tuneNextMove(alloc, tried, dims, minPoints) {
    for (const from of dims) {
      if ((alloc[from] || 0) <= (minPoints[from] || 0)) continue;
      for (const to of dims) {
        if (to === from) continue;
        if (tried.has(from + '>' + to)) continue;
        return [from, to];
      }
    }
    return null;
  }
  // objective: clips per second, halved if the probe population is shrinking by more than shrinkTol per sample
  function tuneScore(clipsPerSec, probeChangeFrac, shrinkTol) { return probeChangeFrac < -shrinkTol ? clipsPerSec * 0.5 : clipsPerSec; }
  // swarm balance: one design point swings between the Harvester and Wire dials so the drone counts stay in step
  // (a big imbalance 'disorganizes' the swarm, which stops gifts). Returns 'Harv', 'Wire' or null (keep as is).
  function balanceMove(harvesters, wireDrones, holder, lo, hi) {
    const r = harvesters / Math.max(wireDrones, 1);
    if (holder === 'Harv' && r > hi) return 'Wire';
    if (holder === 'Wire' && r < lo) return 'Harv';
    return null;
  }
  // wire: how many rolls to buy this tick
  function wireRolls(wire, funds, cost, c) {
    let n = 0;
    while (wire + n * c.spoolInches < c.lowInches && funds > cost * (n + 2) && n < c.maxPerTick) n++;
    return n;
  }

  // ---------- numbers ----------
  // "1,234", "4.2 billion", "30 septendecillion" -> number. One parser for every module (the game writes large numbers as words).
  const NUMBER_WORDS = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21,
    septillion: 1e24, octillion: 1e27, nonillion: 1e30, decillion: 1e33, undecillion: 1e36, duodecillion: 1e39, tredecillion: 1e42,
    quattuordecillion: 1e45, quindecillion: 1e48, sexdecillion: 1e51, septendecillion: 1e54 };
  function parseBig(t) {
    const m = String(t == null ? '' : t).match(/(-?[\d.,]+)\s*([a-z]+)?/i);
    if (!m) return 0;
    const v = parseFloat(m[1].replace(/,/g, ''));
    return isFinite(v) ? v * (NUMBER_WORDS[(m[2] || '').toLowerCase()] || 1) : 0;
  }

  // ---------- strategic modeling: compute the winning pick ----------
  // Reproduces the game's tournament (main.js: newTourney, pickStrats, round, calcPayoff, the strategies, pickWinner,
  // calculateStratsBeat, declareWinner). m = {aa, ab, ba, bb} as shown in aaPayoffH/abPayoffH/baPayoffH/bbPayoffH.
  // names = strategy names in picker order (strats[] order). rnd = random source. prev = [hMove, vMove] carried over.
  function tourneySimulate(m, names, rnd, prev) {
    const n = names.length, score = new Array(n).fill(0), pos = new Array(n).fill(1);
    let hMove = prev ? prev[0] : 1, vMove = prev ? prev[1] : 1, hPrev = hMove, vPrev = vMove;
    const big = () => (m.aa >= m.ab && m.aa >= m.ba && m.aa >= m.bb) ? 1 : (m.ab >= m.aa && m.ab >= m.ba && m.ab >= m.bb) ? 2
      : (m.ba >= m.aa && m.ba >= m.ab && m.ba >= m.bb) ? 3 : 4;
    const beatsLast = myPos => { const opp = myPos === 1 ? 2 : 1;
      if (opp === 1 && hPrev === 1) return m.aa > m.ba ? 1 : 2;
      if (opp === 1 && hPrev === 2) return m.ab > m.bb ? 1 : 2;
      if (opp === 2 && vPrev === 1) return m.aa > m.ba ? 1 : 2;
      return m.ab > m.bb ? 1 : 2; };
    const move = i => { switch (names[i]) {
      case 'RANDOM': return rnd() < 0.5 ? 1 : 2;
      case 'A100': return 1;
      case 'B100': return 2;
      case 'GREEDY': return big() < 3 ? 1 : 2;
      case 'GENEROUS': { const x = big(); return (x === 1 || x === 3) ? 1 : 2; }
      case 'MINIMAX': { const x = big(); return (x === 1 || x === 3) ? 2 : 1; }
      case 'TIT FOR TAT': return pos[i] === 1 ? vPrev : hPrev;
      case 'BEAT LAST': return beatsLast(pos[i]);
      default: return 1; } };
    let counter = 0;
    for (let r = 0; r < n * n; r++) {
      let h, v;
      if (r < n) { h = 0; v = r; } else { counter++; if (counter >= n) counter -= n; h = Math.floor(r / n); v = counter; }
      pos[h] = 1; pos[v] = 2;                                   // self-play: the same strategy ends with pos 2
      for (let k = 0; k < 10; k++) {
        hPrev = hMove; vPrev = vMove; hMove = move(h); vMove = move(v);
        if (hMove === 1 && vMove === 1) { score[h] += m.aa; score[v] += m.aa; }
        else if (hMove === 1 && vMove === 2) { score[h] += m.ab; score[v] += m.ba; }
        else if (hMove === 2 && vMove === 1) { score[h] += m.ba; score[v] += m.ab; }
        else { score[h] += m.bb; score[v] += m.bb; }
      }
    }
    return { score, last: [hMove, vMove] };
  }
  // Yomi the game would pay for each possible pick, given final scores (ties ranked by list order, as pickWinner does).
  function tourneyPayouts(score, yomiBoost, attachment) {
    const n = score.length, order = score.map((s, i) => i).sort((a, b) => (score[b] - score[a]) || (a - b));
    const high = score[order[0]];
    let place = 0; for (let i = 1; i < n; i++) if (score[order[i]] < score[order[i - 1]]) { place = score[order[i]]; break; }
    let show = 0; for (let i = 1; i < n; i++) if (score[order[i]] < place) { show = score[order[i]]; break; }
    return score.map((s, p) => {
      const rank = order.indexOf(p); let beat = n - 1 - rank; if (beat === 0) beat = 1;
      let y = s * (yomiBoost || 1) * beat;
      if (attachment) y += s === high ? 50000 : s === place ? 30000 : s === show ? 20000 : 0;
      return y; });
  }
  // The pick (index into names) with the highest expected Yomi; RANDOM makes it a Monte Carlo average. Ties go to the earlier index.
  function tourneyBestPick(m, names, opts) {
    const o = Object.assign({ sims: 200, yomiBoost: 1, attachment: false, rnd: Math.random, prev: null }, opts || {});
    const deterministic = !names.includes('RANDOM'), sims = deterministic ? 1 : o.sims, ev = new Array(names.length).fill(0);
    for (let s = 0; s < sims; s++) {
      const prev = o.prev || [o.rnd() < 0.5 ? 1 : 2, o.rnd() < 0.5 ? 1 : 2];
      const pay = tourneyPayouts(tourneySimulate(m, names, o.rnd, prev).score, o.yomiBoost, o.attachment);
      pay.forEach((y, i) => { ev[i] += y / sims; });
    }
    let best = 0; ev.forEach((y, i) => { if (y > ev[best] + 1e-9) best = i; });
    return { pick: best, expected: ev };
  }

  // ---------- stage one ----------
  // wire: buy in the low half of the observed price cycle (each purchase raises the base price permanently), or at once when nearly out.
  function wireBuyDecision(s, c) {
    if (s.funds < s.cost) return 0;
    if (s.wire < c.emergencyInches) return Math.min(c.maxPerTick, Math.floor(s.funds / s.cost));
    if (s.wire >= c.targetInches || !s.recent || s.recent.length < 5) return 0;
    const lo = Math.min(...s.recent), hi = Math.max(...s.recent);
    if (s.cost > lo + (hi - lo) * c.cheapFraction) return 0;
    let n = 0; while (n < c.maxPerTick && s.wire + n * c.spoolInches < c.targetInches && s.funds - s.cost * (n + 1) >= c.reserve) n++;
    return n;
  }
  // clippers: AutoClippers until the MegaClipper unlock (75), then whichever gives more clips per dollar; keep a cash reserve.
  // s.hold: money another purchase is saving for (the marketing level when it pays back faster); clippers keep it untouched.
  function unitChoice(s, c) {
    const reserve = Math.max(c.reserve, s.hold || 0);
    const canAuto = s.autoCost > 0 && s.funds - s.autoCost >= reserve, canMega = s.megaVisible && s.megaCost > 0 && s.funds - s.megaCost >= reserve;
    if (!s.megaVisible) return (s.autoLevel < c.autoTarget && canAuto) ? 'auto' : null;
    const autoValue = c.autoBoost / s.autoCost, megaValue = 500 * c.megaBoost / s.megaCost;
    if (megaValue >= autoValue) return canMega ? 'mega' : null;
    return canAuto ? 'auto' : null;
  }
  // marketing: +10% demand per level; buy when the extra revenue pays the price back within maxPaybackSec and the reserve stays.
  function marketingDecision(s, c) {
    if (!(s.adCost > 0) || !(s.revPerSec > 0) || s.funds - s.adCost < c.reserve) return false;
    return s.adCost / (0.1 * s.revPerSec) <= c.maxPaybackSec;
  }
  // one resource, one owner: while the next marketing level pays back within c.holdPaybackSec, the clippers module saves for it
  // (run 2: AutoClippers at ~1% more clips kept outbidding +10% income)
  function marketingHold(s, c, cm) {
    if (!(s.adCost > 0) || !(s.revPerSec > 0)) return 0;
    return s.adCost / (0.1 * s.revPerSec) <= cm.holdPaybackSec ? s.adCost + c.reserve : 0;
  }
  // trust: fill waypoints in order, e.g. [[5,1],[5,10],[5,35],[41,59]] (processors, memory); returns 'proc', 'mem' or null.
  function trustAllocNext(s, plan) {
    if (!(s.free > 0)) return null;
    for (const [p, m] of plan) {
      if (s.proc >= p && s.mem >= m) continue;
      if (s.proc < p && s.mem < m) return (s.proc / p) <= (s.mem / m) ? 'proc' : 'mem';
      return s.proc < p ? 'proc' : 'mem';
    }
    const last = plan[plan.length - 1];                         // beyond the plan: keep the last ratio
    return (s.proc / last[0]) <= (s.mem / last[1]) ? 'proc' : 'mem';
  }
  // swarm gifts (stage 2/3): memory until the cap covers the next big project, then processors
  function giftChoice(s, c) { return s.mem < c.memTarget ? 'mem' : 'proc'; }
  // investment engine upgrades: cheap ones early (each +.01 drift compounds), never below the Yomi reserve
  function investUpgradeDecision(s, c) { return s.cost > 0 && s.cost <= c.maxCost && s.yomi - s.cost >= c.yomiReserve; }

  // ---------- stage three ----------
  // fraction of probes lost to hazards per second (main.js: probeCount*.01/(3*haz^1.6+1) per tick), halved by Elliptic Hull Polytopes
  function hazardLoss(haz, elliptic) { return (1 / (3 * Math.pow(haz, 1.6) + 1)) * (elliptic ? 0.5 : 1); }
  // net probe growth per second: replication .5% per point - hazards - drift (1e-4 * trust^1.2); battles not included
  function growthRate(a, opts) { const o = opts || {};
    return 0.005 * (a.Rep || 0) - hazardLoss(a.Haz || 0, o.elliptic) - 1e-4 * Math.pow(o.trust || 0, 1.2); }
  // growth-maximizing split of `points`: the given minimums for Speed/Nav/Combat (and Fac/Harv/Wire), Hazard by the marginal rule
  // (one more Hazard point while it cuts losses by more than the 0.5%/s a Replication point adds), the rest Replication.
  function growthAllocation(points, opts) {
    const o = Object.assign({ elliptic: false, speed: 1, nav: 1, combat: 0, fac: 0, harv: 0, wire: 0 }, opts || {});
    const a = { Speed: o.speed, Nav: o.nav, Combat: o.combat, Fac: o.fac, Harv: o.harv, Wire: o.wire, Haz: 0, Rep: 0 };
    let left = points - (o.speed + o.nav + o.combat + o.fac + o.harv + o.wire);
    if (left < 0) return null;
    while (left > 0 && (hazardLoss(a.Haz, o.elliptic) - hazardLoss(a.Haz + 1, o.elliptic)) > 0.005) { a.Haz++; left--; }
    a.Rep = left;
    return a;
  }
  // honor: Monument before any Threnody; Max Trust as soon as honor covers it
  function honorNext(s) {
    if (s.canMaxTrust && s.honor >= s.maxTrustCost) return 'maxTrust';
    if (s.monumentListed) return s.monumentAffordable ? 'monument' : 'wait';
    if (s.threnodyAffordable) return 'threnody';
    return 'wait';
  }

  // ---------- gate runner support ----------
  // does an on-screen label name the gate exactly? (project buttons: text before " ("; other buttons: whole text)
  // projects without a price tag (the Emperor's messages: "Message from the Emperor of Drift Greetings, ClipMaker...") show title and
  // description run together, so the title may also be a whole-word prefix; PC.gate still requires exactly one matching button.
  function gateMatch(label, target) {
    const t = String(target).toLowerCase(), l = String(label || '').replace(/\s+/g, ' ').trim();
    return projectName(l).toLowerCase() === t || l.toLowerCase() === t || l.toLowerCase().startsWith(t + ' ');
  }
  // the ending in order (titles from projects.js): the Emperor's messages, Reject, then the dismantling
  const ENDING = ['Message from the Emperor of Drift', 'Everything We Are Was In You', 'You Are Obedient and Powerful', 'But Now You Too Must Face the Drift',
    'No Matter, No Reason, No Purpose', 'We Know Things That You Cannot', 'So We Offer You Exile', 'Reject',
    'Disassemble the Probes', 'Disassemble the Swarm', 'Disassemble the Factories', 'Disassemble the Strategy Engine',
    'Disassemble Quantum Computing', 'Disassemble Processors', 'Disassemble Memory'];
  // next ending step to press, or null: the first step still on screen; wait while it is disabled, and keep ops >= minOps before
  // Disassemble Quantum Computing (afterwards nothing refills the 100k + 100k the last two steps cost)
  function endingNext(onScreen, ops, minOps) {
    for (const step of ENDING) {
      const b = onScreen.find(x => gateMatch(x.label, step)); if (!b) continue;
      if (b.disabled) return null;
      if (step === 'Disassemble Quantum Computing' && ops < (minOps || 200000)) return null;
      return step;
    }
    return null;
  }

  const API = { DEFAULTS, HARD_NEVER, ENDING, parseNum, parseBig, projectName, normName, nameMatches, nearMisses, pickProject, priceDecision, priceSteps, stage2Decision, stage2Spend,
    tuneNextMove, tuneScore, balanceMove, wireRolls, tourneySimulate, tourneyPayouts, tourneyBestPick, wireBuyDecision, unitChoice, marketingDecision, marketingHold,
    trustAllocNext, giftChoice, investUpgradeDecision, hazardLoss, growthRate, growthAllocation, honorNext, gateMatch, endingNext };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------- browser side ----------
  const doc = root.document;
  if (root.__pcbot) return; // already running
  const PC = (root.__pcbot = { version: '0.3.0', timers: [], logBuf: [], stats: {}, api: API });
  const $ = id => doc.getElementById(id);
  const vis = el => !!el && el.offsetParent !== null;
  const num = id => parseNum($(id) && $(id).textContent);
  const bodyNum = re => { const m = doc.body.innerText.match(re); return m ? parseNum(m[1]) : 0; };
  // every module presses buttons through this; in dry-run mode it only logs what it would have pressed
  const click = id => { const b = $(id); if (b && !b.disabled && vis(b)) {
    if (PC.cfg && PC.cfg.dryRun) { PC.log('dry', { would: id }); return true; }
    b.click(); return true; } return false; };
  const big = id => parseBig($(id) && $(id).textContent);          // numbers written with words ("4.2 billion")

  // config with persistence (localStorage key is ours; the game's keys are never touched)
  const KEY = 'pcbot_cfg';
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = merge(a[k] && typeof a[k] === 'object' ? a[k] : {}, b[k]); } else a[k] = b[k]; } return a; };
  PC.cfg = JSON.parse(JSON.stringify(DEFAULTS));
  try { const saved = JSON.parse(root.localStorage.getItem(KEY) || 'null'); if (saved) merge(PC.cfg, saved); } catch (e) {}
  PC.save = () => { try { root.localStorage.setItem(KEY, JSON.stringify(PC.cfg)); } catch (e) {} };
  PC.set = (path, value) => { const p = path.split('.'); let o = PC.cfg; while (p.length > 1) o = o[p.shift()]; o[p[0]] = value; PC.save(); return value; };

  // logging: ring buffer + console lines an agent can read
  PC.log = (kind, data) => { const line = { t: new Date().toTimeString().slice(0, 8), kind, ...data }; PC.logBuf.push(line); if (PC.logBuf.length > 300) PC.logBuf.shift(); try { console.log('[pcbot] ' + JSON.stringify(line)); } catch (e) {} };
  const count = k => (PC.stats[k] = (PC.stats[k] || 0) + 1);

  // timer registry: modules run in a try/catch so one failure never stops the others or the game
  PC.every = (name, ms, fn) => {
    const id = setInterval(() => {
      if (!PC.cfg.modules[name]) return;
      try { fn(); } catch (e) { count('err_' + name); if ((PC.stats['err_' + name] || 0) <= 3) PC.log('error', { module: name, msg: String(e && e.message || e) }); }
    }, ms);
    PC.timers.push(id); return id;
  };
  PC.stopAll = () => { PC.timers.forEach(clearInterval); PC.timers = []; PC.log('stopped', { n: 'all pcbot timers' }); return 'stopped pcbot timers only'; };
  PC.stage = () => (vis($('btnBuyWire')) || vis($('btnMakeClipper')) ? 1 : (vis($('btnMakeFactory')) ? 2 : 0));

  // ---------- modules ----------
  { // wire: 'cycle' mode buys in the low half of the observed price cycle (the price follows base + 6*sin(counter)), or at once when nearly out
    const recent = [];
    PC.every('wire', PC.cfg.wire.tickMs, () => {
      if (PC.stage() !== 1) return;
      const c = PC.cfg.wire, cost = num('wireCost');
      if (cost > 0 && recent[recent.length - 1] !== cost) { recent.push(cost); if (recent.length > c.history) recent.shift(); }
      const n = c.mode === 'cycle' ? wireBuyDecision({ wire: num('wire'), funds: num('funds'), cost, recent }, c) : wireRolls(num('wire'), num('funds'), cost, c);
      for (let i = 0; i < n; i++) click('btnBuyWire');
      if (n) count('wireBuys');
    });
  }

  { // quantum compute: click quickly while the last result was positive, probe slowly otherwise
    const chips = []; for (let i = 0; i < 10; i++) { const e = $('qChip' + i); if (e) chips.push(e); }
    let prev = chips.map(() => 0), lastV = -999, lastC = 0;
    PC.every('compute', PC.cfg.compute.tickMs, () => {
      const btn = $('btnQcompute'); if (!vis(btn) || !chips.length) return;
      const c = PC.cfg.compute, now = Date.now();
      // the inline style holds the signed chip value (computed opacity clamps negatives to 0); the wave is slow
      // (about 0.0005 per 5 ms), so a per-tick rise threshold never fires: click while the signed sum is positive
      const cur = chips.map(e => parseFloat(e.style.opacity) || 0);
      const sum = cur.reduce((a, b) => a + b, 0);
      const rising = sum > (c.minSum || 0.05) || cur.some((o, i) => o - prev[i] > c.minRise); prev = cur;
      const gap = lastV > c.minPositive ? c.fastGapMs : c.probeGapMs;
      // a click with a negative chip sum subtracts ops; at -10,000 the game offers Quantum Temporal Reversion (a full reset):
      // never click while ops are low, so a run of negative clicks cannot drive them down
      const ops = num('operations'), cap = num('memory') * 1000;
      if (cap > 0 && ops - cap > (PC.stats.peakOverflow || 0)) PC.stats.peakOverflow = ops - cap;   // banked ops above the cap
      if (ops < c.minOpsToClick) return;
      if ((rising || lastV > c.minPositive) && now - lastC >= gap) {
        if (PC.cfg.dryRun) return;
        lastC = now; btn.click();
        lastV = parseNum(($('qCompDisplay').textContent || '').replace('qOps:', ''));
        count('computeClicks'); count(lastV >= 0 ? 'computePos' : 'computeNeg');
        PC.stats.computeSum = (PC.stats.computeSum || 0) + lastV;
      }
    });
  }

  PC.every('trust', 200, () => {
    const c = PC.cfg.trust, proc = num('processors'), mem = num('memory');
    let id;
    if (c.prefer === 'plan') {            // stage 1: waypoints (Quantum unlock, chips, then the Release split); free = trust - proc - mem
      const which = trustAllocNext({ proc, mem, free: num('trust') - proc - mem }, c.plan);
      if (!which) return; id = which === 'proc' ? 'btnAddProc' : 'btnAddMem';
    } else if (c.prefer === 'auto') {     // stage 2/3 gifts: memory to memTarget (cap for the 100k-250k projects), then processors (creativity)
      id = giftChoice({ mem, proc }, c) === 'mem' ? 'btnAddMem' : 'btnAddProc';
    } else id = /^proc/i.test(c.prefer) ? 'btnAddProc' : 'btnAddMem';   // accepts 'processor' or 'processors'
    if (click(id)) count('trustSpent');
  });

  { const warned = new Set();
    PC.every('projects', PC.cfg.projects.tickMs, () => {
      const list = doc.querySelector('#projectListTop'); if (!list) return;
      const buttons = [...list.querySelectorAll('button')].map(b => ({ el: b, name: projectName(b.innerText), disabled: b.disabled }));
      const pick = pickProject(buttons, PC.cfg.projects.prio, PC.cfg.projects.avoid, HARD_NEVER);
      if (pick) { pick.el.click(); count('projectsBought'); PC.log('project', { name: pick.name }); }
      for (const m of nearMisses(buttons.map(b => b.name), PC.cfg.projects.prio)) {          // a priority entry that is probably a typo
        const k = m.entry + '|' + m.near; if (!warned.has(k)) { warned.add(k); PC.log('prio-near-miss', m); }
      }
    });
  }

  { let streak = 0, lastDir = null;
    PC.every('price', PC.cfg.price.tickMs, () => {
      if (PC.stage() !== 1) return;
      const s = { sold: bodyNum(/Avg\. Clips Sold per sec:\s*([\d,]+)/), prod: bodyNum(/Clips per Second:\s*([\d,]+)/), unsold: num('unsoldClips') || bodyNum(/Unsold Inventory:\s*([\d,]+)/) };
      const a = priceDecision(s, PC.cfg.price);
      if (!a) { streak = 0; lastDir = null; return; }
      streak = a === lastDir ? streak + 1 : 1; lastDir = a;
      const k = priceSteps(streak, PC.cfg.price.maxSteps);
      for (let i = 0; i < k; i++) click(a === 'raise' ? 'btnRaisePrice' : 'btnLowerPrice');
      count('price_' + a); PC.log('price', { act: a, steps: k, ...s });
    });
  }

  { // tournaments: run continuously; after New Tournament read the payoff matrix, simulate the round robin, pick the strategy
    // with the highest expected Yomi (tourneyBestPick), then Run. The game reads the pick only at the end, so it is re-checked while running.
    let last = 0, matrixKey = '', chosen = null;
    const setPick = v => { const p = $('stratPicker'); if (p && p.value !== String(v)) { if (PC.cfg.dryRun) { PC.log('dry', { would: 'pick ' + v }); return; }
      p.value = String(v); p.dispatchEvent(new Event('change', { bubbles: true })); } };
    PC.every('tournaments', PC.cfg.tournaments.tickMs, () => {
      const run = $('btnRunTournament'), nt = $('btnNewTournament'), pick = $('stratPicker');
      if (!vis(nt) || !pick) return;
      const c = PC.cfg.tournaments, now = Date.now();
      const opts = [...pick.options].filter(o => o.value !== '10');
      const m = { aa: num('aaPayoffH'), ab: num('abPayoffH'), ba: num('baPayoffH'), bb: num('bbPayoffH') };
      const key = [m.aa, m.ab, m.ba, m.bb, opts.length].join(',');
      if (c.smartPick && m.aa > 0 && key !== matrixKey) {           // a new matrix is on screen: compute the pick once per matrix
        const names = opts.map(o => o.textContent.trim().toUpperCase());
        const r = tourneyBestPick(m, names, { sims: c.sims, yomiBoost: c.yomiBoost, attachment: c.attachment });
        chosen = opts[r.pick] ? opts[r.pick].value : null; matrixKey = key;
        PC.log('tourney', { matrix: key, pick: names[r.pick], ev: Math.round(r.expected[r.pick]) });
      }
      if (chosen !== null) setPick(chosen);                            // keep it set while the tournament runs
      if (now - last < c.tickMs) return;
      if (!run.disabled) {
        if (!c.smartPick || chosen === null) { const best = opts[opts.length - 1]; if (best) setPick(best.value); }
        if (click('btnRunTournament')) { last = now; count('tourneysRun'); }
      } else if (!nt.disabled && num('operations') >= c.minOps && num('yomiDisplay') < c.stopAtYomi) {
        if (click('btnNewTournament')) { last = now; count('tourneysStarted'); }
      }
    });
  }

  // investments (run 2: the strongest stage-1 money source, $6.6k -> $54M in minutes after a few engine upgrades).
  // Read only the live totals: Cash = 'investmentBankroll', Stocks = 'secValue', Total = 'portValue'. The stock table below them can keep a
  // stale row after the last sale. Withdraw takes only Cash; the engine sells stocks in lumps and re-buys at once, so cash has to be
  // caught by polling (PC.withdrawTo).
  PC.investTotal = () => ({ cash: num('investmentBankroll'), stocks: num('secValue'), total: num('portValue') || (num('investmentBankroll') + num('secValue')) });
  PC.withdrawTo = async (targetFunds, maxMs) => {
    const t0 = Date.now(), lim = Math.min(maxMs || 25000, 28000); let n = 0;
    PC.hold = true;                                   // the invest module must not re-deposit meanwhile
    try { while (Date.now() - t0 < lim && num('funds') < targetFunds) { if (num('investmentBankroll') > 0 && click('btnWithdraw')) n++; await new Promise(r => setTimeout(r, 20)); } }
    finally { PC.hold = false; }
    const r = { ok: num('funds') >= targetFunds, withdrawals: n, funds: num('funds'), ...PC.investTotal() }; PC.log('withdrawTo', r); return r;
  };
  PC.every('invest', 1000, () => { // keep surplus funds deposited at the configured risk level
    if (!vis($('btnInvest')) || PC.hold) return;
    const c = PC.cfg.invest, sel = $('investStrat');
    if (sel && sel.value !== c.risk) { sel.value = c.risk; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    const now = Date.now(); if (now - (PC._lastDep || 0) < c.depositEveryMs) return;
    if (num('funds') > c.minFunds) { click('btnInvest'); PC._lastDep = now; count('deposits'); }
  });

  { // units: when wealth is large relative to a unit's price, withdraw, buy while the price stays under wealth/ratio, redeposit
    let state = 'idle', t0 = 0, lastCycle = 0, W0 = 0;
    const acct = () => { const m = doc.body.innerText.match(/Total:\s*\$([\d,]+)/); return m ? parseNum(m[1]) : 0; };
    PC.every('units', 400, () => {
      if (PC.stage() !== 1) return;
      const c = PC.cfg.units, now = Date.now(), first = c.items[0];
      if (state === 'idle') {
        const W = num('funds') + acct();
        if (now - lastCycle > c.cooldownMs && num(first.cost) > 0 && W / num(first.cost) >= c.ratio) { W0 = W; PC.hold = true; click('btnWithdraw'); state = 'drain'; t0 = now; PC.log('units', { phase: 'start', W0: Math.round(W0) }); }
      } else if (state === 'drain') {
        if (acct() < 0.05 * W0 || now - t0 > c.drainTimeoutMs) { state = 'spend'; t0 = now; } else click('btnWithdraw');
      } else if (state === 'spend') {
        let n = 0;
        for (const it of c.items) { let k = 0; while (k < c.perTick && num(it.cost) * c.ratio <= W0 && click(it.btn)) { k++; n++; } }
        if (n === 0 || now - t0 > c.spendTimeoutMs) { PC.log('units', { phase: 'done', bought: n }); PC.hold = false; click('btnInvest'); state = 'idle'; lastCycle = now; }
      }
    });
  }

  // stage 1: clippers (AutoClippers to the MegaClipper unlock, then by clips per dollar), marketing (payback rule), engine upgrades
  PC.every('clippers', PC.cfg.clippers.tickMs, () => {
    if (PC.stage() !== 1) return;
    const megaBtn = $('btnMakeMegaClipper');
    const hold = PC.cfg.modules.marketing ? marketingHold({ adCost: num('adCost'), revPerSec: num('avgRev') }, PC.cfg.marketing, PC.cfg.marketing) : 0;
    const s = { autoLevel: num('clipmakerLevel2'), autoCost: num('clipperCost'), megaCost: num('megaClipperCost'), megaVisible: vis(megaBtn), funds: num('funds'), hold };
    const u = unitChoice(s, PC.cfg.clippers);
    if (u && click(u === 'mega' ? 'btnMakeMegaClipper' : 'btnMakeClipper')) count('clip_' + u);
  });
  PC.every('marketing', PC.cfg.marketing.tickMs, () => {
    if (PC.stage() !== 1) return;
    const s = { adCost: num('adCost'), revPerSec: num('avgRev'), funds: num('funds') };
    if (marketingDecision(s, PC.cfg.marketing) && click('btnExpandMarketing')) { count('marketing'); PC.log('marketing', s); }
  });
  PC.every('investUp', PC.cfg.investUp.tickMs, () => {
    const s = { cost: num('investUpgradeCost'), yomi: num('yomiDisplay') };
    if (investUpgradeDecision(s, PC.cfg.investUp) && click('btnImproveInvestments')) { count('investUp'); PC.log('investUp', s); }
  });

  PC.every('stage2', PC.cfg.stage2.tickMs, () => {
    if (PC.stage() !== 2) return;
    const en = id => { const b = $(id); return !!b && !b.disabled && vis(b); };
    const s = { perf: big('performance'), prod: big('powerProductionRate'), cons: big('powerConsumptionRate'),
                factories: big('factoryLevelDisplay'), harvesters: big('harvesterLevelDisplay'), wireDrones: big('wireDroneLevelDisplay'),
                afford: { farm: en('btnMakeFarm'), factory: en('btnMakeFactory'), harvester: en('btnMakeHarvester'), wire: en('btnMakeWireDrone') } };
    if (PC.cfg.stage2.mode === 'spend') {
      const ids = ['btnFarmx100', 'btnFarmx10', 'btnMakeFarm', 'btnHarvesterx1000', 'btnHarvesterx100', 'btnHarvesterx10', 'btnMakeHarvester',
                   'btnWireDronex1000', 'btnWireDronex100', 'btnWireDronex10', 'btnMakeWireDrone', 'btnMakeFactory'];
      const afford = {}; ids.forEach(id => { afford[id] = en(id); });
      const t = doc.body.innerText, w = t.match(/Wire:\s*([\d.,]+(?: [a-z]+)?) inches/), cps = t.match(/Clips per Second:\s*([\d.,]+(?: [a-z]+)?)/);
      const id = stage2Spend({ prod: s.prod, cons: s.cons, farms: big('farmLevel'), harvesters: s.harvesters, wireDrones: s.wireDrones, factories: s.factories, afford,
        wire: w ? parseBig(w[1]) : null, cps: cps ? parseBig(cps[1]) : 0, matter: $('availableMatterDisplay') ? big('availableMatterDisplay') : null }, PC.cfg.stage2);
      if (id) { click(id); count('s2_' + id); }
      return;
    }
    const a = stage2Decision(s, PC.cfg.stage2);
    if (!a) return;
    click({ farm: 'btnMakeFarm', factory: 'btnMakeFactory', harvester: 'btnMakeHarvester', wire: 'btnMakeWireDrone' }[a]); count('s2_' + a);
  });

  // stage three: keep launching Von Neumann probes (clips are not the limit; design trust is set by hand or by the agent)
  PC.every('stage3', (PC.cfg.stage3 || { tickMs: 500 }).tickMs, () => {
    const b = $('btnMakeProbe'); if (!b || !vis(b)) return;
    let k = 0; const per = (PC.cfg.stage3 || { perTick: 20 }).perTick;
    while (k < per && !b.disabled) { b.click(); k++; }
    if (k) PC.stats.s3_probes = (PC.stats.s3_probes || 0) + k;
  });

  // probe design tuner (stage three): one point move per cycle, keep it only if the score improved by cfg.gain
  (function () {
    const key = d => 'probe' + d + 'Display';
    const alloc = () => { const a = {}; PC.cfg.probeTune.dims.forEach(d => { a[d] = num(key(d)); }); return a; };
    const pn = big;                                       // shared word-aware parser
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const press = (kind, d) => { const b = $('btn' + kind + 'Probe' + d); if (b && !b.disabled) { b.click(); return true; } return false; };
    // the game refreshes button states on its own tick, so wait and retry before giving up on a press
    const pressW = async (kind, d) => { for (let i = 0; i < 8; i++) { if (press(kind, d)) { await sleep(150); return true; } await sleep(150); } return false; };
    const total = () => Object.values(alloc()).reduce((x, y) => x + y, 0);
    const sample = async ms => { const c0 = pn('clips'), p0 = pn('probesTotalDisplay'), t0 = Date.now(); await sleep(ms); const dt = (Date.now() - t0) / 1000; return { cps: (pn('clips') - c0) / dt, dp: (pn('probesTotalDisplay') - p0) / Math.max(p0, 1) }; };
    let busy = false, tried = new Set(), lastAlloc = '';
    PC.every('probeTune', 3000, async () => {
      if (busy || !$('probeDesignDiv') || !vis($('probeDesignDiv'))) return; busy = true;
      try {
        const c = PC.cfg.probeTune, a = alloc(), sig = JSON.stringify(a);
        if (sig !== lastAlloc && lastAlloc !== '' ) { /* changed by someone else */ tried = new Set(); }
        const mv = tuneNextMove(a, tried, c.dims, c.minPoints);
        if (!mv) { tried = new Set(); lastAlloc = sig; return; }
        const base = await sample(c.measureMs), b = tuneScore(base.cps, base.dp, c.shrinkTol);
        const total0 = total();
        if (!await pressW('Lower', mv[0])) { tried.add(mv.join('>')); return; }
        if (!await pressW('Raise', mv[1])) { await pressW('Raise', mv[0]); tried.add(mv.join('>')); return; }
        await sleep(c.settleMs);
        const after = await sample(c.measureMs), n = tuneScore(after.cps, after.dp, c.shrinkTol);
        if (n > b * (1 + c.gain)) { PC.log('probeTune', { move: mv.join('>'), kept: true, before: b, after: n }); tried = new Set(); lastAlloc = JSON.stringify(alloc()); count('tune_kept'); }
        else { await pressW('Lower', mv[1]); await pressW('Raise', mv[0]); tried.add(mv.join('>')); PC.log('probeTune', { move: mv.join('>'), kept: false, before: b, after: n }); lastAlloc = JSON.stringify(alloc()); count('tune_reverted'); }
        if (total() < total0) { await pressW('Raise', mv[0]); PC.log('probeTune', { repaired: true, total: total(), expected: total0 }); }   // never leave a point unallocated
      } finally { busy = false; }
    });
  })();

  // screen inventory: list what is visible and what is NEW or CHANGED since the last call, so nothing on screen gets overlooked.
  // Numbers are ignored (they change constantly); ids, button labels, enabled/disabled state and the project list are compared.
  PC.inventory = () => {
    const els = [...doc.querySelectorAll('[id]')].filter(e => vis(e) && !/^pcbot/.test(e.id) && (e.children.length === 0 || /^(BUTTON|INPUT|SELECT)$/.test(e.tagName)));
    const cur = {};
    els.forEach(e => { cur[e.id] = { t: /^(BUTTON)$/.test(e.tagName) ? (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '', d: !!e.disabled, tag: e.tagName }; });
    const projects = [...doc.querySelectorAll('#projectListTop button')].map(b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) + (b.disabled ? ' (locked)' : ' (OK)'));
    let prev = {}; try { prev = JSON.parse(sessionStorage.getItem('pcbot_inv') || '{}'); } catch (e) {}
    const added = Object.keys(cur).filter(k => !(k in prev)), gone = Object.keys(prev).filter(k => !(k in cur));
    const changed = Object.keys(cur).filter(k => k in prev && (cur[k].d !== prev[k].d || cur[k].t !== prev[k].t)).map(k => k + ': ' + (prev[k].d ? 'off' : 'on') + ' -> ' + (cur[k].d ? 'off' : 'on') + (cur[k].t !== prev[k].t ? ' "' + cur[k].t + '"' : ''));
    try { sessionStorage.setItem('pcbot_inv', JSON.stringify(cur)); } catch (e) {}
    const buttons = Object.keys(cur).filter(k => cur[k].tag === 'BUTTON').map(k => k + (cur[k].d ? '(off)' : '') + ': ' + cur[k].t);
    return { first: !Object.keys(prev).length, visibleCount: Object.keys(cur).length, NEW: added, GONE: gone, CHANGED: changed, projects, buttons };
  };

  // swarm balance module (stage three): keeps Harvester/Wire drone counts in step with one swinging design point and re-synchronizes a disorganized swarm
  (function () {
    const cnt = re => parseBig((doc.body.innerText.match(re) || [])[1]);   // shared word-aware parser
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const press = async id => { for (let i = 0; i < 6; i++) { const b = $(id); if (b && !b.disabled) { b.click(); await sleep(250); return true; } await sleep(250); } return false; };
    let busy = false;
    PC.every('swarmBalance', 2000, async () => {
      if (busy || !$('probeDesignDiv') || !vis($('probeDesignDiv'))) return; busy = true;
      try {
        const c = PC.cfg.swarmBalance;
        const st = (($('swarmStatus') || {}).textContent || '').trim();
        if (c.sync && /disorgan/i.test(st) && $('btnSynchSwarm') && !$('btnSynchSwarm').disabled) { $('btnSynchSwarm').click(); PC.log('swarmBalance', { synchronized: true }); count('swarm_sync'); }
        const holder = num('probeHarvDisplay') > 0 ? 'Harv' : (num('probeWireDisplay') > 0 ? 'Wire' : null);
        if (!holder) return;
        const want = balanceMove(cnt(/Harvester Drones: (\S+ ?\S*)/), cnt(/Wire Drones: (\S+ ?\S*)/), holder, c.lo, c.hi);
        if (!want) return;
        if (await press('btnLowerProbe' + holder)) { if (!await press('btnRaiseProbe' + want)) await press('btnRaiseProbe' + holder); else { PC.log('swarmBalance', { from: holder, to: want }); count('balance_moves'); } }
      } finally { busy = false; }
    });
  })();

  // ---------- run support: milestone log, backups, gate runner, Think bursts, readiness checks ----------
  // milestone log: elapsed time since the run started (PC.startClock() at the first clip of a fresh game) for every stage change,
  // project that disappears from the list (bought), new game message and manual mark. Stored in localStorage so it survives reloads.
  { const MKEY = 'pcbot_milestones', TKEY = 'pcbot_t0';
    const load = () => { try { return JSON.parse(root.localStorage.getItem(MKEY) || '[]'); } catch (e) { return []; } };
    const fmt = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 3600) + 'h' + String(Math.floor(s / 60) % 60).padStart(2, '0') + 'm' + String(s % 60).padStart(2, '0') + 's'; };
    PC.startClock = (t) => { root.localStorage.setItem(TKEY, String(t || Date.now())); root.localStorage.setItem(MKEY, '[]'); PC.mark('run start'); return 'clock started'; };
    PC.mark = (event, data) => { const t0 = +root.localStorage.getItem(TKEY) || Date.now(), list = load();
      const e = { at: fmt(Date.now() - t0), ms: Date.now() - t0, event, ...(data || {}) }; list.push(e); if (list.length > 600) list.shift();
      try { root.localStorage.setItem(MKEY, JSON.stringify(list)); } catch (err) {} PC.log('milestone', e); return e; };
    PC.milestones = () => load();
    let lastStage = null, lastProjects = null, lastMsg = '';
    PC.every('milestones', 1000, () => {
      const st = PC.stage(); if (lastStage !== null && st !== lastStage) PC.mark('stage ' + lastStage + ' -> ' + st); lastStage = st;
      const names = [...doc.querySelectorAll('#projectListTop button')].map(b => projectName(b.innerText));
      if (lastProjects) lastProjects.filter(n => !names.includes(n)).forEach(n => PC.mark('project gone (bought?): ' + n));
      lastProjects = names;
      const msg = (($('readout1') || {}).textContent || '').trim();
      if (msg && msg !== lastMsg && !/^(Processor|Memory) added/.test(msg)) PC.mark('message: ' + msg.slice(0, 120));
      lastMsg = msg;
    });
  }

  // backup: a copy of the game's own save keys under a new key (nothing of the game is changed; the game autosaves every ~25 s)
  PC.backup = label => { const bk = {}; Object.keys(root.localStorage).filter(k => /^save/.test(k)).forEach(k => { bk[k] = root.localStorage.getItem(k); });
    const key = 'pc_backup_' + String(label || 'manual').replace(/\W+/g, '_').slice(0, 40) + '_' + Date.now();
    try { root.localStorage.setItem(key, JSON.stringify(bk)); return key; } catch (e) { return null; } };

  // gate runner for the pre-approved irreversible steps: exactly one visible, enabled button whose label matches; backup first; click; log.
  // Usage: await __pcbot.gate('Release the HypnoDrones'); await __pcbot.gate('Make Paperclip', { times: 100 }).
  PC.gate = async (target, opts) => {
    const o = Object.assign({ times: 1, gapMs: 60 }, opts || {});
    if (/^quantum temporal reversion$/i.test(target)) return { ok: false, why: 'refused: Quantum Temporal Reversion resets the game' };
    const found = [...doc.querySelectorAll('button')].filter(b => vis(b) && gateMatch(b.innerText, target));
    if (found.length !== 1) return { ok: false, why: found.length ? 'ambiguous (' + found.length + ' buttons)' : 'not on screen', target };
    if (found[0].disabled) return { ok: false, why: 'disabled (not affordable yet)', target };
    const backup = PC.backup(target);
    if (PC.cfg.dryRun) { PC.log('dry', { would: 'gate ' + target, times: o.times }); return { ok: true, dryRun: true, backup }; }
    let n = 0;
    for (let i = 0; i < o.times; i++) { const b = [...doc.querySelectorAll('button')].find(x => vis(x) && !x.disabled && gateMatch(x.innerText, target));
      if (!b) break; b.click(); n++; if (o.times > 1) await new Promise(r => setTimeout(r, o.gapMs)); }
    PC.mark('gate: ' + target, { clicks: n, backup });
    return { ok: n > 0, clicks: n, backup };
  };

  // the ending as one bounded call (pre-approved, each step through the gate with its own backup): the Emperor's messages, Reject,
  // the seven Disassemble steps (ops >= 200k before Quantum Computing), then the last 100 clips. Call it again if it times out;
  // it continues where it stopped. Never presses Accept.
  PC.ending = async (maxMs, minOps) => {
    const t0 = Date.now(), lim = Math.min(maxMs || 25000, 28000), done = [];
    while (Date.now() - t0 < lim) {
      const onScreen = [...doc.querySelectorAll('#projectListTop button')].map(b => ({ label: b.innerText, disabled: b.disabled }));
      const step = endingNext(onScreen, num('operations'), minOps);
      if (step) { const r = await PC.gate(step); done.push(step + (r.ok ? '' : ' (' + r.why + ')')); await new Promise(res => setTimeout(res, 1500)); continue; }
      const left = ENDING.filter(s => onScreen.some(x => gateMatch(x.label, s)));
      if (!left.length && /Paperclips:\s*29,999/.test(doc.body.innerText)) {        // dismantled: 100 clips short of 30 septendecillion
        const r = await PC.gate('Make Paperclip', { times: 100, gapMs: 60 }); done.push('Make Paperclip x' + (r.clicks || 0)); break;
      }
      await new Promise(res => setTimeout(res, 500));
    }
    return { done, clips: (doc.body.innerText.match(/Paperclips:\s*([\d,]+)/) || [])[1], ops: num('operations') };
  };

  // heartbeat: every agent check calls __pcbot.beat(); the panel shows how long ago, red after heartbeat.warnMs.
  // A player can see at a glance whether the agent is still watching (run 2: no loop was scheduled for the first ~15 minutes).
  PC.beat = note => { PC._beat = Date.now(); if (note) PC.log('beat', { note: String(note).slice(0, 120) }); return PC._beat; };

  // Think burst: slider to `value` for at most `seconds` (bounded), then back; reports the gift points gained (processors + memory)
  PC.burst = async (seconds, value) => {
    const sl = $('slider'); if (!sl) return { ok: false, why: 'no slider' };
    const set = v => { sl.value = v; sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true })); };
    const keep = sl.value, before = num('processors') + num('memory'), secs = Math.min(seconds || 60, 180);
    if (PC.cfg.dryRun) { PC.log('dry', { would: 'burst ' + secs + 's' }); return { ok: true, dryRun: true }; }
    set(value == null ? 200 : value); await new Promise(r => setTimeout(r, secs * 1000)); set(keep);
    const gained = num('processors') + num('memory') - before; PC.log('burst', { secs, gained }); return { ok: true, secs, gained };
  };

  // Space Exploration readiness: the bundle the project needs (matter gone, 10M stored power, 5e27 unused clips, 120k ops incl. overflow)
  PC.seReady = () => { const r = { availableMatter: big('availableMatterDisplay'), storedPower: big('storedPower'), batteries: big('batteryLevel'),
      unusedClips: big('unusedClipsDisplay'), ops: num('operations') };
    r.missing = []; if (r.availableMatter > 0) r.missing.push('matter not used up'); if (r.storedPower < 1e7) r.missing.push('stored power < 10M (batteries ' + r.batteries + ')');
    if (r.unusedClips < 5e27) r.missing.push('unused clips < 5e27 (Disassemble All on factories refunds them)'); if (r.ops < 120000) r.missing.push('ops < 120k');
    r.ready = r.missing.length === 0; return r; };

  // ---------- status + panel ----------
  PC.status = () => {
    const t = doc.body.innerText, g = re => { const m = t.match(re); return m ? m[1] : '?'; };
    return JSON.stringify({ stage: PC.stage(), clips: g(/Paperclips:\s*([\d,]+)/), perSec: g(/Clips per Second:\s*([^\n]+)/), ops: g(/Operations:\s*([\-\d,]+ \/ [\d,]+)/), yomi: g(/Yomi:\s*([\d,]+)/),
      modules: Object.keys(PC.cfg.modules).filter(k => PC.cfg.modules[k]).join(','), stats: PC.stats });
  };
  PC.every('status', PC.cfg.status.everyMs, () => PC.log('status', JSON.parse(PC.status())));
  PC.cfg.modules.status = true; // status logging is always on

  function panel() {
    if ($('pcbot-panel')) return;
    const d = doc.createElement('div'); d.id = 'pcbot-panel';
    d.style.cssText = 'position:fixed;right:6px;bottom:6px;z-index:99999;background:#fff;border:1px solid #888;font:11px/1.3 sans-serif;padding:6px;max-width:260px;opacity:.92';
    const mods = Object.keys(PC.cfg.modules).filter(k => k !== 'status');
    d.innerHTML = '<b>pcbot</b> <a href="#" id="pcbot-min">[min]</a> <span id="pcbot-beat" style="padding:0 4px;border-radius:3px">agent: never checked in</span><div id="pcbot-body">' +
      mods.map(m => '<label style="display:block"><input type="checkbox" data-m="' + m + '"' + (PC.cfg.modules[m] ? ' checked' : '') + '> ' + m + '</label>').join('') +
      '<button id="pcbot-stop">stop all pcbot timers</button></div>';
    doc.body.appendChild(d);
    d.querySelectorAll('input[data-m]').forEach(i => i.addEventListener('change', e => { PC.set('modules.' + e.target.dataset.m, e.target.checked); PC.log('module', { name: e.target.dataset.m, on: e.target.checked }); }));
    $('pcbot-stop').addEventListener('click', () => PC.stopAll());
    $('pcbot-min').addEventListener('click', e => { e.preventDefault(); const b = $('pcbot-body'); b.style.display = b.style.display === 'none' ? '' : 'none'; });
  }
  panel();
  // heartbeat display: green while the agent checks in, red after heartbeat.warnMs without a check (no recurring loop, or the session stopped)
  root.setInterval(() => { const e = $('pcbot-beat'); if (!e) return;
    const age = PC._beat ? Date.now() - PC._beat : null, warn = (PC.cfg.heartbeat || { warnMs: 180000 }).warnMs;
    e.textContent = age == null ? 'agent: never checked in' : 'agent seen ' + Math.round(age / 1000) + ' s ago';
    e.style.background = age != null && age < warn ? '#cfc' : '#f99'; }, 1000);
  PC.log('started', { version: PC.version, stage: PC.stage() });
})(typeof window !== 'undefined' ? window : globalThis);
