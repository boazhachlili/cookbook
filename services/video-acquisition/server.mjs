import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readdir, stat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const MAX_BYTES = 100 * 1024 * 1024;
const TIMEOUT_MS = 120_000;
const BODY_LIMIT = 4096;

export function canonicalVideoUrl(input) {
  if (typeof input !== 'string' || input.length > 2048) throw new Error('Invalid YouTube URL');
  let u;
  try { u = new URL(input); } catch { throw new Error('Invalid YouTube URL'); }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) throw new Error('Invalid YouTube URL');
  let id;
  if (u.hostname === 'youtu.be') id = /^\/([\w-]{11})\/?$/.exec(u.pathname)?.[1];
  else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(u.hostname)) {
    if (u.pathname === '/watch' && u.searchParams.getAll('v').length === 1) id = u.searchParams.get('v');
    else id = /^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/.exec(u.pathname)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) throw new Error('Invalid YouTube URL');
  return `https://www.youtube.com/watch?v=${id}`;
}

async function directoryBytes(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) total += await directoryBytes(p);
    else if (entry.isFile()) total += (await stat(p)).size;
  }
  return total;
}

export async function acquire(url, { executable = 'yt-dlp', timeoutMs = TIMEOUT_MS, maxBytes = MAX_BYTES, pollMs = 200 } = {}) {
  const canonical = canonicalVideoUrl(url);
  const dir = await mkdtemp(join(tmpdir(), 'video-acquisition-'));
  let child;
  try {
    await new Promise((resolve, reject) => {
      let reason;
      let checking = false;
      const stop = (message) => {
        if (reason) return;
        reason = new Error(message);
        try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
      };
      child = spawn(executable, [
        '--ignore-config', '--no-playlist', '--no-cache-dir', '--no-progress', '--no-warnings',
        '--max-filesize', String(maxBytes), '--format', 'best[ext=mp4][filesize<=100M]/best[ext=mp4][filesize_approx<=100M]/best[ext=mp4]',
        '--output', join(dir, 'video.%(ext)s'), '--', canonical,
      ], { shell: false, detached: true, stdio: 'ignore' });
      const timer = setTimeout(() => stop('Download timed out'), timeoutMs);
      const monitor = setInterval(async () => {
        if (checking) return;
        checking = true;
        try { if (await directoryBytes(dir) > maxBytes) stop('Download exceeded size limit'); }
        catch { stop('Could not monitor download'); }
        finally { checking = false; }
      }, pollMs);
      child.once('error', (err) => { clearTimeout(timer); clearInterval(monitor); reject(err); });
      child.once('close', async (code) => {
        clearTimeout(timer); clearInterval(monitor);
        try {
          if (reason) throw reason;
          if (code !== 0) throw new Error('Download failed');
          const entries = await readdir(dir, { withFileTypes: true });
          const files = entries.filter(e => e.isFile() && /^video\.[a-z0-9]+$/.test(e.name));
          if (entries.length !== 1 || files.length !== 1) throw new Error('No completed video');
          const bytes = (await stat(join(dir, files[0].name))).size;
          if (!bytes || bytes > maxBytes) throw new Error('Video exceeds size limit or is empty');
          resolve({ bytes });
        } catch (err) { reject(err); }
      });
    }).then(result => { child.result = result; });
    return child.result;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export function createServer({ download = acquire } = {}) {
  let busy = false;
  return http.createServer(async (req, res) => {
    const reply = (status, body) => { if (!res.destroyed) { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); } };
    if (req.method !== 'POST' || req.url !== '/download') return reply(404, { error: 'Not found' });
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return reply(415, { error: 'Expected application/json' });
    let body = '';
    try {
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > BODY_LIMIT) return reply(413, { error: 'Request too large' });
      }
      const parsed = JSON.parse(body);
      const url = canonicalVideoUrl(parsed?.url);
      if (busy) return reply(429, { error: 'Service busy' });
      busy = true;
      try { const result = await download(url); return reply(200, { ok: true, bytes: result.bytes }); }
      catch { return reply(502, { error: 'Video download failed or exceeded limits' }); }
      finally { busy = false; }
    } catch { return reply(400, { error: 'Invalid request or YouTube URL' }); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createServer().listen(Number(process.env.PORT || 8080), '0.0.0.0');
}
