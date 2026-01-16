import * as THREE from 'three';

export class Fruit {
    constructor(scene, type = 'APPLE') {
        this.scene = scene;
        this.type = type;
        this.isPopped = false;

        // Physics
        this.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.15, // Drift X
            0.35 + Math.random() * 0.1,   // Toss Up Y
            (Math.random() - 0.5) * 0.1   // Drift Z
        );
        this.gravity = -0.01;
        this.rotationSpeed = new THREE.Vector3(
            Math.random() * 0.2,
            Math.random() * 0.2,
            Math.random() * 0.2
        );

        this.mesh = this.createFruitMesh();

        // Spawn at bottom
        this.mesh.position.set(
            (Math.random() - 0.5) * 10,
            -15,
            0
        );

        this.scene.add(this.mesh);
    }

    createFruitMesh() {
        let geometry, material, color;

        if (this.type === 'APPLE') {
            geometry = new THREE.SphereGeometry(1, 32, 16);
            color = 0xff0033; // Red
        } else if (this.type === 'ORANGE') {
            geometry = new THREE.SphereGeometry(1, 32, 16);
            color = 0xffa500; // Orange
        } else if (this.type === 'LEMON') {
            geometry = new THREE.SphereGeometry(1, 32, 16);
            geometry.scale(1, 1.2, 1); // Oval
            color = 0xffff00; // Yellow
        } else { // MELON
            geometry = new THREE.SphereGeometry(1.2, 32, 16);
            color = 0x00ff00; // Green
        }

        material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.2,
            metalness: 0.1
        });

        const mesh = new THREE.Mesh(geometry, material);
        return mesh;
    }

    update() {
        if (this.isPopped) {
            this.destroy();
            return 'popped';
        }

        // Apply Gravity
        this.velocity.y += this.gravity;
        this.mesh.position.add(this.velocity);

        // Apply Rotation
        this.mesh.rotation.x += this.rotationSpeed.x;
        this.mesh.rotation.y += this.rotationSpeed.y;

        // Check bounds
        if (this.mesh.position.y < -20) {
            this.destroy();
            return 'missed';
        }
        return 'active';
    }

    pop() {
        this.isPopped = true;
    }

    destroy() {
        this.scene.remove(this.mesh);
        if (this.mesh.geometry) this.mesh.geometry.dispose();
        if (this.mesh.material) this.mesh.material.dispose();
    }
}

export class FruitManager {
    constructor(engine, onMiss) {
        this.engine = engine;
        this.scene = engine.scene;
        this.fruits = [];
        this.spawnRate = 1000;
        this.lastSpawn = 0;
        this.onMiss = onMiss;
    }

    update(time) {
        if (time - this.lastSpawn > this.spawnRate) {
            this.spawnFruit();
            this.lastSpawn = time;
            // Gradually increase difficulty
            if (this.spawnRate > 500) this.spawnRate -= 10;
        }

        // Filter out dead fruits and handle misses
        this.fruits = this.fruits.filter(fruit => {
            const status = fruit.update();
            if (status === 'missed') {
                if (this.onMiss) this.onMiss();
                return false;
            }
            return status === 'active';
        });
    }

    spawnFruit() {
        const types = ['APPLE', 'ORANGE', 'LEMON', 'MELON'];
        const type = types[Math.floor(Math.random() * types.length)];
        const fruit = new Fruit(this.scene, type);
        this.fruits.push(fruit);
    }

    checkCollisions(bladePos, bladeVelocity) {
        let results = { score: 0 };
        const SLICE_THRESHOLD = 0.1;

        this.fruits.forEach(fruit => {
            if (fruit.isPopped) return;

            const dist = fruit.mesh.position.distanceTo(bladePos);

            if (dist < 1.5) {
                if (bladeVelocity > SLICE_THRESHOLD) {
                    fruit.pop();
                    this.engine.createExplosion(fruit.mesh.position, fruit.mesh.material.color);
                    results.score += 10;
                } else {
                    // Push fruit slightly
                    const pushDir = fruit.mesh.position.clone().sub(bladePos).normalize().multiplyScalar(0.1);
                    fruit.mesh.position.add(pushDir);
                    fruit.velocity.add(pushDir.multiplyScalar(0.05)); // Add some impact to velocity
                }
            }
        });
        return results;
    }

    clear() {
        this.fruits.forEach(f => f.destroy());
        this.fruits = [];
        this.spawnRate = 1200;
    }
}
