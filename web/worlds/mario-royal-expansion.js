
import * as THREE from 'three';

// Movie-inspired architectural accents, not copied film assets.
// The new rooms have real entrances through layout links.
const GLASS = new THREE.MeshPhysicalMaterial({
    color: '#8dc6e9', roughness: .17, metalness: .16,
    transparent: true, opacity: .82, side: THREE.DoubleSide,
});

function window(ctx, x, y, z, width, height, tint = '#9dcdf0') {
    const { s } = ctx;
    const root = new THREE.Group();
    root.position.set(x, y, z);
    s.group.add(root);
    s.box('#e8c78e', 0, 0, 0, width + .22, height + .24, .15, root);
    const glass = s.box(tint, 0, 0, .096, width, height, .028, root);
    glass.material = GLASS;
    for (const shift of [-width / 4, width / 4]) {
        s.box('#f7e4c9', shift, 0, .13, .05, height, .065, root);
    }
    s.box('#fff0d0', 0, 0, .13, width, .045, .065, root);
    s.box('#e8b77a', 0, -height / 2 - .17, .11, width + .4, .13, .25, root);
    return root;
}

function column(ctx, x, z, height = 5.4, color = '#efd5af') {
    const { s } = ctx;
    s.column(color, x, height / 2, z, .38, height);
    s.column('#d2b08c', x, .16, z, .54, .32);
    s.column('#fff0d4', x, height - .19, z, .56, .38);
    s.solid(x, z, .72, .72, height);
}

export function decoratePeachThrone(ctx) {
    const { s } = ctx;
    // Stone inlays and raised red-carpet approach to the throne, in the 2023 film style.
    const stone = '#f1d7bd';
    for (const z of [8.0, 4.0, 0.0, -4.0]) {
        for (const side of [-1, 1]) {
            const x = side * 4.05;
            s.box(stone, x, .105, z, 3.72, .025, 3.70).castShadow = false;
            s.box('#bb9eb4', x, .125, z, .042, .014, 3.7).castShadow = false;
        }
    }
    // Symmetric golden chandeliers high above the playable floor.
    for (const z of [-6, 2, 7]) {
        s.column('#ae9468', 0, 8.9, z, .038, 2.0);
        s.mesh(new THREE.TorusGeometry(1.47, .076, 8, 28),
            s.paint('#e5c07c'), 0, 7.9, z, 1, 1, 1).rotation.x = Math.PI / 2;
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            s.glow('#ffe3a0', Math.cos(a) * 1.47, 7.9, z + Math.sin(a) * 1.47, .105);
        }
    }
    // Decorative open royal door leaves at the southern entrance; do not obstruct travel.
    for (const sign of [-1, 1]) {
        const leaf = s.box('#b86c76', sign * 2.42, 1.6, 12.61, 1.27, 3.1, .17);
        leaf.rotation.y = sign * .45;
        s.box('#eecb8b', sign * 1.86, 1.48, 12.78, .12, .14, .12);
    }
}

export function buildPeachGallery(ctx) {
    const { s } = ctx;
    const wall = '#d2a5b6';
    const trim = '#f9e5c5';
    const width = ctx.area.width;
    const depth = ctx.area.depth;
    const tile = [];
    for (let x = -9; x <= 9; x += 2.1) {
        for (let z = -8; z <= 8; z += 2.1) {
            tile.push([x, .012, z]);
        }
    }
    s.repeatBoxes('#e9d5cc', [2.02, .027, 2.02], tile, true);
    for (const x of [-9, 9]) {
        for (const z of [-7, -.8, 5.7]) {
            column(ctx, x, z, 6.35);
            s.glow('#ffe2a1', x * .92, 5.5, z, .16);
        }
    }
    // Actual window frames and glass are placed *on* the north wall.
    for (const x of [-6.1, 0, 6.1]) {
        window(ctx, x, 3.83, -depth / 2 + .20, 2.28, 4.25, '#84bedf');
    }
    // Picture-gallery pedestals; leave a 4m-wide central walkway.
    for (const side of [-1, 1]) {
        for (const z of [-5.3, 1.6, 7.0]) {
            const x = side * 6.6;
            s.box(trim, x, .41, z, 2.18, .82, 1.45);
            const statue = s.mesh(new THREE.IcosahedronGeometry(.68, 1),
                s.paint(side < 0 ? '#f5cb87' : '#ebafca'), x, 1.65, z, 1, 1.25, 1);
            statue.castShadow = false;
            s.solid(x, z, 2.18, 1.45, .85);
        }
    }
    // Carpet and gilded ceiling beams, above the player.
    s.box('#d65b80', 0, .061, 0, 3.28, .024, 20.3);
    for (const z of [-7.6, 0, 7.6]) {
        s.box(wall, 0, 7.8, z, width - 1, .30, .62);
        s.box('#dfbd89', 0, 7.58, z, width - 1, .10, .65);
    }
    ctx.features.push({ label: '피치 성 왕실 갤러리', x: 0, z: -6, color: '#f7d2a4' });
}

export function buildPeachTraining(ctx) {
    const { s } = ctx;
    // An open-air training ground with no artificial barriers across the entry gate.
    s.box('#aabf9c', 0, .015, 0, 24, .07, 21);
    const path = [];
    for (let i = 0; i < 17; i++) path.push([0, .08, -9 + i * 1.1]);
    s.repeatBoxes('#d5c1a5', [4.25, .06, 1.04], path);
    for (const side of [-1, 1]) {
        for (const z of [-7, -1, 5]) {
            const x = side * 8.6;
            s.column('#e0c28f', x, 1.05, z, .47, 2.1);
            s.cone('#b95968', x, 2.85, z, .70, 1.55);
            s.solid(x, z, 1.03, 1.03, 2.1);
        }
    }
    // Staggered practice platforms designed as scenery, safely outside center corridor.
    for (let i = 0; i < 6; i++) {
        const x = (i % 2 ? -1 : 1) * (5 + (i % 3) * 1.5);
        const z = -7 + i * 2.65;
        const height = .5 + (i % 3) * .46;
        s.box('#b98b70', x, height / 2, z, 2.3, height, 2.3);
        s.box('#e7ca8d', x, height + .07, z, 2.42, .14, 2.42);
        s.solid(x, z, 2.3, 2.3, height);
    }
    s.label('피치 공주의 훈련장', 0, 4.05, -10, 6.4, '#fff0cf');
    ctx.features.push({ label: '훈련 장애물', x: 5.6, z: -4.35, color: '#ffe0a3' });
}

export function buildBowserKeep(ctx) {
    const { s } = ctx;
    const dark = '#453940';
    const stone = '#75636b';
    const ember = '#e77041';
    const halfW = ctx.area.width / 2;
    const halfD = ctx.area.depth / 2;
    const floorTiles = [];
    for (let x = -9; x <= 9; x += 2) {
        for (let z = -10; z <= 10; z += 2) floorTiles.push([x, .02, z]);
    }
    s.repeatBoxes('#625560', [1.94, .05, 1.94], floorTiles, true);
    for (const x of [-10.45, 10.45]) {
        // Raised lava channels on both sides of the central safe passage.
        s.box('#442a35', x, .04, 0, 3.3, .08, 23.5);
        const lava = s.box('#be4c32', x, .09, 0, 2.57, .04, 22.8);
        const material = new THREE.MeshStandardMaterial({
            color: '#ad432d', emissive: '#d64a23', emissiveIntensity: .78,
            roughness: .36,
        });
        lava.material = material;
        s.solid(x, 0, 3.3, 23.5, .55);
        s.effects.push(t => { material.emissiveIntensity = .58 + .18 * Math.sin(t * 2 + x); });
    }
    for (const side of [-1, 1]) {
        for (const z of [-8.25, -.5, 7.2]) {
            const x = side * 7.5;
            s.column(stone, x, 3.65, z, .78, 7.3);
            s.column('#a07c6c', x, 7.2, z, .98, .40);
            s.solid(x, z, 1.7, 1.7, 7.3);
            const brazier = s.ball('#45303a', side * 5.35, 1.22, z, .52, .19, .52);
            brazier.castShadow = false;
            const fire = s.glow('#ffb264', side * 5.35, 1.64, z, .25);
            s.effects.push(t => { fire.scale.y = .25 + .08 * Math.sin(t * 4 + z); });
        }
    }
    // Elevated throne and spiked arch against the far wall.
    s.box(dark, 0, .38, -8.85, 7.5, .76, 6.5);
    s.box(stone, 0, .86, -9.3, 4.2, .30, 3.8);
    s.box('#6d3539', 0, 1.37, -10.55, 2.38, .96, 1.9);
    s.box('#3c3038', 0, 3.02, -11.19, 2.55, 3.0, .58);
    s.box('#b17b61', 0, 1.97, -10.35, 2.18, .24, 1.56);
    for (const x of [-2.7, -1.35, 0, 1.35, 2.7]) {
        s.cone('#bf8278', x, 4.98, -11.2, .40, 1.15);
    }
    s.solid(0, -9.5, 6.8, 5.9, .85);
    s.label('쿠파의 왕좌 홀', 0, 6.9, -halfD + 1, 7.2, '#ffcd9e');
    for (const x of [-3.25, 3.25]) {
        s.glow(ember, x, 3.4, -halfD + .44, .33);
    }
    // Solid-looking open iron doors: leaves sit against each side of the exit.
    for (const sign of [-1, 1]) {
        const leaf = s.box(dark, sign * 2.35, 1.6, halfD - .41, 1.25, 3.2, .23);
        leaf.rotation.y = sign * .6;
        for (const y of [1.0, 1.8, 2.6]) {
            s.box('#b28866', sign * 2.35, y, halfD - .20, 1.09, .045, .10);
        }
    }
    ctx.features.push({ label: '쿠파의 왕좌', x: 0, z: -9, color: '#ff8b6b' });
}
