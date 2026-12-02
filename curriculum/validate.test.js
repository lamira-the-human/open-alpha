import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';

test('the validator reports malformed subject and concept files without throwing', () => {
  const directory = mkdtempSync(join(tmpdir(), 'open-alpha-graph-'));
  try {
    const script = join(directory, 'validate.mjs');
    copyFileSync(new URL('./validate.js', import.meta.url), script);
    writeFileSync(join(directory, 'broken.json'), '{');
    writeFileSync(join(directory, 'missing-concepts.json'), JSON.stringify({
      id: 'missing', name: 'Missing', description: 'An incomplete subject',
    }));
    writeFileSync(join(directory, 'bad-concept.json'), JSON.stringify({
      id: 'invalid', name: 'Invalid', description: 'A subject with a broken edge list',
      concepts: [{ id: 'invalid-node', name: 'An invalid node', description: 'Synthetic fixture', level: 1 }],
    }));
    const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stdout + result.stderr, /broken\.json: invalid JSON/i);
    assert.match(result.stdout + result.stderr, /missing-concepts\.json:.*concepts/i);
    assert.match(result.stdout + result.stderr, /bad-concept\.json:.*prerequisites/i);
    assert.doesNotMatch(result.stderr, /\n\s+at /);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
