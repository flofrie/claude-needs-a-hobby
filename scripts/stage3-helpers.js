// Console helpers for stages 2 and 3 (swarm slider, probes, honor). Paste into the page (javascript_exec) or load as a script.
// Everything here only reads the screen and presses on-screen buttons. Controllers are registered intervals: __s3.stopAll() ends them.
// Keep tool calls under ~30 s: long measurements belong in a background async function that stores results on `window`.
(() => {
  const g = id => { const e = document.getElementById(id); return e ? e.textContent.trim().replace(/\s+/g, ' ') : null; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // the userscript's word-aware parser when it is loaded (up to septendecillion), else a local copy
  const mult = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24, octillion: 1e27,
    nonillion: 1e30, decillion: 1e33, undecillion: 1e36, duodecillion: 1e39, tredecillion: 1e42, quattuordecillion: 1e45, quindecillion: 1e48, sexdecillion: 1e51, septendecillion: 1e54 };
  const num = (window.__pcbot && window.__pcbot.api && window.__pcbot.api.parseBig) ||
    (s => { const m = String(s || '').match(/(-?[\d.,]+)\s*([a-z]+)?/i); return m ? parseFloat(m[1].replace(/,/g, '')) * (mult[(m[2] || '').toLowerCase()] || 1) : 0; });
  const DIALS = ['Speed', 'Nav', 'Rep', 'Haz', 'Fac', 'Harv', 'Wire', 'Combat'];

  // press a button, retrying: the game updates button states on its own tick, so a raise right after a lower may find the button disabled
  const press = async id => { for (let i = 0; i < 8; i++) { const b = document.getElementById(id); if (b && !b.disabled) { b.click(); await sleep(250); return true; } await sleep(250); } return false; };

  // current allocation, e.g. "Sp8 Na10 Re8 Ha5 Fa0 Ha1 Wi0 Co6" and "used/total" (a gap between used and total means unspent or unbought points)
  const alloc = () => ({ dials: DIALS.map(k => k.slice(0, 2) + g('probe' + k + 'Display')).join(' '), used: g('probeTrustUsedDisplay') + '/' + g('probeTrustDisplay'), max: g('maxTrustDisplay') });

  // move ONE design point from dial `from` to dial `to` (names: Speed Nav Rep Haz Fac Harv Wire Combat). Undoes itself if the raise fails.
  const movePoint = async (from, to) => {
    if (!await press('btnLowerProbe' + from)) return { ok: false, why: 'lower failed' };
    if (!await press('btnRaiseProbe' + to)) { await press('btnRaiseProbe' + from); return { ok: false, why: 'raise failed, restored' }; }
    return { ok: true, ...alloc() };
  };

  // one sample of the quantities that matter
  const snap = () => ({ t: Date.now(), clips: num(g('clips')), probes: num(g('probesTotalDisplay')), drifters: num(g('drifterCount')), honor: num(g('honorDisplay')),
    explored: parseFloat(((document.body.innerText.replace(/\s+/g, ' ').match(/(\S+)% of universe explored/) || [])[1]) || '0') });
  // growth (%/s) of probes and exploration, and clips per probe (cancels exponential growth), between two snapshots
  const measure = (a, b) => { const dt = (b.t - a.t) / 1000; return {
    probeGrowthPctPerSec: +(Math.log(b.probes / a.probes) / dt * 100).toFixed(2),
    exploredGrowthPctPerSec: a.explored > 0 && b.explored > 0 ? +(Math.log(b.explored / a.explored) / dt * 100).toFixed(2) : null,
    clipsPerProbe: ((b.clips - a.clips) / dt) / ((a.probes + b.probes) / 2),
    driftPct: +(b.drifters / b.probes * 100).toFixed(2),
    etaSecToFullExploration: b.explored > 0 && a.explored > 0 && b.explored > a.explored ? Math.round(Math.log(100 / b.explored) / (Math.log(b.explored / a.explored) / dt)) : null }; };
  const sample = async (waitMs = 10000) => { const a = snap(); await sleep(waitMs); return measure(a, snap()); };

  // stocks and drone counts from the manufacturing panel: availableMatter, acquiredMatter, wire (with their per-second rates), factories, drones
  const stocks = () => { const t = document.body.innerText.replace(/\s+/g, ' ');
    const m = t.match(/Factories: (\S+ ?\S*) Wire Production Available Matter: (\S+ ?\S*) g \(([^)]+)\) Acquired Matter: (\S+ ?\S*) g \(([^)]+)\) Wire: (\S+ ?\S*) inches \(([^)]+)\) Harvester Drones: (\S+ ?\S*) Wire Drones: (\S+ ?\S*)/);
    return m ? { factories: m[1], available: m[2], discoveryRate: m[3], acquired: m[4], acquiredRate: m[5], wire: m[6], wireRate: m[7], harvesters: m[8], wireDrones: m[9] } : null; };

  // Think test: compare clips per probe at slider 0 and at `target`; returns the ratio (>= 0.9 means Think is nearly free). Restores the slider. ~20 s.
  const thinkTest = async target => {
    const sl = document.getElementById('slider'); if (!sl) return null; const keep = sl.value;
    const set = v => { sl.value = v; sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true })); };
    set(0); await sleep(2500); const base = await sample(6000);
    set(target); await sleep(2500); const at = await sample(6000);
    set(keep); return { base: base.clipsPerProbe, at: at.clipsPerProbe, ratio: +(at.clipsPerProbe / base.clipsPerProbe).toFixed(2) };
  };

  // Honor -> Max Trust: press Increase Max Trust once if affordable, then buy Probe Trust with Yomi (bounded). Allocate the new points afterwards with movePoint-style steps.
  const honorToMaxTrust = async (maxBuys = 10) => {
    const n = s => +String(s).replace(/,/g, '') || 0, btn = document.getElementById('btnIncreaseMaxTrust'), out = { pressed: false, bought: 0 };
    if (btn && !btn.disabled && n(g('honorDisplay')) >= n(g('maxTrustCostDisplay'))) { btn.click(); out.pressed = true; await sleep(1500); }
    for (let i = 0; i < maxBuys; i++) { const b = document.getElementById('btnIncreaseProbeTrust'); if (!b || b.disabled || n(g('probeTrustDisplay')) >= n(g('maxTrustDisplay'))) break; b.click(); out.bought++; await sleep(300); }
    return { ...out, ...alloc(), yomi: g('yomiDisplay'), nextCost: g('probeTrustCostDisplay') };
  };

  // dial values as numbers, e.g. { Speed: 2, Nav: 1, ... }
  const dials = () => { const a = {}; DIALS.forEach(k => { a[k] = num(g('probe' + k + 'Display')); }); return a; };

  // move the allocation to `target` (e.g. __pcbot.api.growthAllocation(20, {elliptic: true, speed: 2, nav: 1, combat: 2})) one point at a time:
  // lower a dial that is above target, raise one that is below; free points (bought, unused) are placed first. Bounded to `maxMoves`.
  const applyAllocation = async (target, maxMoves = 60) => {
    const log = [];
    for (let i = 0; i < maxMoves; i++) {
      const cur = dials(), free = num(g('probeTrustDisplay')) - num(g('probeTrustUsedDisplay'));
      const below = DIALS.find(k => (target[k] || 0) > cur[k]), above = DIALS.find(k => (target[k] || 0) < cur[k]);
      if (!below && !above) break;
      if (below && free > 0) { if (!await press('btnRaiseProbe' + below)) break; log.push('+' + below); continue; }
      if (below && above) { const r = await movePoint(above, below); if (!r.ok) break; log.push(above + '>' + below); continue; }
      if (above && !below) { if (!await press('btnLowerProbe' + above)) break; log.push('-' + above); continue; }   // target uses fewer points
      break;
    }
    return { moves: log, ...alloc() };
  };

  // combat win rate over `ms` (battles change every few seconds): wins, losses, honor change
  const winRate = async (ms = 25000) => {
    const seen = []; let last = ''; const h0 = num(g('honorDisplay')), t0 = Date.now();
    while (Date.now() - t0 < Math.min(ms, 28000)) { const cur = (g('battleName') || '') + '|' + (g('battleResult') || '');
      if (cur !== last && g('battleResult')) { seen.push(g('battleResult')); last = cur; } await sleep(300); }
    const wins = seen.filter(x => /VICTORY/.test(x)).length, losses = seen.filter(x => /DEFEAT/.test(x)).length;
    return { wins, losses, winRate: wins + losses ? +(wins / (wins + losses)).toFixed(2) : null, honorPerSec: +((num(g('honorDisplay')) - h0) / ((Date.now() - t0) / 1000)).toFixed(1), combat: g('probeCombatDisplay') };
  };

  // one honor step, in the strategy's order: Max Trust when affordable (then buy points), Monument before any Threnody, then Threnody
  const honorStep = async () => {
    const list = [...document.querySelectorAll('#projectListTop button')];
    const find = re => list.find(b => re.test(b.innerText.replace(/\s+/g, ' ').trim()));
    const mon = find(/^Monument to the Driftwar Fallen/), thr = find(/^Threnody for the Heroes of/), mt = document.getElementById('btnIncreaseMaxTrust');
    const api = window.__pcbot && window.__pcbot.api;
    const s = { canMaxTrust: !!mt && !mt.disabled, honor: num(g('honorDisplay')), maxTrustCost: num(g('maxTrustCostDisplay')),
      monumentListed: !!mon, monumentAffordable: !!mon && !mon.disabled, threnodyAffordable: !!thr && !thr.disabled };
    const next = api ? api.honorNext(s) : 'wait';
    if (next === 'maxTrust') return { next, ...(await honorToMaxTrust(12)) };
    if (next === 'monument') { mon.click(); return { next }; }
    if (next === 'threnody') { thr.click(); return { next }; }
    return { next, state: s };
  };

  // ---------- controllers from run 2 (each is a registered interval with a log; stop them all with __s3.stopAll()) ----------
  const timers = {}; const logs = {};
  const start = (name, ms, fn, maxMin) => { stop(name); logs[name] = []; const t0 = Date.now(); let busy = false;
    timers[name] = setInterval(async () => { if (busy) return; if (Date.now() - t0 > (maxMin || 60) * 60000) { stop(name); logs[name].push('timeout'); return; }
      busy = true; try { await fn(logs[name]); } catch (e) { logs[name].push('err ' + e.message); } busy = false; if (logs[name].length > 60) logs[name].splice(0, 20); }, ms);
    return name + ' started'; };
  const stop = name => { if (timers[name]) { clearInterval(timers[name]); delete timers[name]; } return name + ' stopped'; };
  const stopAll = () => Object.keys(timers).map(stop);
  const slider = v => { const sl = document.getElementById('slider'); if (!sl) return null; if (v != null && String(sl.value) !== String(v)) {
    sl.value = v; sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true })); } return +sl.value; };
  const text = () => document.body.innerText.replace(/\s+/g, ' ');
  const field = (re) => { const m = text().match(re); return m ? num(m[1]) : 0; };

  // Stage 2 swarm slider: memory per second grows with slider^2 (gift size and gift rate are both proportional to it), drone output is
  // multiplied by (200 - slider)/100. So: when drones have slack (wire piles up) think as much as the slack allows (this controller);
  // when drones are the limit, a short burst at 200 is the cheapest memory per point lost (thinkUntil).
  // Keeps the wire stock between lowSec and highSec seconds of clip output.
  const sliderByWire = (lowSec = 3, highSec = 20) => { let last = null; return start('sliderByWire', 3000, log => {
    const w = field(/Wire: (\S+ ?[a-z]*) inches/), cps = field(/Clips per Second: (\S+ ?[a-z]*)/), s0 = slider(); let s = s0;
    if (w < lowSec * cps || (last !== null && w < last && w < 10 * cps)) s = Math.max(0, s - 20); else if (w > highSec * cps && (last === null || w >= last)) s = Math.min(200, s + 10);
    if (s !== s0) { slider(s); log.push(new Date().toISOString().slice(11, 19) + ' slider ' + s); } last = w; }, 30); };

  // Think at 200 until memory reaches `target` (each gift: round(log10(drones) x 2) points; the trust module puts them into memory while
  // memory < trust.memTarget, so raise that first), then back to `after`. Bounded by maxMin.
  const thinkUntil = (target, after = 0, maxMin = 5) => start('thinkUntil', 1000, log => {
    if (num(g('memory')) >= target) { slider(after); log.push('memory ' + g('memory') + ', slider ' + after); stop('thinkUntil'); return; }
    if (slider() !== 200) slider(200); }, maxMin);

  // Stage 3 clip guard: replication costs 1e17 clips per new probe and demand doubles every ~15-30 s. The slider follows the clip stock
  // in seconds of consumption: below 60 s full Work, below 120 s less Think, above 300 s more Think. If Work alone cannot keep up,
  // the probes need Factory/Harvester/Wire points (one each; they build in proportion to the population).
  const clipGuard = () => { let last = null; return start('clipGuard', 4000, log => {
    const u = field(/Unused Clips: (\S+ ?[a-z]*)/), now = Date.now();
    if (last) { const drain = (last.u - u) / ((now - last.t) / 1000), secs = drain > 0 ? u / drain : 1e9, s0 = slider(); let s = s0;
      if (secs < 60) s = 0; else if (secs < 120) s = Math.max(0, s - 40); else if (secs > 300) s = Math.min(200, s + 20);
      if (s !== s0) { slider(s); log.push(new Date().toISOString().slice(11, 19) + ' slider ' + s + ' stock ' + Math.round(secs) + ' s'); }
      if (secs < 60 && s0 === 0) log.push('WARNING: clips short at full Work: add Factory/Harvester/Wire points'); }
    last = { u, t: now }; }, 120); };

  // Where the probe growth goes, per second as a share of the population: births, hazards, drift, combat (over `ms`, max 25 s)
  const breakdown = async (ms = 15000) => {
    const rd = () => { const t = text(), b = re => num((t.match(re) || [])[1] || '0');
      return { t: Date.now(), p: b(/Total: (\S+ ?[a-z]*) /), desc: b(/Descendents: (\S+ ?[a-z]*) /), lh: b(/Lost to hazards: \((\S+ ?[a-z]*) ?\)/),
               ld: b(/Lost to value drift: \((\S+ ?[a-z]*) ?\)/), lc: b(/Lost in combat: \((\S+ ?[a-z]*) ?\)/), x: parseFloat((t.match(/(\S+)% of universe explored/) || [])[1] || '0') }; };
    const a = rd(); await sleep(Math.min(ms, 25000)); const b = rd(), dt = (b.t - a.t) / 1000, pc = k => +(((b[k] - a[k]) / dt / b.p) * 100).toFixed(2);
    const xg = a.x > 0 && b.x > a.x ? Math.log(b.x / a.x) / dt : null;
    return { growthPct: +(Math.log(b.p / a.p) / dt * 100).toFixed(2), birthsPct: pc('desc'), hazardsPct: pc('lh'), driftPct: pc('ld'), combatPct: pc('lc'),
             exploredGrowthPct: xg ? +(xg * 100).toFixed(2) : null, etaMin: xg ? +(Math.log(100 / b.x) / xg / 60).toFixed(1) : null, explored: b.x };
  };

  // Honor loop (stage 3): Increase Max Trust when honor covers it, then buy probe-trust points with Yomi (Strategic Attachment first:
  // ten points cost ~580k Yomi) and put each new point into `into` (Replication). One step per second.
  const honorLoop = (into = 'Rep') => start('honorLoop', 1000, log => {
    const Y = num((((document.getElementById('strategyEngine') || {}).innerText || '').match(/Yomi: ([\d,]+)/) || [])[1] || g('yomiDisplay'));
    const mt = document.getElementById('btnIncreaseMaxTrust');
    if (mt && !mt.disabled && num(g('honorDisplay')) >= num(g('maxTrustCostDisplay'))) { mt.click(); log.push(new Date().toISOString().slice(11, 19) + ' MAX TRUST'); return; }
    if (num(g('probeTrustDisplay')) > num(g('probeTrustUsedDisplay'))) { const r = document.getElementById('btnRaiseProbe' + into); if (r && !r.disabled) { r.click(); log.push('+' + into); } return; }
    const b = document.getElementById('btnIncreaseProbeTrust'); if (b && !b.disabled && Y >= num(g('probeTrustCostDisplay'))) { b.click(); log.push('point ' + g('probeTrustDisplay')); }
  }, 120);

  window.__s3 = { g, num, press, alloc, dials, movePoint, applyAllocation, snap, measure, sample, stocks, thinkTest, winRate, honorStep, honorToMaxTrust, sleep,
    sliderByWire, thinkUntil, clipGuard, breakdown, honorLoop, start, stop, stopAll, logs, timers };
  return 'window.__s3 ready: alloc, dials, movePoint(from,to), applyAllocation(target), sample(ms), stocks(), thinkTest(target), winRate(ms), honorStep(), honorToMaxTrust(max), ' +
    'sliderByWire(), thinkUntil(mem), clipGuard(), breakdown(ms), honorLoop(), stopAll(), logs';
})();
