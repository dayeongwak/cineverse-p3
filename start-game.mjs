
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

// 소스가 최신이면 실행 전에 다시 빌드한다.
const project = fileURLToPath(new URL('./', import.meta.url));

const sourceRoots = [
  'web',
  'assets',
  'index.html',
  'character-studio.html',
  'scene.json',
  'vite.config.mjs',
  'package.json',
  'package-lock.json',
].map(name => resolve(project, name));

async function latestSourceTime(path) {
  const info = await stat(path);

  if (!info.isDirectory()) {
    return info.mtimeMs;
  }

  const children = await readdir(path, {
    withFileTypes: true
  });

  let mostRecent = 0;

  for (const child of children) {
    if (
      child.name === 'node_modules' ||
      child.name === 'dist' ||
      child.name === '.git'
    ) {
      continue;
    }

    mostRecent = Math.max(
      mostRecent,
      await latestSourceTime(resolve(path, child.name))
    );
  }

  return mostRecent;
}

let buildTime = 0;

try {
  buildTime = (
    await stat(resolve(build, 'index.html'))
  ).mtimeMs;
} catch {
  // 첫 빌드
}

const sourceTime = Math.max(
  ...await Promise.all(
    sourceRoots.map(latestSourceTime)
  )
);

const rebuildFlag = resolve(project, '.rebuild-required');

let rebuildRequested = false;

try {
  await access(rebuildFlag);
  rebuildRequested = true;
} catch {
  // 재빌드 요청 없음
}

if (
  rebuildRequested ||
  sourceTime > buildTime + 1000 ||
  !buildTime
) {
  console.log(
    '소스 코드 변경을 감지했어. 최신 게임을 빌드하고 실행할게.'
  );

  const command = process.platform === 'win32'
    ? 'npm.cmd'
    : 'npm';

  const result = spawnSync(command, ['run', 'build'], {
    cwd: project,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error || result.status !== 0) {
    console.error(
      '게임 빌드 실패. npm ci 후 npm run build를 실행해 줘.'
    );
    process.exit(1);
  }

  if (rebuildRequested) {
    try {
      await unlink(rebuildFlag);
    } catch {
      // 다음 실행 시 다시 빌드
    }
  }
}

try {
  await access(resolve(build, 'index.html'));
} catch {
  console.error(
    '게임 빌드가 없어. npm ci, npm run build를 실행해 줘.'
  );
  process.exit(1);
}

// 빌드된 게임 파일 제공
const server = createServer(async (request, response) => {
  if (
    request.method !== 'GET' &&
    request.method !== 'HEAD'
  ) {
    response.writeHead(405, {
      Allow: 'GET, HEAD'
    }).end();
    return;
  }

  let pathname;

  try {
    pathname = decodeURIComponent(
      new URL(request.url, `http://${host}`).pathname
    );
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (pathname === '/web') {
    pathname = '/web/';
  }

  const requested = pathname.endsWith('/')
    ? `${pathname}index.html`
    : pathname;

  const file = resolve(build, `.${requested}`);
  const fromBuild = relative(build, file);

  if (
    isAbsolute(fromBuild) ||
    fromBuild === '..' ||
    fromBuild.startsWith(`..${sep}`)
  ) {
    response.writeHead(404).end();
    return;
  }

  try {
    const content = await readFile(file);

    response.writeHead(200, {
      'Content-Type':
        mime[extname(file)] ?? 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': 'no-store',
    });

    response.end(
      request.method === 'HEAD' ? undefined : content
    );
  } catch {
    response.writeHead(404).end();
  }
});

// 포트 충돌 방지
server.listen(5173, host);

try {
  await once(server, 'listening');
} catch (error) {
  if (error.code === 'EADDRINUSE') {
    console.error(
      '[Movie Worlds] 5173 포트를 다른 서버가 사용 중이야.'
    );
    console.error(
      '기존 Vite/npm 서버를 Ctrl+C로 종료한 후 다시 실행해 줘.'
    );
    process.exit(1);
  }

  throw error;
}

const url = `http://${host}:${server.address().port}/`;

console.log('스크린 너머의 세계들');
console.log(`Local: ${url}`);
console.log('종료하려면 Ctrl+C를 누르세요.');

if (process.argv.includes('--open')) {
  const options = {
    stdio: 'ignore',
    detached: true
  };

  const browser = process.platform === 'win32'
    ? spawn(
      'rundll32.exe',
      ['url.dll,FileProtocolHandler', url],
      { ...options, windowsHide: true }
    )
    : spawn(
      process.platform === 'darwin'
        ? 'open'
        : 'xdg-open',
      [url],
      options
    );

  browser.on('error', () => {
    console.log(`브라우저에서 열어 주세요: ${url}`);
  });

  browser.unref();
}
