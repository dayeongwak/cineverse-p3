
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cameraBounds } from './camera-collision.js';

export const CINEMA_HOME = { position: [0, 0, 6], yaw: 0, pitch: .27, distance: 6.4 };
export const CINEMA_CAMERA_SPACE = cameraBounds([-23.7, 0, -20.2], [23.7, 9.37, 19.37]);

// 다른 파일에서 이 포털 정보와 위치를 사용한다.
// Focused showcase: preserve the other worlds' source and save data, but do
// not instantiate their rooms, NPCs or expensive portal preview render targets.
export const CINEMA_PORTALS = Object.freeze([
    { id: 'wizard', label: '해리 포터', x: -10.0, z: -17.6, color: '#a99bea' },
    { id: 'mario', label: '슈퍼 마리오 브라더스', x: 0, z: -17.6, color: '#f8736b' },
    { id: 'frozen', label: '겨울왕국', x: 10.0, z: -17.6, color: '#90c7eb' }
]);

export function createCinemaLobby(scene, ground, sun, colliders) {
    const lobby = new THREE.Group();
    lobby.name = 'CinemaLobby';

    // portal-travel.js에서 실제 플레이어를 연결한다.
    lobby.userData.player = null;
    scene.add(lobby);

    const portalShaders = [];
    const particleSystems = [];

    scene.background = new THREE.Color('#252329');
    scene.fog = new THREE.FogExp2('#252329', 0.0025);
    ground.material.color.set('#343035');
    sun.intensity = 0.75;

    const makeMat = (color, metalness = 0.05, roughness = 0.65) =>
        new THREE.MeshStandardMaterial({ color, metalness, roughness });

    const MAT = {
        wall: makeMat('#393439'),
        black: makeMat('#211e23', 0.18, 0.48),
        dark: makeMat('#18161b', 0.25, 0.42),
        red: makeMat('#7d2c3d', 0.04, 0.78),
        redLight: makeMat('#a94c5c'),
        white: makeMat('#f2ece5'),
        cream: makeMat('#e5ddd5'),
        metal: makeMat('#b9b2ae', 0.62, 0.26),
        bronze: makeMat('#b69a75', 0.55, 0.34),
        gold: makeMat('#d4b06a', 0.68, 0.22),
        velvet: makeMat('#5b1d2b', 0.08, 0.85),
        skin: makeMat('#e6b89d'),
        hair: makeMat('#2d2327')
    };

    const glass = new THREE.MeshPhysicalMaterial({
        color: '#d5e2ea',
        metalness: 0.02,
        roughness: 0.1,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    function glow(color) {
        return new THREE.MeshBasicMaterial({
            color,
            toneMapped: false,
            side: THREE.DoubleSide
        });
    }

    function box(name, w, h, d, x, y, z, mat, shadow = true) {
        const obj = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        obj.name = name;
        obj.position.set(x, y, z);
        obj.castShadow = shadow;
        obj.receiveShadow = true;
        lobby.add(obj);
        return obj;
    }

    function rounded(name, w, h, d, x, y, z, mat, r = 0.1) {
        const obj = new THREE.Mesh(
            new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 4, h / 4, d / 4)),
            mat
        );
        obj.name = name;
        obj.position.set(x, y, z);
        obj.castShadow = true;
        obj.receiveShadow = true;
        lobby.add(obj);
        return obj;
    }

    function cylinder(name, top, bottom, h, x, y, z, mat) {
        const obj = new THREE.Mesh(
            new THREE.CylinderGeometry(top, bottom, h, 24),
            mat
        );
        obj.name = name;
        obj.position.set(x, y, z);
        obj.castShadow = true;
        obj.receiveShadow = true;
        lobby.add(obj);
        return obj;
    }

    function sphere(name, r, x, y, z, mat) {
        const obj = new THREE.Mesh(
            new THREE.SphereGeometry(r, 16, 12),
            mat
        );
        obj.name = name;
        obj.position.set(x, y, z);
        obj.castShadow = true;
        lobby.add(obj);
        return obj;
    }

    function addCollision(x, z, w, d, height = 4) {
        const c = {
            type: 'box',
            lo: [x - w / 2, z - d / 2],
            hi: [x + w / 2, z + d / 2],
            height
        };
        colliders.push(c);
        return c;
    }

    function texture(draw, w = 1024, h = 512) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        draw(canvas.getContext('2d'), w, h);

        const result = new THREE.CanvasTexture(canvas);
        result.colorSpace = THREE.SRGBColorSpace;
        return result;
    }

    function display(name, tex, x, y, z, w, h, rotationY = 0) {
        const obj = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({
                map: tex,
                side: THREE.DoubleSide,
                toneMapped: false
            })
        );
        obj.name = name;
        obj.position.set(x, y, z);
        obj.rotation.y = rotationY;
        lobby.add(obj);
        return obj;
    }

    // rotationY = Math.PI이면 -Z 방향에서 읽을 수 있다.
    function sign(text, x, y, z, w, h, rotationY = 0) {
        const tex = texture((ctx, cw, ch) => {
            ctx.fillStyle = '#1b191e';
            ctx.fillRect(0, 0, cw, ch);
            ctx.fillStyle = '#bc4251';
            ctx.fillRect(45, ch - 19, cw - 90, 6);
            ctx.fillStyle = '#fff8ef';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = 'bold 81px "Malgun Gothic", Arial, sans-serif';
            ctx.fillText(text, cw / 2, ch / 2 - 8, cw - 80);
        }, 1024, 256);

        return display(`Sign-${text}`, tex, x, y, z, w, h, rotationY);
    }

    function addSconce(x, y, z, rotationY = 0) {
        const holder = new THREE.Group();
        holder.position.set(x, y, z);
        holder.rotation.y = rotationY;
        lobby.add(holder);

        const plate = new THREE.Mesh(
            new RoundedBoxGeometry(0.52, 0.9, 0.12, 3, 0.08),
            MAT.bronze
        );
        plate.castShadow = true;
        holder.add(plate);

        const arm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.03, 0.03, 0.44, 10),
            MAT.gold
        );
        arm.rotation.z = Math.PI / 2.6;
        arm.position.set(0.18, 0.1, 0.09);
        holder.add(arm);

        const globe = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 14, 10),
            glow('#fff0d2')
        );
        globe.position.set(0.33, 0.28, 0.1);
        holder.add(globe);

        const light = new THREE.PointLight('#ffe7bd', 2.0, 6.4, 2);
        light.position.copy(globe.position);
        holder.add(light);
    }

    function addCurtainPanel(x, y, z, width, height, side = 1) {
        const panel = new THREE.Mesh(
            new THREE.BoxGeometry(width, height, 0.16),
            MAT.velvet
        );
        panel.position.set(x, y, z);
        panel.castShadow = true;
        panel.receiveShadow = true;
        lobby.add(panel);
        for (let i = 0; i < 2; i++) {
            const fold = new THREE.Mesh(
                new THREE.CylinderGeometry(0.11, 0.11, height * 0.96, 12),
                MAT.redLight
            );
            fold.rotation.z = Math.PI / 2;
            fold.scale.z = 0.35;
            fold.position.set(
                x + side * (-width * 0.20 + i * width * 0.40),
                y,
                z + 0.08
            );
            fold.castShadow = true;
            lobby.add(fold);
        }
        const valance = new THREE.Mesh(
            new RoundedBoxGeometry(width + 0.4, 0.36, 0.18, 3, 0.08),
            MAT.gold
        );
        valance.position.set(x, y + height * 0.5 + 0.16, z + 0.02);
        valance.castShadow = true;
        lobby.add(valance);
    }

    // ============================================================
    // 영화관의 실제 조명
    // ============================================================

    lobby.add(new THREE.AmbientLight('#fff8ee', 0.68));
    lobby.add(new THREE.HemisphereLight('#fff7ec', '#6e6269', 1.05));

    const fill = new THREE.DirectionalLight('#fff3e6', 0.94);
    fill.position.set(3, 12, 8);
    lobby.add(fill);

    function spotlight(x, z, targetX, targetZ, power = 85) {
        const light = new THREE.SpotLight(
            '#fff2df',
            power,
            23,
            Math.PI / 3.2,
            0.8,
            1.5
        );
        light.position.set(x, 8.8, z);
        light.target.position.set(targetX, 1, targetZ);
        lobby.add(light, light.target);
    }

    spotlight(-15.5, 6.5, -15.5, 9.5);
    spotlight(15.5, 6.5, 15.5, 9.5);
    spotlight(0, 0, 0, -5, 110);
    spotlight(0, -12, 0, -17, 105);

    // Four soft wall lights add depth without competing with the posters.
    for (const z of [-11.5, 6.5]) {
        addSconce(-23.45, 4.4, z, Math.PI / 2);
        addSconce(23.45, 4.4, z, -Math.PI / 2);
    }

    // ============================================================
    // 바닥, 벽, 천장
    // ============================================================

    box('Floor', 48, 0.24, 42, 0, -0.13, -0.5, MAT.dark, false);
    box('Back Wall', 48, 10, 0.6, 0, 5, -20.5, MAT.wall);
    box('Left Wall', 0.6, 10, 42, -24, 5, -0.5, MAT.wall);
    box('Right Wall', 0.6, 10, 42, 24, 5, -0.5, MAT.wall);
    box('Ceiling', 48, 0.35, 42, 0, 9.55, -0.5, MAT.black, false);

    // 입구 양쪽 벽. 가운데는 자동문 자리.
    for (const x of [-14.3, 14.3]) {
        box('Entrance Side Wall', 19.4, 9.4, 0.35,
            x, 4.7, 19.55, MAT.wall);
        addCollision(x, 19.55, 19.4, 0.35, 9.4);
    }

    box('Entrance Top Wall', 9.3, 5.0, 0.35,
        0, 7.0, 19.55, MAT.wall);

    // InstancedMesh 대리석 타일
    const tileMaterial = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        metalness: 0.12,
        roughness: 0.27,
        clearcoat: 0.75,
        clearcoatRoughness: 0.19
    });

    const tiles = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.98, 0.024, 1.98),
        tileMaterial,
        24 * 21
    );

    const dummy = new THREE.Object3D();
    let tileIndex = 0;

    for (let row = 0; row < 21; row++) {
        for (let col = 0; col < 24; col++) {
            dummy.position.set(-23 + col * 2, 0.015, -20.5 + row * 2);
            dummy.updateMatrix();
            tiles.setMatrixAt(tileIndex, dummy.matrix);
            tiles.setColorAt(
                tileIndex,
                new THREE.Color((row + col) % 3 === 0 ? '#56504e' : '#484443')
            );
            tileIndex++;
        }
    }

    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    tiles.receiveShadow = true;
    lobby.add(tiles);

    // 딥레드 카펫
    rounded('Main Carpet', 5.6, 0.055, 32.5,
        0, 0.083, 0.4, MAT.red, 0.02);

    for (const x of [-2.72, 2.72]) {
        box('Carpet Border', 0.055, 0.012, 32.3,
            x, 0.118, 0.4, MAT.bronze, false);
    }

    // 매립형 천장 조명
    for (const z of [-14, -7, 0, 7, 14]) {
        for (const x of [-11, 11]) {
            rounded('Ceiling Light Frame', 3.2, 0.08, 1.2,
                x, 9.24, z, MAT.dark, 0.04);

            const panel = new THREE.Mesh(
                new THREE.PlaneGeometry(2.86, 0.94),
                glow('#fff2df')
            );
            panel.rotation.x = Math.PI / 2;
            panel.position.set(x, 9.17, z);
            lobby.add(panel);
        }
    }

    for (const x of [-4.15, 4.15]) {
        box('Ceiling LED', 0.07, 0.025, 35,
            x, 9.22, -0.5, glow('#ffece0'), false);
    }

    for (const x of [-23.6, 23.6]) {
        box('Wall Lower Panel', 0.08, 2.7, 39,
            x, 1.35, -0.5, MAT.black, false);
        box('Wall LED', 0.09, 0.06, 39,
            x, 3.0, -0.5, glow('#e7d8c8'), false);
    }

    // 뒤쪽 영화 상영관 구역
    box('Portal Back Accent', 47, 6.8, 0.075,
        0, 3.4, -20.08, MAT.velvet, false);

    rounded('Main Title', 17.5, 1.3, 0.22,
        0, 8.25, -19.95, MAT.black);

    sign('CINEVERSE', 0, 8.25, -19.8, 16.5, 1.06);

    addCurtainPanel(-21.3, 5.0, -20.02, 1.25, 6.5, 1);
    addCurtainPanel(21.3, 5.0, -20.02, 1.25, 6.5, -1);

    // ============================================================
    // 매표소와 스낵바
    // ============================================================

    function menuBoard(title, items) {
        return texture((ctx, w, h) => {
            ctx.fillStyle = '#111115';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#f9f4ed';
            ctx.font = 'bold 50px Arial';
            ctx.textAlign = 'left';
            ctx.fillText(title, 50, 76);

            ctx.fillStyle = '#ad3546';
            ctx.fillRect(50, 105, w - 100, 5);

            items.forEach((item, i) => {
                const y = 165 + i * 76;
                ctx.fillStyle = i % 2 ? '#18181c' : '#202024';
                ctx.fillRect(40, y - 43, w - 80, 58);

                ctx.fillStyle = '#eee9e3';
                ctx.font = '34px "Malgun Gothic", Arial, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(item[0], 60, y, 680);

                ctx.textAlign = 'right';
                ctx.fillStyle = '#e1868c';
                ctx.font = 'bold 34px Arial';
                ctx.fillText(item[1], w - 60, y);
            });
        }, 1024, 560);
    }

    function counter(x, name, rows) {
        // 카운터 뒤벽
        box(`${name} Back Wall`, 10, 4.8, 0.26,
            x, 2.4, 14.0, MAT.black);

        rounded(`${name} Canopy`, 10.3, 0.35, 5.2,
            x, 4.68, 11.4, MAT.dark, 0.07);

        rounded(`${name} Sign Frame`, 8.8, 1.02, 0.17,
            x, 4.65, 8.7, MAT.cream, 0.06);

        // 플레이어가 보는 쪽(-Z)으로 회전한다.
        sign(name, x, 4.65, 8.58, 8.35, 0.8, Math.PI);

        rounded(`${name} Menu Frame`, 8.45, 3.05, 0.12,
            x, 2.7, 13.8, MAT.metal, 0.05);

        display(
            `${name} Digital Menu`,
            menuBoard(name === 'BOX OFFICE' ? 'NOW SHOWING' : 'SNACK MENU', rows),
            x, 2.7, 13.68, 8.08, 2.73,
            Math.PI
        );

        rounded(`${name} Counter Body`, 9.6, 1.0, 1.5,
            x, 0.56, 8.5, MAT.black, 0.12);

        rounded(`${name} White Countertop`, 9.85, 0.16, 1.68,
            x, 1.1, 8.5, MAT.cream, 0.06);

        box(`${name} Counter LED`, 9.0, 0.05, 0.04,
            x, 0.5, 7.73, glow('#ce5968'), false);

        addCollision(x, 8.5, 9.85, 1.72, 1.35);
        addCollision(x, 13.95, 10, 0.4, 5);
    }

    const showtimes = ['10:30','12:20','14:10','16:00','18:10'];
    counter(-15.5, 'BOX OFFICE', CINEMA_PORTALS.map(({label},index) => [label,showtimes[index]]));

    counter(15.5, 'CONCESSIONS', [
        ['POPCORN', '5.0'],
        ['NACHOS', '4.5'],
        ['HOT DOG', '4.0'],
        ['SODA', '3.0']
    ]);

    // ============================================================
    // 간단한 직원 모델
    // ============================================================

    const cinemaStaff = [];
    function staff(x, z, female = false, id = 'staff') {
        const group = new THREE.Group();
        group.position.set(x, 0, z);
        lobby.add(group);

        function part(geometry, mat, px, py, pz) {
            const obj = new THREE.Mesh(geometry, mat);
            obj.position.set(px, py, pz);
            obj.castShadow = true;
            group.add(obj);
            return obj;
        }

        for (const s of [-1, 1]) {
            part(new THREE.CylinderGeometry(0.14, 0.15, 0.77, 12),
                MAT.black, s * 0.18, 0.42, 0);
            part(new THREE.BoxGeometry(0.27, 0.15, 0.39),
                MAT.dark, s * 0.18, 0.08, -0.06);
        }

        part(new THREE.CylinderGeometry(0.33, 0.41, 1, 16),
            MAT.black, 0, 1.25, 0);
        part(new THREE.BoxGeometry(0.2, 0.68, 0.055),
            MAT.white, 0, 1.23, -0.35);
        part(new THREE.BoxGeometry(0.08, 0.35, 0.07),
            MAT.redLight, 0, 1.32, -0.4);

        let gestureArm = null;
        for (const s of [-1, 1]) {
            const arm = part(new THREE.CylinderGeometry(0.12, 0.13, 0.72, 12),
                MAT.black, s * 0.44, 1.2, 0);
            if(s===-1)gestureArm=arm;
            part(new THREE.SphereGeometry(0.11, 12, 10),
                MAT.skin, s * 0.44, 0.79, -0.02);
        }

        part(new THREE.SphereGeometry(0.31, 20, 14),
            MAT.skin, 0, 2.07, 0);
        part(new THREE.SphereGeometry(
            0.335, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.57
        ), MAT.hair, 0, 2.17, 0);

        if (female) {
            for (const s of [-1, 1]) {
                const hair = part(
                    new THREE.SphereGeometry(0.13, 12, 10),
                    MAT.hair, s * 0.27, 1.9, 0.03
                );
                hair.scale.y = 1.7;
            }
        }

        for (const s of [-1, 1]) {
            part(new THREE.SphereGeometry(0.025, 8, 8),
                MAT.hair, s * 0.11, 2.09, -0.28);
        }
        cinemaStaff.push({ id, group, arm: gestureArm });
    }

    staff(-17.3, 10.4, false, 'ticket');
    staff(-13.7, 10.4, true, 'guide');
    staff(15.4, 10.4, true, 'snack');

    function screeningUsher(portal, side = 1, female = true) {
        const group = new THREE.Group();
        // Outside the door's interaction radius, so E speaks to the inspector.
        group.position.set(portal.x + side * 2.90, 0, portal.z + 2.25);
        // Face the approaching audience, not the dark screening-room wall.
        group.rotation.y = Math.PI - side * 0.16;
        lobby.add(group);
        const accent = makeMat(portal.color, 0.08, 0.76);
        const jacket = makeMat(new THREE.Color(portal.color).lerp(new THREE.Color('#201c25'), 0.42).getStyle(), 0.12, 0.62);
        const tie = makeMat(new THREE.Color(portal.color).lerp(new THREE.Color('#fff7ef'), 0.18).getStyle(), 0.06, 0.52);
        const part = (geometry, mat, px, py, pz) => {
            const obj = new THREE.Mesh(geometry, mat);
            obj.position.set(px, py, pz);
            obj.castShadow = true;
            group.add(obj);
            return obj;
        };
        for (const s of [-1, 1]) {
            part(new THREE.CylinderGeometry(0.12, 0.135, 0.80, 12), MAT.black, s * 0.17, 0.42, 0);
            part(new THREE.BoxGeometry(0.24, 0.13, 0.34), MAT.dark, s * 0.17, 0.08, -0.04);
        }
        part(new THREE.CylinderGeometry(0.31, 0.40, 1.02, 16), jacket, 0, 1.24, 0);
        part(new THREE.BoxGeometry(0.18, 0.62, 0.05), MAT.white, 0, 1.27, -0.33);
        part(new THREE.BoxGeometry(0.08, 0.30, 0.07), tie, 0, 1.27, -0.38);
        for (const s of [-1, 1]) {
            part(new THREE.CylinderGeometry(0.10, 0.11, 0.72, 12), jacket, s * 0.39, 1.16, 0);
            part(new THREE.SphereGeometry(0.10, 12, 10), MAT.skin, s * 0.39, 0.78, 0.0);
        }
        part(new THREE.SphereGeometry(0.30, 20, 14), MAT.skin, 0, 2.03, 0);
        part(new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), MAT.hair, 0, 2.14, 0);
        if (female) {
            for (const s of [-1, 1]) {
                const hair = part(new THREE.SphereGeometry(0.12, 12, 10), MAT.hair, s * 0.25, 1.88, 0.03);
                hair.scale.y = 1.55;
            }
        }
        const scanner = part(new THREE.BoxGeometry(0.16, 0.12, 0.08), accent, side * 0.47, 0.98, 0.11);
        scanner.rotation.z = side * -0.35;
        const glowLine = part(new THREE.BoxGeometry(0.11, 0.015, 0.092), MAT.white, side * 0.47, 1.0, 0.155);
        glowLine.rotation.z = side * -0.35;
        const badge = part(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14), accent, -0.13, 1.41, -0.33);
        badge.rotation.x = Math.PI / 2;
        cinemaStaff.push({ id: `usher-${portal.id}`, group, arm: null, baseYaw: group.rotation.y });
    }

    lobby.userData.cinemaStaff = cinemaStaff;

    // ============================================================
    // 팝콘과 음료
    // ============================================================

    function popcorn(x, z) {
        cylinder('Popcorn Cup', 0.3, 0.22, 0.52,
            x, 1.44, z, MAT.white);

        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI * 2 / 6;
            const stripe = box('Popcorn Stripe', 0.065, 0.34, 0.02,
                x + Math.sin(a) * 0.27, 1.45,
                z + Math.cos(a) * 0.27, MAT.redLight, false);
            stripe.rotation.y = a;
        }

        const corn = makeMat('#f6dc9f');

        for (let i = 0; i < 12; i++) {
            const a = i * 2.4;
            sphere('Popcorn Piece', 0.11,
                x + Math.sin(a) * 0.17,
                1.77 + (i % 3) * 0.06,
                z + Math.cos(a) * 0.17, corn);
        }
    }

    function drink(x, z) {
        cylinder('Drink Cup', 0.2, 0.15, 0.5,
            x, 1.45, z, MAT.redLight);
        cylinder('Drink Lid', 0.22, 0.22, 0.04,
            x, 1.73, z, MAT.white);
        cylinder('Straw', 0.018, 0.018, 0.43,
            x + 0.07, 1.94, z, MAT.white);
    }

    popcorn(12.0, 8.25);
    popcorn(13.0, 8.25);
    drink(18.2, 8.25);
    drink(19.1, 8.25);

    // ============================================================
    // 대기 의자와 영화 포스터
    // ============================================================

    for (const x of [-20, 20]) {
        rounded('Waiting Seat', 3, 0.52, 1.3,
            x, 0.43, -0.5, MAT.red, 0.1);
        rounded('Waiting Back', 3, 0.82, 0.25,
            x, 0.97, -1.05, MAT.red, 0.07);
        addCollision(x, -0.5, 3.3, 1.65, 1.5);
    }

    // Keep the central route unobstructed: the portals and wall posters are the focal points.

    function marqueePoster(title, subtitle, accent) {
        return texture((ctx, w, h) => {
            const gradient = ctx.createLinearGradient(0, 0, 0, h);
            gradient.addColorStop(0, '#100f14');
            gradient.addColorStop(1, '#24212a');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = accent;
            ctx.fillRect(26, 24, w - 52, 18);
            ctx.fillRect(26, h - 42, w - 52, 10);
            ctx.strokeStyle = '#ece2d5';
            ctx.lineWidth = 8;
            ctx.strokeRect(20, 20, w - 40, h - 40);
            ctx.fillStyle = '#f8f1e7';
            ctx.font = 'bold 72px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(title, w / 2, 145, w - 120);
            ctx.fillStyle = '#d8c7b5';
            ctx.font = '36px "Malgun Gothic", Arial, sans-serif';
            ctx.fillText(subtitle, w / 2, 215, w - 160);
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.04)';
                ctx.fillRect(70, 268 + i * 34, w - 140, 22);
            }
        }, 768, 512);
    }

    function addWallLightbox(x, z, rotationY, title, subtitle, accent) {
        rounded('Lobby Lightbox Body', 2.45, 3.85, 0.28, x, 2.35, z, MAT.black, 0.06);
        const frame = rounded('Lobby Lightbox Frame', 2.16, 3.54, 0.08, x, 2.35, z + (rotationY === 0 ? 0.12 : -0.12), MAT.cream, 0.05);
        frame.rotation.y = rotationY;
        display('Lobby Lightbox Display', marqueePoster(title, subtitle, accent), x, 2.35, z + (rotationY === 0 ? 0.17 : -0.17), 1.9, 3.2, rotationY);
    }

    function addCafeTable(x, z) {
        cylinder('Lobby Cafe Leg', 0.07, 0.09, 0.78, x, 0.58, z, MAT.bronze);
        cylinder('Lobby Cafe Top', 0.62, 0.62, 0.08, x, 0.98, z, MAT.cream);
        sphere('Lobby Flower Pot', 0.08, x, 1.1, z, MAT.redLight);
        sphere('Lobby Flower', 0.05, x, 1.22, z, MAT.gold);
    }

    function addCeilingMobile() {
        const mobile = new THREE.Group();
        mobile.position.set(0, 7.2, -4.8);
        lobby.add(mobile);
        for (let i = 0; i < 3; i++) {
            const ring = new THREE.Mesh(
                new THREE.TorusGeometry(2.6 - i * 0.55, 0.05, 10, 40),
                i === 1 ? MAT.bronze : MAT.gold
            );
            ring.rotation.x = Math.PI / 2.3 + i * 0.12;
            ring.rotation.z = i * 0.35;
            ring.position.y = -i * 0.18;
            mobile.add(ring);
        }
        for (const [x, y, z, c] of [[0, -0.45, 0, '#fff0d3'], [1.3, -0.25, -0.5, '#ffd9c9'], [-1.2, -0.15, 0.4, '#f6efc6']]) {
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), glow(c));
            orb.position.set(x, y, z);
            mobile.add(orb);
        }
        const light = new THREE.PointLight('#ffe8c8', 0.8, 10, 2);
        light.position.set(0, -0.1, 0);
        mobile.add(light);
    }

    for (const [x, z, rot, title, subtitle, accent] of [
        [-22.55, -11.8, -Math.PI / 2, 'MAGICAL NIGHTS', 'Hogwarts highlights', '#a88ef7'],
        [-22.55,  2.3, -Math.PI / 2, 'KINGDOM QUEST', 'Mushroom Kingdom showcase', '#ff8d7a'],
        [ 22.55, -11.8,  Math.PI / 2, 'FROST GALA', 'Arendelle royal memories', '#8fcef0'],
        [ 22.55,  2.3,  Math.PI / 2, 'CINEVERSE PICKS', "Today's favourite scenes", '#f3cb7b'],
    ]) addWallLightbox(x, z, rot, title, subtitle, accent);

    for (const [x, z] of [[-14.0, -3.9], [14.0, -3.9]]) addCafeTable(x, z);
    addCeilingMobile();

    // Original illustrated, clickable movie posters are installed by
    // cinema-exhibits.js after the lobby and its staff are constructed.

    // ============================================================
    // 입구 자동문: 플레이어 접근 감지
    // ============================================================

    const doorZ = 18.87;
    const closedX = 1.13;

    for (const x of [-4.4, 4.4]) {
        box('Door Side Frame', 0.18, 4.3, 0.32,
            x, 2.15, doorZ, MAT.metal);
    }

    box('Door Header', 9, 0.3, 0.34,
        0, 4.45, doorZ, MAT.metal);

    sign('WELCOME', 0, 5.17, doorZ - 0.14,
        7.5, 0.8, Math.PI);

    const leftDoor = rounded('Glass Door Left',
        2.2, 3.82, 0.09,
        -closedX, 2.02, doorZ,
        glass, 0.025);

    const rightDoor = rounded('Glass Door Right',
        2.2, 3.82, 0.09,
        closedX, 2.02, doorZ,
        glass, 0.025);

    const doorColliders = [
        addCollision(-closedX, doorZ, 2.2, 0.18, 4),
        addCollision(closedX, doorZ, 2.2, 0.18, 4)
    ];

    // 문 바깥쪽으로 지나치게 이동하는 것은 방지한다.
    addCollision(0, 20.35, 48, 0.35, 8);

    let doorOpen = 0;
    let doorWanted = false;
    let previousTime = null;

    function moveDoorCollider(c, x) {
        c.lo[0] = x - 1.1;
        c.hi[0] = x + 1.1;
    }

    // ============================================================
    // 스토리를 집중할 세 영화 포털
    // ============================================================

    const radius = 1.84;
    const archHeight = 3.6;
    const shape = new THREE.Shape();

    shape.moveTo(-radius, 0);
    shape.lineTo(radius, 0);
    shape.lineTo(radius, archHeight);
    shape.absarc(0, archHeight, radius, 0, Math.PI, false);
    shape.lineTo(-radius, 0);
    shape.closePath();

    const portalGeometry = new THREE.ShapeGeometry(shape, 40);

    function fallbackPortalMaterial(color) {
        return new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(color) }
            },
            vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = vec2((position.x + 1.84) / 3.68, position.y / 5.44);
          gl_Position = projectionMatrix * modelViewMatrix *
            vec4(position, 1.0);
        }
      `,
            fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.y * 15.0 + vUv.x * 7.0 - uTime);
          vec3 c = mix(vec3(0.09, 0.08, 0.13),
            uColor, 0.55 + wave * 0.16);
          gl_FragColor = vec4(c, 1.0);
        }
      `,
            side: THREE.DoubleSide,
            depthWrite: true
        });
    }

    function screeningMiniPoster(portal) {
        return texture((ctx, w, h) => {
            const accent = portal.color;
            const grad = ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#1d1720');
            grad.addColorStop(1, '#34242b');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = accent;
            ctx.fillRect(20, 20, w - 40, 18);
            ctx.fillRect(20, h - 34, w - 40, 10);
            ctx.strokeStyle = '#f0e4d4';
            ctx.lineWidth = 6;
            ctx.strokeRect(16, 16, w - 32, h - 32);
            ctx.fillStyle = '#fff2e3';
            ctx.font = 'bold 42px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`SCREEN ${CINEMA_PORTALS.findIndex(item => item.id === portal.id) + 1}`, w / 2, 72);
            ctx.font = 'bold 34px "Malgun Gothic", Arial, sans-serif';
            ctx.fillText(portal.label, w / 2, 132, w - 60);
            ctx.font = '18px Arial';
            ctx.fillStyle = '#f7deba';
            ctx.fillText('NOW SHOWING', w / 2, 176);
        }, 300, 220);
    }

    for (let i = 0; i < CINEMA_PORTALS.length; i++) {
        const portal = CINEMA_PORTALS[i];
        const { x, z } = portal;

        box('Portal Wall Recess', 5, 6.2, 0.15,
            x, 3.1, z - 0.2, MAT.dark, false);

        const shader = fallbackPortalMaterial(portal.color);
        const surface = new THREE.Mesh(portalGeometry, shader);
        surface.name = `Portal-${portal.id}`;
        surface.position.set(x, 0, z);
        lobby.add(surface);
        // The old realtime portal surface is kept as a named compatibility
        // anchor, but is no longer visible. Entry now opens an actual room.
        surface.visible = false;
        portalShaders.push(shader);

        // Physical cinema double doors. The centre seam, inset panels and
        // brass pull handles read as a screening-room entrance, not a portal.
        const doorAccent = makeMat(new THREE.Color(portal.color).lerp(new THREE.Color('#5b1d2b'), 0.18).getStyle(), 0.06, 0.76);
        const labelAccent = makeMat(new THREE.Color(portal.color).lerp(new THREE.Color('#f2ece5'), 0.35).getStyle(), 0.08, 0.48);
        for (const side of [-1, 1]) {
            rounded('Screening Room Velvet Door', 1.69, 3.70, .24,
                x + side * .87, 1.85, z + .11, MAT.velvet, .06);
            rounded('Screening Room Door Raised Panel', 1.36, 2.62, .07,
                x + side * .87, 1.79, z + .265, doorAccent, .04);
            box('Screening Room Door Brass Strip', .045, 3.5, .04,
                x + side * 1.69, 1.85, z + .31, MAT.gold, false);
            cylinder('Screening Door Handle', .045, .045, .38,
                x + side * .28, 1.64, z + .34, MAT.gold);
        }

        for (const side of [-1, 1]) {
            rounded('Screening Room Side Poster Body', 1.26, 1.82, 0.14,
                x + side * 2.88, 2.12, z + 0.22, MAT.black, 0.05);
            display('Screening Room Side Poster', screeningMiniPoster(portal),
                x + side * 2.88, 2.12, z + 0.31, 1.02, 1.52, 0);
        }

        for (const dx of [-1.96, 1.96]) {
            rounded('Portal Column', 0.29, 3.7, 0.38,
                x + dx, 1.85, z + 0.2, MAT.metal, 0.05);
        }

        const arch = new THREE.Mesh(
            new THREE.TorusGeometry(1.96, 0.15, 12, 60, Math.PI),
            MAT.metal
        );
        arch.position.set(x, 3.6, z + 0.2);
        lobby.add(arch);

        sign(`SCREEN ${i + 1} · 상영관`, x, 5.85, z + 0.23, 4.4, 0.48);

        rounded('Portal Sign Back', 5.5, 0.76, 0.14,
            x, 6.52, z + 0.14, labelAccent);

        sign(portal.label, x, 6.52, z + 0.24, 5.1, 0.61);

        const light = new THREE.PointLight(portal.color, 1.3, 6);
        light.position.set(x, 3, z + 1.7);
        lobby.add(light);

        rounded('Screening Hall Accent Carpet', 4.55, 0.07, 2.6,
            x, 0.045, z + 1.58, doorAccent, 0.03);

        const count = 12;
        const positions = new Float32Array(count * 3);
        const base = [];

        for (let j = 0; j < count; j++) {
            const px = (Math.random() - 0.5) * 3.1;
            const py = Math.random() * 5.1;

            positions[j * 3] = px;
            positions[j * 3 + 1] = py;

            base.push({
                x: px, y: py,
                speed: 0.2 + Math.random() * 0.3,
                phase: Math.random() * Math.PI * 2
            });
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
            'position',
            new THREE.BufferAttribute(positions, 3)
        );

        const sparkle = new THREE.Points(
            geometry,
            new THREE.PointsMaterial({
                color: portal.color,
                size: 0.07,
                transparent: true,
                opacity: 0.42,
                depthWrite: false
            })
        );

        sparkle.position.set(x, 0, z + 0.45);
        lobby.add(sparkle);
        particleSystems.push({ geometry, base });
    }

    screeningUsher(CINEMA_PORTALS[0], 1, false);
    screeningUsher(CINEMA_PORTALS[1], -1, true);
    screeningUsher(CINEMA_PORTALS[2], 1, true);

    // 영화관 경계
    addCollision(0, -20.5, 48.6, 0.6, 10);
    addCollision(-24, -0.5, 0.6, 42, 10);
    addCollision(24, -0.5, 0.6, 42, 10);

    // ============================================================
    // 실시간 업데이트
    // ============================================================

    return {
        update(time) {
            if (!lobby.visible) {
                previousTime = time;
                return;
            }

            const dt = previousTime === null
                ? 1 / 60
                : THREE.MathUtils.clamp(time - previousTime, 0, 0.05);

            previousTime = time;

            // 실제 플레이어의 위치를 확인한다.
            const player = lobby.userData.player;

            if (player) {
                const distance = Math.hypot(
                    player.pos.x,
                    player.pos.z - doorZ
                );

                // 가까워지면 열고, 충분히 멀어지면 닫는다.
                // 두 거리의 차이로 문이 떨리는 현상을 방지한다.
                if (distance < 5.2) {
                    doorWanted = true;
                } else if (distance > 6.2) {
                    doorWanted = false;
                }
            } else {
                doorWanted = false;
            }

            const target = doorWanted ? 1 : 0;
            const smoothing = 1 - Math.exp(-7 * dt);

            doorOpen = THREE.MathUtils.lerp(
                doorOpen,
                target,
                smoothing
            );

            const slideDistance = 1.55 * doorOpen;
            const leftX = -closedX - slideDistance;
            const rightX = closedX + slideDistance;

            leftDoor.position.x = leftX;
            rightDoor.position.x = rightX;

            // 보이는 문과 실제 충돌 영역을 함께 이동시킨다.
            moveDoorCollider(doorColliders[0], leftX);
            moveDoorCollider(doorColliders[1], rightX);

            for (const shader of portalShaders) {
                shader.uniforms.uTime.value = time;
            }

            for (const system of particleSystems) {
                const attr = system.geometry.getAttribute('position');

                for (let i = 0; i < system.base.length; i++) {
                    const p = system.base[i];
                    attr.setXYZ(
                        i,
                        p.x + Math.sin(time + p.phase) * 0.07,
                        (p.y + time * p.speed) % 5.2,
                        Math.cos(time + p.phase) * 0.06
                    );
                }

                attr.needsUpdate = true;
            }
        }
    };
}
