import * as THREE from 'three';

export class ThreeEngine {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a001a); // Deep purple/blue

        // Add Fog for atmosphere
        this.scene.fog = new THREE.FogExp2(0x0a001a, 0.05);

        this.camera = new THREE.PerspectiveCamera(75, this.width / this.height, 0.1, 1000);
        this.camera.position.z = 10;
        this.camera.position.y = 5;

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        this.initLights();
        this.addBackgroundEnvironment();

        this.particles = [];

        window.addEventListener('resize', () => this.onWindowResize());
    }

    createExplosion(position, color) {
        const particleCount = 20;
        const geometry = new THREE.SphereGeometry(0.05, 8, 8);
        const material = new THREE.MeshBasicMaterial({ color: color });

        for (let i = 0; i < particleCount; i++) {
            const particle = new THREE.Mesh(geometry, material);
            particle.position.copy(position);

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 0.4,
                (Math.random() - 0.5) * 0.4,
                (Math.random() - 0.5) * 0.4
            );

            this.particles.push({
                mesh: particle,
                velocity: velocity,
                life: 1.0
            });

            this.scene.add(particle);
        }
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.mesh.position.add(p.velocity);
            p.life -= 0.02;
            p.mesh.scale.set(p.life, p.life, p.life);

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }

    initLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xff007a, 2);
        pointLight.position.set(5, 5, 5);
        this.scene.add(pointLight);

        const blueLight = new THREE.PointLight(0x00f2ff, 1.5);
        blueLight.position.set(-5, 5, 5);
        this.scene.add(blueLight);

        const floorLight = new THREE.SpotLight(0xffffff, 0.5);
        floorLight.position.set(0, 10, 0);
        this.scene.add(floorLight);
    }

    addBackgroundEnvironment() {
        // Grid helper for the floor
        const gridHelper = new THREE.GridHelper(100, 50, 0x333333, 0x111111);
        gridHelper.position.y = -5;
        this.scene.add(gridHelper);

        // Some floating particles in background
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        for (let i = 0; i < 1000; i++) {
            vertices.push(
                THREE.MathUtils.randFloatSpread(100),
                THREE.MathUtils.randFloatSpread(100),
                THREE.MathUtils.randFloatSpread(100)
            );
        }
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        const material = new THREE.PointsMaterial({ color: 0x555555, size: 0.1 });
        const points = new THREE.Points(geometry, material);
        this.scene.add(points);
    }

    onWindowResize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.width, this.height);
    }

    render(callback) {
        const animate = () => {
            requestAnimationFrame(animate);
            this.updateParticles();
            if (callback) callback();
            this.renderer.render(this.scene, this.camera);
        };
        animate();
    }
}
