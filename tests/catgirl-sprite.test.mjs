import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('catgirl sprite atlas is a 4x4 RGBA sheet', () => {
  const buf = readFileSync(path.join(root, 'assets/models/characters/catgirl-sprite.png'));
  assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(buf.readUInt32BE(16), 1024);
  assert.equal(buf.readUInt32BE(20), 1120);
  assert.equal(buf[24], 8);
  assert.equal(buf[25], 6);
});
