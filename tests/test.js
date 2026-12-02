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
  const c = h.DEFAULTS.price;
  assert.strictEqual(h.priceDecision({ sold: 100, prod: 100, unsold: 1000 }, c), 'raise');
  assert.strictEqual(h.priceDecision({ sold: 100, prod: 100, unsold: 90000 }, c), null);
  assert.strictEqual(h.priceDecision({ sold: 80, prod: 100, unsold: 5e6 }, c), 'lower');
  assert.strictEqual(h.priceDecision({ sold: 95, prod: 100, unsold: 5e6 }, c), null);
  assert.strictEqual(h.priceDecision({ sold: 0, prod: 0, unsold: 0 }, c), null);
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
  const s = o => Object.assign({ prod: 10000, cons: 5000, farms: 200, harvesters: 100, wireDrones: 100, afford: none }, o);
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
  const base = { prod: 10000, cons: 5000, farms: 200, harvesters: 100, wireDrones: 100 };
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

console.log('\n' + n + ' tests passed');
