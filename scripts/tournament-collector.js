// Paste into the page console (or javascript_exec). Runs N strategic-modeling tournaments, rotating the picked
// strategy, and records the payoff matrix (readable right after "New Tournament", before Run) and the final standings.
// Results: window.__tourData. Stop early: window.__tourStop = true.
// Notes: a tournament takes ~30 s. Buttons are disabled while one runs. It spends operations, which pauses creativity
// accrual and competes with big ops-priced projects: run it when no such project is waiting.
window.__tourData = []; window.__tourStop = false;
const el = document.getElementById('strategyEngine'), sleep = ms => new Promise(r => setTimeout(r, ms));
const txt = () => el.innerText.replace(/\s+/g, ' '), num = s => +String(s).replace(/,/g, '') || 0;
const NAMES = { 0: 'RANDOM', 1: 'A100', 2: 'B100', 3: 'GREEDY', 4: 'GENEROUS', 5: 'MINIMAX', 6: 'TFT', 7: 'BEATLAST' };
(async () => {
  let pick = 4;
  for (let i = 0; i < 14 && !window.__tourStop; i++) {
    let w = 0; while (document.getElementById('btnNewTournament').disabled && w++ < 400) await sleep(250);
    if (num(document.getElementById('operations').textContent) < 12000) { await sleep(5000); i--; continue; }
    const y0 = num(document.getElementById('yomiDisplay').textContent);
    document.getElementById('btnNewTournament').click(); await sleep(500);
    const matrix = txt().replace(/.*Strategic Modeling /, '').slice(-140);       // labels and four payoff cells
    const p = document.getElementById('stratPicker'); p.value = String(pick); p.dispatchEvent(new Event('change')); await sleep(300);
    document.getElementById('btnRunTournament').click(); await sleep(3000);
    w = 0; while (document.getElementById('btnNewTournament').disabled && w++ < 400) await sleep(250);
    await sleep(300);
    const res = (txt().match(/TOURNAMENT RESULTS.*?(?=Yomi:)/) || [''])[0];
    window.__tourData.push({ i, pick: NAMES[pick], matrix, res, dy: num(document.getElementById('yomiDisplay').textContent) - y0 });
    pick = (pick % 7) + 1;
  }
  window.__tourDone = true;
})();
