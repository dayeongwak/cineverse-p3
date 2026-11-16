import * as THREE from 'three';

const mirrorFragment = `
  uniform vec3 uTint;
  uniform float uGrowth;
  uniform float uTime;
  uniform float uShapeRatio;
  varying vec2 vGlass;
  void main() {
    vec2 p = vGlass * vec2(1., uShapeRatio);
    float r = length(p);
    float radius = mix(.018, 1.05, uGrowth);
    float coverage = 1. - smoothstep(radius - .035, radius + .08, r);
    float entry = smoothstep(0., .075, uTime);
    float a = atan(p.y, p.x);
    float twist = a + log(.065 + r) * (3.25 + uGrowth) - uTime * 4.4;
    float arms = pow(max(0., cos(3. * twist)), 6.);
    float threads = pow(max(0., cos(8. * twist - r * 16.)), 13.) * .48;
    float rim = exp(-abs(r - radius * .8) * 30.) * .37;
    float core = smoothstep(.024, .27, r);
    vec3 deep = vec3(.019, .022, .048) + uTint * .07;
    vec3 light = vec3(.18, .22, .29) + uTint * .69;
    vec3 color = mix(deep, light, clamp((arms * .71 + threads + rim) * core, 0., 1.));
    gl_FragColor = vec4(color, entry * coverage * (.86 + arms * .13));
    #include <colorspace_fragment>
  }
`;

const mirrorVertex = `
  uniform vec2 uCenter;
  uniform float uWidth;
  uniform float uHeight;
  varying vec2 vGlass;
  void main() {
    vGlass = (position.xy - uCenter) / vec2(uWidth,uHeight);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

const smooth = THREE.MathUtils.smoothstep;
const clamp01 = (value) => THREE.MathUtils.clamp(value, 0, 1);

export function createPortalVortex() {
  const overlay = new THREE.Scene();
  const ortho = new THREE.Camera();
  const coverMaterial = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform float uOpacity; void main(){gl_FragColor=vec4(.022,.018,.033,uOpacity);}',
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), coverMaterial);
  cover.frustumCulled = false;
  overlay.add(cover);

  const glassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Vector2() },
      uWidth: { value: 1 }, uHeight: { value: 1 }, uShapeRatio: { value: 1 },
      uTint: { value: new THREE.Color() }, uGrowth: { value: 0 }, uTime: { value: 0 },
    },
    vertexShader: mirrorVertex,
    fragmentShader: mirrorFragment,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const glass = new THREE.Mesh(undefined, glassMaterial);
  glass.geometry.dispose();
  glass.name = 'Mirror vortex';
  glass.position.z = .018;
  glass.renderOrder = 5;

  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const cameraTarget = new THREE.Quaternion();
  const lookMatrix = new THREE.Matrix4();
  let passage = null;

  function start(world, player, surface) {
    if (passage) return;
    const reduced = Boolean(reducedMotion?.matches || !surface);
    const screen = new THREE.Vector3(world.x, 2.7, world.z);
    const normal = new THREE.Vector3(0, 0, 1);
    const originalScale = player.obj.scale.clone();
    const from = player.pos.clone();

    if (!reduced) {
      surface.geometry.computeBoundingBox();
      const localCenter = surface.geometry.boundingBox.getCenter(new THREE.Vector3());
      const size = surface.geometry.boundingBox.getSize(new THREE.Vector3());
      screen.copy(surface.localToWorld(localCenter.clone()));
      normal.transformDirection(surface.matrixWorld);
      const uniforms = glassMaterial.uniforms;
      uniforms.uCenter.value.set(localCenter.x, localCenter.y);
      uniforms.uWidth.value = size.x;
      uniforms.uHeight.value = size.y;
      uniforms.uShapeRatio.value = size.y / size.x;
      uniforms.uTime.value = 0;
      uniforms.uGrowth.value = 0;
      uniforms.uTint.value.set(world.color);
      glass.geometry = surface.geometry;
      surface.add(glass);
    }

    const playerBounds = new THREE.Box3().setFromObject(player.obj);
    const actualHeight = playerBounds.getSize(new THREE.Vector3()).y;
    const bodyCenter = actualHeight > .4 && actualHeight < 4.5 ? actualHeight * .49 : .92;
    passage = {
      world, screen, reduced, from, originalScale, elapsed: 0, arrived: false, cameraFrom: null,
      startYaw: player.obj.rotation.y,
      targetYaw: Math.atan2(-normal.x, -normal.z),
      sink: screen.clone().addScaledVector(normal, -.43).add(new THREE.Vector3(0, -bodyCenter * .48, 0)),
      cameraGoal: screen.clone().addScaledVector(normal, 1.67),
      form: reduced ? 0 : .38,
      closeAt: reduced ? .22 : 1.43,
      reveal: reduced ? .25 : .46,
    };
  }

  function update(dt, player, enter) {
    if (!passage) return false;
    const p = passage;
    p.elapsed += dt;
    let changed = false;

    if (!p.arrived) {
      if (!p.reduced) {
        const u = clamp01((p.elapsed - p.form) / (p.closeAt - p.form));
        const travel = u * u * (2.15 - 1.15 * u);
        const shrink = 1 - .52 * smooth(u, .62, 1);
        player.pos.lerpVectors(p.from, p.sink, travel);
        player.pos.y = THREE.MathUtils.lerp(p.from.y, p.sink.y, smooth(u, .18, 1));
        player.obj.scale.copy(p.originalScale).multiplyScalar(shrink);
        const angle = THREE.MathUtils.euclideanModulo(p.targetYaw - p.startYaw + Math.PI, 2 * Math.PI) - Math.PI;
        player.obj.rotation.y = p.startYaw + angle * smooth(p.elapsed, .12, .71);
        glassMaterial.uniforms.uTime.value = p.elapsed;
        glassMaterial.uniforms.uGrowth.value = smooth(p.elapsed, 0, p.closeAt * .95);
      }
      if (p.elapsed + .00001 >= p.closeAt) {
        p.arrived = true;
        glass.removeFromParent();
        player.obj.scale.copy(p.originalScale);
        changed = enter(p.world);
      }
    }

    if (p.elapsed >= p.closeAt + p.reveal) passage = null;
    return changed;
  }

  function cancel(player) {
    if (!passage) return;
    player.obj.scale.copy(passage.originalScale);
    glass.removeFromParent();
    passage = null;
  }

  function poseCamera(camera) {
    if (!passage || passage.reduced || passage.arrived) return;
    const p = passage;
    if (!p.cameraFrom) p.cameraFrom = { position: camera.position.clone(), rotation: camera.quaternion.clone() };
    const approach = smooth(p.elapsed, .09, p.closeAt);
    camera.position.lerpVectors(p.cameraFrom.position, p.cameraGoal, approach);
    lookMatrix.lookAt(camera.position, p.screen, camera.up);
    cameraTarget.setFromRotationMatrix(lookMatrix);
    camera.quaternion.copy(p.cameraFrom.rotation).slerp(cameraTarget, smooth(p.elapsed, 0, .55));
    camera.rotateZ(Math.sin(approach * Math.PI) * -.10);
    camera.updateMatrixWorld();
  }

  function render(renderer) {
    if (!passage) return;
    const p = passage;
    const opacity = p.arrived
      ? 1 - smooth(p.elapsed - p.closeAt, 0, p.reveal)
      : smooth(p.elapsed, p.reduced ? 0 : p.closeAt - .13, p.closeAt - .028);
    if (opacity <= .001) return;
    coverMaterial.uniforms.uOpacity.value = opacity;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    try {
      renderer.render(overlay, ortho);
    } finally {
      renderer.autoClear = autoClear;
    }
  }

  return { get active() { return passage !== null; }, start, cancel, update, poseCamera, render };
}
