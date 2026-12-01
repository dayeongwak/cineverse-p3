import * as THREE from 'three';
import { SHOP } from './world-economy.js';
import { worldMaterial } from './material-library.js';

// World units: the pack is narrower and shorter than the avatar's back.
// It follows the torso via a damped, spring-like sway instead of rigidly
// sticking to the player's root. It adds no collision objects.
export function createBackpack(player) {
    const mount = new THREE.Group();
    mount.name = 'Player backpack';
    player.obj.add(mount);
    const pack = new THREE.Group();
    pack.name = 'Backpack animated torso attachment';
    mount.add(pack);

    let current = null;
    let baseY = .90;
    let sway = 0;
    let swayVelocity = 0;
    let bounce = 0;

    function update(style = 'canvas') {
        if (!SHOP[style] || SHOP[style].kind !== 'bag') style = 'canvas';
        if (current === style) return;
        current = style;
        pack.traverse(object => {
            if (!object.isMesh) return;
            object.geometry?.dispose();
            if (Array.isArray(object.material)) {
                object.material.forEach(m => m.dispose());
            } else object.material?.dispose();
        });
        pack.clear();

        const palettes = {
            canvas: { body: '#9b7b66', flap: '#745846', trim: '#cbb899', metal: '#ccbb98' },
            leather: { body: '#6b4031', flap: '#45302b', trim: '#b47c53', metal: '#ddb77b' },
            star: { body: '#65559a', flap: '#473d7c', trim: '#e0c9f6', metal: '#ffe4a7' },
            crystal: { body: '#80b6c8', flap: '#4c81a7', trim: '#d5f3fd', metal: '#e8d7a2' },
        };
        const c = palettes[style];
        // Canvas and leather are matte and textured; buckles are worn metal.
        // Clone the shared PBR material so disposing a replaced bag never
        // disposes the material still used by another model in the scene.
        const bodySurface = style === 'leather' ? 'leather'
            : style === 'crystal' ? 'paint' : 'fabric';
        const mat = (color, surface = bodySurface) => worldMaterial(color, surface).clone();
        const add = (geometry, material, x, y, z) => {
            const object = new THREE.Mesh(geometry, material);
            object.position.set(x, y, z);
            object.castShadow = true;
            pack.add(object);
            return object;
        };

        // 39 cm wide, 43 cm tall in the scene's meter-scale convention.
        add(new THREE.BoxGeometry(.39, .43, .19), mat(c.body), 0, 0, -.16);
        add(new THREE.BoxGeometry(.405, .15, .215), mat(c.flap), 0, .15, -.17);
        for (const x of [-.145, .145]) {
            add(new THREE.BoxGeometry(.045, .49, .055), mat(c.trim, style === 'leather' ? 'leather' : 'fabric'), x, .01, -.038);
            add(new THREE.BoxGeometry(.055, .10, .035), mat(c.metal, 'metal'), x, .06, -.275);
        }
        add(new THREE.BoxGeometry(.10, .09, .034), mat(c.metal, 'metal'), 0, .12, -.284);
        if (style === 'star' || style === 'crystal') {
            for (let i = 0; i < (style === 'star' ? 5 : 6); i++) {
                const angle = i * 2 * Math.PI / (style === 'star' ? 5 : 6);
                const jewel = add(
                    new THREE.OctahedronGeometry(style === 'crystal' ? .052 : .041),
                    new THREE.MeshStandardMaterial({
                        color: style === 'crystal' ? '#e6fbff' : '#ffe7ad',
                        emissive: style === 'crystal' ? '#3daac1' : '#b78035',
                        emissiveIntensity: .36, roughness: .2,
                    }),
                    Math.cos(angle) * .116, Math.sin(angle) * .105, -.286
                );
                jewel.rotation.y = angle;
            }
        }
    }

    function setHeight(cameraHeight = 1.4) {
        baseY = THREE.MathUtils.clamp(cameraHeight * .66, .67, 1.16);
        mount.position.set(0, baseY, -.095);
    }

    function updateMotion(dt, { moving = false, sprint = false, stride = 0 } = {}) {
        const step = Math.min(.06, Math.max(0, dt));
        const amplitude = moving ? (sprint ? .11 : .065) : 0;
        const target = Math.sin(stride * (sprint ? 4.5 : 5.1)) * amplitude;
        const force = (target - sway) * 46 - swayVelocity * 12;
        swayVelocity += force * step;
        sway += swayVelocity * step;
        bounce = THREE.MathUtils.damp(bounce,
            moving ? Math.abs(Math.sin(stride * 5.1)) * (sprint ? .050 : .026) : 0, 13, step);
        pack.rotation.z = sway;
        pack.rotation.x = moving ? -.04 - bounce * .55 : THREE.MathUtils.damp(pack.rotation.x, 0, 8, step);
        pack.position.y = -bounce;
        pack.position.x = sway * .12;
    }

    function dispose() {
        pack.traverse(object => {
            if (object.isMesh) {
                object.geometry?.dispose();
                object.material?.dispose();
            }
        });
        mount.removeFromParent();
    }

    update('canvas');
    setHeight();
    return { root: mount, update, setHeight, updateMotion, dispose };
}