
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

// One physical entrance; the three CINEMA_PORTALS above remain distinct
// playable film-world definitions and must never be collapsed into one world.
export const CINEMA_SCREENING_ENTRANCE = Object.freeze({
    id: 'cinema', label: 'CINEVERSE 메인 상영관', x: 0, z: -17.6, color: '#d7aa77'
});

export function createCinemaLobby(scene, ground, sun, colliders) {
    const lobby = new THREE.Group();
    lobby.name = 'CinemaLobby';

    // portal-travel.js에서 실제 플레이어를 연결한다.
    lobby.userData.player = null;
    scene.add(lobby);

    const portalShaders = [];
    const particleSystems = [];

    scene.background = new THREE.Color('#242229');
    scene.fog = new THREE.FogExp2('#242229', 0.0022);
    ground.material.color.set('#2a2328');
    sun.intensity = 0.72;

    const makeMat = (color, metalness = 0.05, roughness = 0.65) =>
        new THREE.MeshStandardMaterial({ color, metalness, roughness });

    const MAT = {
        wall: makeMat('#8d8790', 0.06, 0.90),
        black: makeMat('#171419', 0.22, 0.44),
        dark: makeMat('#0f0c11', 0.28, 0.40),
        red: makeMat('#5f1220', 0.06, 0.74),
        redLight: makeMat('#8d2236', 0.08, 0.58),
        white: makeMat('#f5f0eb'),
        cream: makeMat('#eadfd4'),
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
    function sign(text, x, y, z, w, h, rotationY = 0, options = {}) {
        // Match canvas aspect ratio to the actual sign: a 4:1 texture mapped
        // onto a 10:1 plane stretched previous logos and smeared characters.
        const texWidth = Math.max(1024, Math.min(4096, Math.round(w / h * 512)));
        const texHeight = Math.max(256, Math.round(texWidth * h / w));
        const tex = texture((ctx, cw, ch) => {
            ctx.fillStyle = options.background ?? '#151419';
            ctx.fillRect(0, 0, cw, ch);
            ctx.strokeStyle = options.frame ?? '#2b2930';
            ctx.lineWidth = Math.max(6, ch * .035);
            ctx.strokeRect(18, 18, cw - 36, ch - 36);
            ctx.fillStyle = options.accent ?? '#bc4251';
            ctx.fillRect(72, ch - 44, cw - 144, 10);
            ctx.fillStyle = options.color ?? '#fff8ef';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const fitted = Math.floor((cw - 160) / Math.max(5, String(text).length) / .62);
            const size = Math.max(55, Math.min(Math.round(ch * .55), fitted));
            ctx.font = `700 ${size}px "Malgun Gothic", "Apple SD Gothic Neo", Arial, sans-serif`;
            ctx.shadowColor = 'rgba(0,0,0,.23)';
            ctx.shadowBlur = 5;
            ctx.fillText(String(text), cw / 2, ch * .48, cw - 150);
            ctx.shadowBlur = 0;
        }, texWidth, texHeight);
        tex.anisotropy = 8;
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

    function addLoungeRingLight(x, z) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.1, 0.05, 12, 36),
            MAT.gold
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, 7.45, z);
        ring.castShadow = false;
        lobby.add(ring);
        const glowRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.94, 0.032, 10, 32),
            glow('#fff0d8')
        );
        glowRing.rotation.x = Math.PI / 2;
        glowRing.position.set(x, 7.45, z);
        lobby.add(glowRing);
        const light = new THREE.PointLight('#ffe1bb', 10, 11, 2.1);
        light.position.set(x, 7.0, z);
        lobby.add(light);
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
        color: '#ece4dd',
        metalness: 0.10,
        roughness: 0.31,
        clearcoat: 0.62,
        clearcoatRoughness: 0.25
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
                new THREE.Color((row + col) % 3 === 0 ? '#4d4546' : '#372f33')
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

    const woodPanel=makeMat('#4b3330',.02,.82);
    for (const x of [-23.6, 23.6]) {
        box('Warm walnut wall wainscot', 0.08, 1.38, 39,
            x, .69, -0.5, woodPanel, false);
        box('Brass chair rail', 0.10, 0.055, 39,
            x, 1.44, -0.5, MAT.bronze, false);
    }

    // The cinema door already has a clear marquee. Keep the rear wall flat:
    // no enormous decorative rectangle, repeated sign, or curtain boxes.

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

    // 두 매장은 왼쪽(-X) 긴 벽을 따라 나란히 설치한다. 중앙 통로는 비운다.
    function wallCounter(zCenter, name, items, accent) {
        const stand = new THREE.Group();
        stand.name = `Left wall ${name}`;
        stand.position.set(-21.45, 0, zCenter);
        stand.rotation.y = -Math.PI / 2; // 정면이 통로(+X)를 향함
        lobby.add(stand);
        const countertop = makeMat('#e7ded5', .07, .26);
        const body = makeMat('#352b2c', .12, .70);
        const signage = makeMat('#1e2228', .24, .53);
        function piece(name, w, h, d, x, y, z, material, roundedEdge = 0) {
            const geo = roundedEdge ? new RoundedBoxGeometry(w,h,d,3,roundedEdge) : new THREE.BoxGeometry(w,h,d);
            const obj = new THREE.Mesh(geo, material);
            obj.name = `${name} ${stand.name}`;
            obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;
            stand.add(obj);return obj;
        }
        // 벽면의 진열·메뉴, 카운터는 하나의 실제 매장처럼 연결.
        piece('Rear panel',8.80,4.65,.18,0,2.56,.60,signage);
        piece('Counter front',8.52,.97,1.05,0,.57,-.81,body,.07);
        piece('Stone worktop',8.72,.16,1.24,0,1.15,-.82,countertop,.05);
        piece('Counter brass base',8.51,.055,.10,0,.23,-1.38,MAT.bronze);
        // A single restrained under-counter light makes the service counter
        // read as built-in architecture rather than another floating box.
        const underLight = new THREE.Mesh(
          new THREE.BoxGeometry(7.95,.027,.023),
          new THREE.MeshBasicMaterial({color:'#ffe7ba',toneMapped:false}));
        underLight.name=`Warm service strip ${name}`;
        underLight.position.set(0,.99,-1.425);
        underLight.castShadow=false;underLight.receiveShadow=false;
        stand.add(underLight);
        piece('Framed fascia',8.65,.81,.17,0,4.36,.48,MAT.bronze,.045);
        const title = texture((ctx,w,h)=>{
            ctx.fillStyle='#161b20';ctx.fillRect(0,0,w,h);
            ctx.fillStyle='#f9eee0';ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.font='700 148px Arial';ctx.fillText(name,w/2,h*.47,w-110);
            ctx.fillStyle=accent;ctx.fillRect(70,h-56,w-140,11);
        },4096,306);
        const titlePanel = new THREE.Mesh(new THREE.PlaneGeometry(8.33,.62),
            new THREE.MeshBasicMaterial({map:title,toneMapped:false,side:THREE.DoubleSide}));
        titlePanel.position.set(0,4.37,.378);titlePanel.rotation.y=Math.PI;stand.add(titlePanel);
        const board = texture((ctx,w,h)=>{
            ctx.fillStyle='#15191e';ctx.fillRect(0,0,w,h);
            ctx.fillStyle='#f5e3c7';ctx.textAlign='left';ctx.font='700 82px Arial';
            ctx.fillText(name==='BOX OFFICE'?'NOW SHOWING':'FRESH SNACKS',55,115,w-110);
            ctx.fillStyle=accent;ctx.fillRect(55,142,w-110,9);
            items.forEach((item,i)=>{
              const y=245+i*125;
              ctx.fillStyle=i%2?'#252b32':'#1f242a';ctx.fillRect(55,y-63,w-110,105);
              ctx.fillStyle='#f5eee8';ctx.font='600 63px "Malgun Gothic",Arial';
              ctx.textAlign='left';ctx.fillText(item[0],90,y,790);
              ctx.textAlign='right';ctx.fillStyle='#edc998';ctx.fillText(item[1],w-85,y);
            });
        },2048,681);
        const menu = new THREE.Mesh(new THREE.PlaneGeometry(7.9,2.63),
            new THREE.MeshBasicMaterial({map:board,toneMapped:false,side:THREE.DoubleSide}));
        menu.position.set(0,2.76,.492);menu.rotation.y=Math.PI;stand.add(menu);
        // 작은 계산대/팝콘 기계는 왼쪽 벽에만 배치.
        for (const localX of [-3.45,3.45]) {
          piece('Register',.38,.22,.37,localX,1.36,-.55,MAT.dark,.03);
        }
        if(name==='POPCORN & SNACKS') {
          // Machine sits *on* the 1.23 m counter. A visible metal tray under
          // the corn removes the impression of kernels floating in mid-air.
          piece('Popcorn machine base',1.20,.14,.68,-1.72,1.30,-.63,MAT.metal,.03);
          piece('Popcorn glass case',1.16,1.00,.60,-1.72,1.79,-.63,glass,.04);
          piece('Popcorn machine roof',1.28,.14,.70,-1.72,2.36,-.63,MAT.redLight,.04);
          piece('Popcorn tray',1.05,.028,.48,-1.72,1.40,-.63,MAT.cream,.012);
          const kernelMat=makeMat('#f5d994',.02,.86);
          const kernelGeo=new THREE.IcosahedronGeometry(.066,0);
          for(let i=0;i<20;i++){
            const kernel=new THREE.Mesh(kernelGeo,kernelMat);
            kernel.name='Popcorn inside machine';
            kernel.position.set(-2.08+(i%5)*.18,1.46+Math.floor(i/5)*.10,-.72+(i%2)*.12);
            kernel.castShadow=false;
            stand.add(kernel);
          }
          for(const localX of [.70,1.37,2.04]) {
             const cup=new THREE.Mesh(new THREE.CylinderGeometry(.16,.12,.36,16),MAT.redLight);
             cup.position.set(localX,1.42,-.8);stand.add(cup);
             piece('Drink lid',.32,.037,.32,localX,1.62,-.8,MAT.cream,.012);
          }
        } else {
          for(let i=0;i<3;i++){
            piece('Ticket stand',.68,.22,.025,-1.05+i*1.0,1.42,-.60,makeMat(['#e9ca94','#c7a9d5','#b6dce9'][i],0,.68),.012);
          }
        }
        // x 방향 통로 진입 방지; 실제 시각적 매대 폭과 일치.
        addCollision(-20.55,zCenter,2.32,8.72,1.32);
        return stand;
    }
    wallCounter(-12.2,'BOX OFFICE',[
      ['해리 포터','10:30'],['슈퍼 마리오','13:00'],['겨울왕국','16:20']
    ],'#cd797a');
    wallCounter(1.65,'POPCORN & SNACKS',[
      ['팝콘','5.0'],['나초','4.5'],['탄산음료','3.0']
    ],'#e8af67');

    // ============================================================
    // 간단한 직원 모델
    // ============================================================

    const cinemaStaff = [];
    // Shared front-facing eye materials for ticket desk staff and the screening usher.
    const staffSclera = makeMat('#fff9f1', 0.02, 0.36);
    const staffIris = makeMat('#4d342a', 0.02, 0.32);
    const staffPupil = makeMat('#211d24', 0.02, 0.24);
    const staffHighlight = new THREE.MeshBasicMaterial({ color:'#ffffff' });
    function giveStaffEyes(part, faceY, label) {
        for (const side of [-1, 1]) {
            const x = side * .116;
            const white = part(new THREE.SphereGeometry(.052, 14, 10),
                staffSclera, x, faceY + .045, -.279);
            white.scale.set(1.08, .80, .44);
            white.name = `${label} eye sclera`;
            const iris = part(new THREE.SphereGeometry(.029, 14, 10),
                staffIris, x + side * .006, faceY + .045, -.305);
            iris.scale.z = .52;
            iris.name = `${label} iris`;
            const pupil = part(new THREE.SphereGeometry(.018, 12, 10),
                staffPupil, x + side * .006, faceY + .045, -.322);
            pupil.scale.z = .62;
            pupil.name = `${label} pupil`;
            const glint = part(new THREE.SphereGeometry(.0075, 8, 6),
                staffHighlight, x - .010, faceY + .056, -.337);
            glint.name = `${label} eye catchlight`;
            const brow = part(new THREE.BoxGeometry(.101, .017, .018),
                MAT.hair, x, faceY + .145, -.248);
            brow.rotation.z = side * -.12;
            brow.name = `${label} eyebrow`;
        }
        const mouth = part(new THREE.TorusGeometry(.060, .008, 5, 15, Math.PI),
            staffIris, 0, faceY - .097, -.286);
        mouth.rotation.z = Math.PI;
        mouth.scale.y = .48;
        mouth.name = `${label} friendly smile`;
    }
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

        giveStaffEyes(part, 2.07, `Cinema ${id}`);
        cinemaStaff.push({ id, group, arm: gestureArm });
    }

    staff(-21.62, -12.2, false, 'ticket');
    staff(-21.62, -8.9, true, 'guide');
    staff(-21.62, 1.65, true, 'snack');
    for (const employee of cinemaStaff) { employee.baseYaw = -Math.PI/2; employee.group.rotation.y = employee.baseYaw; }

    function screeningUsher(portal, side = 1, female = true) {
        const group = new THREE.Group();
        // Outside the door's interaction radius, so E speaks to the inspector.
        group.position.set(portal.x + side * 4.15, 0, portal.z + 2.25);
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
        giveStaffEyes(part, 2.03, 'Screening ticket inspector');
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
    // 대기 의자와 영화 포스터
    // ============================================================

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

    function addKiosk(x, z, rotationY = Math.PI / 2) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);
        group.rotation.y = rotationY;
        lobby.add(group);
        const body = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.15, 1.05, 4, 0.08), MAT.black);
        body.position.set(0, 1.08, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const screen = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.94, 0.05, 4, 0.04), MAT.dark);
        screen.position.set(0, 1.46, 0.53);
        group.add(screen);
        const kioskTex = texture((ctx, w, h) => {
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#0f1820');
            g.addColorStop(1, '#203544');
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#f5efe7';
            ctx.font = '700 84px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('TICKET', w / 2, 110);
            ctx.fillStyle = '#efca86';
            ctx.fillRect(70, 150, w - 140, 10);
            for (let i = 0; i < 3; i++) {
                ctx.fillStyle = i % 2 ? '#233140' : '#1b2733';
                ctx.fillRect(84, 205 + i * 120, w - 168, 84);
            }
        }, 768, 1024);
        const ui = new THREE.Mesh(
            new THREE.PlaneGeometry(0.73, 0.88),
            new THREE.MeshBasicMaterial({ map: kioskTex, side: THREE.DoubleSide, toneMapped: false })
        );
        ui.position.set(0, 1.46, 0.566);
        group.add(ui);
        const slot = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.05, 0.04, 3, 0.02), MAT.bronze);
        slot.position.set(0, 0.72, 0.54);
        group.add(slot);
        addCollision(x, z, 1.25, 1.15, 2.25);
    }

    function addClawMachine(x, z, rotationY = Math.PI / 2) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);
        group.rotation.y = rotationY;
        lobby.add(group);
        const shell = new THREE.Mesh(new RoundedBoxGeometry(1.45, 2.35, 1.18, 4, 0.08), MAT.redLight);
        shell.position.set(0, 1.18, 0);
        shell.castShadow = true;
        shell.receiveShadow = true;
        group.add(shell);
        const glassBox = new THREE.Mesh(new RoundedBoxGeometry(1.12, 1.12, 0.86, 3, 0.05), glass);
        glassBox.position.set(0, 1.55, 0.18);
        group.add(glassBox);
        const prizeColors = ['#ffe8a2', '#c9efff', '#ffd0da', '#e6d3ff', '#f7e8bf'];
        for (let i = 0; i < 5; i++) {
            const toy = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), makeMat(prizeColors[i], 0.03, 0.62));
            toy.position.set(-0.34 + i * 0.17, 1.08 + (i % 2) * 0.08, 0.12 - (i % 3) * 0.08);
            group.add(toy);
        }
        const head = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.14, 0.18, 3, 0.03), MAT.metal);
        head.position.set(0, 1.95, 0.18);
        group.add(head);
        for (const dx of [-0.06, 0, 0.06]) {
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8), MAT.metal);
            cable.position.set(dx, 1.82, 0.18);
            group.add(cable);
        }
        const prizeDoor = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.40, 0.06, 3, 0.05), MAT.black);
        prizeDoor.position.set(0, 0.52, 0.56);
        group.add(prizeDoor);
        addCollision(x, z, 1.55, 1.26, 2.45);
    }

    const loungeSeats = [];

    function placeOnSeat(seat, localX = 0, localZ = 0.08) {
        const world = new THREE.Vector3(localX, 0, localZ)
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), seat.baseYaw);
        return { x: seat.baseX + world.x, z: seat.baseZ + world.z };
    }

    const SUEDE_RED = new THREE.MeshPhysicalMaterial({
        color: '#7d1c28', metalness: 0.0, roughness: 0.96,
        sheen: 0.42, sheenColor: new THREE.Color('#e6b8bf'), clearcoat: 0.0
    });
    const SUEDE_RED_DARK = new THREE.MeshPhysicalMaterial({
        color: '#64151f', metalness: 0.0, roughness: 0.98,
        sheen: 0.32, sheenColor: new THREE.Color('#d9a4ac'), clearcoat: 0.0
    });

    function addLoungeSeat(x, z, rotationY = 0, width = 2.1, seatCount = 1) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);
        group.rotation.y = rotationY;
        lobby.add(group);
        const depth = 1.06;
        const body = new THREE.Mesh(new RoundedBoxGeometry(width, 0.56, depth, 5, 0.11), SUEDE_RED);
        body.position.set(0, 0.30, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const back = new THREE.Mesh(new RoundedBoxGeometry(width, 0.84, 0.28, 5, 0.08), SUEDE_RED_DARK);
        back.position.set(0, 0.82, -0.36);
        back.castShadow = true;
        back.receiveShadow = true;
        group.add(back);
        const armW = 0.19;
        for (const s of [-1, 1]) {
            const arm = new THREE.Mesh(new RoundedBoxGeometry(armW, 0.56, 0.86, 4, 0.06), SUEDE_RED_DARK);
            arm.position.set(s * (width * 0.5 - armW * 0.5 + 0.01), 0.42, 0);
            arm.castShadow = true;
            arm.receiveShadow = true;
            group.add(arm);
        }
        // Physical sofas: player locomotion cannot pass through the cushions.
        // All current sofa rotations are cardinal (0, PI, ±PI/2), so their
        // world-space AABBs match the visible footprint without blocking aisles.
        const quarterTurn = Math.abs(Math.sin(rotationY)) > 0.5;
        addCollision(x, z, quarterTurn ? depth : width,
            quarterTurn ? width : depth, 1.22);
        const base = new THREE.Mesh(new RoundedBoxGeometry(width * 0.92, 0.16, depth * 0.78, 4, 0.04), SUEDE_RED_DARK);
        base.position.set(0, 0.08, 0.02);
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);
        const offsets = seatCount === 3 ? [-0.86, 0, 0.86] : seatCount === 2 ? [-0.46, 0.46] : [0];
        const created = [];
        for (const sx of offsets) {
            const world = new THREE.Vector3(sx, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY);
            const seat = {
                baseX: x, baseZ: z, baseYaw: rotationY, localX: sx,
                x: x + world.x + Math.sin(rotationY) * 0.06, y: 0.38,
                z: z + world.z + Math.cos(rotationY) * 0.06, yaw: rotationY,
                label: 'E · 소파에 앉기',
                occupiedBy: null, occupiedLabel: ''
            };
            loungeSeats.push(seat);
            created.push(seat);
        }
        return created;
    }

    function addLoungeTable(x, z) {
        // Wider marble top, slim gold pedestal; refreshments physically rest
        // on the top instead of floating at the old snack-counter coordinates.
        const topY = 0.63;
        const radius = 0.76;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.055, 40),
            makeMat('#eee6e0', .09, .28));
        top.name = 'Lounge marble table';
        top.position.set(x, topY, z);
        top.castShadow = true;
        top.receiveShadow = true;
        lobby.add(top);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - .018, .017, 7, 40), MAT.gold);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(x, topY + .026, z);
        lobby.add(rim);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.58, 18), MAT.bronze);
        stem.position.set(x, .34, z);
        lobby.add(stem);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(.27, .30, .06, 20), MAT.bronze);
        base.position.set(x, .046, z);
        lobby.add(base);
        addCollision(x, z, radius * 1.78, radius * 1.78, 0.78);

        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(.185, .135, .32, 20), MAT.red);
        bucket.name = 'Lounge popcorn bucket';
        bucket.position.set(x - .29, topY + .19, z + .075);
        bucket.castShadow = true;
        lobby.add(bucket);
        const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(.185, .017, 7, 20), MAT.gold);
        bucketRim.rotation.x = Math.PI / 2;
        bucketRim.position.set(x - .29, topY + .354, z + .075);
        lobby.add(bucketRim);
        for (let i = 0; i < 9; i++) {
            const a = i * Math.PI * 2 / 9, r = i % 3 === 0 ? .09 : .125;
            const kernel = new THREE.Mesh(new THREE.DodecahedronGeometry(.052, 0),
                makeMat(i % 3 ? '#fff2cc' : '#f5d58c', 0, .90));
            kernel.position.set(x - .29 + Math.cos(a) * r, topY + .37 + .026 * (i % 2),
                z + .075 + Math.sin(a) * r);
            kernel.castShadow = false;
            lobby.add(kernel);
        }
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(.135, .10, .30, 20),
            makeMat('#f4eee4', .03, .51));
        cup.name = 'Lounge drink cup';
        cup.position.set(x + .32, topY + .18, z - .045);
        cup.castShadow = true;
        lobby.add(cup);
        const cupBand = new THREE.Mesh(new THREE.CylinderGeometry(.137, .131, .085, 20), MAT.red);
        cupBand.position.set(x + .32, topY + .18, z - .045);
        lobby.add(cupBand);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(.141, .141, .022, 20), MAT.white);
        lid.position.set(x + .32, topY + .341, z - .045);
        lobby.add(lid);
        const straw = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .22, 8),
            makeMat('#f7cfdd', 0, .28));
        straw.position.set(x + .355, topY + .449, z - .052);
        straw.rotation.z = -.15;
        lobby.add(straw);
    }

    const loungeGuests = [];
    function addLoungeGuest(seat, female = false) {
        const group = new THREE.Group();
        // The pelvis rests at the top of the seat (y=.58). Both thighs extend
        // forward and the shins bend DOWN to the floor: no floating, kneeling
        // or standing mannequins on the backrest.
        const placement = placeOnSeat(seat, 0, .035);
        group.position.set(placement.x, 0, placement.z);
        group.rotation.y = seat.yaw;
        lobby.add(group);
        seat.occupiedBy = 'npc';
        seat.occupiedLabel = '이미 다른 손님이 앉아 있어요';
        const suit = makeMat(female ? '#79253a' : '#242330', .03, .89);
        const pants = makeMat(female ? '#4d2633' : '#1b1d26', .03, .87);
        const skin = makeMat(female ? '#ecc7b2' : '#ddb69b', 0, .72);
        const hairMat = makeMat(female ? '#49342e' : '#2b282b', 0, .78);
        const part = (geometry, material, name, x, y, z, rotX=0, rotY=0, rotZ=0) => {
            const object = new THREE.Mesh(geometry, material);
            object.name = name;
            object.position.set(x, y, z);
            object.rotation.set(rotX, rotY, rotZ);
            object.castShadow = true;
            object.receiveShadow = true;
            group.add(object);
            return object;
        };
        // Cushion top .58: the hips are *inside* the cushion instead of 
        // hovering over it. Torso upright, with a small natural recline.
        part(new THREE.SphereGeometry(.29, 16, 12), suit, 'Seated guest hips',
            0, .65, -.04).scale.set(1, .44, .97);
        const torso = part(new THREE.CylinderGeometry(.21, .285, .80, 18), suit,
            'Seated guest torso', 0, 1.02, -.16, -.055);
        part(new THREE.SphereGeometry(.30, 18, 14), skin, 'Seated guest face', 0, 1.69, -.13);
        part(new THREE.SphereGeometry(.302, 18, 12, 0, Math.PI * 2, 0, Math.PI * .54),
            hairMat, 'Seated guest hairstyle', 0, 1.80, -.13);
        if (female) {
            for (const side of [-1, 1]) {
                part(new THREE.SphereGeometry(.14, 12, 10), hairMat,
                    'Soft cheek-length hair', side * .24, 1.52, -.15).scale.y = 1.42;
            }
        }
        const eyes = makeMat('#332630', 0, .44);
        for (const side of [-1, 1]) {
            part(new THREE.SphereGeometry(.025, 10, 8), eyes, 'Guest eye',
                side * .105, 1.73, .135);
            // Horizontal thighs with bent shins: knee rests in front of the seat.
            part(new THREE.CylinderGeometry(.108, .123, .50, 14), pants,
                'Seated horizontal thigh', side * .15, .52, .27, Math.PI / 2);
            part(new THREE.SphereGeometry(.114, 12, 10), pants, 'Guest knee',
                side * .15, .50, .53);
            part(new THREE.CylinderGeometry(.094, .105, .43, 14), pants,
                'Seated vertical shin', side * .15, .28, .55);
            const shoe = part(new RoundedBoxGeometry(.23, .15, .31, 3, .04), MAT.black,
                'Guest shoe flat on floor', side * .15, .085, .65);
            shoe.rotation.y = side * .07;
            // Arms relax along the side with hands naturally on the knees.
            part(new THREE.CylinderGeometry(.086, .090, .43, 12), suit,
                'Relaxed seated sleeve', side * .31, 1.02, .03, -.36, 0, side * .18);
            part(new THREE.SphereGeometry(.077, 10, 8), skin, 'Hand on knee',
                side * .30, .75, .26);
        }
        loungeGuests.push({ group, torso, seed: Math.random() * Math.PI * 2, seat });
    }

    function addLoungeCluster(side) {
        // The longest sofa is against the side wall. Both shorter sofas look
        // into the same central coffee table; the aisle-facing fourth side
        // stays entirely OPEN (a true three-sided U, not a blocked square).
        const z = 12.0;
        const wallX = side * 21.05;
        const frontX = side * 18.45;
        const towardRoom = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        const back = addLoungeSeat(wallX, z, towardRoom, 3.38, 3);
        const left = addLoungeSeat(frontX, z - 1.88, 0, 2.08, 2);
        const right = addLoungeSeat(frontX, z + 1.88, Math.PI, 2.08, 2);
        addLoungeTable(side * 19.40, z);
        return { back, left, right };
    }

    // Three sofas face inward, with the longest one against the wall; the
    // main aisle remains free. No extra sculptural furniture or box clutter.
    const leftCluster = addLoungeCluster(-1);
    const rightCluster = addLoungeCluster(1);
    addLoungeRingLight(-19.40, 12.0);
    addLoungeRingLight(19.40, 12.0);
    addLoungeGuest(leftCluster.back[0], true);
    addLoungeGuest(leftCluster.left[0], false);
    addLoungeGuest(rightCluster.back[0], false);
    addLoungeGuest(rightCluster.right[0], true);
    lobby.userData.loungeSeats = loungeSeats;
    lobby.userData.loungeGuests = loungeGuests;

    // The making-of gallery now lives on the auditorium's LEFT wall.
    // Keep the concession and lounge wall clear in the lobby.

    // Soft, frame-width picture lights above the THREE actual posters on the
    // right wall. No extra billboard, oversized arch or wall-sized box.
    const pictureLightMat=new THREE.MeshBasicMaterial({color:'#ead3a7',toneMapped:false});
    for(const zPoster of [-13.2,-4.9,3.4]){
      const bar=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,2.82,12),MAT.bronze);
      bar.name='Right wall museum poster light';bar.rotation.x=Math.PI/2;
      bar.position.set(23.03,7.02,zPoster);bar.castShadow=false;lobby.add(bar);
      const diffuser=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,2.65,10),pictureLightMat);
      diffuser.rotation.x=Math.PI/2;diffuser.position.set(22.99,6.995,zPoster);
      diffuser.castShadow=false;lobby.add(diffuser);
    }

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

    // SINGLE CINEMA ENTRANCE: the selection of three playable films happens
    // after taking a seat, on the real cinema screen, never at lobby doors.
    const portal = CINEMA_SCREENING_ENTRANCE;
    const { x, z } = portal;
    box('Single Cinema Hall Alcove', 9.4, 6.35, .23, x, 3.15, z-.23, MAT.dark, false);
    // Close the previously open-looking 2.9m recess between the auditorium
    // door and the cinema's rear wall (-20.5). These are wall returns, not a
    // freestanding arch; the existing E-door trigger stays at its old position.
    const wallFace = -20.20; // inner face of the 0.6m-thick rear wall
    const vestibuleDepth = z - wallFace + .18;
    const vestibuleCenter = (z + wallFace) / 2;
    for (const side of [-1, 1]) {
        box('Screening entrance continuous side-wall return',
            .32, 6.25, vestibuleDepth,
            x + side * 4.56, 3.12, vestibuleCenter, MAT.dark, false);
        box('Screening entrance wall brass seam',
            .035, 4.9, vestibuleDepth,
            x + side * 4.34, 2.52, vestibuleCenter, MAT.gold, false);
    }
    box('Screening entrance continuous wall soffit',
        9.45, 1.55, vestibuleDepth,
        x, 5.55, vestibuleCenter, MAT.dark, false);
    // Retain one hidden anchor for legacy portal effects / inspectors without
    // rendering a black-and-white rectangle over any wall posters.
    const shader = fallbackPortalMaterial(portal.color);
    const surface = new THREE.Mesh(portalGeometry, shader);
    surface.name='Portal-cinema';surface.position.set(x,0,z);surface.visible = false;
    lobby.add(surface);portalShaders.push(shader);

    const brass = MAT.gold;
    const velvetDoor = makeMat('#522331',.06,.78);
    const screeningPanels = [];
    let screeningDoorOpen = 0, screeningDoorWanted = false;
    for (const side of [-1,1]) {
        const panelGroup = new THREE.Group();
        panelGroup.name = side < 0 ? 'Screening automatic door left' : 'Screening automatic door right';
        lobby.add(panelGroup);
        const panelParts = [];
        panelParts.push(rounded('Screening Room Velvet Door', 2.43, 4.35, .23,
            x+side*1.23,2.17,z+.16,velvetDoor,.08));
        panelParts.push(rounded('Screening Room Door Inset', 2.18, 3.62, .025,
            x+side*1.23,2.18,z+.285,velvetDoor,.06));
        panelParts.push(box('Theatre Door Vertical Brass',.055,4.0,.045,
            x+side*2.43,2.15,z+.40,brass,false));
        panelParts.push(cylinder('Theatre Door Brass Handle',.048,.048,.50,
            x+side*.31,1.80,z+.43,brass));
        // Fine ornamentation maintains the lobby's black / wine / brass style.
        for (const part of panelParts) panelGroup.attach(part);
        screeningPanels.push({ side, group: panelGroup });
    }
    for(const dx of [-2.83,2.83]) {
        rounded('Grand Cinema Entry Column',.38,4.50,.46,
            x+dx,2.25,z+.23,MAT.metal,.07);
        sphere('Grand Cinema Column Lamp',.18,x+dx,4.7,z+.52,glow('#fff1ce'));
    }
    rounded('Cinema Main Sign Back',8.45,1.12,.13,x,6.38,z+.20,MAT.black,.08);
    sign('CINEVERSE GRAND CINEMA',x,6.38,z+.30,8.10,.85,0,{accent:'#d06f78'});
    rounded('Cinema Sub Sign Back',5.0,.62,.10,x,5.37,z+.23,MAT.dark,.06);
    sign('MAIN SCREENING ROOM',x,5.37,z+.31,4.72,.42,0,{accent:'#c58c5b',color:'#f9eed8'});
    rounded('Single Hall Carpet Approach',6.2,.065,3.2,x,.050,z+1.87,MAT.red,.035);
    // Warm runway dots lead the eye to the sole entrance, without putting
    // new furniture between the viewer and the film posters.
    const runway=new THREE.InstancedMesh(
      new THREE.BoxGeometry(.09,.018,.17),
      new THREE.MeshBasicMaterial({color:'#f6ce91',toneMapped:false}),16);
    runway.name='Grand cinema illuminated carpet runway';
    const step=new THREE.Object3D();
    for(let i=0;i<16;i++){
      const s=i%2?-1:1;
      step.position.set(x+s*2.66,.109,z+.66+Math.floor(i/2)*.35);
      step.updateMatrix();runway.setMatrixAt(i,step.matrix);
    }
    runway.instanceMatrix.needsUpdate=true;runway.computeBoundingSphere();lobby.add(runway);
    for(const edgeX of [-3.03,3.03])
        box('Single Hall Carpet Brass Border',.065,.022,3.1,edgeX,.090,z+1.88,brass,false);
    const light=new THREE.PointLight('#e8b68b',1.6,8);
    light.position.set(x,3.5,z+2.9);lobby.add(light);

    // Exactly ONE attendant for the shared auditorium. She stands outside
    // the E-door interaction radius, so the player can talk to her separately.
    screeningUsher(CINEMA_SCREENING_ENTRANCE, 1, true);

    // 제작 갤러리 안내판: 상영관 문 왼쪽 벽면
    const galleryWall = new THREE.Group();
    galleryWall.name = 'Lobby screening-door left-wall gallery';
    galleryWall.position.set(x - 8.2, 4.05, z + .24);
    galleryWall.rotation.y = 0;
    lobby.add(galleryWall);
    const galleryBack = new THREE.Mesh(new THREE.BoxGeometry(4.15, 2.72, .10), MAT.black);
    galleryWall.add(galleryBack);
    const galleryTrim = new THREE.Mesh(new THREE.BoxGeometry(3.96, 2.52, .026), MAT.gold);
    galleryTrim.position.z = .066; galleryWall.add(galleryTrim);
    const galleryCanvas = document.createElement('canvas');
    galleryCanvas.width = 1024; galleryCanvas.height = 640;
    const gctx = galleryCanvas.getContext('2d');
    if (gctx) {
        const gradient = gctx.createLinearGradient(0,0,1024,640);
        gradient.addColorStop(0,'#151b29'); gradient.addColorStop(1,'#241a2c');
        gctx.fillStyle = gradient; gctx.fillRect(0,0,1024,640);
        gctx.fillStyle = '#cfae74'; gctx.fillRect(64,68,894,3);
        gctx.font = '700 38px Arial'; gctx.fillStyle = '#ead0a6';
        gctx.fillText('CINEVERSE / MAKING OF',64,136);
        gctx.font = '800 77px Arial'; gctx.fillStyle = '#fff4e5';
        gctx.fillText('3D GRAPHICS',64,250);
        gctx.font = '500 31px Arial'; gctx.fillStyle = '#ede3d8';
        gctx.fillText('MODELING  /  LIGHTING  /  MATERIALS',64,351);
        gctx.fillText('CAMERA  /  ANIMATION  /  INTERACTION',64,409);
        gctx.fillStyle = '#d0b486'; gctx.fillRect(64,469,894,2);
        gctx.font = '700 32px Arial'; gctx.fillStyle = '#f5dcac';
        gctx.fillText('E  |  CINEVERSE 제작 갤러리',64,544);
    }
    const galleryTex = new THREE.CanvasTexture(galleryCanvas);
    galleryTex.colorSpace = THREE.SRGBColorSpace;
    const galleryFace = new THREE.Mesh(
        new THREE.PlaneGeometry(3.82, 2.36),
        new THREE.MeshBasicMaterial({ map: galleryTex, toneMapped: false, side: THREE.DoubleSide })
    );
    galleryFace.name = 'Lobby making-of project gallery display';
    galleryFace.position.z = .084;
    galleryWall.add(galleryFace);
    const galleryLamp = new THREE.SpotLight('#ffe9c5', 5.1, 7.5, Math.PI / 5, .66, 2);
    galleryLamp.position.set(x - 8.25, 6.35, z + 2.7);
    galleryLamp.target.position.set(x - 8.2, 4.05, z + .24);
    lobby.add(galleryLamp, galleryLamp.target);
    lobby.userData.projectGallerySpot = { x: x - 8.2, z: z + 2.2, label: 'E · CINEVERSE 제작 갤러리' };

    // 영화관 경계
    addCollision(0, -20.5, 48.6, 0.6, 10);
    addCollision(-24, -0.5, 0.6, 42, 10);
    addCollision(24, -0.5, 0.6, 42, 10);

    // ============================================================
    // 실시간 업데이트
    // ============================================================

    // The public lobby controller must expose the rendered group's shared
    // metadata. main.js reads these collections when developer settings toggle
    // lobby guests and staff; returning only update() caused startup to crash.
    return {
        group: lobby,
        userData: lobby.userData,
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

            // The rear screening entrance opens automatically as the player approaches.
            // Hysteresis avoids flickering when the player stands near the trigger edge.
            const screeningDistance = player ? Math.hypot(
                player.pos.x - CINEMA_SCREENING_ENTRANCE.x,
                player.pos.z - CINEMA_SCREENING_ENTRANCE.z) : Infinity;
            if (screeningDistance < 5.4) screeningDoorWanted = true;
            else if (screeningDistance > 6.6) screeningDoorWanted = false;
            screeningDoorOpen = THREE.MathUtils.damp(screeningDoorOpen,
                screeningDoorWanted ? 1 : 0, 5.2, dt);
            const slide = THREE.MathUtils.smoothstep(screeningDoorOpen, 0, 1) * 2.55;
            for (const panel of screeningPanels) panel.group.position.x = panel.side * slide;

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

            for (const guest of loungeGuests) {
                guest.group.rotation.y = guest.seat.yaw;
                if (guest.torso) {
                    guest.torso.rotation.z = Math.sin(time * .67 + guest.seed) * .012;
                }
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
