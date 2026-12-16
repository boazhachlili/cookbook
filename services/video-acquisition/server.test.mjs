import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, chmod, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acquire, canonicalVideoUrl, createServer } from './server.mjs';

const url = 'https://youtu.be/abcdefghijk?t=3';
test('accepts only supported video URLs and canonicalizes away extra parameters', () => {
  assert.equal(canonicalVideoUrl(url), 'https://www.youtube.com/watch?v=abcdefghijk');
  for (const invalid of ['http://youtube.com/watch?v=abcdefghijk', 'https://youtube.com.evil.test/watch?v=abcdefghijk', 'https://youtube.com@evil.test/watch?v=abcdefghijk', 'https://youtube.com/playlist?list=x', 'https://youtube.com/watch?v=abcdefghijk&v=12345678901', 'https://youtu.be/--bad']) {
    assert.throws(() => canonicalVideoUrl(invalid));
  }
});

test('download process succeeds, fails, times out, and cleans up', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'download-test-'));
  const before = new Set((await readdir(tmpdir())).filter(x => x.startsWith('video-acquisition-')));
  const executable = join(fixture, 'fake-downloader');
  try {
    await writeFile(executable, '#!/usr/bin/env node\nconst fs=require("fs");const a=process.argv;const o=a[a.indexOf("--output")+1].replace("%(ext)s","mp4");if(process.env.FAKE_MODE==="timeout") setTimeout(()=>{},10000);else if(process.env.FAKE_MODE==="fail") process.exit(1);else fs.writeFileSync(o,Buffer.alloc(process.env.FAKE_MODE==="large"?1024:12));\n');
    await chmod(executable, 0o755);
    assert.deepEqual(await acquire(url, { executable }), { bytes: 12 });
    process.env.FAKE_MODE = 'fail';
    await assert.rejects(acquire(url, { executable }));
    process.env.FAKE_MODE = 'timeout';
    await assert.rejects(acquire(url, { executable, timeoutMs: 100 }), /timed out/);
    process.env.FAKE_MODE = 'large';
    await assert.rejects(acquire(url, { executable, maxBytes: 100 }));
    assert.deepEqual((await readdir(tmpdir())).filter(x => x.startsWith('video-acquisition-') && !before.has(x)), []);
  } finally { delete process.env.FAKE_MODE; await rm(fixture, { recursive: true, force: true }); }
});

test('HTTP endpoint validates requests and serializes downloads', async () => {
  let release;
  const server = createServer({ download: () => new Promise(resolve => { release = () => resolve({ bytes: 12 }); }) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = body => fetch(`${base}/download`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    assert.equal((await post({ url: 'https://evil.test' })).status, 400);
    const first = post({ url });
    while (!release) await new Promise(r => setTimeout(r, 5));
    assert.equal((await post({ url })).status, 429);
    release();
    assert.deepEqual(await (await first).json(), { ok: true, bytes: 12 });
    assert.equal((await fetch(`${base}/download`)).status, 404);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
