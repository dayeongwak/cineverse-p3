import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';
const build = fileURLToPath(new URL('./dist/', import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
};

try {
  await access(resolve(build, 'index.html'));
} catch {
  console.error('게임 파일이 없어요. ZIP 전체를 압축 해제한 뒤 실행해 주세요.');
  console.error('소스만 내려받았다면 npm ci와 npm run build를 먼저 실행해 주세요.');
  process.exit(1);
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (pathname === '/web') pathname = '/web/';
  const requested = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const file = resolve(build, `.${requested}`);
  const fromBuild = relative(build, file);
  if (isAbsolute(fromBuild) || fromBuild === '..' || fromBuild.startsWith(`..${sep}`)) {
    response.writeHead(404).end();
    return;
  }

  try {
    const content = await readFile(file);
    response.writeHead(200, {
      'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(5173, host);
try {
  await once(server, 'listening');
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  server.listen(0, host);
  await once(server, 'listening');
}

const url = `http://${host}:${server.address().port}/`;
console.log('스크린 너머의 세계들');
console.log(`Local: ${url}`);
console.log('게임을 종료하려면 이 창에서 Ctrl+C를 누르세요.');

if (process.argv.includes('--open')) {
  const options = { stdio: 'ignore', detached: true };
  const browser = process.platform === 'win32'
    ? spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { ...options, windowsHide: true })
    : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], options);
  browser.on('error', () => console.log(`브라우저에서 이 주소를 열어 주세요. ${url}`));
  browser.unref();
}
