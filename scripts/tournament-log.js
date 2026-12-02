// Passive tournament recorder: logs each tournament's payoff matrix, the strategy picked, the eight standings and the game's message (Yomi bonus by placing).
// Results: window.__tl and localStorage 'pcbot_tourlog'. Use it to learn which strategy wins on which kind of matrix before taking over the pick.
// The matrix is only on screen while a tournament runs (ids aaPayoffH, aaPayoffV, abPayoffH, abPayoffV, baPayoffH, baPayoffV, bbPayoffH, bbPayoffV; labels hLabela/b, vLabela/b); standings in results0..results7.
// The userscript's tournaments module (smartPick) now computes the winning pick from the matrix (tourneyBestPick); this recorder is for checking it:
// compare each entry's `pick` and `standings[0]`, and the 'tourney' lines in __pcbot.logBuf (predicted pick and expected Yomi).
// Strategy picker values: 0 RANDOM 1 A100 2 B100 3 GREEDY 4 GENEROUS 5 MINIMAX 6 TFT 7 BEAT LAST. Stop with clearInterval(window.__tlTimer).
(() => {
  window.__tl = window.__tl || []; const st = window.__tlState = { matrix: null, recorded: true };
  const vis = id => { const e = document.getElementById(id); return e && e.offsetParent !== null ? e.textContent.trim().replace(/\s+/g, ' ') : null; };
  const NAMES = { 0: 'RANDOM', 1: 'A100', 2: 'B100', 3: 'GREEDY', 4: 'GENEROUS', 5: 'MINIMAX', 6: 'TFT', 7: 'BEATLAST' };
  window.__tlTimer = setInterval(() => {
    if (vis('aaPayoffH') !== null) {
      st.matrix = { lab: [vis('hLabela'), vis('hLabelb'), vis('vLabela'), vis('vLabelb')].join('/'),
        p: ['aaPayoffH', 'aaPayoffV', 'abPayoffH', 'abPayoffV', 'baPayoffH', 'baPayoffV', 'bbPayoffH', 'bbPayoffV'].map(i => Number(vis(i))) };
      st.recorded = false; st.pick = NAMES[document.getElementById('stratPicker').value];
    }
    if (vis('results0') !== null && !st.recorded && st.matrix) {
      window.__tl.push({ t: new Date().toTimeString().slice(0, 8), matrix: st.matrix, pick: st.pick, standings: [0, 1, 2, 3, 4, 5, 6, 7].map(i => vis('results' + i)),
        msg: document.getElementById('readout1').textContent.trim().slice(0, 90) });
      st.recorded = true; try { localStorage.setItem('pcbot_tourlog', JSON.stringify(window.__tl)); } catch (e) {}
    }
  }, 500);
  return 'tournament recorder running (window.__tl)';
})();
