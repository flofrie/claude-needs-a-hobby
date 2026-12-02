// The swarm's Work/Think slider (0 = all Work, 200 = all Think; 200 stops all work, never use it).
// What was measured (see PLAYBOOK.md 4.4): the cost of Think depends on how many drones exist compared with what discovery can use.
//  - small swarm or no wire stock: slider 100 cost ~40% of production, 200 cost all of it
//  - swarm of ~1e15 drones of each kind: clips per probe were identical (ratio 0.99-1.00) at 0, 40, 100, 150 and 180; gifts came every 6-18 s
// Gifts give Trust; the userscript's trust module spends it (trust.prefer 'processor' or 'memory'). Disorganized swarm (drone counts out of balance) gives no gifts: press Synchronize the Swarm (5,000 Yomi).
// Do not guess: measure clips per probe at 0 and at the target (scripts/stage3-helpers.js: __s3.thinkTest(target)) and lower the slider if the ratio is below 0.9.
// From the source: gifts per tick accrue ln(drones) * slider/100; a gift arrives at 125,000 and is worth round(log10(drones) * slider/100) points (+1 processor or memory each);
// drone output is multiplied by (200 - slider)/100. Points per percent of output lost rise with the slider, so short bursts at 200 beat steady middle settings:
// use `await __pcbot.burst(60)` (userscript 0.2.0; bounded to 180 s, restores the slider).
function setSwarm(v) { const s = document.getElementById('slider'); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; }
// setSwarm(150);
