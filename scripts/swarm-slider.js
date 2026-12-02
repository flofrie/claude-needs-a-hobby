// Stage 2, after the "Swarm Computing" project. Sets the Work/Think slider (0 = all Work, 200 = all Think).
// Measured: 0 -> gift timer infinite; 100 -> ~2m47s per gift, production halves; 140 -> ~1 min per gift, still ~23 quadrillion clips/s;
// 200 -> production drops to ~0. Gifts were free Memory (raises the operations cap by 1,000 each).
function setSwarm(v) { const s = document.getElementById('slider'); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; }
setSwarm(140);
