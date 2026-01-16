import * as THREE from 'three';

export class Balloon {
    constructor(scene, color, type = 'NORMAL') {
        this.scene = scene;
        this.type = type;

        if (type === 'GOLD') {
            this.color = new THREE.Color(0xffd700);
        } else if (type === 'BOMB') {
            this.color = new THREE.Color(0x333333);
        } else {
            this.color = color || new THREE.Color().setHSL(Math.random(), 0.7, 0.5);
        }

        this.mesh = this.createBalloonMesh();
        this.mesh.position.set(
            THREE.MathUtils.randFloatSpread(15),
            -15,
            0 // Align with needle on Z-plane
        );

        this.speed = (0.05 + Math.random() * 0.05) * (type === 'GOLD' ? 2 : 1);
        this.wobble = Math.random() * Math.PI * 2;
        this.isPopped = false;

        this.scene.add(this.mesh);
    }

    createBalloonMesh() {
        const group = new THREE.Group();

        // Balloon body (Egg shape)
        const geometry = new THREE.SphereGeometry(1, 32, 16);
        geometry.scale(0.8, 1, 0.8);

        const material = new THREE.MeshStandardMaterial({
            color: this.color,
            roughness: 0.1,
            metalness: 0.2,
            transparent: true,
            opacity: 0.9
        });

        const body = new THREE.Mesh(geometry, material);
        group.add(body);

        // Knot
        const knotGeom = new THREE.ConeGeometry(0.15, 0.2, 8);
        const knot = new THREE.Mesh(knotGeom, material);
        knot.position.y = -1;
        knot.rotation.x = Math.PI;
        group.add(knot);

        // String
        const stringLine = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.01, 0.01, 2, 8)),
            new THREE.LineBasicMaterial({ color: 0xffffff })
        );
        stringLine.position.y = -2;
        group.add(stringLine);

        return group;
    }

    update() {
        if (this.isPopped) {
            this.mesh.scale.multiplyScalar(0.8);
            if (this.mesh.scale.x < 0.1) {
                this.destroy();
                return 'popped';
            }
            return 'active';
        }

        this.mesh.position.y += this.speed;
        this.wobble += 0.05;
        this.mesh.position.x += Math.sin(this.wobble) * 0.02;

        // Check if out of bounds (Floated off TOP)
        if (this.mesh.position.y > 15) {
            this.destroy();
            return 'missed';
        }
        return 'active';
    }

    pop() {
        this.isPopped = true;
        // We could add a pop sound here or trigger particles
    }

    destroy() {
        this.scene.remove(this.mesh);
        this.mesh.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
    }
}

export class BalloonManager {
    constructor(engine, onMiss) {
        this.engine = engine;
        this.scene = engine.scene;
        this.balloons = [];
        this.spawnRate = 1200;
        this.lastSpawn = 0;
        this.onMiss = onMiss;
    }

    update(time) {
        if (time - this.lastSpawn > this.spawnRate) {
            this.spawnBalloon();
            this.lastSpawn = time;
        }

        this.balloons = this.balloons.filter(balloon => {
            const status = balloon.update();
            if (status === 'missed') {
                if (this.onMiss) this.onMiss();
                return false;
            }
            return status !== 'popped';
        });
    }

    spawnBalloon() {
        const rand = Math.random();
        let type = 'NORMAL';
        if (rand > 0.95) type = 'GOLD';
        else if (rand > 0.85) type = 'BOMB';

        const balloon = new Balloon(this.scene, null, type);
        this.balloons.push(balloon);
    }

    checkCollisions(bladePos, bladeVelocity) {
        let results = { score: 0, type: 'NONE' };
        const SLICE_THRESHOLD = 0.1; // Minimum speed to pop

        this.balloons.forEach(balloon => {
            if (balloon.isPopped) return;

            const dist = balloon.mesh.position.distanceTo(bladePos);

            // Hit box
            if (dist < 1.5) {
                // Must be moving fast enough to slice!
                if (bladeVelocity > SLICE_THRESHOLD) {
                    balloon.pop();
                    this.engine.createExplosion(balloon.mesh.position, balloon.color);

                    if (balloon.type === 'GOLD') results.score += 50;
                    else if (balloon.type === 'BOMB') results.score -= 30;
                    else results.score += 10;

                    results.type = balloon.type;
                } else {
                    // Push balloon slightly if not fast enough (visual feedback)
                    const pushDir = balloon.mesh.position.clone().sub(bladePos).normalize().multiplyScalar(0.1);
                    balloon.mesh.position.add(pushDir);
                }
            }
        });
        return results;
    }

    clear() {
        this.balloons.forEach(b => b.destroy());
        this.balloons = [];
    }
}
