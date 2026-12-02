// The swarm's Work/Think slider (0 = all Work, 200 = all Think; 200 stops all work, never use it).
// What was measured (see PLAYBOOK.md 4.4): the cost of Think depends on how many drones exist compared with what discovery can use.
//  - small swarm or no wire stock: slider 100 cost ~40% of production, 200 cost all of it
//  - swarm of ~1e15 drones of each kind: clips per probe were identical (ratio 0.99-1.00) at 0, 40, 100, 150 and 180; gifts came every 6-18 s
// Gifts give Trust; the userscript's trust module spends it (trust.prefer 'processor' or 'memory'). Disorganized swarm (drone counts out of balance) gives no gifts: press Synchronize the Swarm (5,000 Yomi).
// Do not guess: measure clips per probe at 0 and at the target (scripts/stage3-helpers.js: __s3.thinkTest(target)) and lower the slider if the ratio is below 0.9.
function setSwarm(v) { const s = document.getElementById('slider'); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; }
// setSwarm(150);
