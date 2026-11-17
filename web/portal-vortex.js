
import * as THREE from 'three';

// 거울 중앙에서 시작해 전체로 확장되는 소용돌이
const mirrorVertex = `
  uniform vec2 uCenter;
  uniform float uWidth;
  uniform float uHeight;
  varying vec2 vGlass;

  void main() {
    vGlass = (position.xy - uCenter) /
      vec2(uWidth, uHeight);

    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.0);
  }
`;

const mirrorFragment = `
  uniform vec3 uTint;
  uniform float uGrowth;
  uniform float uTime;
  uniform float uShapeRatio;
  varying vec2 vGlass;

  void main() {
    vec2 p = vGlass * vec2(1.0, uShapeRatio);
    float r = length(p);
    float angle = atan(p.y, p.x);

    float radius = mix(0.018, 1.12, uGrowth);
    float inside = 1.0 - smoothstep(
      radius - 0.050,
      radius + 0.075,
      r
    );
    float appear = smoothstep(
      0.020, 0.180, uTime
    );

    // 여러 겹의 나선형 회전
    float twist = angle * 3.0
      + log(r + 0.055) * 9.5
      - uTime * 10.5;

    float spiral = pow(
      0.5 + 0.5 * cos(twist), 7.0
    );

    float threads = pow(
      0.5 + 0.5 * cos(
        angle * 9.0
        - r * 32.0
        - uTime * 7.5
      ),
      16.0
    );

    float eddies = 0.5 + 0.5 * sin(
      r * 37.0
      - uTime * 10.0
      + angle * 4.0
    );

    // 소용돌이 테두리와 빛 입자
    float ring = exp(
      -abs(r - radius * 0.88) * 25.0
    );

    float center = 1.0 -
      smoothstep(0.035, 0.25, r);

    float glints = pow(
      max(
        0.0,
        cos(angle * 31.0 + uTime * 3.5) *
        cos(r * 83.0 - uTime * 8.0)
      ),
      25.0
    );

    glints *= smoothstep(0.10, 0.29, r);

    vec3 deep = vec3(
      0.012, 0.014, 0.032
    ) + uTint * 0.055;

    vec3 mid = vec3(
      0.13, 0.13, 0.26
    ) + uTint * 0.53;

    vec3 bright = vec3(
      0.40, 0.54, 0.75
    ) + uTint * 0.64;

    float energy = clamp(
      spiral * 0.71
      + threads * 0.22
      + ring * 0.55
      + eddies * 0.12
      + glints * 1.1,
      0.0,
      1.0
    );

    vec3 color = mix(
      deep, mid, 0.23 + energy * 0.66
    );

    color = mix(
      color,
      bright,
      clamp(
        ring * 0.38 + glints * 0.85,
        0.0,
        1.0
      )
    );

    color = mix(
      color, deep * 0.34,
      center * 0.80
    );

    // 기존 영화 세계 미리보기를 남겨두고
    // 소용돌이와 서서히 섞이게 한다.
    float alpha = inside * appear * clamp(
      0.34
      + spiral * 0.29
      + threads * 0.12
      + ring * 0.23
      + center * 0.36,
      0.0,
      0.95
    );

    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

// 화면 가장자리 흡입 효과
const coverVertex = `
  varying vec2 vScreen;

  void main() {
    vScreen = position.xy;
    gl_Position = vec4(
      position.xy, 0.0, 1.0
    );
  }
`;

const coverFragment = `
  uniform float uOpacity;
  uniform float uPull;
  uniform float uTime;
  uniform vec3 uTint;
  varying vec2 vScreen;

  void main() {
    float r = length(
      vScreen * vec2(1.0, 0.82)
    );

    float vignette = smoothstep(
      0.24, 1.27, r
    ) * uPull * 0.38;

    float wave = sin(
      r * 21.0 - uTime * 13.0
    ) * 0.035 * uPull;

    float alpha = 1.0 -
      (1.0 - uOpacity) *
      (1.0 - vignette - wave);

    alpha = clamp(alpha, 0.0, 1.0);

    vec3 color = vec3(
      0.008, 0.008, 0.023
    ) + uTint * 0.08;

    gl_FragColor = vec4(color, alpha);
  }
`;

const smooth = THREE.MathUtils.smoothstep;

const clamp01 = (value) =>
  THREE.MathUtils.clamp(value, 0, 1);

// 연출 시간
const FORM_DELAY = 0.22;
const TRAVEL_END = 1.62;
const REVEAL_TIME = 0.50;

export function createPortalVortex() {
  const overlay = new THREE.Scene();
  const ortho = new THREE.Camera();

  const coverMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uPull: { value: 0 },
      uTime: { value: 0 },
      uTint: { value: new THREE.Color() },
    },
    vertexShader: coverVertex,
    fragmentShader: coverFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

  const cover = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    coverMaterial
  );

  cover.frustumCulled = false;
  overlay.add(cover);

  const glassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Vector2() },
      uWidth: { value: 1 },
      uHeight: { value: 1 },
      uShapeRatio: { value: 1 },
      uTint: { value: new THREE.Color() },
      uGrowth: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: mirrorVertex,
    fragmentShader: mirrorFragment,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });

  const glass = new THREE.Mesh(
    new THREE.BufferGeometry(),
    glassMaterial
  );

  glass.geometry.dispose();

  glass.name = 'Mirror vortex';
  glass.position.z = 0.022;
  glass.renderOrder = 5;

  const reducedMotion = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)'
  );

  const lookMatrix = new THREE.Matrix4();
  const cameraTarget = new THREE.Quaternion();

  let passage = null;

  function restoreCamera(p) {
    const snapshot = p.cameraFrom;

    if (!snapshot ||
      typeof snapshot.fov !== 'number') {
      return;
    }

    if (snapshot.camera.fov !== snapshot.fov) {
      snapshot.camera.fov = snapshot.fov;
      snapshot.camera.updateProjectionMatrix();
    }
  }

  function start(world, player, surface) {
    if (passage) return;

    const reduced = Boolean(
      reducedMotion?.matches || !surface
    );

    const screen = new THREE.Vector3(
      world.x, 2.7, world.z
    );

    const normal = new THREE.Vector3(0, 0, 1);

    const originalScale = player.obj.scale.clone();
    const from = player.pos.clone();

    if (!reduced) {
      surface.updateWorldMatrix(true, false);
      surface.geometry.computeBoundingBox();

      const bounds = surface.geometry.boundingBox;

      const localCenter = bounds.getCenter(
        new THREE.Vector3()
      );

      const size = bounds.getSize(
        new THREE.Vector3()
      );

      screen.copy(
        surface.localToWorld(localCenter.clone())
      );

      normal.transformDirection(
        surface.matrixWorld
      );

      const u = glassMaterial.uniforms;

      u.uCenter.value.set(
        localCenter.x, localCenter.y
      );

      u.uWidth.value = Math.max(
        size.x, 0.001
      );

      u.uHeight.value = Math.max(
        size.y, 0.001
      );

      u.uShapeRatio.value =
        size.y / Math.max(size.x, 0.001);

      u.uTime.value = 0;
      u.uGrowth.value = 0;
      u.uTint.value.set(world.color);

      glass.geometry = surface.geometry;
      surface.add(glass);
    }

    const playerBounds = new THREE.Box3()
      .setFromObject(player.obj);

    const actualHeight = playerBounds
      .getSize(new THREE.Vector3()).y;

    const bodyCenter =
      actualHeight > 0.4 && actualHeight < 4.5
        ? actualHeight * 0.49
        : 0.92;

    passage = {
      world,
      screen,
      reduced,
      from,
      originalScale,
      elapsed: 0,
      arrived: false,
      cameraFrom: null,

      startYaw: player.obj.rotation.y,

      targetYaw: Math.atan2(
        -normal.x, -normal.z
      ),

      sink: screen.clone()
        .addScaledVector(normal, -0.54)
        .add(
          new THREE.Vector3(
            0, -bodyCenter * 0.50, 0
          )
        ),

      cameraGoal: screen.clone()
        .addScaledVector(normal, 0.43),

      form: reduced ? 0 : FORM_DELAY,

      closeAt: reduced
        ? 0.26
        : TRAVEL_END,

      reveal: reduced
        ? 0.30
        : REVEAL_TIME,
    };

    const o = coverMaterial.uniforms;

    o.uTint.value.set(world.color);
    o.uOpacity.value = 0;
    o.uPull.value = 0;
    o.uTime.value = 0;
  }

  function update(dt, player, enter) {
    if (!passage) return false;

    const p = passage;

    p.elapsed += Math.max(
      0, Math.min(dt, 0.10)
    );

    let changed = false;

    if (!p.arrived) {
      if (!p.reduced) {
        const u = clamp01(
          (p.elapsed - p.form) /
          (p.closeAt - p.form)
        );

        // 후반부로 갈수록 빠르게 빨려 들어감
        const pull = u * u * (
          1.60 - 0.60 * u
        );

        const shrink = 1 -
          0.65 * smooth(u, 0.45, 1.0);

        player.pos.lerpVectors(
          p.from, p.sink, pull
        );

        player.pos.y = THREE.MathUtils.lerp(
          p.from.y,
          p.sink.y,
          smooth(u, 0.12, 1.0)
        );

        player.obj.scale.copy(
          p.originalScale
        ).multiplyScalar(shrink);

        const angle =
          THREE.MathUtils.euclideanModulo(
            p.targetYaw - p.startYaw
            + Math.PI,
            2 * Math.PI
          ) - Math.PI;

        player.obj.rotation.y =
          p.startYaw +
          angle * smooth(
            p.elapsed, 0.10, 0.80
          );

        glassMaterial.uniforms.uTime.value =
          p.elapsed;

        glassMaterial.uniforms.uGrowth.value =
          smooth(
            p.elapsed,
            0.02,
            p.closeAt * 0.95
          );
      }

      // 화면 전환 및 영화 세계 입장
      if (p.elapsed + 0.00001 >= p.closeAt) {
        p.arrived = true;

        glass.removeFromParent();

        player.obj.scale.copy(
          p.originalScale
        );

        restoreCamera(p);

        changed = Boolean(enter(p.world));
      }
    }

    if (p.elapsed >= p.closeAt + p.reveal) {
      passage = null;
    }

    return changed;
  }

  function cancel(player) {
    if (!passage) return;

    restoreCamera(passage);

    if (!passage.arrived) {
      player.pos.copy(passage.from);
      player.obj.rotation.y =
        passage.startYaw;
    }

    player.obj.scale.copy(
      passage.originalScale
    );

    glass.removeFromParent();

    passage = null;
  }

  function poseCamera(camera) {
    if (
      !passage ||
      passage.reduced ||
      passage.arrived
    ) {
      return;
    }

    const p = passage;

    if (!p.cameraFrom) {
      p.cameraFrom = {
        camera,
        position: camera.position.clone(),
        rotation: camera.quaternion.clone(),
        fov: camera.fov,
      };
    }

    const u = clamp01(
      (p.elapsed - p.form * 0.3) /
      (p.closeAt - p.form * 0.3)
    );

    const approach = u * u *
      (1.6 - 0.6 * u);

    // 거울 가까이로 이동
    camera.position.lerpVectors(
      p.cameraFrom.position,
      p.cameraGoal,
      approach
    );

    lookMatrix.lookAt(
      camera.position,
      p.screen,
      camera.up
    );

    cameraTarget.setFromRotationMatrix(
      lookMatrix
    );

    camera.quaternion.copy(
      p.cameraFrom.rotation
    ).slerp(
      cameraTarget,
      smooth(p.elapsed, 0.06, 0.70)
    );

    // 가볍게 회전하는 카메라
    camera.rotateZ(
      -0.15 *
      Math.sin(approach * Math.PI)
    );

    // 화각을 넓혀 흡입 속도감 강화
    if (
      typeof p.cameraFrom.fov === 'number'
    ) {
      camera.fov = Math.min(
        94,
        p.cameraFrom.fov +
        11 * approach * approach
      );

      camera.updateProjectionMatrix();
    }

    camera.updateMatrixWorld();
  }

  function render(renderer) {
    if (!passage) return;

    const p = passage;

    const u = clamp01(
      (p.elapsed - p.form) /
      Math.max(
        0.001,
        p.closeAt - p.form
      )
    );

    const pull = p.reduced
      ? 0
      : smooth(u, 0.10, 1.0);

    // 새로운 세계에 들어가기 전 암전
    // 진입 후 서서히 화면을 밝게 복원
    const opacity = p.arrived
      ? 1 - smooth(
        p.elapsed - p.closeAt,
        0,
        p.reveal
      )
      : smooth(
        p.elapsed,
        p.reduced
          ? 0
          : p.closeAt - 0.18,
        p.closeAt - 0.018
      );

    if (
      opacity <= 0.001 &&
      pull <= 0.001
    ) {
      return;
    }

    const uniforms = coverMaterial.uniforms;

    uniforms.uOpacity.value = opacity;

    uniforms.uPull.value =
      p.arrived ? 0 : pull;

    uniforms.uTime.value = p.elapsed;

    const autoClear = renderer.autoClear;
    renderer.autoClear = false;

    try {
      renderer.render(overlay, ortho);
    } finally {
      renderer.autoClear = autoClear;
    }
  }

  return {
    get active() {
      return passage !== null;
    },

    start,
    cancel,
    update,
    poseCamera,
    render,
  };
}
