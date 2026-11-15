
import * as THREE from 'three';

export function createCinemaLobby(scene, ground, sun, colliders) {
    const lobby = new THREE.Group();
    lobby.name = 'CinemaLobby';
    scene.add(lobby);

    // 영화관의 색감과 조명
    scene.background = new THREE.Color('#261c39');
    scene.fog = new THREE.FogExp2('#261c39', 0.008);
    ground.material.color.set('#38263f');
    sun.intensity = 0.9;

    lobby.add(new THREE.AmbientLight('#ffe5ef', 1.5));

    function box(name, w, h, d, x, y, z, color, metalness = 0) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshStandardMaterial({
                color,
                roughness: 0.65,
                metalness
            })
        );

        mesh.name = name;
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        lobby.add(mesh);
        return mesh;
    }

    // 영화관 바닥, 벽, 중앙 카펫
    box('Cinema Floor', 48, 0.2, 42, 0, -0.11, -0.5, '#f2dfd4');
    box('Back Wall', 48, 9, 0.6, 0, 4.5, -20.5, '#45304f');
    box('Left Wall', 0.6, 9, 41, -24, 4.5, -0.5, '#45304f');
    box('Right Wall', 0.6, 9, 41, 24, 4.5, -0.5, '#45304f');

    box('Red Carpet', 5, 0.04, 30, 0, 0.02, -0.8, '#b54f76');

    // 카펫의 황금 테두리
    box('Carpet Edge L', 0.12, 0.05, 30, -2.5, 0.05, -0.8, '#eec982');
    box('Carpet Edge R', 0.12, 0.05, 30, 2.5, 0.05, -0.8, '#eec982');

    // 천장 장식과 조명
    for (let x = -18; x <= 18; x += 6) {
        box('Ceiling Trim', 0.15, 0.2, 35, x, 8.2, -1, '#d9af73', 0.5);

        const lamp = new THREE.Mesh(
            new THREE.SphereGeometry(0.35, 12, 8),
            new THREE.MeshBasicMaterial({ color: '#ffe6ae' })
        );
        lamp.position.set(x, 7.4, 0);
        lobby.add(lamp);
    }

    // 안내판의 글자를 3D 공간에 표시
    function makeLabel(text, x, y, z, width = 4.8) {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 128;

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 640, 128);
        ctx.font = 'bold 47px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff3da';
        ctx.shadowColor = '#342037';
        ctx.shadowBlur = 8;
        ctx.fillText(text, 320, 64, 600);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        const label = new THREE.Mesh(
            new THREE.PlaneGeometry(width, width * 0.2),
            material
        );
        label.position.set(x, y, z);
        lobby.add(label);
    }

    // 다섯 영화 세계
    const worlds = [
        { name: '마법 학교', color: '#a89ce6', x: -17.2 },
        { name: '영혼의 목욕탕', color: '#ef9c86', x: -8.6 },
        { name: '감정의 세계', color: '#f1cb69', x: 0 },
        { name: '동물 도시', color: '#8fc6ad', x: 8.6 },
        { name: '음식 날씨 마을', color: '#99c6ef', x: 17.2 }
    ];

    const portalMaterials = [];

    for (const world of worlds) {
        const x = world.x;
        const z = -17.6;

        // 포털에서 빛나는 내부 화면
        const material = new THREE.MeshStandardMaterial({
            color: world.color,
            emissive: world.color,
            emissiveIntensity: 1.1,
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide
        });

        const portal = new THREE.Mesh(
            new THREE.PlaneGeometry(3.7, 4.4),
            material
        );

        portal.position.set(x, 2.2, z);
        portal.name = world.name;
        lobby.add(portal);
        portalMaterials.push(material);

        // 좌우 황금 기둥
        box('Portal Frame L', 0.25, 3.8, 0.35,
            x - 2, 1.9, z + 0.2, '#e8c68d', 0.5);

        box('Portal Frame R', 0.25, 3.8, 0.35,
            x + 2, 1.9, z + 0.2, '#e8c68d', 0.5);

        // 아치형 포털 상단
        const arch = new THREE.Mesh(
            new THREE.TorusGeometry(2, 0.15, 10, 48, Math.PI),
            new THREE.MeshStandardMaterial({
                color: '#f4d49a',
                metalness: 0.6,
                roughness: 0.25
            })
        );

        arch.position.set(x, 3.8, z + 0.2);
        lobby.add(arch);

        // 이름 안내판
        box('Portal Sign', 5.2, 0.85, 0.25,
            x, 6.2, z, '#684b68');

        makeLabel(world.name, x, 6.2, z + 0.15);
    }

    // 기존 Starter Pack의 충돌 시스템에 벽 등록
    colliders.push(
        {
            type: 'box',
            lo: [-24.3, -20.8],
            hi: [24.3, -20.2],
            height: 9
        },
        {
            type: 'box',
            lo: [-24.3, -21],
            hi: [-23.7, 20],
            height: 9
        },
        {
            type: 'box',
            lo: [23.7, -21],
            hi: [24.3, 20],
            height: 9
        }
    );

    // 포털 빛 애니메이션
    return {
        update(time) {
            portalMaterials.forEach((material, index) => {
                const wave = Math.sin(time * 2 + index * 1.3);
                material.emissiveIntensity = 1.2 + wave * 0.3;
                material.opacity = 0.78 + wave * 0.1;
            });
        }
    };
}
