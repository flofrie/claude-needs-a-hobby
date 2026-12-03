// Unit tests for the scaffold's pure helpers. Run: node tests/test.js
const assert = require('assert');
const h = require('../scaffold/game-helper.user.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

t('parseBig reads separators, currency, percent and number words; no number -> null', () => {
  assert.strictEqual(h.parseBig('1,234,567'), 1234567);
  assert.strictEqual(h.parseBig('$5.20'), 5.2);
  assert.strictEqual(h.parseBig('4.2 billion'), 4.2e9);
  assert.strictEqual(h.parseBig('30 septendecillion'), 30e54);
  assert.strictEqual(h.parseBig('-17%'), -17);
  assert.strictEqual(h.parseBig('Start'), null);
  assert.strictEqual(h.parseBig(null), null);
});

t('isNumericText accepts counters, prices and rates, rejects labels', () => {
  for (const s of ['1,234', '$5.20', '4.2 billion', '17%', ' 0 ', '-2,695']) assert.strictEqual(h.isNumericText(s), true, s);
  for (const s of ['12 items', 'Buy more', '', 'Level 3 unlocked']) assert.strictEqual(h.isNumericText(s), false, s);
});

t('matchLabel: exact or whole-word prefix, never a longer word', () => {
  assert.strictEqual(h.matchLabel('Buy more (5 coins) Doubles output', 'Buy more'), true);
  assert.strictEqual(h.matchLabel('Buy   more', 'buy more'), true);
  assert.strictEqual(h.matchLabel('Buy moreover', 'Buy more'), false);
  assert.strictEqual(h.matchLabel('Start', ''), false);
});

t('onList: strings by whole-word prefix, {re} by pattern', () => {
  const never = ['Reset', { re: '^Delete\\b' }];
  assert.strictEqual(h.onList('Reset everything', never), true);
  assert.strictEqual(h.onList('Resettle', never), false);
  assert.strictEqual(h.onList('Delete save', never), true);
  assert.strictEqual(h.onList('Undelete', never), false);
});

t('diff finds new, gone and changed controls; ignores number values', () => {
  const prev = { '#a': { kind: 'button', label: 'Make', enabled: true }, '#n': { kind: 'number', label: 'n', enabled: true, value: 1 }, '#x': { kind: 'button', label: 'Old', enabled: true } };
  const cur = { '#a': { kind: 'button', label: 'Make', enabled: false }, '#n': { kind: 'number', label: 'n', enabled: true, value: 9 }, '#b': { kind: 'button', label: 'New thing', enabled: true } };
  const d = h.diff(prev, cur);
  assert.deepStrictEqual(d.added.map(x => x.key), ['#b']);
  assert.deepStrictEqual(d.removed.map(x => x.key), ['#x']);
  assert.deepStrictEqual(d.changed, [{ key: '#a', field: 'enabled', from: true, to: false }]);
});

t('trend: rate, share of rising steps and time to zero', () => {
  const up = Array.from({ length: 11 }, (_, i) => ({ t: i * 1000, v: 100 + 10 * i }));
  const tr = h.trend(up, 60, 10000);
  assert.strictEqual(tr.rate, 10); assert.strictEqual(tr.upShare, 1); assert.strictEqual(tr.etaZeroSec, null);
  const down = Array.from({ length: 11 }, (_, i) => ({ t: i * 1000, v: 100 - 5 * i }));
  assert.strictEqual(h.trend(down, 60, 10000).etaZeroSec, 10);   // 50 left at -5/s
  assert.strictEqual(h.trend(up.slice(0, 2), 60, 1000), null);   // too few points
});

t('alerts: a pile, a stock about to run out, a control nobody presses (never-list excluded)', () => {
  const c = Object.assign({}, h.DEFAULTS, { never: ['Reset'] });
  const now = 130000;
  const pile = Array.from({ length: 131 }, (_, i) => ({ t: i * 1000, v: 1000 + i * 10 }));
  const empty = Array.from({ length: 131 }, (_, i) => ({ t: i * 1000, v: Math.max(0, 1500 - i * 10) }));
  const s = { series: { '#pile': pile, '#fuel': empty }, labels: { '#pile': 'pile', '#fuel': 'fuel', 'button:Upgrade': 'Upgrade', 'button:Reset': 'Reset game' },
              enabledSince: { 'button:Upgrade': 0, 'button:Reset': 0 }, lastClicked: {} };
  const a = h.alerts(s, c, now).map(x => x.type + ':' + x.key);
  assert.ok(a.includes('rising:#pile'), a.join());
  assert.ok(a.includes('emptying:#fuel'), a.join());
  assert.ok(a.includes('idle-control:button:Upgrade'), a.join());
  assert.ok(!a.some(x => x.includes('Reset')), 'never-list controls are not suggested');
  s.lastClicked['button:Upgrade'] = 120000;                       // pressed 10 s ago: no longer idle
  assert.ok(!h.alerts(s, c, now).some(x => x.key === 'button:Upgrade'));
});

t('1.1: muted numbers and controls raise no alerts; an oscillating number is not "emptying"', () => {
  const c = Object.assign({}, h.DEFAULTS, { mute: ['#score', 'Lower'] });
  const now = 130000;
  const rise = Array.from({ length: 131 }, (_, i) => ({ t: i * 1000, v: 1000 + i * 10 }));
  const s = { series: { '#score': rise }, labels: { '#score': 'score', 'button:Lower': 'Lower' }, enabledSince: { 'button:Lower': 0 }, lastClicked: {} };
  assert.deepStrictEqual(h.alerts(s, c, now), []);
  // a value that swings up and down but happens to end lower: not a steady decline
  const swing = Array.from({ length: 21 }, (_, i) => ({ t: 110000 + i * 1000, v: i % 2 ? 40 : 60 - i }));
  assert.ok(!h.alerts({ series: { '#price': swing }, labels: {}, enabledSince: {}, lastClicked: {} }, h.DEFAULTS, now).some(a => a.type === 'emptying'));
  const fall = Array.from({ length: 21 }, (_, i) => ({ t: 110000 + i * 1000, v: 400 - i * 10 }));
  assert.ok(h.alerts({ series: { '#stock': fall }, labels: {}, enabledSince: {}, lastClicked: {} }, h.DEFAULTS, now).some(a => a.type === 'emptying'));
});

t('1.1: budgetOk lets a trigger spend from a shared pool only above what it must keep', () => {
  assert.strictEqual(h.budgetOk(100, 25), true);
  assert.strictEqual(h.budgetOk(20, 25), false);
  assert.strictEqual(h.budgetOk(null, 0), false);
  assert.strictEqual(h.budgetOk(5, undefined), true);
});

console.log('\n' + n + ' tests passed');
