import * as THREE from 'three';

export function createBroomFlight(player) {
    const broom = new THREE.Group();
    broom.name = 'Flying broom';

    const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.045, 2.1, 12),
        new THREE.MeshStandardMaterial({
            color: '#795032',
        })
    );

    handle.rotation.x = Math.PI / 2;
    broom.add(handle);

    const brush = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.85, 16),
        new THREE.MeshStandardMaterial({
            color: '#bc8946',
            roughness: 0.95,
        })
    );

    brush.rotation.x = Math.PI / 2;
    brush.position.z = -0.9;
    broom.add(brush);

    broom.position.y = 0.48;
    broom.visible = false;
    player.obj.add(broom);

    let active = false;
    let landing = false;
    let speed = 0;
    let yaw = 0;
    let area;
    let obstacles;

    const start = new THREE.Vector3();
    const previous = new THREE.Vector3();
    const wanted = new THREE.Vector3();
    const route = [];

    function blocked(position) {
        return obstacles.some(collider => {
            if (position.y > (collider.height ?? 20) + 0.5) {
                return false;
            }

            if (collider.type === 'circle') {
                return Math.hypot(
                    position.x - collider.c[0],
                    position.z - collider.c[1]
                ) < collider.r + 0.55;
            }

            return (
                position.x > collider.lo[0] - 0.55 &&
                position.x < collider.hi[0] + 0.55 &&
                position.z > collider.lo[1] - 0.55 &&
                position.z < collider.hi[1] + 0.55
            );
        });
    }

    return {
        get active() {
            return active;
        },

        start(room) {
            area = room.area;
            obstacles = room.colliders;

            start.copy(player.pos);
            yaw = player.obj.rotation.y;
            speed = 0;

            route.length = 0;
            route.push(start.clone());

            landing = false;
            active = true;
            broom.visible = true;
        },

        land() {
            landing = true;
        },

        stop() {
            if (active) {
                player.pos.copy(start);
            }

            active = false;
            landing = false;
            broom.visible = false;
            speed = 0;
        },

        update(dt, keys) {
            if (landing) {
                let travel = 10 * dt;

                while (route.length && travel > 0) {
                    const target = route[route.length - 1];
                    const gap = player.pos.distanceTo(target);

                    if (gap <= travel) {
                        player.pos.copy(target);
                        route.pop();
                        travel -= gap;
                    } else {
                        player.pos.lerp(target, travel / gap);
                        travel = 0;
                    }
                }

                if (!route.length) {
                    this.stop();
                    return true;
                }

                return false;
            }

            previous.copy(player.pos);

            const forward =
                Number(keys.has('KeyW') || keys.has('ArrowUp')) -
                Number(keys.has('KeyS') || keys.has('ArrowDown'));

            const turn =
                Number(keys.has('KeyA') || keys.has('ArrowLeft')) -
                Number(keys.has('KeyD') || keys.has('ArrowRight'));

            yaw += turn * 1.5 * dt;

            const accelerating =
                keys.has('ShiftLeft') || keys.has('ShiftRight');

            speed = THREE.MathUtils.damp(
                speed,
                forward * (accelerating ? 9 : 5),
                3,
                dt
            );

            player.pos.x += Math.sin(yaw) * speed * dt;
            player.pos.z += Math.cos(yaw) * speed * dt;

            const lift =
                Number(keys.has('Space')) -
                Number(keys.has('KeyQ'));

            player.pos.y = THREE.MathUtils.clamp(
                player.pos.y + (player.pos.y < 1.4 ? 2 : lift * 3) * dt,
                0,
                18
            );

            player.pos.x = THREE.MathUtils.clamp(
                player.pos.x,
                -area.width / 2 + 1,
                area.width / 2 - 1
            );

            player.pos.z = THREE.MathUtils.clamp(
                player.pos.z,
                -area.depth / 2 + 1,
                area.depth / 2 - 1
            );

            if (blocked(player.pos)) {
                player.pos.copy(previous);
                speed = 0;
            }

            if (
                player.pos.distanceToSquared(route[route.length - 1]) > 0.01
            ) {
                route.push(player.pos.clone());
            }

            player.obj.rotation.y = yaw;

            broom.rotation.z = THREE.MathUtils.damp(
                broom.rotation.z,
                -turn * 0.15,
                5,
                dt
            );

            return false;
        },

        camera(camera) {
            wanted.copy(player.pos).add(
                new THREE.Vector3(
                    -Math.sin(yaw) * 6,
                    3,
                    -Math.cos(yaw) * 6
                )
            );

            camera.position.lerp(wanted, 0.12);

            camera.lookAt(
                player.pos.x,
                player.pos.y + 1,
                player.pos.z
            );
        },
    };
}