import * as THREE from 'three';

const fragmentShader = `
  uniform vec2 uCenter;
  uniform float uAspect;
  uniform float uCoverage;
  uniform float uTime;
  uniform float uDetail;
  uniform vec3 uTint;
  varying vec2 vUv;

  float random(vec2 v) {
    return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 viewport = vec2(uAspect, 1.);
    vec2 p = (vUv - uCenter) * viewport;
    float r = length(p);
    float corner = length(max(uCenter, 1. - uCenter) * viewport);
    float edge = mix(-.10, corner + .22, uCoverage);
    float mask = 1. - smoothstep(edge - .09, edge + .12, r);
    float theta = atan(p.y, p.x);
    float twist = theta + log(r + .037) * 2.95 + uTime * 6.2;
    float bands = pow(max(0., cos(twist * 3.)), 6.);
    float streak = pow(max(0., cos(twist * 8. - r * 12.)), 16.);
    vec2 polar = vec2(theta * 27. + log(r + .09) * 26., r * 48. + uTime * 10.);
    float speck = step(.976, random(floor(polar))) * (1. - smoothstep(.08, .38, length(fract(polar) - .5)));
    float rim = exp(-abs(r - edge) * 18.);
    float mood = clamp(bands * .56 + streak * .19 + speck * .5 + rim * .25, 0., 1.);
    vec3 dark = vec3(.019, .022, .044) + uTint * .13;
    vec3 color = mix(dark, dark + uTint * .63 + vec3(.10, .07, .11), mood * uDetail);
    float quiet = smoothstep(.76, .99, uCoverage);
    color = mix(color, dark * .68, quiet * .81);
    gl_FragColor = vec4(color, mix(uCoverage, mask, uDetail));
    #include <colorspace_fragment>
  }
`;

export function createPortalVortex() {
  const overlay = new THREE.Scene();
  const ortho = new THREE.Camera();
  const uniforms = {
    uCenter: { value: new THREE.Vector2(.5, .5) },
    uAspect: { value: 1 },
    uCoverage: { value: 0 },
    uTime: { value: 0 },
    uDetail: { value: 1 },
    uTint: { value: new THREE.Color('#b8a3df') },
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  plane.frustumCulled = false;
  overlay.add(plane);

  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let passage = null;
  const center = new THREE.Vector3();
  const target = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3();
  const beforeLook = new THREE.Quaternion();

  function start(world, player) {
    if (passage) return;
    const reduced = Boolean(reducedMotion?.matches);
    const screen = new THREE.Vector3(world.x, 2.44, world.z + .24);
    passage = {
      world, screen, reduced, from: player.pos.clone(), elapsed: 0, arrived: false,
      pull: reduced ? .20 : .82, reveal: reduced ? .26 : .64,
    };
    uniforms.uTint.value.set(world.color);
    uniforms.uDetail.value = reduced ? 0 : 1;
  }

  function update(dt, player, enter) {
    if (!passage) return false;
    const p = passage;
    p.elapsed += dt;
    let changed = false;
    if (!p.arrived) {
      const t = THREE.MathUtils.clamp(p.elapsed / p.pull, 0, 1);
      if (!p.reduced) {
        target.set(p.world.x, 0, p.world.z + .41);
        player.pos.lerpVectors(p.from, target, t * t * (2 - t));
        player.obj.rotation.y = Math.atan2(p.world.x - p.from.x, p.world.z - p.from.z);
      }
      if (t >= 1) {
        p.arrived = true;
        changed = enter(p.world);
      }
    }
    if (p.elapsed >= p.pull + p.reveal) passage = null;
    return changed;
  }

  function poseCamera(camera) {
    if (!passage || passage.reduced || passage.arrived) return;
    const t = THREE.MathUtils.clamp(passage.elapsed / passage.pull, 0, 1);
    const pull = t * t;
    beforeLook.copy(camera.quaternion);
    camera.position.lerp(passage.screen, .54 * pull);
    camera.lookAt(passage.screen);
    camera.quaternion.slerp(beforeLook, 1 - THREE.MathUtils.smoothstep(t, 0, .54));
    camera.rotateZ(Math.sin(t * 2.5) * -.10);
    camera.updateMatrixWorld();
  }

  function render(renderer, camera) {
    if (!passage) return;
    const p = passage;
    const t = p.arrived
      ? 1 - THREE.MathUtils.smoothstep(p.elapsed - p.pull, 0, p.reveal)
      : THREE.MathUtils.smootherstep(p.elapsed, 0, p.pull);
    const viewport = uniforms.uCenter.value;
    viewport.set(.5, .5);
    if (!p.arrived && !p.reduced) {
      camera.getWorldDirection(cameraDirection);
      if (cameraDirection.dot(center.copy(p.screen).sub(camera.position)) > .15) {
        center.copy(p.screen).project(camera);
        viewport.set(
          THREE.MathUtils.clamp(.5 + center.x * .5, .22, .78),
          THREE.MathUtils.clamp(.5 + center.y * .5, .22, .78),
        );
      }
    }
    uniforms.uAspect.value = camera.aspect;
    uniforms.uTime.value = p.elapsed;
    uniforms.uCoverage.value = t;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    try {
      renderer.render(overlay, ortho);
    } finally {
      renderer.autoClear = autoClear;
    }
  }

  return { get active() { return passage !== null; }, start, update, poseCamera, render };
}
