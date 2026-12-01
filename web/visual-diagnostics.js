/** Opt-in performance diagnostics for the three-film game.
 * F8 toggles the readout. No DOM work occurs while hidden and results are
 * snapshots, not guarantees about GPU time or future frame rate. */
export function summarizeVisualFrame({ fps, ratio, calls, triangles, geometries, textures, world, area }) {
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  return {
    fps: Math.round(finite(fps)),
    resolution: Math.max(.25, finite(ratio, 1)).toFixed(2),
    calls: Math.max(0, Math.round(finite(calls))),
    triangles: Math.max(0, Math.round(finite(triangles))),
    geometries: Math.max(0, Math.round(finite(geometries))),
    textures: Math.max(0, Math.round(finite(textures))),
    world: String(world || 'lobby'),
    area: String(area || 'cinema'),
  };
}

export function createVisualDiagnostics(renderer) {
  if (!globalThis.document?.createElement) return { sample() {}, get open() { return false; } };
  const box = document.createElement('aside');
  box.id = 'visual-performance-diagnostics';
  box.hidden = true;
  box.setAttribute('aria-label', '3D 렌더링 상태');
  box.style.cssText = [
    'position:fixed','z-index:115','left:12px','bottom:12px',
    'pointer-events:none','max-width:min(270px,calc(100vw - 24px))',
    'white-space:pre-line','padding:10px 12px','border-radius:10px',
    'background:#172034e8','color:#f1f7ff','border:1px solid #8ba5bf66',
    'font:12px/1.55 ui-monospace,Consolas,monospace',
    'box-shadow:0 10px 22px #07132255'
  ].join(';');
  document.body.append(box);
  globalThis.addEventListener?.('keydown', (e) => {
    if (e.code !== 'F8' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    box.hidden = !box.hidden;
    e.preventDefault();
  });
  return {
    get open() { return !box.hidden; },
    sample({ fps, ratio, world, area }) {
      if (box.hidden) return;
      const r = renderer?.info?.render || {};
      const m = renderer?.info?.memory || {};
      const data = summarizeVisualFrame({ fps, ratio, world, area,
        calls: r.calls, triangles: r.triangles,
        geometries: m.geometries, textures: m.textures });
      box.textContent = `F8 · 3D 성능 정보\n${data.world} / ${data.area}\n` +
        `${data.fps} FPS · 해상도 ${data.resolution}×\n` +
        `드로콜 ${data.calls} · 삼각형 ${data.triangles.toLocaleString()}\n` +
        `지오메트리 ${data.geometries} · 텍스처 ${data.textures}`;
    },
  };
}
