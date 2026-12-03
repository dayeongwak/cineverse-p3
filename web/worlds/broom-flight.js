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
    let landingDenied = false;
    let speed = 0;
    let yaw = 0;
    let area;
    let obstacles;

    const start = new THREE.Vector3();
    const previous = new THREE.Vector3();
    const wanted = new THREE.Vector3();
    // Landing must never replay the whole flight path or teleport to take-off.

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

        get landingBlocked() {
            return landingDenied;
        },

        start(room) {
            area = room.area;
            obstacles = room.colliders;

            start.copy(player.pos);
            yaw = player.obj.rotation.y;
            speed = 0;

            landing = false;
            landingDenied = false;
            active = true;
            broom.visible = true;
        },

        land() {
            if (!active) return false;
            if (landing) return true;

            // The player's feet must have a clear patch of ground below.
            // If a building or a rail is below, stay in flight instead of
            // sliding or warping horizontally to a different location.
            const groundPosition = new THREE.Vector3(player.pos.x, start.y, player.pos.z);
            if (blocked(groundPosition)) {
                landingDenied = true;
                return false;
            }

            landingDenied = false;
            speed = 0;
            landing = true;
            return true;
        },

        stop() {
            // Never snap the player to the take-off coordinates.
            // Room transitions set their own safe arrival position.
            active = false;
            landing = false;
            landingDenied = false;
            broom.visible = false;
            speed = 0;
        },

        update(dt, keys) {
            if (landing) {
                // Smooth vertical descent at the current XZ position.
                // No reversed-path autopilot and no take-off teleport.
                const ground = start.y;
                player.pos.y = Math.max(ground, player.pos.y - Math.max(0, dt) * 3.5);
                if (player.pos.y <= ground + 0.0001) {
                    player.pos.y = ground;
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

            if (landingDenied && !blocked(new THREE.Vector3(player.pos.x, start.y, player.pos.z))) {
                landingDenied = false;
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