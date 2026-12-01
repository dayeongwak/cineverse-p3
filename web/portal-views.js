
import * as THREE from 'three';
import { CINEMA_PORTALS } from './cinema-lobby.js';
import { portalPreviewInterval } from './worlds/render-budget.js';

// =======================================================
// Real-time 3D portal previews
//
// 각 영화 세계를 별도의 카메라로 렌더링하고,
// WebGLRenderTarget의 텍스처를 포털 표면에 적용한다.
//
// 현재는 영화 세계를 보여 주는 실시간 미리보기이다.
// 완전한 원근 보정 포털은 추후 구현한다.
// =======================================================

const PREVIEW_WIDTH = 240;
const PREVIEW_HEIGHT = 360;

const WORLD_SKIES = {
  wizard: '#252d51',
  spirit: '#29203b',
  emotion: '#302451',
  mario: '#a4e0f1',
  frozen: '#94c6ee'
};

export function createPortalViews({
  scene,
  player,
  dog,
  ballMesh,
  ground,
  companion = null,
  disabled = false
}) {
  if (disabled) return {render() {}};
  const lobby = scene.getObjectByName('CinemaLobby');

  if (!lobby) {
    console.warn('CinemaLobby를 찾지 못했습니다.');
    return { render() {} };
  }

  const previewCamera = new THREE.PerspectiveCamera(
    55,
    PREVIEW_WIDTH / PREVIEW_HEIGHT,
    0.1,
    150
  );

  const entries = [];

  let elapsed = 0;
  let frameCount = 0;

  // -----------------------------------------------------
  // Portal UV coordinates
  // -----------------------------------------------------

  function prepareUV(surface) {
    // Original ShapeGeometry may be shared.
    // Clone it before changing UV coordinates.
    const geometry = surface.geometry.clone();

    geometry.computeBoundingBox();

    const bounds = geometry.boundingBox;
    const position = geometry.getAttribute('position');

    let uv = geometry.getAttribute('uv');

    if (!uv) {
      uv = new THREE.BufferAttribute(
        new Float32Array(position.count * 2),
        2
      );

      geometry.setAttribute('uv', uv);
    }

    const width = Math.max(
      0.0001,
      bounds.max.x - bounds.min.x
    );

    const height = Math.max(
      0.0001,
      bounds.max.y - bounds.min.y
    );

    for (let i = 0; i < position.count; i++) {
      const u =
        (position.getX(i) - bounds.min.x) / width;

      const v =
        (position.getY(i) - bounds.min.y) / height;

      uv.setXY(i, u, v);
    }

    uv.needsUpdate = true;
    surface.geometry = geometry;
  }

  // -----------------------------------------------------
  // Render-texture shader
  // -----------------------------------------------------

  function createPortalMaterial(texture, tint) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uScene: {
          value: texture
        },

        uTime: {
          value: 0
        },

        uTint: {
          value: new THREE.Color(tint)
        }
      },

      vertexShader: `
        varying vec2 vUv;

        void main() {
          vUv = uv;

          gl_Position =
            projectionMatrix *
            modelViewMatrix *
            vec4(position, 1.0);
        }
      `,

      fragmentShader: `
        uniform sampler2D uScene;
        uniform float uTime;
        uniform vec3 uTint;

        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;

          // A subtle animated ripple.
          float wave = sin(
            uv.y * 18.0 +
            uv.x * 9.0 -
            uTime * 1.8
          );

          uv.x += wave * 0.004;

          uv = clamp(
            uv,
            vec2(0.002),
            vec2(0.998)
          );

          // Actual 3D scene rendered by another camera.
          vec3 worldColor =
            texture2D(uScene, uv).rgb;

          worldColor = mix(
            worldColor,
            uTint,
            0.10 + wave * 0.025
          );

          // Glow near left and right edges.
          float edgeX = min(
            uv.x,
            1.0 - uv.x
          );

          float edgeGlow =
            1.0 - smoothstep(
              0.0,
              0.18,
              edgeX
            );

          float silver = 1.0 - smoothstep(0.0, 0.095, abs(vUv.x - 0.42 + vUv.y * 0.36));
          float glassEdge = 1.0 - smoothstep(0.007, 0.03, edgeX);
          worldColor += uTint * edgeGlow * 0.14
            + vec3(0.17, 0.20, 0.24) * silver
            + vec3(0.26, 0.29, 0.32) * glassEdge;

          gl_FragColor = vec4(
            worldColor,
            1.0
          );
        }
      `,

      side: THREE.DoubleSide,
      depthWrite: true
    });
  }

  // -----------------------------------------------------
  // Set up all five portal screens
  // -----------------------------------------------------

  for (const portal of CINEMA_PORTALS) {
    const surface = scene.getObjectByName(
      `Portal-${portal.id}`
    );

    const world = scene.getObjectByName(
      `World-${portal.id}`
    );

    if (!surface || !world) {
      console.warn(
        '포털 또는 영화 세계를 찾지 못했습니다:',
        portal.id
      );
      continue;
    }

    prepareUV(surface);

    const target = new THREE.WebGLRenderTarget(
      PREVIEW_WIDTH,
      PREVIEW_HEIGHT,
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false
      }
    );

    target.texture.colorSpace = THREE.SRGBColorSpace;

    const oldMaterial = surface.material;

    const material = createPortalMaterial(
      target.texture,
      portal.color
    );

    surface.material = material;

    // Each portal owns its own fallback material.
    if (oldMaterial && oldMaterial !== material) {
      oldMaterial.dispose();
    }

    entries.push({
      portal,
      surface,
      world,
      target,
      material,
      sky: WORLD_SKIES[portal.id]
    });
  }

  // -----------------------------------------------------
  // Find nearest portal
  // -----------------------------------------------------

  function nearestIndex() {
    let index = 0;
    let bestDistance = Infinity;

    for (let i = 0; i < entries.length; i++) {
      const portal = entries[i].portal;

      const d = Math.hypot(
        player.pos.x - portal.x,
        player.pos.z - portal.z
      );

      if (d < bestDistance) {
        bestDistance = d;
        index = i;
      }
    }

    return index;
  }

  // -----------------------------------------------------
  // Render a selected 3D world into its portal
  // -----------------------------------------------------

  function renderWorld(renderer, sourceCamera, entry) {
    // Save actual game state.
    const oldTarget = renderer.getRenderTarget();

    const oldBackground = scene.background;
    const oldFog = scene.fog;
    const oldReflections = scene.environmentIntensity;
    const oldShadowAutoUpdate = renderer.shadowMap.autoUpdate;

    const oldLobbyVisible = lobby.visible;
    const oldGroundVisible = ground.visible;
    const oldPlayerVisible = player.obj.visible;
    const oldDogVisible = dog.obj.visible;
    const oldPetVisible = companion?.root.visible;
    const oldBallVisible = ballMesh.visible;

    const oldWorldVisibility = entries.map(
      (item) => item.world.visible
    );

    // ---------------------------------------------------
    // Virtual preview camera
    // ---------------------------------------------------

    const offset = sourceCamera.position.clone().sub(
      new THREE.Vector3(
        entry.portal.x,
        0,
        entry.portal.z
      )
    );

    const virtualX = THREE.MathUtils.clamp(
      offset.x * 0.28,
      -5,
      5
    );

    const virtualY = THREE.MathUtils.clamp(
      2.7 + offset.y * 0.16,
      2,
      5
    );

    const virtualZ = THREE.MathUtils.clamp(
      7 + Math.max(0, offset.z) * 0.22,
      7,
      16
    );

    const preview = entry.world.userData.preview;
    if (preview) {
      previewCamera.position.set(...preview.position);
      previewCamera.position.x += virtualX * .16;
      previewCamera.position.y += (virtualY - 3) * .15;
      previewCamera.lookAt(...preview.look);
    } else {
      previewCamera.position.set(virtualX, virtualY, virtualZ);
      previewCamera.lookAt(virtualX * .23, 2.2, -12);
    }

    previewCamera.updateMatrixWorld();

    // ---------------------------------------------------
    // Temporarily switch the visible 3D scene.
    // ---------------------------------------------------

    try {
      lobby.visible = false;
      ground.visible = false;

      player.obj.visible = false;
      dog.obj.visible = false;
      if (companion) companion.root.visible = false;
      ballMesh.visible = false;

      for (const item of entries) {
        item.world.visible = item === entry;
      }

      const sky = preview?.sky ?? entry.sky;
      scene.background = new THREE.Color(sky);
      scene.fog = new THREE.FogExp2(sky, .011);
      scene.environmentIntensity = preview?.reflections ?? oldReflections;
      // Portal thumbnails do not need to refresh a full shadow atlas.
      // Keep the shadow-enabled shader variant to avoid GPU re-compiles.
      renderer.shadowMap.autoUpdate = false;
      preview?.screen?.render(renderer, elapsed);

      renderer.setRenderTarget(entry.target);
      renderer.clear(true, true, true);

      renderer.render(scene, previewCamera);
    } finally {
      // -------------------------------------------------
      // Restore every part of the actual game scene.
      // -------------------------------------------------

      entries.forEach((item, i) => {
        item.world.visible = oldWorldVisibility[i];
      });

      lobby.visible = oldLobbyVisible;
      ground.visible = oldGroundVisible;

      player.obj.visible = oldPlayerVisible;
      dog.obj.visible = oldDogVisible;
      if (companion) companion.root.visible = oldPetVisible;
      ballMesh.visible = oldBallVisible;

      scene.background = oldBackground;
      scene.fog = oldFog;
      scene.environmentIntensity = oldReflections;

      renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.autoUpdate = oldShadowAutoUpdate;
    }
  }

  // -----------------------------------------------------
  // Render scheduling
  //
  // One portal preview is updated per selected frame.
  // This avoids rendering all five worlds every frame.
  // -----------------------------------------------------

  function render(renderer, camera) {
    if (!lobby.visible || entries.length === 0) {
      return;
    }

    frameCount++;
    elapsed += 1 / 60;

    for (const entry of entries) {
      entry.material.uniforms.uTime.value = elapsed;
    }

    let index = -1;
    // The portals retain their previous texture between updates.  Distant
    // portals do not need frequent off-screen scene draws.  The nearest one
    // gets refreshed more often when the player approaches it.
    const nearest = nearestIndex();
    const p = entries[nearest]?.portal;
    const distance = p ? Math.hypot(player.pos.x - p.x, player.pos.z - p.z) : Infinity;
    const interval = portalPreviewInterval(distance);
    // Spread the first five expensive thumbnails over roughly half a second.
    // Refresh at most one miniature scene per selected frame thereafter.
    if (frameCount <= entries.length * 8) {
      if ((frameCount - 1) % 8 === 0) index = Math.floor((frameCount - 1) / 8);
    } else if (frameCount % 96 === 0) {
      index = Math.floor(frameCount / 96) % entries.length;
    } else if (distance <= 11 && frameCount % Math.max(18, interval) === 0) {
      index = nearest;
    }

    if (index >= 0) {
      renderWorld(
        renderer,
        camera,
        entries[index]
      );
    }
  }

  return { render };
}
