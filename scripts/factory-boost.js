// Stage 3: raise the Factory dial for a moment when the wire stock is BUILDING while clips per probe fell (factories are the cap).
// Requires one FREE design point (do not take it from Speed/Nav) and stocks flowing. The dial builds factories exponentially fast
// (7.3e11 -> 5.0e17 in under a second, clips x20, wire stock drawn down), so the loop polls every 0.5 s and takes the point back at x10 factories or if clips fall by 60%.
const g = id => { const e = document.getElementById(id); return e ? e.textContent.trim().replace(/\s+/g, ' ') : null; };
const mult = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24, octillion: 1e27, nonillion: 1e30, decillion: 1e33, undecillion: 1e36, duodecillion: 1e39, tredecillion: 1e42, quattuordecillion: 1e45 };
const p = s => { const m = String(s || '').match(/([\d.,]+)\s*([a-z]+)?/i); return m ? parseFloat(m[1].replace(/,/g, '')) * (mult[(m[2] || '').toLowerCase()] || 1) : 0; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const press = async id => { for (let i = 0; i < 8; i++) { const b = document.getElementById(id); if (b && !b.disabled) { b.click(); await sleep(150); return true; } await sleep(150); } return false; };
const fac = () => p((document.body.innerText.replace(/\s+/g, ' ').match(/Factories: (\S+ ?\S*)/) || [])[1]);
(async () => {
  const c0 = p(g('clips')); await sleep(3000); const base = (p(g('clips')) - c0) / 3, f0 = fac();
  await press('btnRaiseProbeFac');
  let last = p(g('clips')), lt = Date.now(), t0 = Date.now(), why = 'time';
  while (Date.now() - t0 < 28000) {
    await sleep(500); const c = p(g('clips')), now = Date.now(), rate = (c - last) / ((now - lt) / 1000); last = c; lt = now;
    if (fac() >= f0 * 10) { why = 'factories x10'; break; }
    if (rate < base * 0.4) { why = 'clips fell'; break; }
  }
  await press('btnLowerProbeFac');
  console.log('factory boost done:', why, 'factories', f0, '->', fac());
})();
