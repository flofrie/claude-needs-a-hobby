// ==UserScript==
// @name         Game helper (read + click only)
// @namespace    local.game.helper
// @version      1.2.0
// @description  Game-agnostic scaffold for an agent playing a browser game: notices what appears and changes on screen, tracks numbers and trends, raises alerts, keeps a heartbeat, and runs bounded triggers the agent defines. Reads visible state and presses on-screen buttons only.
// @match        https://www.decisionproblem.com/paperclips/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

/*
 * RULES THIS SCRIPT FOLLOWS (do not relax them)
 *  - It only READS visible page state (element text, attributes, disabled flags) and CLICKS on-screen controls, as a person would.
 *  - It never calls the game's functions, never edits game variables or saved data, and never clears timers it did not create.
 *  - It knows nothing about the game. Game knowledge belongs in triggers the agent writes (__helper.trigger) and in the notes file.
 *  - Labels on the never-list are refused by click(), triggers and gate(). Irreversible steps go through gate() only, after the user's yes.
 *
 * What it gives the agent (all under window.__helper):
 *   report()        what is new, gone or changed since the last report (the first call lists the whole screen), controls that became
 *                   available for the first time, NEW alerts (each reported once until it clears), triggers that ended or end soon,
 *                   local time   <- read this every check
 *   beat(note)      heartbeat; the panel shows its age (red after 3 min)
 *   snapshot()      compact text of the whole screen for a reviewer (all current alerts)
 *   inventory()     every visible control and number, with trends
 *   val(key)        live value of a number on screen ('#id' or 'id'); text(key) its raw text  <- use these in triggers
 *   seriesOf(key)   a number's recent history; rate(key, sec) its change per second
 *   mute(keyOrLabel, minutes) / unmute(...)   silence alerts about one number or control (e.g. the main score, a permanent control)
 *   saveFor(key, target) / saving()   'I am saving this number up to target': no 'rising' alert until it is reached, then an event
 *   trigger(name, spec) / untrigger(name) / triggers() / triggerLog(name)   bounded, logged reflexes; spec.pool + spec.keep share one
 *                   resource safely; spec.owner may list the controls it presses; the first firing is a logged dry run by default
 *   once(target, spec)   press a control once, as soon as it is enabled (a one-shot trigger)
 *   click(target)   press one control by id or label (refuses the never-list; honours dryRun)
 *   gate(target)    irreversible step: backup, exactly one enabled match, one press, logged
 *   backup(label), set(path, value), every(name, ms, fn), stopAll(), logBuf
 */
(function (root) {
  'use strict';

  const DEFAULTS = {
    scanMs: 1000,                // how often the screen is read
    historyLen: 900,             // samples kept per number (15 min at 1 s)
    risingAlertSec: 120,         // a number that rose almost every step for this long: a pile?
    emptyEtaAlertSec: 60,        // a number that will reach 0 within this many seconds at its current rate
    idleButtonAlertSec: 120,     // a control enabled this long without anyone pressing it
    heartbeatWarnMs: 180000,     // panel turns red when the agent has not checked in for this long
    steadyShare: 0.7,            // 'emptying' only when the number fell in at least this share of steps (not an oscillation)
    triggerMinutes: 120,         // default trigger lifetime; report() warns 2 minutes before a trigger ends and when it has ended
    dryFirst: true,              // a new trigger's first firing only logs what it would do; it acts from the next firing on
    mute: [],                    // keys or labels whose alerts are silenced (the agent adds the main score, permanent controls ...)
    never: [],                   // labels (strings: whole-word prefix) or {re: '...'} that nothing automatic may press
    dryRun: false                // true: click/trigger/gate log what they would press and press nothing
  };

  // ---------- pure helpers (unit-tested in tests/test.js) ----------
  const WORDS = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24,
    octillion: 1e27, nonillion: 1e30, decillion: 1e33, undecillion: 1e36, duodecillion: 1e39, tredecillion: 1e42, quattuordecillion: 1e45,
    quindecillion: 1e48, sexdecillion: 1e51, septendecillion: 1e54, octodecillion: 1e57, novemdecillion: 1e60, vigintillion: 1e63 };

  // "1,234", "$5.20", "4.2 billion", "-17%" -> number; text without a number -> null
  function parseBig(t) {
    const m = String(t == null ? '' : t).replace(/\s+/g, ' ').match(/(-?\d[\d,]*(?:\.\d+)?)(?:\s*([a-z]+))?/i);
    if (!m) return null;
    const v = parseFloat(m[1].replace(/,/g, '')); if (!isFinite(v)) return null;
    return v * (WORDS[(m[2] || '').toLowerCase()] || 1);
  }
  // is this element text essentially one number (a counter, a price, a rate)?
  function isNumericText(t) {
    const s = String(t || '').replace(/\s+/g, ' ').trim();
    return s.length > 0 && s.length <= 80 && /^[-+$€£]?\s*-?\d[\d,]*(\.\d+)?\s*([a-z]+)?\s*%?$/i.test(s) && (/^[^a-z]*$/i.test(s) || !!WORDS[(s.match(/([a-z]+)\s*%?$/i) || [])[1]?.toLowerCase()]);
  }
  function labelOf(text) { return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 100); }
  // a label names the target when it equals it or starts with it as whole words ("Buy more (5 coins) ..." matches "Buy more")
  function matchLabel(label, target) {
    const l = labelOf(label).toLowerCase(), t = String(target || '').toLowerCase().replace(/\s+/g, ' ').trim();
    return !!t && (l === t || l.startsWith(t + ' '));
  }
  function onList(label, list) {
    return (list || []).some(e => typeof e === 'string' ? matchLabel(label, e) : (e && e.re ? new RegExp(e.re, 'i').test(labelOf(label)) : false));
  }
  // compare two screen inventories (key -> {kind, label, enabled}); numbers are tracked as series, not as changes
  function diff(prev, cur) {
    const added = [], removed = [], changed = [];
    for (const k of Object.keys(cur)) {
      const a = prev[k], b = cur[k];
      if (!a) { added.push({ key: k, kind: b.kind, label: b.label, enabled: b.enabled }); continue; }
      if (b.kind !== 'number' && a.label !== b.label) changed.push({ key: k, field: 'label', from: a.label, to: b.label });
      if (a.enabled !== b.enabled) changed.push({ key: k, field: 'enabled', from: a.enabled, to: b.enabled });
    }
    for (const k of Object.keys(prev)) if (!cur[k]) removed.push({ key: k, kind: prev[k].kind, label: prev[k].label });
    return { added, removed, changed };
  }
  // trend of a series [{t (ms), v}] over the last windowSec: rate per second, share of rising/falling steps, seconds until 0
  function trend(series, windowSec, now) {
    const t1 = now != null ? now : (series.length ? series[series.length - 1].t : 0);
    const w = series.filter(p => p.t >= t1 - windowSec * 1000);
    if (w.length < 3) return null;
    const a = w[0], b = w[w.length - 1], dt = (b.t - a.t) / 1000; if (dt <= 0) return null;
    let up = 0, down = 0; for (let i = 1; i < w.length; i++) { if (w[i].v > w[i - 1].v) up++; else if (w[i].v < w[i - 1].v) down++; }
    const steps = w.length - 1, rate = (b.v - a.v) / dt;
    return { rate, rel: a.v !== 0 ? (b.v - a.v) / Math.abs(a.v) : null, upShare: up / steps, downShare: down / steps, spanSec: dt,
             etaZeroSec: rate < 0 && b.v > 0 ? b.v / -rate : null };
  }
  // alerts from the tracked state: piles, things about to run out, controls nobody uses
  function muted(key, label, c) { return (c.mute || []).some(m => m === key || (label && matchLabel(label, m))); }
  // is a number or control owned by a live trigger (its pool, or a control listed as its owner)?
  function owned(key, label, ownedList) { return (ownedList || []).some(o => o === key || (label && typeof o === 'string' && !o.startsWith('#') && matchLabel(label, o))); }
  // rate per second since the last drop (a purchase or a spend), so a saving phase is not averaged with the spend before it;
  // falls back to the plain trend when there is no rise to measure
  function rateSinceDrop(series, windowSec, now) {
    const t1 = now != null ? now : (series.length ? series[series.length - 1].t : 0);
    const w = series.filter(p => p.t >= t1 - windowSec * 1000);
    let i = w.length - 1; while (i > 0 && w[i - 1].v <= w[i].v) i--;
    const seg = w.slice(i);
    if (seg.length >= 3 && seg[seg.length - 1].t > seg[0].t) return (seg[seg.length - 1].v - seg[0].v) / ((seg[seg.length - 1].t - seg[0].t) / 1000);
    const tr = trend(series, windowSec, now); return tr ? tr.rate : null;
  }
  // two owner lists overlap? (one control or job, one trigger)
  function ownersOverlap(a, b) { const A = [].concat(a || []), B = [].concat(b || []); return A.some(x => B.some(y => String(x).toLowerCase() === String(y).toLowerCase())); }
  function alerts(s, c, now) {
    const out = [];
    for (const [key, ser] of Object.entries(s.series || {})) {
      const lab = (s.labels && s.labels[key]) || key;
      if (muted(key, lab, c)) continue;
      const saving = (s.saving || {})[key], cur = ser.length ? ser[ser.length - 1].v : null;
      const isOwned = owned(key, lab, s.owned);
      const tr = trend(ser, c.risingAlertSec, now);
      if (tr && !(saving != null && cur != null && cur < saving) && tr.spanSec >= c.risingAlertSec * 0.9 && tr.upShare >= 0.8 && tr.rel != null && tr.rel > 0.05)
        out.push({ type: 'rising', key, label: lab, text: lab + ' has risen for ' + Math.round(tr.spanSec) + ' s: a pile? Is something downstream the limit, or is this resource idle?' });
      const sh = trend(ser, 20, now);
      if (!isOwned && sh && sh.etaZeroSec != null && sh.etaZeroSec < c.emptyEtaAlertSec && sh.downShare >= (c.steadyShare || 0.7))
        out.push({ type: 'emptying', key, label: lab, text: lab + ' reaches 0 in about ' + Math.round(sh.etaZeroSec) + ' s at its current rate' });
    }
    for (const [key, since] of Object.entries(s.enabledSince || {})) {
      const last = (s.lastClicked || {})[key] || 0, idle = (now - Math.max(since, last)) / 1000;
      if (idle >= c.idleButtonAlertSec && !onList((s.labels || {})[key] || key, c.never) && !muted(key, (s.labels || {})[key], c) && !owned(key, (s.labels || {})[key], s.owned))
        out.push({ type: 'idle-control', key, label: (s.labels || {})[key] || key, text: '"' + ((s.labels || {})[key] || key) + '" has been available for ' + Math.round(idle) + ' s and nobody pressed it: what does it do, and why is it there?' });
    }
    return out;
  }

  // a trigger that spends from a shared pool may act only while the pool stays above what it must keep for others
  function budgetOk(poolValue, keep) { return poolValue != null && isFinite(poolValue) && poolValue > (keep || 0); }

  const API = { DEFAULTS, WORDS, parseBig, isNumericText, labelOf, matchLabel, onList, muted, owned, rateSinceDrop, ownersOverlap, diff, trend, alerts, budgetOk };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------- browser side ----------
  if (root.__helper && root.__helper.stopAll) root.__helper.stopAll();
  const doc = root.document, $ = id => doc.getElementById(id);
  const localTime = () => new Date().toTimeString().slice(0, 8);
  const H = (root.__helper = { version: '1.2.0', api: API, timers: [], logBuf: [], events: [], series: {}, labels: {}, enabledSince: {}, lastClicked: {}, _triggers: {}, everEnabled: {}, _saving: {} });
  const load = () => { try { return JSON.parse(root.localStorage.getItem('gh_cfg') || '{}'); } catch (e) { return {}; } };
  H.cfg = Object.assign({}, DEFAULTS, load());
  H.set = (path, value) => { const parts = path.split('.'); let o = H.cfg; while (parts.length > 1) { const p = parts.shift(); o[p] = o[p] || {}; o = o[p]; } o[parts[0]] = value;
    try { root.localStorage.setItem('gh_cfg', JSON.stringify(H.cfg)); } catch (e) {} return H.cfg; };
  H.log = (kind, data) => { const e = Object.assign({ t: localTime(), kind }, data || {}); H.logBuf.push(e); if (H.logBuf.length > 500) H.logBuf.splice(0, 100);
    try { console.log('[helper]', JSON.stringify(e)); } catch (err) {} return e; };
  H.every = (name, ms, fn) => { let errs = 0; const id = root.setInterval(() => { try { fn(); } catch (e) { if (errs++ < 3) H.log('error', { name, msg: String(e && e.message || e) }); } }, ms);
    H.timers.push({ name, id }); return id; };
  H.stopAll = () => { H.timers.forEach(x => root.clearInterval(x.id)); H.timers = []; H._triggers = {}; return 'stopped'; };
  const vis = el => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';

  // what is on screen: controls (buttons, selects, sliders, inputs) and numbers (elements with an id whose own text is one number)
  const controls = () => [...doc.querySelectorAll('button, input[type=button], input[type=submit], [role=button], select, input[type=range], input[type=checkbox]')]
    .filter(el => vis(el) && !el.closest('#gh-panel'));
  const keyOf = el => el.id ? '#' + el.id : (el.tagName.toLowerCase() + ':' + labelOf(el.innerText || el.value || el.getAttribute('aria-label') || el.name || '').slice(0, 60));
  function read() {
    const inv = {};
    for (const el of controls()) { const k = keyOf(el);
      inv[k] = { kind: el.tagName === 'SELECT' ? 'select' : (el.type === 'range' ? 'slider' : (el.type === 'checkbox' ? 'checkbox' : 'button')),
                 label: labelOf(el.innerText || el.value || el.getAttribute('aria-label') || el.id), enabled: !el.disabled }; }
    for (const el of doc.querySelectorAll('[id]')) {
      if (el.closest('#gh-panel') || el.children.length > 2 || !vis(el)) continue;
      const txt = (el.textContent || '').trim(); if (!isNumericText(txt)) continue;
      inv['#' + el.id] = inv['#' + el.id] || { kind: 'number', label: el.id, enabled: true, value: parseBig(txt) };
    }
    return inv;
  }
  let last = {};
  H.every('scan', H.cfg.scanMs, () => {
    const now = Date.now(), cur = read(), d = diff(last, cur);
    const stamp = localTime();
    const first = !Object.keys(last).length;
    d.added.forEach(x => H.events.push({ t: stamp, ev: 'new', initial: first || undefined, ...x }));
    d.removed.forEach(x => H.events.push({ t: stamp, ev: 'gone', ...x }));
    // enabled/disabled flips are noise (affordability flickers); only the first time a control becomes available is an event
    d.changed.filter(x => x.field !== 'enabled').forEach(x => H.events.push({ t: stamp, ev: 'changed', ...x }));
    d.changed.filter(x => x.field === 'enabled' && x.to && !H.everEnabled[x.key]).forEach(x => H.events.push({ t: stamp, ev: 'available', key: x.key, label: H.labels[x.key] || x.key }));
    for (const [k, x] of Object.entries(cur)) if (x.kind !== 'number' && x.enabled) H.everEnabled[k] = true;
    for (const [k, target] of Object.entries(H._saving)) { const v = cur[k] && cur[k].value; if (v != null && v >= target) { H.events.push({ t: stamp, ev: 'saved', key: k, target, value: v }); delete H._saving[k]; } }
    if (H.events.length > 400) H.events.splice(0, H.events.length - 400);
    for (const [k, x] of Object.entries(cur)) {
      H.labels[k] = x.label;
      if (x.kind === 'number' && x.value != null) { const s = (H.series[k] = H.series[k] || []); s.push({ t: now, v: x.value }); if (s.length > H.cfg.historyLen) s.splice(0, s.length - H.cfg.historyLen); }
      if (x.kind === 'button') { if (x.enabled) { if (!H.enabledSince[k]) H.enabledSince[k] = now; } else delete H.enabledSince[k]; }
    }
    for (const k of Object.keys(H.enabledSince)) if (!cur[k]) delete H.enabledSince[k];
    last = cur;
  });
  // remember what anybody (agent, trigger or person) pressed, so the idle-control alert only names untouched controls
  doc.addEventListener('click', e => { const el = e.target && e.target.closest && e.target.closest('button, [role=button], input[type=button], input[type=submit]'); if (el) H.lastClicked[keyOf(el)] = Date.now(); }, true);

  const elOf = key => $(String(key).replace(/^#/, ''));
  H.text = key => { const el = elOf(key); return el ? (el.textContent || '').trim() : null; };
  H.val = key => { const t = H.text(key); return t == null ? null : parseBig(t); };
  H.mute = (keyOrLabel, minutes) => { const m = (H.cfg.mute || []).filter(x => x !== keyOrLabel).concat([keyOrLabel]); H.set('mute', m);
    if (minutes) root.setTimeout(() => H.unmute(keyOrLabel), minutes * 60000); return m; };
  H.unmute = keyOrLabel => H.set('mute', (H.cfg.mute || []).filter(x => x !== keyOrLabel)).mute;
  H.seriesOf = key => (H.series[key] || []).slice();
  H.rate = (key, sec) => rateSinceDrop(H.series[key] || [], sec || 30);
  const ownedNow = () => Object.values(H._triggers).flatMap(t => [].concat(t.owner || [], t.pool || []));
  H.alerts = () => alerts({ series: H.series, labels: H.labels, enabledSince: H.enabledSince, lastClicked: H.lastClicked, owned: ownedNow(), saving: H._saving }, H.cfg, Date.now());
  H.saveFor = (key, target) => { H._saving[key.startsWith('#') ? key : '#' + key] = target; return H.saving(); };
  H.saving = () => Object.assign({}, H._saving);

  // each alert is reported once while it lasts; when it clears and comes back it is reported again (snapshot() shows all current ones)
  let reportedUpTo = 0, shownAlerts = new Set();
  H.report = () => {
    const ev = H.events.slice(reportedUpTo); reportedUpTo = H.events.length;
    const beatAge = H._beat ? Math.round((Date.now() - H._beat) / 1000) : null;
    const now = H.alerts(), ids = new Set(now.map(a => a.type + '|' + a.key));
    const fresh = now.filter(a => !shownAlerts.has(a.type + '|' + a.key)); shownAlerts = ids;
    const trig = H.triggers();
    return { localTime: localTime(), newOnScreen: ev.filter(e => e.ev === 'new'), available: ev.filter(e => e.ev === 'available'), gone: ev.filter(e => e.ev === 'gone'),
             changed: ev.filter(e => e.ev === 'changed'), saved: ev.filter(e => e.ev === 'saved'), saving: H.saving(),
             alerts: fresh, ongoingAlerts: now.length - fresh.length,
             triggersEnded: ev.filter(e => e.ev === 'trigger-ended'), triggersEndingSoon: trig.filter(t => t.minutesLeft <= 2),
             triggers: trig, errors: H.logBuf.filter(l => l.kind === 'error').slice(-3), secondsSinceLastBeat: beatAge };
  };
  H.inventory = () => Object.entries(last).map(([k, x]) => {
    const r = x.kind === 'number' ? rateSinceDrop(H.series[k] || [], 60) : null;
    return { key: k, kind: x.kind, label: x.label, enabled: x.enabled, value: x.value, perSec: r != null && isFinite(r) ? +r.toPrecision(3) : undefined };
  });
  // a compact text a reviewer can read without the browser
  H.snapshot = () => {
    const inv = H.inventory(), lines = [];
    lines.push('CONTROLS: ' + inv.filter(x => x.kind !== 'number').map(x => x.label + (x.enabled ? '' : ' [off]')).join(' | '));
    lines.push('TIME: ' + localTime() + '. Rates are per second since the last drop (a spend), over at most 60 s; they lag after a change.');
    lines.push('NUMBERS: ' + inv.filter(x => x.kind === 'number').map(x => x.key + '=' + x.value + (x.perSec ? ' (' + x.perSec + '/s)' : '')).join(', '));
    lines.push('SAVING: ' + JSON.stringify(H.saving()));
    lines.push('ALERTS: ' + H.alerts().map(a => a.text).join(' / '));
    lines.push('TRIGGERS: ' + H.triggers().map(t => t.name + (t.owner ? ' owns ' + t.owner : '') + (t.pool ? ' spends ' + t.pool : '') + ' fired ' + t.fired + ', ' + t.minutesLeft + ' min left').join(', '));
    lines.push('MUTED: ' + JSON.stringify(H.cfg.mute || []));
    lines.push('NEVER: ' + JSON.stringify(H.cfg.never));
    return lines.join('\n').slice(0, 8000);
  };

  // press one control by #id or label; refuses the never-list
  H.click = (target, why) => {
    const els = controls(); const el = String(target).startsWith('#') ? $(String(target).slice(1)) : els.find(e => matchLabel(e.innerText || e.value || '', target));
    if (!el || !vis(el)) return { ok: false, why: 'not on screen' };
    const label = labelOf(el.innerText || el.value || el.id);
    if (onList(label, H.cfg.never)) return { ok: false, why: 'on the never-list: use gate() after the user agrees' };
    if (el.disabled) return { ok: false, why: 'disabled' };
    if (H.cfg.dryRun) { H.log('dry', { would: label, why }); return { ok: true, dryRun: true }; }
    el.click(); return { ok: true, label };
  };

  // bounded, logged reflex. spec: { everyMs, when: () => bool, act: () => any, maxPerMin = 60, maxTotal = Infinity, minutes = cfg.triggerMinutes,
  //   owner, pool, keep }
  // owner: the control or job this trigger is responsible for (a second trigger with the same owner is refused).
  // pool + keep: the shared resource it spends ('#id' of a number) and how much it must leave for others (a number or a function);
  //   the trigger acts only while val(pool) > keep. Several triggers may spend from one pool; give each a keep that reflects the priority order.
  H.trigger = (name, spec) => {
    const s = Object.assign({ everyMs: 1000, maxPerMin: 60, maxTotal: Infinity, minutes: H.cfg.triggerMinutes || 120 }, spec || {});
    if (typeof s.when !== 'function' || typeof s.act !== 'function') return { ok: false, why: 'need when() and act()' };
    if (s.owner) { const other = Object.values(H._triggers).find(t => t.name !== name && ownersOverlap(t.owner, s.owner)); if (other) return { ok: false, why: JSON.stringify(s.owner) + ' is owned by ' + other.name }; }
    H.untrigger(name);
    const t = { name, owner: s.owner, pool: s.pool, fired: 0, recent: [], history: [], dry: s.dryFirst != null ? s.dryFirst : H.cfg.dryFirst, started: Date.now(), until: Date.now() + s.minutes * 60000 };
    t.id = root.setInterval(() => {
      const now = Date.now();
      if (now > t.until || t.fired >= s.maxTotal) { const why = now > t.until ? 'time limit' : 'count limit'; H.untrigger(name);
        H.log('trigger-end', { name, fired: t.fired, why }); H.events.push({ t: localTime(), ev: 'trigger-ended', name, fired: t.fired, why }); return; }
      t.recent = t.recent.filter(x => now - x < 60000); if (t.recent.length >= s.maxPerMin) return;
      try { if (s.pool && !budgetOk(H.val(s.pool), typeof s.keep === 'function' ? s.keep() : s.keep)) return;
        if (!s.when()) return;
        if (H.cfg.dryRun || t.dry) { H.log('dry', { trigger: name, note: t.dry ? 'first firing: conditions met, acting from the next firing' : 'dryRun' }); t.dry = false; return; }
        const r = s.act(); t.fired++; t.recent.push(now); t.history.push({ t: localTime(), result: r }); if (t.history.length > 30) t.history.shift();
        if (t.fired <= 3 || t.fired % 50 === 0) H.log('trigger', { name, fired: t.fired, result: r }); }
      catch (e) { H.log('error', { trigger: name, msg: String(e && e.message || e) }); }
    }, s.everyMs);
    H._triggers[name] = t; H.timers.push({ name: 'trigger:' + name, id: t.id }); return { ok: true, name, until: new Date(t.until).toTimeString().slice(0, 8) };
  };
  H.untrigger = name => { const t = H._triggers[name]; if (!t) return false; root.clearInterval(t.id); delete H._triggers[name]; H.timers = H.timers.filter(x => x.id !== t.id); return true; };
  H.triggers = () => Object.values(H._triggers).map(t => ({ name: t.name, owner: t.owner, pool: t.pool, fired: t.fired, minutesLeft: Math.round((t.until - Date.now()) / 60000), endsAt: new Date(t.until).toTimeString().slice(0, 8) }));
  H.triggerLog = name => (H._triggers[name] ? H._triggers[name].history.slice() : []);
  // one-shot: press `target` (#id or label) once as soon as it is enabled; spec may add pool/keep/minutes
  H.once = (target, spec) => H.trigger('once:' + target, Object.assign({ everyMs: 250, maxTotal: 1, owner: target, dryFirst: false,
    when: () => { const el = String(target).startsWith('#') ? $(String(target).slice(1)) : controls().find(e => matchLabel(e.innerText || e.value || '', target)); return !!el && !el.disabled && vis(el); },
    act: () => H.click(target, 'once') }, spec || {}));

  // backup: copy every localStorage key of the page (except this helper's own gh_* keys) under one new key
  H.backup = label => { const bk = {}; Object.keys(root.localStorage).filter(k => !/^gh_/.test(k)).forEach(k => { bk[k] = root.localStorage.getItem(k); });
    const key = 'gh_backup_' + String(label || 'manual').replace(/\W+/g, '_').slice(0, 40) + '_' + Date.now();
    try { root.localStorage.setItem(key, JSON.stringify(bk)); return key; } catch (e) { return null; } };
  H.backups = () => Object.keys(root.localStorage).filter(k => /^gh_backup_/.test(k));

  // irreversible step: call only after the user has said yes in chat. Backup, exactly one enabled match, press (times), log.
  H.gate = async (target, opts) => {
    const o = Object.assign({ times: 1, gapMs: 60 }, opts || {});
    const found = controls().filter(el => matchLabel(el.innerText || el.value || '', target));
    if (found.length !== 1) return { ok: false, why: found.length ? 'ambiguous (' + found.length + ' matches)' : 'not on screen', target };
    if (found[0].disabled) return { ok: false, why: 'disabled', target };
    const backup = H.backup(target);
    if (H.cfg.dryRun) { H.log('dry', { gate: target }); return { ok: true, dryRun: true, backup }; }
    let n = 0; for (let i = 0; i < o.times; i++) { const el = controls().find(e => !e.disabled && matchLabel(e.innerText || e.value || '', target)); if (!el) break; el.click(); n++; if (o.times > 1) await new Promise(r => setTimeout(r, o.gapMs)); }
    H.log('gate', { target, clicks: n, backup }); return { ok: n > 0, clicks: n, backup };
  };

  // heartbeat: the agent calls this at every check; the panel shows its age
  H.beat = note => { H._beat = Date.now(); if (note) H.log('beat', { note: String(note).slice(0, 120) }); return H._beat; };

  // panel: heartbeat, counts of new elements and alerts, stop button
  function panel() {
    if ($('gh-panel')) return;
    const d = doc.createElement('div'); d.id = 'gh-panel';
    d.style.cssText = 'position:fixed;right:6px;bottom:6px;z-index:99999;background:#fff;border:1px solid #888;font:11px/1.3 sans-serif;padding:6px;max-width:260px;opacity:.92';
    d.innerHTML = '<b>helper</b> <span id="gh-beat" style="padding:0 4px;border-radius:3px">agent: never checked in</span><div id="gh-info"></div><button id="gh-stop">stop helper timers</button>';
    doc.body.appendChild(d); $('gh-stop').addEventListener('click', () => H.stopAll());
  }
  panel();
  H.every('panel', 1000, () => {
    const e = $('gh-beat'), i = $('gh-info'); if (!e) return;
    const age = H._beat ? Date.now() - H._beat : null;
    e.textContent = age == null ? 'agent: never checked in' : 'agent seen ' + Math.round(age / 1000) + ' s ago';
    e.style.background = age != null && age < H.cfg.heartbeatWarnMs ? '#cfc' : '#f99';
    if (i) i.textContent = H.events.length - reportedUpTo + ' unreported changes, ' + H.alerts().length + ' alerts, ' + Object.keys(H._triggers).length + ' triggers';
  });
  H.log('started', { version: H.version });
})(typeof window !== 'undefined' ? window : globalThis);
