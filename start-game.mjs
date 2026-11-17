
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile, readdir, stat, unlink } from 'node:fs/promises';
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

// ZIP의 dist는 이전 빌드일 수 있다. 소스가 더 최신이면 시작 전에 자동 빌드한다.
// 게임을 실행했는데 이전 화면이 나오는 문제를 방지한다.
const project = fileURLToPath(new URL('./', import.meta.url));
const sourceRoots = [
  'web', 'assets', 'index.html', 'character-studio.html',
  'scene.json', 'vite.config.mjs', 'package.json', 'package-lock.json',
].map(name => resolve(project, name));

async function latestSourceTime(path) {
  const info = await stat(path);
  if (!info.isDirectory()) return info.mtimeMs;
  const children = await readdir(path, { withFileTypes: true });
  let mostRecent = 0;
  for (const child of children) {
    if (child.name === 'node_modules' || child.name === 'dist' || child.name === '.git') continue;
    mostRecent = Math.max(mostRecent, await latestSourceTime(resolve(path, child.name)));
  }
  return mostRecent;
}

let buildTime = 0;
try { buildTime = (await stat(resolve(build, 'index.html'))).mtimeMs; }
catch { /* 빌드가 처음인 경우 */ }

const sourceTime = Math.max(...await Promise.all(sourceRoots.map(latestSourceTime)));
const rebuildFlag = resolve(project, '.rebuild-required');
let rebuildRequested = false;
try { await access(rebuildFlag); rebuildRequested = true; }
catch { /* Already built this update */ }
if (rebuildRequested || sourceTime > buildTime + 1000 || !buildTime) {
  console.log('소스 코드 변경을 감지했어. 최신 게임을 빌드하고 실행할게.');
  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(command, ['run', 'build'], {
    cwd: project, stdio: 'inherit', shell: process.platform === 'win32',
  });
  if (result.error || result.status !== 0) {
    console.error('게임 빌드에 실패했어. 터미널에서 npm ci 후 npm run build를 실행해 줘.');
    process.exit(1);
  }
  if (rebuildRequested) {
    try { await unlink(rebuildFlag); } catch { /* No write access: build again next launch */ }
  }
}

try {
  await access(resolve(build, 'index.html'));
} catch {
  console.error('게임 빌드가 없어. npm ci, npm run build를 실행해 줘.');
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
