// A small static file server for playing the game on this machine.
// Run `node serve.ts`, then open http://localhost:8080 in a desktop
// browser. It only ever serves files from game/, refuses anything that
// climbs out of it, and sends the content types a browser game needs.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.svg', 'image/svg+xml'],
  ['.wav', 'audio/wav'],
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
  ['.woff2', 'font/woff2'],
  ['.wasm', 'application/wasm'],
]);

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const port = Number(process.env.PORT ?? 8080);

function mimeFor(name) {
  const dot = name.lastIndexOf('.');
  return TYPES.get(name.slice(dot)) ?? 'application/octet-stream';
}

const server = createServer(async (req, res) => {
  try {
    const rawPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const wanted = rawPath === '/' ? '/index.html' : rawPath;
    const target = normalize(join(root, wanted));
    if (!target.startsWith(root + sep) && target !== root) {
      res.writeHead(403, { 'content-type': 'text/plain' });
      res.end('forbidden');
      return;
    }
    const body = await readFile(target);
    res.writeHead(200, { 'content-type': mimeFor(target) });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

server.listen(port, () => {
  console.log(`SCRAPSTAR on http://localhost:${port}/`);
});
