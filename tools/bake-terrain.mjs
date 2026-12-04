// Bake the Nekotabi terrain slice from the reference map sampler.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const ref = path.resolve(root, arg('majo', '../majo-no-tabitabi-main'));
const outData = path.join(root, 'data', 'world');
fs.mkdirSync(outData, { recursive: true });
const bounds = { x0: -500, z0: -300, x1: 900, z1: 650 };
const step = 4;
const width = Math.round((bounds.x1 - bounds.x0) / step) + 1;
const height = Math.round((bounds.z1 - bounds.z0) / step) + 1;
const home = { x: 300, z: 292, yaw: 0 };
const teleports = [
  { id: 'home_gate', name: '家门口', x: 312, z: 312 },
  { id: 'meadow_stone', name: '草甸石', x: 210, z: 280 },
  { id: 'lake_dock', name: '湖岸木台', x: 180, z: 380 },
  { id: 'town_gate', name: '镇口', x: 205, z: -110 },
];

const tmp = fs.mkdtempSync(path.join(root, '.terrain-bake-'));
try {
  const result = await esbuild.build({
    entryPoints: [path.join(ref, 'src/world/ground.js')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'silent',
    nodePaths: [path.join(root, 'node_modules')],
  });
  const moduleFile = path.join(tmp, 'sampler.mjs');
  fs.writeFileSync(moduleFile, result.outputFiles[0].contents);
  const { heightAt } = await import(pathToFileURL(moduleFile).href);

  const values = new Float32Array(width * height);
  for (let j = 0; j < height; j++) {
    const z = bounds.z0 + j * step;
    for (let i = 0; i < width; i++) {
      const x = bounds.x0 + i * step;
      let h = heightAt(x, z);
      const dHome = Math.hypot(x - home.x, z - home.z);
      if (dHome < 22) {
        const t = dHome <= 10 ? 1 : 1 - (dHome - 10) / 12;
        h = h * (1 - t) + heightAt(home.x, home.z) * t;
      }
      for (const node of teleports) {
        const d = Math.hypot(x - node.x, z - node.z);
        if (d < 3) h = heightAt(node.x, node.z);
      }
      values[j * width + i] = h;
    }
  }

  let min = Infinity;
  let max = -Infinity;
  for (const v of values) { if (v < min) min = v; if (v > max) max = v; }
  fs.writeFileSync(path.join(outData, 'terrain.bin'), Buffer.from(values.buffer));
  fs.writeFileSync(path.join(outData, 'world-slice.json'), JSON.stringify({
    id: 'lake-meadow',
    bounds, step, width, height, minHeight: min, maxHeight: max,
    spawn: { x: 300, z: 314, yaw: 0 },
    home,
    regions: [
      { id: 'home', name: '家', x: home.x, z: home.z, r: 70, kind: 'home' },
      { id: 'meadow', name: '花甸', x: 170, z: 285, r: 92, kind: 'meadow' },
      { id: 'lake', name: '镜湖', x: 120, z: 410, r: 185, kind: 'water' },
      { id: 'glowwood', name: '萤木林', x: 410, z: 205, r: 105, kind: 'forest' },
      { id: 'town', name: '灯镇', x: 205, z: -125, r: 80, kind: 'town' },
    ],
    teleports,
  }, null, 2));
  console.log(`terrain ${width}x${height}, y ${min.toFixed(1)}..${max.toFixed(1)}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
