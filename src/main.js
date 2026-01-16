import './style.css';
import * as THREE from 'three';
import { ThreeEngine } from './engine/ThreeEngine';
import { BalloonManager } from './engine/BalloonManager';
import { HandTracker } from './engine/HandTracker';
import confetti from 'canvas-confetti';

// Reliable Web Audio Synthesizer
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const playSound = (type) => {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === 'pop') {
    osc.frequency.setValueAtTime(400, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  } else if (type === 'start') {
    osc.frequency.setValueAtTime(100, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.5);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
  } else if (type === 'end') {
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.8);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.8);
  } else if (type === 'swipe') {
    const bufferSize = audioCtx.sampleRate * 0.1; // 0.1s
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1000;
    noise.connect(noiseFilter);

    const noiseGain = audioCtx.createGain();
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);

    noiseGain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);

    noise.start();
  }
};

class GameApp {
  constructor() {
    this.gameState = 'LOADING';
    this.score = 0;
    this.score = 0;
    this.lives = 3;
    this.combo = 0;
    this.lastPopTime = 0;
    this.needleTrails = [];
    this.trailCount = 8;
    this.bladePosition = new THREE.Vector3();
    this.lastBladePosition = new THREE.Vector3();
    this.bladeVelocity = 0;

    this.init();
  }

  async init() {
    // Engine setup
    this.engine = new ThreeEngine('canvas-container');
    this.balloonManager = new BalloonManager(this.engine, () => this.handleMiss());

    // Blade (Visual guide for hand)
    this.blade = this.createBlade();
    this.engine.scene.add(this.blade);

    // Tracker setup
    this.tracker = new HandTracker(
      document.getElementById('input-video'),
      document.getElementById('tracking-canvas'),
      (pos) => this.onHandMove(pos)
    );

    this.setupUIListeners();
    this.showMainMenu();
    this.updateLoadingStatus('Sharpening Blade...');

    // Start engine loop
    this.engine.render(() => this.tick());
  }

  createBlade() {
    const group = new THREE.Group();

    // Handle
    const handleGeom = new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
    const handle = new THREE.Mesh(handleGeom, handleMat);
    handle.position.y = -0.3;
    group.add(handle);

    // Blade
    const bladeGeom = new THREE.BoxGeometry(0.08, 1.5, 0.02);
    // Tip taper
    const positionAttribute = bladeGeom.attributes.position;
    // Just a simple box for now, maybe taper later if needed

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x00f2ff,
      emissiveIntensity: 2,
      metalness: 0.8,
      roughness: 0.2
    });
    const blade = new THREE.Mesh(bladeGeom, bladeMat);
    blade.position.y = 0.75; // Sit on top of handle
    group.add(blade);

    // Glow Light
    const light = new THREE.PointLight(0x00f2ff, 1, 4);
    light.position.y = 0.5;
    group.add(light);

    // Rotate to point somewhat forward/up
    group.rotation.x = Math.PI / 4;

    return group;
  }

  setupUIListeners() {
    document.getElementById('start-btn').addEventListener('click', () => this.startGame());
    document.getElementById('restart-btn').addEventListener('click', () => this.startGame());
    document.getElementById('menu-btn').addEventListener('click', () => this.showMainMenu());
  }

  async startGame() {
    this.score = 0;
    this.lives = 3;
    this.gameState = 'PLAYING';
    this.balloonManager.clear();

    document.getElementById('lives-val').textContent = '❤️❤️❤️';

    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('game-over').classList.add('hidden');
    document.getElementById('game-ui').classList.remove('hidden');

    playSound('start');

    // Start camera/tracking
    await this.tracker.start();

    // Start camera/tracking
    await this.tracker.start();
  }

  endGame() {
    this.gameState = 'GAME_OVER';
    playSound('end');

    document.getElementById('game-ui').classList.add('hidden');
    document.getElementById('game-over').classList.remove('hidden');
    document.getElementById('final-score').textContent = this.score;

    const precision = this.score > 0 ? 88 : 0; // Placeholder for real stats
    document.getElementById('final-precision').textContent = precision + '%';

    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
  }

  showMainMenu() {
    this.gameState = 'MENU';
    document.getElementById('loading-screen').classList.add('hidden');
    document.getElementById('game-over').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
  }

  updateLoadingStatus(msg) {
    const el = document.getElementById('loader-status');
    if (el) el.textContent = msg;
    const progress = document.getElementById('progress-fill');
    if (progress) progress.style.width = '100%';
  }

  onHandMove(pos) {
    if (this.gameState !== 'PLAYING') return;

    // Map tracker -1,1 to 3D world space
    // Trackers X is -1 to 1 (left to right) -> Map to Scene X -8 to 8
    // Trackers Y is -1 to 1 (top to bottom) -> Map to Scene Y -2 to 8

    // MIRRORED X: Invert pos.x to feel like a mirror
    const mirroredX = (pos.x * -1);

    const targetX = mirroredX * 15;
    const targetY = pos.y * 10 + 5;

    // Create ghost/trail before moving
    this.createTrail(this.blade.position.clone());

    // Store last pos
    this.lastBladePosition.copy(this.blade.position);

    // Smooth movement
    this.blade.position.x += (targetX - this.blade.position.x) * 0.2; // Slightly faster for swipes
    this.blade.position.y += (targetY - this.blade.position.y) * 0.2;
    this.blade.position.z = 0;

    // Calculate Velocity
    const dist = this.blade.position.distanceTo(this.lastBladePosition);
    this.bladeVelocity = dist; // Per frame distance

    // Rotate blade based on movement (Dynamic Slicing)
    const deltaX = this.blade.position.x - this.lastBladePosition.x;
    const deltaY = this.blade.position.y - this.lastBladePosition.y;
    if (Math.abs(deltaX) > 0.01 || Math.abs(deltaY) > 0.01) {
      const angle = Math.atan2(deltaY, deltaX);
      // Soft rotation towards movement direction
      this.blade.rotation.z = angle - Math.PI / 2;
    }

    // Audio Feedback for Swipes
    if (this.bladeVelocity > 0.3) {
      // Limit swipe sound frequency
      const now = Date.now();
      if (!this.lastSwipeTime || now - this.lastSwipeTime > 200) {
        playSound('swipe');
        this.lastSwipeTime = now;
      }
    }

    // Collision check with Velocity
    const results = this.balloonManager.checkCollisions(this.blade.position, this.bladeVelocity);
    if (results.score !== 0) {
      this.handlePops(results);
    }
  }

  handlePops(results) {
    this.score += results.score;
    document.getElementById('score-val').textContent = this.score.toString().padStart(4, '0');
    playSound('pop');

    // Simple combo logic
    const now = Date.now();
    if (now - this.lastPopTime < 1000) {
      this.combo++;
      if (this.combo > 1) {
        const comboText = document.getElementById('combo-text');
        comboText.textContent = `COMBO x${this.combo}!`;
        comboText.classList.remove('hidden');
        setTimeout(() => comboText.classList.add('hidden'), 1000);
      }
    } else {
      this.combo = 0;
    }
    this.lastPopTime = now;
  }

  handleMiss() {
    if (this.gameState !== 'PLAYING') return;
    this.lives--;

    // Update Hearts
    let hearts = '';
    for (let i = 0; i < this.lives; i++) hearts += '❤️';
    document.getElementById('lives-val').textContent = hearts;

    // playSound('miss'); // Could add a miss sound
    if (this.lives <= 0) {
      this.endGame();
    }
  }

  createTrail(pos) {
    const geom = new THREE.ConeGeometry(0.1, 0.4, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x00f2ff,
      transparent: true,
      opacity: 0.5,
      emissive: 0x00f2ff,
      emissiveIntensity: 1
    });
    const trail = new THREE.Mesh(geom, mat);
    trail.position.copy(pos);
    trail.rotation.x = Math.PI / 2;

    this.engine.scene.add(trail);
    this.needleTrails.push({ mesh: trail, life: 1.0 });
  }

  updateTrails() {
    for (let i = this.needleTrails.length - 1; i >= 0; i--) {
      const t = this.needleTrails[i];
      t.life -= 0.1; // Fades out in 10 frames
      t.mesh.material.opacity = t.life * 0.5;
      t.mesh.scale.multiplyScalar(0.9);

      if (t.life <= 0) {
        this.engine.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        t.mesh.material.dispose();
        this.needleTrails.splice(i, 1);
      }
    }
  }

  tick() {
    const time = performance.now();
    this.updateTrails();
    if (this.gameState === 'PLAYING') {
      this.balloonManager.update(time);
    }
  }
}

// Start App
window.addEventListener('load', () => {
  new GameApp();
});

