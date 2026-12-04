// Main frame loop; systems update in manifest order.
import { updateSystems } from './systems.js';

export function startLoop(G, render) {
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    G.time.dt = dt;
    updateSystems(G, dt);
    try { render?.(G, dt); } catch (err) { G.reportError('render', err); }
  }
  requestAnimationFrame(frame);
}
