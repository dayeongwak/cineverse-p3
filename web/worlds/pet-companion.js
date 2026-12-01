
import * as THREE from 'three';

import {
  createPetCompanion as createOriginalPetCompanion,
} from './pet-companion-core.js';

export {
  PET_TYPES,
  PET_COSTUMES,
  readPetChoice,
  makePetCostume,
} from './pet-companion-core.js';

// 기존 펫 기능은 변경하지 않고 포털 연출만 확장
export async function createPetCompanion(options) {
  const original = await createOriginalPetCompanion(options);
  const enhanced = Object.create(original);

  const { player } = options;

  enhanced.update = function update(dt, context) {
    original.update(
      dt,
      context?.portal
        ? { ...context, hidden: false }
        : context
    );

    const root = original.root;

    if (context?.portal) {
      const progress = THREE.MathUtils.clamp(
        context.portal.progress ?? 0,
        0,
        1
      );

      const amount = THREE.MathUtils.smoothstep(
        progress,
        .10,
        .92
      );

      const targetScale = 1 - .76 * amount;
      const blend = 1 - Math.exp(
        -9 * Math.max(0, dt)
      );

      root.scale.setScalar(
        THREE.MathUtils.lerp(
          root.scale.x,
          targetScale,
          blend
        )
      );

      const target = player.pos.clone().add(
        new THREE.Vector3(
          .62 * (1 - amount),
          .15 + .75 * Math.sin(Math.PI * amount),
          .55 * (1 - amount)
        )
      );

      root.position.lerp(target, blend);
      root.rotation.y += Math.PI * 1.85 * dt;
    } else if (Math.abs(root.scale.x - 1) > .001) {
      root.scale.setScalar(
        THREE.MathUtils.damp(
          root.scale.x,
          1,
          10,
          dt
        )
      );
    }
  };

  return enhanced;
}
