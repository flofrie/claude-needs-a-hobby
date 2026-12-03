// Unit tests for the pure decision helpers. Run: node tests/test.js
const assert = require('assert');
const h = require('../paperclips.user.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

t('parseNum handles commas, junk, null', () => {
  assert.strictEqual(h.parseNum('1,234,567'), 1234567);
  assert.strictEqual(h.parseNum('abc'), 0);
  assert.strictEqual(h.parseNum(null), 0);
});

t('projectName strips cost and description', () => {
  assert.strictEqual(h.projectName('Spectral Froth Annealment (12,000 ops) 200% more wire'), 'Spectral Froth Annealment');
  assert.strictEqual(h.projectName('Release the HypnoDrones (100 Trust)\nA new era of trust'), 'Release the HypnoDrones');
  assert.strictEqual(h.projectName('A Token of Goodwill... ($500,000) A small gift'), 'A Token of Goodwill...');
});

t('exact names do not match longer names (the "HypnoDrones" accident)', () => {
  assert.strictEqual(h.nameMatches('HypnoDrones', 'Release the HypnoDrones'), false);
  assert.strictEqual(h.nameMatches('HypnoDrones', 'HypnoDrones'), true);
  assert.strictEqual(h.nameMatches({ re: '^(A|Another) Token of Goodwill' }, 'Another Token of Goodwill...'), true);
});

t('pickProject follows priority, skips disabled/avoid, never picks HARD_NEVER', () => {
  const b = [{ name: 'Release the HypnoDrones', disabled: false }, { name: 'HypnoDrones', disabled: false },
             { name: 'Alpha', disabled: true }, { name: 'Beta', disabled: false }];
  assert.strictEqual(h.pickProject(b, ['Alpha', 'Beta'], [], h.HARD_NEVER).name, 'Beta');           // Alpha disabled
  assert.strictEqual(h.pickProject(b, ['Release the HypnoDrones'], [], h.HARD_NEVER), null);        // hard never
  assert.strictEqual(h.pickProject(b, ['HypnoDrones'], ['HypnoDrones'], h.HARD_NEVER), null);       // avoid list
  assert.strictEqual(h.pickProject(b, ['HypnoDrones'], [], h.HARD_NEVER).name, 'HypnoDrones');      // exact only
  assert.strictEqual(h.pickProject(b, [], [], h.HARD_NEVER), null);                                 // empty prio buys nothing
});

t('HARD_NEVER blocks the irreversible steps even when they are on the priority list', () => {
  const names = ['Release the HypnoDrones', 'Message from the Emperor of Drift', 'Accept Start over again in a new universe', 'Reject Eliminate value drift permanently',
                 'Disassemble the Probes', 'Disassemble Memory', 'Threnody for the Heroes of Acre 1'];
  const btns = names.map(name => ({ name, disabled: false }));
  const prio = [{ re: '.*' }];                         // worst case: a catch-all pattern
  assert.strictEqual(h.pickProject(btns.slice(0, 6), prio, [], h.HARD_NEVER), null);
  assert.strictEqual(h.pickProject(btns, prio, [], h.HARD_NEVER).name, 'Threnody for the Heroes of Acre 1');
  assert.strictEqual(h.pickProject([{ name: 'Acceptable Losses', disabled: false }], prio, [], h.HARD_NEVER).name, 'Acceptable Losses'); // word boundary, not a prefix match
});

t('priceDecision raises only when stock is gone and output sells; lowers when stock piles up', () => {
  const abs = Object.assign({}, h.DEFAULTS.price, { lowSec: null, highSec: null });   // absolute thresholds (the old behaviour)
  assert.strictEqual(h.priceDecision({ sold: 100, prod: 100, unsold: 1000 }, abs), 'raise');
  assert.strictEqual(h.priceDecision({ sold: 100, prod: 100, unsold: 90000 }, abs), null);
  assert.strictEqual(h.priceDecision({ sold: 80, prod: 100, unsold: 5e6 }, abs), 'lower');
  assert.strictEqual(h.priceDecision({ sold: 95, prod: 100, unsold: 5e6 }, abs), null);
  assert.strictEqual(h.priceDecision({ sold: 0, prod: 0, unsold: 0 }, abs), null);
  const c = h.DEFAULTS.price;                                                         // default: seconds of production (2 s low, 30 s high)
  assert.strictEqual(h.priceDecision({ sold: 1000, prod: 1000, unsold: 1500 }, c), 'raise');
  assert.strictEqual(h.priceDecision({ sold: 1000, prod: 1000, unsold: 10000 }, c), null);
  assert.strictEqual(h.priceDecision({ sold: 800, prod: 1000, unsold: 40000 }, c), 'lower');
});

t('priceSteps doubles while the direction repeats (demand jumps), capped', () => {
  assert.deepStrictEqual([1, 2, 3, 4, 5, 9].map(k => h.priceSteps(k, 16)), [1, 2, 4, 8, 16, 16]);
  assert.strictEqual(h.priceSteps(0, 16), 1);
});

t('stage2Decision: power first, then drones in ratio, then a factory', () => {
  const c = h.DEFAULTS.stage2, all = { farm: true, factory: true, harvester: true, wire: true };
  const s = o => Object.assign({ perf: 100, prod: 1000, cons: 404, factories: 2, harvesters: 2, wireDrones: 2, afford: all }, o);
  assert.strictEqual(h.stage2Decision(s({ perf: 87 }), c), 'farm');
  assert.strictEqual(h.stage2Decision(s({ perf: 87, prod: 350, cons: 404, afford: { ...all, farm: false } }), c), null);   // power low, no farm affordable, drones fine: wait
  assert.strictEqual(h.stage2Decision(s({ harvesters: 1 }), c), 'harvester');
  assert.strictEqual(h.stage2Decision(s({ wireDrones: 1 }), c), 'wire');
  assert.strictEqual(h.stage2Decision(s(), c), 'factory');
  assert.strictEqual(h.stage2Decision(s({ afford: { farm: false, factory: false, harvester: false, wire: false } }), c), null);
  // exactly enough power now, but not enough for one more factory: wait for farms instead
  assert.strictEqual(h.stage2Decision(s({ prod: 404, cons: 404 }), c), 'farm');                       // build headroom first
  assert.strictEqual(h.stage2Decision(s({ prod: 404, cons: 404, afford: { ...all, farm: false } }), c), null); // cannot afford: wait, do not buy a factory
  assert.strictEqual(h.stage2Decision(s({ perf: 99, prod: 800, cons: 808 }), c), 'farm');             // the 99% deadlock found in live test
  assert.strictEqual(h.stage2Decision(s({ prod: 606, cons: 404 }), c), 'factory');
  // while power-starved and no farm is affordable, do not buy another factory
  assert.notStrictEqual(h.stage2Decision(s({ perf: 80, prod: 320, cons: 404, afford: { ...all, farm: false } }), c), 'factory');
});

t('stage2Spend: power first, drones in step, biggest affordable batch, power must cover the batch', () => {
  const c = h.DEFAULTS.stage2;
  const none = {}, aff = (...ids) => ids.reduce((o, i) => (o[i] = true, o), {});
  const s = o => Object.assign({ prod: 10000, cons: 5000, farms: 200, harvesters: 100, wireDrones: 100, factories: 60, afford: none }, o);
  assert.strictEqual(h.stage2Spend(s({ prod: 5000, cons: 5000, afford: aff('btnFarmx100', 'btnFarmx10') }), c), 'btnFarmx100'); // under margin: power
  assert.strictEqual(h.stage2Spend(s({ prod: 5000, cons: 5000, afford: aff('btnHarvesterx100') }), c), null);                  // no power, cannot afford farm: wait
  assert.strictEqual(h.stage2Spend(s({ harvesters: 90, afford: aff('btnHarvesterx1000', 'btnHarvesterx100', 'btnWireDronex100') }), c), 'btnHarvesterx1000'); // low side first, biggest
  assert.strictEqual(h.stage2Spend(s({ harvesters: 100, wireDrones: 90, afford: aff('btnHarvesterx100', 'btnWireDronex100') }), c), 'btnWireDronex100');      // wire is lower
  assert.strictEqual(h.stage2Spend(s({ cons: 9500, afford: aff('btnHarvesterx100', 'btnHarvesterx10', 'btnMakeHarvester') }), c), 'btnHarvesterx10'); // x100 would overdraw power, x10 fits
  assert.strictEqual(h.stage2Spend(s({ cons: 9700, afford: aff('btnHarvesterx10', 'btnFarmx10') }), c), 'btnFarmx10');   // not even x10 fits: build power
  assert.strictEqual(h.stage2Spend(s({ afford: aff('btnMakeFactory') }), c), 'btnMakeFactory');                          // nothing else to buy: factory if power allows
});

t('stage2Spend with factoriesFirst buys factories, then power, never drones', () => {
  const c = Object.assign({}, h.DEFAULTS.stage2, { factoriesFirst: true });
  const base = { prod: 10000, cons: 5000, farms: 200, harvesters: 100, wireDrones: 100, factories: 5 };
  assert.strictEqual(h.stage2Spend(Object.assign({}, base, { afford: { btnMakeFactory: true, btnHarvesterx100: true } }), c), 'btnMakeFactory');
  assert.strictEqual(h.stage2Spend(Object.assign({}, base, { cons: 9900, afford: { btnMakeFactory: true, btnFarmx10: true } }), c), 'btnFarmx10');
  assert.strictEqual(h.stage2Spend(Object.assign({}, base, { afford: { btnHarvesterx100: true } }), c), null);
});

t('tuneNextMove skips tried moves and respects minimum points; tuneScore penalises shrinking', () => {
  const dims = ['Wire', 'Harv', 'Haz'], alloc = { Wire: 4, Harv: 3, Haz: 3 }, min = { Haz: 3 };
  assert.deepStrictEqual(h.tuneNextMove(alloc, new Set(), dims, min), ['Wire', 'Harv']);
  assert.deepStrictEqual(h.tuneNextMove(alloc, new Set(['Wire>Harv']), dims, min), ['Wire', 'Haz']);
  assert.deepStrictEqual(h.tuneNextMove(alloc, new Set(['Wire>Harv', 'Wire>Haz', 'Harv>Wire']), dims, min), ['Harv', 'Haz']);
  assert.strictEqual(h.tuneNextMove({ Wire: 0, Harv: 0, Haz: 3 }, new Set(), dims, min), null);   // nothing to give up
  assert.strictEqual(h.tuneScore(100, -0.05, 0.01), 50);
  assert.strictEqual(h.tuneScore(100, 0.02, 0.01), 100);
});

t('balanceMove swings the point only when the ratio leaves the band', () => {
  assert.strictEqual(h.balanceMove(5, 10, 'Harv', 0.7, 1.0), null);        // harvesters still behind: keep feeding them
  assert.strictEqual(h.balanceMove(12, 10, 'Harv', 0.7, 1.0), 'Wire');     // harvesters ahead: switch to wire
  assert.strictEqual(h.balanceMove(8, 10, 'Wire', 0.7, 1.0), null);        // inside the band: stay
  assert.strictEqual(h.balanceMove(5, 10, 'Wire', 0.7, 1.0), 'Harv');      // wire too far ahead: switch to harvesters
  assert.strictEqual(h.balanceMove(5, 0, 'Harv', 0.7, 1.0), 'Wire');       // no wire drones: do not divide by zero
});

t('wireRolls scales with price and funds, and respects the per-tick cap', () => {
  const c = { lowInches: 12000, spoolInches: 5000, maxPerTick: 2 };
  assert.strictEqual(h.wireRolls(30000, 1e6, 100, c), 0);
  assert.strictEqual(h.wireRolls(0, 1e6, 100, c), 2);
  assert.strictEqual(h.wireRolls(0, 150, 100, c), 0);      // cannot afford even one with headroom
  assert.strictEqual(h.wireRolls(8000, 1e6, 100, c), 1);   // one spool lifts it above the threshold
});


// ---------- 0.2.0: strategy framework ----------
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const ALL = ['RANDOM', 'A100', 'B100', 'GREEDY', 'GENEROUS', 'MINIMAX', 'TIT FOR TAT', 'BEAT LAST'];

t('parseBig reads number words up to septendecillion', () => {
  assert.strictEqual(h.parseBig('1,234'), 1234);
  assert.strictEqual(h.parseBig('4.2 billion'), 4.2e9);
  assert.strictEqual(h.parseBig('30 septendecillion'), 30e54);
  assert.strictEqual(h.parseBig('-2,695'), -2695);
  assert.strictEqual(h.parseBig(null), 0);
});

t('tourneySimulate reproduces a hand-computed tournament (pairing order, self-play counted twice)', () => {
  // A100 vs B100, aa=10 ab=1 ba=1 bb=1: rounds (h,v) = (0,0) (0,1) (1,1) (1,0), 10 moves each
  const r = h.tourneySimulate({ aa: 10, ab: 1, ba: 1, bb: 1 }, ['A100', 'B100'], rng(1), [1, 1]);
  assert.deepStrictEqual(r.score, [220, 40]);
  const pay = h.tourneyPayouts(r.score, 1, false);
  assert.deepStrictEqual(pay, [220, 40]);                       // winner beats 1; last place pays score x 1
  assert.strictEqual(h.tourneyBestPick({ aa: 10, ab: 1, ba: 1, bb: 1 }, ['A100', 'B100']).pick, 0);
});

t('ties rank the earlier strategy first, as the game does', () => {
  const r = h.tourneySimulate({ aa: 5, ab: 5, ba: 5, bb: 5 }, ['A100', 'B100'], rng(2), [1, 1]);
  assert.deepStrictEqual(r.score, [200, 200]);
  assert.strictEqual(h.tourneyBestPick({ aa: 5, ab: 5, ba: 5, bb: 5 }, ['A100', 'B100']).pick, 0);
  // Strategic Attachment: a tie for first still pays the +50,000 to both
  assert.deepStrictEqual(h.tourneyPayouts([300, 300, 100], 1, true), [300 * 2 + 50000, 300 * 1 + 50000, 100 + 30000]);
});

t('the computed pick beats every fixed pick on average (Monte Carlo over random matrices)', () => {
  const R = rng(42); let best = 0; const fixed = new Array(ALL.length).fill(0);
  for (let k = 0; k < 120; k++) {
    const m = { aa: 1 + Math.floor(R() * 10), ab: 1 + Math.floor(R() * 10), ba: 1 + Math.floor(R() * 10), bb: 1 + Math.floor(R() * 10) };
    const choice = h.tourneyBestPick(m, ALL, { sims: 60, rnd: R });
    const real = h.tourneyPayouts(h.tourneySimulate(m, ALL, R, [1, 1]).score, 1, false);   // one actual tournament
    best += real[choice.pick]; real.forEach((y, i) => { fixed[i] += y; });
  }
  fixed.forEach((y, i) => assert.ok(best > y, 'computed pick should beat fixed ' + ALL[i] + ': ' + best + ' vs ' + y));
  assert.ok(best > 1.15 * Math.max(...fixed), 'at least 15% over the best fixed pick');
});

t('growthAllocation reproduces the strategy table (Hazard by the marginal rule, rest Replication)', () => {
  const a20 = h.growthAllocation(20, { elliptic: true, speed: 2, nav: 1, combat: 2 });
  assert.deepStrictEqual([a20.Speed, a20.Nav, a20.Combat, a20.Haz, a20.Rep], [2, 1, 2, 5, 10]);
  const a20pre = h.growthAllocation(20, { elliptic: false, speed: 2, nav: 1, combat: 2 });
  assert.deepStrictEqual([a20pre.Haz, a20pre.Rep], [6, 9]);
  const a30 = h.growthAllocation(30, { elliptic: true, speed: 2, nav: 1, combat: 3 });
  assert.deepStrictEqual([a30.Haz, a30.Rep], [5, 19]);
  const a40 = h.growthAllocation(40, { elliptic: true, speed: 2, nav: 2, combat: 3 });
  assert.deepStrictEqual([a40.Haz, a40.Rep], [5, 28]);
  assert.ok(Math.abs(h.growthRate(a20, { elliptic: true, trust: 20 }) - 0.034) < 0.002);
  assert.strictEqual(h.growthAllocation(3, { speed: 2, nav: 2 }), null);   // minimums do not fit
  assert.ok(Math.abs(h.hazardLoss(3, false) - 0.0543) < 0.0005 && Math.abs(h.hazardLoss(10, false) - 0.0083) < 0.0005);   // 1/(3*haz^1.6+1)
});

t('wire buying: emergency when nearly out, otherwise only in the cheap half of the observed cycle', () => {
  const c = h.DEFAULTS.wire, recent = [14, 16, 18, 20, 22, 24, 26];
  assert.ok(h.wireBuyDecision({ wire: 100, funds: 1000, cost: 26, recent }, c) >= 1);        // nearly out: buy even when dear
  assert.strictEqual(h.wireBuyDecision({ wire: 8000, funds: 1000, cost: 25, recent }, c), 0); // dear and not urgent: wait
  assert.ok(h.wireBuyDecision({ wire: 8000, funds: 1000, cost: 15, recent }, c) >= 1);        // cheap: stock up
  assert.strictEqual(h.wireBuyDecision({ wire: 30000, funds: 1000, cost: 15, recent }, c), 0); // enough stock
  assert.strictEqual(h.wireBuyDecision({ wire: 100, funds: 10, cost: 26, recent }, c), 0);     // cannot afford
});

t('clippers: AutoClippers to the MegaClipper unlock, then by clips per dollar; marketing by payback', () => {
  const c = h.DEFAULTS.clippers;
  assert.strictEqual(h.unitChoice({ autoLevel: 10, autoCost: 20, megaCost: 0, megaVisible: false, funds: 500 }, c), 'auto');
  assert.strictEqual(h.unitChoice({ autoLevel: 80, autoCost: 2000, megaCost: 0, megaVisible: false, funds: 5000 }, c), null);
  assert.strictEqual(h.unitChoice({ autoLevel: 80, autoCost: 2000, megaCost: 5000, megaVisible: true, funds: 9000 }, c), 'mega');
  assert.strictEqual(h.unitChoice({ autoLevel: 80, autoCost: 2000, megaCost: 5000, megaVisible: true, funds: 3000 }, c), null); // save for the better unit
  const m = h.DEFAULTS.marketing;
  assert.strictEqual(h.marketingDecision({ adCost: 1000, revPerSec: 100, funds: 5000 }, m), true);   // pays back in 100 s
  assert.strictEqual(h.marketingDecision({ adCost: 10000, revPerSec: 100, funds: 50000 }, m), false); // 1,000 s
});

t('trust waypoints and gift allocation', () => {
  const plan = h.DEFAULTS.trust.plan;
  assert.strictEqual(h.trustAllocNext({ proc: 1, mem: 1, free: 1 }, plan), 'proc');
  assert.strictEqual(h.trustAllocNext({ proc: 5, mem: 1, free: 1 }, plan), 'mem');
  assert.strictEqual(h.trustAllocNext({ proc: 5, mem: 10, free: 1 }, plan), 'proc');    // run 2: processors early (creativity is late)
  assert.strictEqual(h.trustAllocNext({ proc: 14, mem: 16, free: 1 }, plan), 'mem');    // then memory to 25
  assert.strictEqual(h.trustAllocNext({ proc: 14, mem: 25, free: 1 }, plan), 'proc');   // then toward 41/59
  assert.strictEqual(h.trustAllocNext({ proc: 41, mem: 50, free: 1 }, plan), 'mem');
  assert.strictEqual(h.trustAllocNext({ proc: 14, mem: 25, free: 0 }, plan), null);
  assert.strictEqual(h.giftChoice({ mem: 80, proc: 41 }, { memTarget: 125 }), 'mem');
  assert.strictEqual(h.giftChoice({ mem: 125, proc: 41 }, { memTarget: 125 }), 'proc');
  assert.strictEqual(h.investUpgradeDecision({ cost: 658, yomi: 1000 }, h.DEFAULTS.investUp), true);
  assert.strictEqual(h.investUpgradeDecision({ cost: 658, yomi: 1000 }, { maxCost: 5000, yomiReserve: 3000 }), false);
});

t('stage2Spend factory ladder: factories first up to the next target, only with drones to feed them', () => {
  const c = h.DEFAULTS.stage2, aff = (...ids) => ids.reduce((o, i) => (o[i] = true, o), {});
  const s = o => Object.assign({ prod: 10000, cons: 1000, farms: 200, harvesters: 20, wireDrones: 20, factories: 5 }, o);
  assert.strictEqual(h.stage2Spend(s({ afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnMakeFactory');
  assert.strictEqual(h.stage2Spend(s({ harvesters: 2, wireDrones: 2, afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnHarvesterx10'); // too few drones
  assert.strictEqual(h.stage2Spend(s({ factories: 60, afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnHarvesterx10');               // past the ladder
});

t('honorNext: Max Trust when affordable, Monument before any Threnody', () => {
  assert.strictEqual(h.honorNext({ canMaxTrust: true, honor: 95000, maxTrustCost: 91117.99 }), 'maxTrust');
  assert.strictEqual(h.honorNext({ honor: 0, monumentListed: true, monumentAffordable: false, threnodyAffordable: true }), 'wait');
  assert.strictEqual(h.honorNext({ honor: 0, monumentListed: true, monumentAffordable: true }), 'monument');
  assert.strictEqual(h.honorNext({ honor: 0, monumentListed: false, threnodyAffordable: true }), 'threnody');
});

t('never-buy list covers Quantum Temporal Reversion; gate labels match exactly', () => {
  const b = [{ name: 'Quantum Temporal Reversion', disabled: false }];
  assert.strictEqual(h.pickProject(b, [{ re: '.*' }], [], h.HARD_NEVER), null);
  assert.strictEqual(h.gateMatch('Release the HypnoDrones (100 Trust) A new era', 'Release the HypnoDrones'), true);
  assert.strictEqual(h.gateMatch('HypnoDrones (70,000 ops)', 'Release the HypnoDrones'), false);
  assert.strictEqual(h.gateMatch('Make Paperclip', 'Make Paperclip'), true);
  assert.strictEqual(h.gateMatch('Make Paperclips faster', 'Make Paperclip'), false);
});

// ---------- 0.3.0: fixes from run 2 ----------
t('gateMatch finds projects without a price tag (the Emperor messages) by whole-word prefix', () => {
  assert.strictEqual(h.gateMatch('Message from the Emperor of Drift\nGreetings, ClipMaker...', 'Message from the Emperor of Drift'), true);
  assert.strictEqual(h.gateMatch('Reject Eliminate value drift permanently', 'Reject'), true);
  assert.strictEqual(h.gateMatch('Rejected Plans (5 ops)', 'Reject'), false);
});

t('HARD_NEVER also blocks Space Exploration, Adversarial Cohesion and every Emperor message', () => {
  const names = ['Space Exploration', 'Drone Flocking: Adversarial Cohesion', 'Everything We Are Was In You Knowledge...', 'So We Offer You Exile To a new world'];
  for (const name of names) assert.strictEqual(h.pickProject([{ name, disabled: false }], [{ re: '.*' }], [], h.HARD_NEVER), null, name);
  assert.strictEqual(h.pickProject([{ name: 'Drone flocking: alignment', disabled: false }], [{ re: '^Drone flocking' }], [], h.HARD_NEVER).name, 'Drone flocking: alignment');
});

t('plain names tolerate a leading article and a trailing counter, never a longer name; near misses are reported', () => {
  assert.strictEqual(h.nameMatches('OODA Loop', 'The OODA Loop'), true);
  assert.strictEqual(h.nameMatches('A Token of Goodwill...', 'Another Token of Goodwill...'), true);
  assert.strictEqual(h.nameMatches('Threnody for the Heroes of Acre', 'Threnody for the Heroes of Acre 2'), true);
  assert.strictEqual(h.nameMatches('HypnoDrones', 'Release the HypnoDrones'), false);
  assert.strictEqual(h.nameMatches('Hadwiger', 'The Hadwiger Problem'), false);
  assert.deepStrictEqual(h.nearMisses(['The Hadwiger Problem', 'Combat'], ['Hadwiger', { re: '^Hadwiger' }, 'Combat']),
    [{ entry: 'Hadwiger', near: 'The Hadwiger Problem' }, { entry: '^Hadwiger', near: 'The Hadwiger Problem' }]);
});

t('stage2Spend: the first factory before any drone; the wire stock decides factories vs drones; no matter -> factories', () => {
  const c = h.DEFAULTS.stage2, aff = (...ids) => ids.reduce((o, i) => (o[i] = true, o), {});
  const s = o => Object.assign({ prod: 10000, cons: 1000, farms: 20, harvesters: 100, wireDrones: 100, factories: 60 }, o);
  assert.strictEqual(h.stage2Spend(s({ factories: 0, afford: aff('btnHarvesterx10') }), c), null);                       // save for the first factory
  assert.strictEqual(h.stage2Spend(s({ factories: 0, afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnMakeFactory');
  assert.strictEqual(h.stage2Spend(s({ wire: 1e6, cps: 1e4, afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnMakeFactory'); // 100 s of wire piled
  assert.strictEqual(h.stage2Spend(s({ wire: 10, cps: 1e4, afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnHarvesterx10'); // wire short: drones
  assert.strictEqual(h.stage2Spend(s({ matter: 0, wire: 10, cps: 1e4, afford: aff('btnMakeFactory', 'btnHarvesterx10') }), c), 'btnMakeFactory');
});

t('clippers keep the money marketing is saving for', () => {
  const c = h.DEFAULTS.clippers;
  assert.strictEqual(h.unitChoice({ autoLevel: 60, autoCost: 200, megaVisible: false, funds: 250, hold: 0 }, c), 'auto');
  assert.strictEqual(h.unitChoice({ autoLevel: 60, autoCost: 200, megaVisible: false, funds: 250, hold: 415 }, c), null);
  const m = h.DEFAULTS.marketing;
  assert.strictEqual(h.marketingHold({ adCost: 400, revPerSec: 15 }, m, m), 415);      // pays back in 267 s: hold it
  assert.strictEqual(h.marketingHold({ adCost: 25600, revPerSec: 15 }, m, m), 0);      // 17,000 s: let the clippers spend
});

t('endingNext walks the ending in order, waits on disabled steps and keeps ops for the last two', () => {
  const scr = (...l) => l.map(x => ({ label: x[0], disabled: !!x[1] }));
  assert.strictEqual(h.endingNext(scr(['Message from the Emperor of Drift Greetings...']), 1e5), 'Message from the Emperor of Drift');
  assert.strictEqual(h.endingNext(scr(['Accept Start over...'], ['Reject Eliminate value drift...']), 1e5), 'Reject');   // never Accept
  assert.strictEqual(h.endingNext(scr(['Disassemble the Probes (100,000 ops)', true]), 1e5), null);
  assert.strictEqual(h.endingNext(scr(['Disassemble Quantum Computing (100,000 ops)']), 150000), null);                // keep ops
  assert.strictEqual(h.endingNext(scr(['Disassemble Quantum Computing (100,000 ops)']), 250000), 'Disassemble Quantum Computing');
  assert.strictEqual(h.ENDING.includes('Accept'), false);
});

console.log('\n' + n + ' tests passed');
