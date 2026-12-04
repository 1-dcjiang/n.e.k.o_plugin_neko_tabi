// Load, init and update systems from the manifest.
export async function loadSystems(G) {
  const res = await fetch('systems.manifest.json');
  if (!res.ok) throw new Error(`systems.manifest.json: ${res.status}`);
  const list = await res.json();
  for (const entry of list) {
    try {
      const url = new URL(`../../${entry.path}`, import.meta.url);
      const mod = await import(url.href);
      const system = mod[entry.export];
      if (!system) throw new Error(`missing export ${entry.export}`);
      G.systems.push(system);
      G.sys[entry.name] = system;
      G[entry.name] = system;
      await system.init?.(G);
    } catch (err) {
      G.reportError(`init:${entry.name}`, err);
    }
  }
  return G.systems;
}

export function updateSystems(G, dt) {
  for (const system of G.systems) {
    try { system.update?.(G, dt); } catch (err) { G.reportError(`update:${system.name || '?'}`, err); }
  }
}

export function snapshotSystems(G) {
  const out = {};
  for (const system of G.systems) {
    if (typeof system.snapshot === 'function') out[system.name || 'system'] = system.snapshot(G);
  }
  return out;
}
