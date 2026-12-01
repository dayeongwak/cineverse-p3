/**
 * In-game cinematic photography.
 * The player, NPCs, and pets use the existing game scene. No external assets,
 * browser storage, or extra WebGL rendering passes are required.
 */

export const PHOTO_LOOKS = Object.freeze({
  cinema: { name: '영화 색감', filter: 'contrast(1.06) saturate(1.09)', exposure: 1.00 },
  golden: { name: '따뜻한 필름', filter: 'contrast(1.06) saturate(1.13) sepia(.16)', exposure: 1.06 },
  dream: { name: '꿈같은 빛', filter: 'contrast(.96) saturate(1.23) brightness(1.045)', exposure: 1.08 },
  winter: { name: '차가운 빛', filter: 'contrast(1.07) saturate(.90) hue-rotate(9deg)', exposure: .97 },
});

export const PHOTO_WORLD_LABELS = Object.freeze({
  lobby: 'CINEVERSE', wizard: 'THE WIZARDING WORLD',
  spirit: 'SPIRITED AWAY', emotion: 'INSIDE OUT',
  mario: 'SUPER MARIO', frozen: 'FROZEN',
});

// Automatically match the visual grading of the entered film world.
// The player can still select any of the existing looks in the panel.
export const PHOTO_WORLD_DEFAULTS = Object.freeze({
  lobby: 'cinema', wizard: 'golden', spirit: 'golden',
  emotion: 'dream', mario: 'cinema', frozen: 'winter',
});

const LIMIT = 22;
const clamp = (number, min, max) => Math.min(max, Math.max(min, number));

export function photoFrameCrop(width, height, shape = 'wide') {
  const aspect = shape === 'portrait' ? 4 / 5 : 16 / 9;
  if (!(width > 0 && height > 0)) return null;
  const cropWidth = Math.min(width, height * aspect);
  const cropHeight = cropWidth / aspect;
  return {
    sx: Math.round((width - cropWidth) / 2),
    sy: Math.round((height - cropHeight) / 2),
    sw: Math.floor(cropWidth),
    sh: Math.floor(cropHeight),
  };
}

export function photoSubjects(context, player, pet) {
  const entries = [{ id: 'player', name: '내 캐릭터', kind: 'player', x: player.x, z: player.z }];
  if (pet?.visible) {
    entries.push({ id: 'pet', name: '동행 펫', kind: 'pet', x: pet.x, z: pet.z });
  }
  const seen = new Set();
  const nearby = (context?.targets ?? [])
    .filter(target => ['npc', 'place', 'item'].includes(target.kind))
    .filter(target => Number.isFinite(target.x) && Number.isFinite(target.z))
    .map(target => ({ ...target, distance: Math.hypot(target.x - player.x, target.z - player.z) }))
    .filter(target => target.distance <= LIMIT)
    .sort((a, b) => a.distance - b.distance);
  let added = 0;
  for (const item of nearby) {
    const key = `${item.kind}:${item.name}:${Math.round(item.x * 10)}:${Math.round(item.z * 10)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ id: key, name: item.name, kind: item.kind, x: item.x, z: item.z });
    if (++added === 9) break;
  }
  return entries;
}

function makeElement(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

export function createCinematicPhotoMode({ renderer, scene = null, camera, player, companion, portalTravel }) {
  const styles = makeElement('style');
  styles.textContent = `
    body.movie-photo-active #hud,
    body.movie-photo-active .held-item-panel,
    body.movie-photo-active .world-location-prompt,
    body.movie-photo-active .movie-pet-hud { visibility: hidden !important; }
    .movie-photo-frame { position:fixed;inset:0;z-index:65;pointer-events:none;display:none; }
    .movie-photo-active .movie-photo-frame { display:block; }
    .movie-photo-frame::before,.movie-photo-frame::after { content:'';position:absolute;left:0;right:0;height:5.5%;background:#111017e8; }
    .movie-photo-frame::before { top:0; }.movie-photo-frame::after { bottom:0; }
    .movie-photo-grid { position:absolute;inset:6% 0;opacity:.38;
      background:linear-gradient(to right,transparent calc(33.333% - 1px),#fff9 33.333%,transparent calc(33.333% + 1px),transparent calc(66.666% - 1px),#fff9 66.666%,transparent calc(66.666% + 1px)),
      linear-gradient(to bottom,transparent calc(33.333% - 1px),#fff9 33.333%,transparent calc(33.333% + 1px),transparent calc(66.666% - 1px),#fff9 66.666%,transparent calc(66.666% + 1px)); }
    .movie-photo-frame .movie-photo-caption { position:absolute;left:18px;bottom:1.4%;color:#f2e5d6;font:600 11px system-ui;letter-spacing:.17em; }
    .movie-photo-panel {display:none;position:fixed;z-index:70;right:16px;top:8%;width:min(300px,calc(100vw - 32px));max-height:78vh;overflow-y:auto;box-sizing:border-box;
      padding:17px;border:1px solid #e9cfaa90;border-radius:17px;background:#171923ed;color:#fff4e6;font:13px/1.5 system-ui;box-shadow:0 16px 50px #060812aa;}
    .movie-photo-active .movie-photo-panel {display:block;}
    .movie-photo-panel h2 {margin:0 0 5px;font-size:17px;}
    .movie-photo-panel p {margin:0 0 13px;color:#ebd7bb;font-size:12px;}
    .movie-photo-panel label {display:block;margin:9px 0 4px;color:#ffe5c0;font-size:12px;}
    .movie-photo-panel select {color:#26212b;background:#fff6e9;border:0;width:100%;border-radius:9px;padding:9px;}
    .movie-photo-panel .actions {display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:12px;}
    .movie-photo-panel button {padding:9px 7px;color:#2f2831;background:#e9c8a7;border:0;border-radius:9px;cursor:pointer;font:600 12px system-ui;}
    .movie-photo-panel button.primary {background:#fcdd8d;grid-column:span 2;font-size:14px;}
    .movie-photo-panel .photo-hint {margin:12px 0 0;color:#e6d6d5;font-size:11px;line-height:1.7;}
    @media(max-width:600px){.movie-photo-panel{top:auto;bottom:8%;max-height:47vh;}.movie-photo-frame::before,.movie-photo-frame::after{height:3.5%;}}
  `;
  document.head.append(styles);

  const frame = makeElement('div', 'movie-photo-frame');
  frame.setAttribute('aria-hidden', 'true');
  const grid = makeElement('div', 'movie-photo-grid');
  const title = makeElement('span', 'movie-photo-caption', 'CINEVERSE');
  frame.append(grid, title);
  const panel = makeElement('section', 'movie-photo-panel');
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', '영화 장면 촬영 모드');
  panel.append(makeElement('h2', '', '🎬 장면 촬영'), makeElement('p', '', '주변 인물과 공간을 영화처럼 담아 봐.'));

  const subjectLabel = makeElement('label', '', '촬영할 대상');
  const subjectSelect = makeElement('select');
  subjectLabel.append(subjectSelect);
  const lookLabel = makeElement('label', '', '화면 색감');
  const lookSelect = makeElement('select');
  for (const [id, look] of Object.entries(PHOTO_LOOKS)) {
    const option = makeElement('option', '', look.name);
    option.value = id;
    lookSelect.append(option);
  }
  lookLabel.append(lookSelect);
  const shapeLabel = makeElement('label', '', '사진 비율');
  const shapeSelect = makeElement('select');
  for (const [id, name] of [['wide', '가로 16:9'], ['portrait', '세로 4:5']]) {
    const option = makeElement('option', '', name);
    option.value = id;
    shapeSelect.append(option);
  }
  shapeLabel.append(shapeSelect);
  panel.append(subjectLabel, lookLabel, shapeLabel);
  const buttons = makeElement('div', 'actions');
  function button(text, fn, primary = false) {
    const b = makeElement('button', primary ? 'primary' : '', text);
    b.type = 'button';
    b.addEventListener('click', fn);
    buttons.append(b);
    return b;
  }

  let open = false;
  let yaw = 0;
  let pitch = .25;
  let distance = 7;
  let fov = 44;
  let beforeFov = camera.fov;
  let look = 'cinema';
  let shape = 'wide';
  let selected = 'player';
  let subjects = [];
  const focus = player.pos.clone();
  const destination = player.pos.clone();
  let lastWorld = 'lobby';
  let lastArea = 'cinema';

  function refreshSubjects() {
    const context = portalTravel.petContext;
    const p = companion.root;
    subjects = photoSubjects(context, player.pos, { x: p.position.x, z: p.position.z, visible: p.visible });
    subjectSelect.replaceChildren(...subjects.map(item => {
      const option = makeElement('option', '', item.kind === 'player' || item.kind === 'pet'
        ? item.name : `${item.kind === 'npc' ? '인물' : item.kind === 'item' ? '소품' : '장소'} · ${item.name}`);
      option.value = item.id;
      return option;
    }));
    if (!subjects.some(item => item.id === selected)) selected = 'player';
    subjectSelect.value = selected;
    lastWorld = context?.world ?? 'lobby';
    lastArea = context?.area ?? 'cinema';
    title.textContent = PHOTO_WORLD_LABELS[lastWorld] ?? 'CINEVERSE';
  }

  function openMode(orbit) {
    if (open) return true;
    if (portalTravel.controlsLocked || companion.openNow) return false;
    yaw = orbit.yaw;
    pitch = clamp(orbit.pitch, -.6, 1.1);
    distance = clamp(orbit.dist, 2.8, 23);
    fov = 44;
    beforeFov = camera.fov;
    selected = 'player';
    shape = 'wide';
    shapeSelect.value = shape;
    refreshSubjects();
    look = PHOTO_WORLD_DEFAULTS[lastWorld] ?? 'cinema';
    lookSelect.value = look;
    renderer.domElement.style.filter = PHOTO_LOOKS[look].filter;
    open = true;
    document.body.classList.add('movie-photo-active');
    grid.hidden = false;
    return true;
  }

  function closeMode() {
    if (!open) return;
    open = false;
    camera.fov = beforeFov;
    camera.updateProjectionMatrix();
    renderer.domElement.style.filter = '';
    document.body.classList.remove('movie-photo-active');
  }

  function toggle(orbit) {
    if (open) { closeMode(); return true; }
    return openMode(orbit);
  }

  function changeSubject(direction) {
    const index = subjects.findIndex(item => item.id === selected);
    selected = subjects[(index + direction + subjects.length) % subjects.length]?.id ?? 'player';
    subjectSelect.value = selected;
  }

  function update(cameraObject, dt, exposure) {
    if (!open) return;
    const context = portalTravel.petContext;
    // Never leave the photo camera inside a train or a new room during travel.
    if (context?.hidden || context?.world !== lastWorld || context?.area !== lastArea || portalTravel.controlsLocked) {
      closeMode();
      return;
    }
    const target = subjects.find(item => item.id === selected) ?? subjects[0];
    if (target?.kind === 'player') destination.copy(player.pos).add({ x: 0, y: player.cameraHeight * .82, z: 0 });
    else if (target?.kind === 'pet') destination.copy(companion.root.position).add({ x: 0, y: .50, z: 0 });
    else {
      // NPCs may continue their daily routines during the photo. Follow the
      // same visible character when updated map positions are available.
      const moving = target?.kind === 'npc'
        ? (context.targets ?? []).filter(item => item.kind === 'npc' && item.name === target.name)
          .sort((a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z))[0]
        : null;
      destination.set(moving?.x ?? target?.x ?? player.pos.x,
        (context.floorY ?? 0) + (target?.kind === 'npc' ? 1.25 : .92),
        moving?.z ?? target?.z ?? player.pos.z);
    }
    focus.lerp(destination, 1 - Math.exp(-8 * Math.max(0, dt)));
    const cp = Math.cos(pitch);
    cameraObject.position.set(
      focus.x + Math.sin(yaw) * cp * distance,
      focus.y + Math.sin(pitch) * distance,
      focus.z + Math.cos(yaw) * cp * distance
    );
    portalTravel.adjustCamera(cameraObject.position, focus);
    cameraObject.lookAt(focus);
    cameraObject.fov = fov;
    cameraObject.updateProjectionMatrix();
    cameraObject.updateMatrixWorld();
    renderer.toneMappingExposure = exposure * (PHOTO_LOOKS[look]?.exposure ?? 1);
  }

  function drag(dx, dy) {
    if (!open) return false;
    yaw -= dx * .005;
    pitch = clamp(pitch + dy * .004, -.8, 1.25);
    return true;
  }
  function zoom(delta) {
    if (!open) return false;
    distance = clamp(distance * (delta > 0 ? 1.12 : .89), 2.1, 25);
    return true;
  }

  function saveShot() {
    if (!open) return false;
    // Only the photo button needs a retained frame; avoid holding the full
    // drawing buffer for the entire 3D game. The mock photo test omits scene.
    if (scene && typeof renderer.render === 'function') renderer.render(scene, camera);
    const source = renderer.domElement;
    const crop = photoFrameCrop(source.width, source.height, shape);
    if (!crop) return false;
    const output = document.createElement('canvas');
    output.width = Math.min(1920, crop.sw);
    output.height = Math.max(1, Math.round(output.width * crop.sh / crop.sw));
    const ctx = output.getContext('2d');
    if (!ctx) return false;
    ctx.filter = PHOTO_LOOKS[look]?.filter ?? 'none';
    ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, output.width, output.height);
    ctx.filter = 'none';
    const fontSize = Math.max(12, Math.round(output.width / 85));
    const margin = Math.round(fontSize * 1.3);
    ctx.fillStyle = '#161522d0';
    ctx.fillRect(0, output.height - fontSize * 3.1, output.width, fontSize * 3.1);
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    ctx.fillStyle = '#fff5df';
    ctx.fillText(PHOTO_WORLD_LABELS[lastWorld] ?? 'CINEVERSE', margin, output.height - fontSize * 1.15);
    ctx.font = `${Math.round(fontSize * .7)}px system-ui, sans-serif`;
    ctx.fillStyle = '#e9d1b0';
    ctx.fillText(`CINEVERSE  ·  ${lastArea}`, margin, output.height - fontSize * .30);
    try {
      const anchor = document.createElement('a');
      anchor.href = output.toDataURL('image/png');
      anchor.download = `MovieWorlds_${lastWorld}_${lastArea}_${Date.now()}.png`.replace(/[^a-zA-Z0-9_.-]/g, '_');
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      // The album stores only a tiny preview. Full-resolution PNG remains a
      // normal browser download, never a large localStorage attachment.
      if (typeof CustomEvent !== 'undefined' &&
          typeof globalThis.dispatchEvent === 'function') {
        let thumbnail = '';
        try {
          const small = document.createElement('canvas');
          small.width = 176;
          small.height = Math.max(1, Math.round(176 * output.height / output.width));
          small.getContext('2d')?.drawImage(output, 0, 0, small.width, small.height);
          thumbnail = small.toDataURL('image/jpeg', .65);
        } catch { /* The saved PNG is still valid even if preview is unavailable. */ }
        globalThis.dispatchEvent(new CustomEvent('cineverse-photo-saved', {
          detail: { world: lastWorld, area: lastArea,
            subject: subjects.find(item => item.id === selected)?.name ?? '나의 영화 장면',
            thumbnail },
        }));
      }
      return true;
    } catch (error) {
      console.error('[Movie Worlds] 사진 저장 실패:', error);
      return false;
    }
  }

  function handleKey(event) {
    if (!open) return false;
    if (event.repeat && ['KeyO', 'Space', 'KeyG'].includes(event.code)) return true;
    switch (event.code) {
      case 'Escape': case 'KeyO': closeMode(); break;
      case 'KeyQ': changeSubject(-1); break;
      case 'KeyE': changeSubject(1); break;
      case 'KeyG': grid.hidden = !grid.hidden; break;
      case 'ArrowLeft': drag(35, 0); break;
      case 'ArrowRight': drag(-35, 0); break;
      case 'ArrowUp': drag(0, -35); break;
      case 'ArrowDown': drag(0, 35); break;
      case 'Equal': case 'NumpadAdd': zoom(-1); break;
      case 'Minus': case 'NumpadSubtract': zoom(1); break;
      case 'Space': saveShot(); break;
      default: break; // Prevent gameplay controls while photographing.
    }
    return true;
  }

  subjectSelect.addEventListener('change', () => { selected = subjectSelect.value; });
  lookSelect.addEventListener('change', () => {
    look = lookSelect.value;
    renderer.domElement.style.filter = PHOTO_LOOKS[look]?.filter ?? '';
  });
  shapeSelect.addEventListener('change', () => { shape = shapeSelect.value; });
  button('◀ 이전 대상', () => changeSubject(-1));
  button('다음 대상 ▶', () => changeSubject(1));
  button('격자 표시 G', () => { grid.hidden = !grid.hidden; });
  button('시야 넓히기 −', () => { fov = clamp(fov + 4, 24, 72); });
  button('시야 좁히기 +', () => { fov = clamp(fov - 4, 24, 72); });
  button('대상 새로고침', refreshSubjects);
  button('PNG 사진 저장 · Space', saveShot, true);
  button('촬영 종료 · O / Esc', closeMode, true);
  panel.append(buttons, makeElement('p', 'photo-hint', '마우스 드래그: 카메라 회전 · 휠: 거리 조절 · Q/E: 대상 변경 · G: 격자 · Space: 촬영 · O/Esc: 종료'));
  document.body.append(frame, panel);

  return { openMode, closeMode, toggle, update, drag, zoom, handleKey, saveShot,
    get active() { return open; }, get subjects() { return [...subjects]; }, get selectedSubject() { return selected; } };
}
