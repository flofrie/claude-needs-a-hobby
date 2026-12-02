// ==UserScript==
// @name         Paperclips helper (read + click only)
// @namespace    local.paperclips.helper
// @version      0.1.0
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
 *  - Actions that cannot be undone (stage release, endgame choice, Disassemble steps) are listed in HARD_NEVER and are never clicked
 *    automatically. A person (or an agent, deliberately, with a screenshot check) does those.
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
  const HARD_NEVER = ['Release the HypnoDrones', 'Message from the Emperor of Drift', { re: '^Disassemble' }, { re: '^(Accept|Reject)\\b' }]; // edit this file on purpose to change
  const DEFAULTS = {
    modules: { wire: true, compute: true, trust: true, projects: true, price: false,
               tournaments: false, invest: false, units: false, stage2: false, stage3: false, probeTune: false, swarmBalance: false },
    wire:   { lowInches: 12000, spoolInches: 5000, maxPerTick: 2, tickMs: 100 },
    compute:{ fastGapMs: 15, probeGapMs: 250, minRise: 0.002, minPositive: 10, tickMs: 5 },
    trust:  { prefer: 'memory' },                       // 'memory' | 'processor'
    projects:{ prio: [], avoid: [], tickMs: 50 },       // entries: "Exact Name" or {re:"regex"}
    price:  { unsoldLow: 60000, unsoldHigh: 2000000, raiseIfSoldAtLeast: 0.97, lowerIfSoldBelow: 0.9, tickMs: 10000 },
    tournaments:{ minOps: 16000, stopAtYomi: 1e12, tickMs: 400 },
    invest: { risk: 'hi', depositEveryMs: 20000, minFunds: 5000 },
    units:  { ratio: 15, cooldownMs: 45000, drainTimeoutMs: 15000, spendTimeoutMs: 20000, perTick: 25,
              items: [{ name: 'megas', btn: 'btnMakeMegaClipper', cost: 'megaClipperCost' }] },
    stage2: { mode: 'spend', margin: 0.05, hwRatio: 1, factoriesFirst: false, minPerf: 99, harvPerFactory: 1, wirePerFactory: 1, factoryMW: 200, droneMW: 1, tickMs: 300 },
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
  function nameMatches(entry, name) {
    if (typeof entry === 'string') return name.toLowerCase() === entry.toLowerCase();
    if (entry && entry.re) return new RegExp(entry.re, 'i').test(name);
    return false;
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
  function priceDecision(s, c) {
    if (s.unsold < c.unsoldLow && s.prod > 0 && s.sold >= c.raiseIfSoldAtLeast * s.prod) return 'raise';
    if (s.unsold > c.unsoldHigh && s.prod > 0 && s.sold < c.lowerIfSoldBelow * s.prod) return 'lower';
    return null;
  }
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
    const farmMW = s.farms > 0 ? s.prod / s.farms : 50;
    const need = s.cons * (1 + c.margin);
    if (s.prod < need) return farmBtn();                                   // power first
    // matter gone (or user choice): factories are the only thing that still converts stock into clips
    if (c.factoriesFirst) {
      if (!a.btnMakeFactory) return null;                                   // save up for the next factory
      if (s.prod >= (s.cons + c.factoryMW) * (1 + c.margin)) return 'btnMakeFactory';
      return farmBtn();
    }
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

  const API = { DEFAULTS, HARD_NEVER, parseNum, projectName, nameMatches, pickProject, priceDecision, stage2Decision, stage2Spend, tuneNextMove, tuneScore, balanceMove, wireRolls };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------- browser side ----------
  const doc = root.document;
  if (root.__pcbot) return; // already running
  const PC = (root.__pcbot = { version: '0.1.0', timers: [], logBuf: [], stats: {}, api: API });
  const $ = id => doc.getElementById(id);
  const vis = el => !!el && el.offsetParent !== null;
  const num = id => parseNum($(id) && $(id).textContent);
  const bodyNum = re => { const m = doc.body.innerText.match(re); return m ? parseNum(m[1]) : 0; };
  const click = id => { const b = $(id); if (b && !b.disabled && vis(b)) { b.click(); return true; } return false; };

  // config with persistence (localStorage key is ours; the game's keys are never touched)
  const KEY = 'pcbot_cfg';
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = merge(a[k] && typeof a[k] === 'object' ? a[k] : {}, b[k]); } else a[k] = b[k]; } return a; };
  PC.cfg = JSON.parse(JSON.stringify(DEFAULTS));
  try { const saved = JSON.parse(root.localStorage.getItem(KEY) || 'null'); if (saved) merge(PC.cfg, saved); } catch (e) {}
  PC.save = () => { try { root.localStorage.setItem(KEY, JSON.stringify(PC.cfg)); } catch (e) {} };
  PC.set = (path, value) => { const p = path.split('.'); let o = PC.cfg; while (p.length > 1) o = o[p.shift()]; o[p[0]] = value; PC.save(); return value; };

  // logging: ring buffer + console lines an agent can read
  PC.log = (kind, data) => { const line = { t: new Date().toISOString().slice(11, 19), kind, ...data }; PC.logBuf.push(line); if (PC.logBuf.length > 300) PC.logBuf.shift(); try { console.log('[pcbot] ' + JSON.stringify(line)); } catch (e) {} };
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
  PC.every('wire', PC.cfg.wire.tickMs, () => {
    if (PC.stage() !== 1) return;
    const n = wireRolls(num('wire'), num('funds'), num('wireCost'), PC.cfg.wire);
    for (let i = 0; i < n; i++) click('btnBuyWire');
    if (n) count('wireBuys');
  });

  { // quantum compute: click quickly while the last result was positive, probe slowly otherwise
    const chips = []; for (let i = 0; i < 10; i++) { const e = $('qChip' + i); if (e) chips.push(e); }
    let prev = chips.map(() => 0), lastV = -999, lastC = 0;
    PC.every('compute', PC.cfg.compute.tickMs, () => {
      const btn = $('btnQcompute'); if (!vis(btn) || !chips.length) return;
      const c = PC.cfg.compute, now = Date.now();
      const cur = chips.map(e => +getComputedStyle(e).opacity);
      const rising = cur.some((o, i) => o - prev[i] > c.minRise); prev = cur;
      const gap = lastV > c.minPositive ? c.fastGapMs : c.probeGapMs;
      if ((rising || lastV > c.minPositive) && now - lastC >= gap) {
        lastC = now; btn.click();
        lastV = parseNum(($('qCompDisplay').textContent || '').replace('qOps:', ''));
        count('computeClicks'); count(lastV >= 0 ? 'computePos' : 'computeNeg');
        PC.stats.computeSum = (PC.stats.computeSum || 0) + lastV;
      }
    });
  }

  PC.every('trust', 200, () => {
    const id = /^proc/i.test(PC.cfg.trust.prefer) ? 'btnAddProc' : 'btnAddMem';   // accepts 'processor' or 'processors'
    if (click(id)) count('trustSpent');
  });

  PC.every('projects', PC.cfg.projects.tickMs, () => {
    const list = doc.querySelector('#projectListTop'); if (!list) return;
    const buttons = [...list.querySelectorAll('button')].map(b => ({ el: b, name: projectName(b.innerText), disabled: b.disabled }));
    const pick = pickProject(buttons, PC.cfg.projects.prio, PC.cfg.projects.avoid, HARD_NEVER);
    if (pick) { pick.el.click(); count('projectsBought'); PC.log('project', { name: pick.name }); }
  });

  PC.every('price', PC.cfg.price.tickMs, () => {
    if (PC.stage() !== 1) return;
    const s = { sold: bodyNum(/Avg\. Clips Sold per sec:\s*([\d,]+)/), prod: bodyNum(/Clips per Second:\s*([\d,]+)/), unsold: bodyNum(/Unsold Inventory:\s*([\d,]+)/) };
    const a = priceDecision(s, PC.cfg.price);
    if (a) { click(a === 'raise' ? 'btnRaisePrice' : 'btnLowerPrice'); count('price_' + a); PC.log('price', { act: a, ...s }); }
  });

  { // tournaments: run a new one when operations are plentiful and yomi is still wanted; pick newest strategy
    let last = 0;
    PC.every('tournaments', PC.cfg.tournaments.tickMs, () => {
      const run = $('btnRunTournament'), nt = $('btnNewTournament'), pick = $('stratPicker');
      if (!vis(nt) || !pick) return;
      const c = PC.cfg.tournaments, now = Date.now(); if (now - last < c.tickMs) return;
      if (!run.disabled) {
        const opts = [...pick.options].filter(o => o.value !== '10'); const best = opts[opts.length - 1];
        if (best && pick.value !== best.value) { pick.value = best.value; pick.dispatchEvent(new Event('change', { bubbles: true })); }
        run.click(); last = now; count('tourneysRun');
      } else if (!nt.disabled && num('operations') >= c.minOps && num('yomiDisplay') < c.stopAtYomi) { nt.click(); last = now; count('tourneysStarted'); }
    });
  }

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

  PC.every('stage2', PC.cfg.stage2.tickMs, () => {
    if (PC.stage() !== 2) return;
    const en = id => { const b = $(id); return !!b && !b.disabled && vis(b); };
    const s = { perf: num('performance'), prod: num('powerProductionRate'), cons: num('powerConsumptionRate'),
                factories: num('factoryLevelDisplay'), harvesters: num('harvesterLevelDisplay'), wireDrones: num('wireDroneLevelDisplay'),
                afford: { farm: en('btnMakeFarm'), factory: en('btnMakeFactory'), harvester: en('btnMakeHarvester'), wire: en('btnMakeWireDrone') } };
    if (PC.cfg.stage2.mode === 'spend') {
      const ids = ['btnFarmx100', 'btnFarmx10', 'btnMakeFarm', 'btnHarvesterx1000', 'btnHarvesterx100', 'btnHarvesterx10', 'btnMakeHarvester',
                   'btnWireDronex1000', 'btnWireDronex100', 'btnWireDronex10', 'btnMakeWireDrone', 'btnMakeFactory'];
      const afford = {}; ids.forEach(id => { afford[id] = en(id); });
      const id = stage2Spend({ prod: s.prod, cons: s.cons, farms: num('farmLevel'), harvesters: s.harvesters, wireDrones: s.wireDrones, afford }, PC.cfg.stage2);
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
    const mult = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24, octillion: 1e27, nonillion: 1e30 };
    const pn = id => { const m = String(($(id) || {}).textContent || '').match(/([\d.,]+)\s*([a-z]+)?/i); return m ? parseFloat(m[1].replace(/,/g, '')) * (mult[(m[2] || '').toLowerCase()] || 1) : 0; };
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
    const mult = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24, octillion: 1e27, nonillion: 1e30 };
    const cnt = re => { const m = (doc.body.innerText.match(re) || [])[1]; if (!m) return 0; const q = m.match(/([\d.,]+)\s*([a-z]+)?/i); return q ? parseFloat(q[1].replace(/,/g, '')) * (mult[(q[2] || '').toLowerCase()] || 1) : 0; };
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
    d.innerHTML = '<b>pcbot</b> <a href="#" id="pcbot-min">[min]</a><div id="pcbot-body">' +
      mods.map(m => '<label style="display:block"><input type="checkbox" data-m="' + m + '"' + (PC.cfg.modules[m] ? ' checked' : '') + '> ' + m + '</label>').join('') +
      '<button id="pcbot-stop">stop all pcbot timers</button></div>';
    doc.body.appendChild(d);
    d.querySelectorAll('input[data-m]').forEach(i => i.addEventListener('change', e => { PC.set('modules.' + e.target.dataset.m, e.target.checked); PC.log('module', { name: e.target.dataset.m, on: e.target.checked }); }));
    $('pcbot-stop').addEventListener('click', () => PC.stopAll());
    $('pcbot-min').addEventListener('click', e => { e.preventDefault(); const b = $('pcbot-body'); b.style.display = b.style.display === 'none' ? '' : 'none'; });
  }
  panel();
  PC.log('started', { version: PC.version, stage: PC.stage() });
})(typeof window !== 'undefined' ? window : globalThis);
