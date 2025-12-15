/**
 * 🎈 Balloon Pop Game - Full Body VS Edition!
 * 2 Players compete side-by-side using one camera!
 */

// ===== Configuration =====
const CONFIG = {
    gameDuration: 60,
    balloonSpawnRate: 800,
    balloonSpeed: { min: 1.5, max: 3.5 },
    balloonSize: { min: 40, max: 75 },
    maxBalloonsPerSide: 10,
    comboTimeout: 1500,
    pointsPerPop: 10,
    colors: [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
        '#DDA0DD', '#FF8C42', '#98D8C8', '#F7DC6F', '#BB8FCE'
    ]
};

// MediaPipe Pose landmark indices
const LANDMARKS = {
    nose: 0,
    leftWrist: 15, rightWrist: 16,
    leftElbow: 13, rightElbow: 14,
    leftShoulder: 11, rightShoulder: 12,
    leftHip: 23, rightHip: 24,
    leftKnee: 25, rightKnee: 26,
    leftAnkle: 27, rightAnkle: 28
};

// ===== Game State =====
const gameState = {
    mode: null,
    isPlaying: false,
    timeLeft: CONFIG.gameDuration,
    p1: { score: 0, combo: 1, lastPopTime: 0 },
    p2: { score: 0, combo: 1, lastPopTime: 0 },
    highScore: parseInt(localStorage.getItem('balloonHighScore') || '0')
};

// ===== Balloon Class =====
class Balloon {
    constructor(side, canvasW, canvasH) {
        this.side = side; // 'left' or 'right' or null (solo)
        this.size = CONFIG.balloonSize.min + Math.random() * (CONFIG.balloonSize.max - CONFIG.balloonSize.min);

        const halfW = canvasW / 2;
        if (side === 'left') {
            this.x = 50 + Math.random() * (halfW - 100);
        } else if (side === 'right') {
            this.x = halfW + 50 + Math.random() * (halfW - 100);
        } else {
            this.x = 50 + Math.random() * (canvasW - 100);
        }

        this.y = canvasH + this.size;
        this.speed = CONFIG.balloonSpeed.min + Math.random() * (CONFIG.balloonSpeed.max - CONFIG.balloonSpeed.min);
        this.color = CONFIG.colors[Math.floor(Math.random() * CONFIG.colors.length)];
        this.wobble = Math.random() * Math.PI * 2;
        this.wobbleSpeed = 0.03 + Math.random() * 0.02;
        this.wobbleAmt = 0.8 + Math.random() * 1.2;
        this.popped = false;
        this.popAnim = 0;
        this.stringLen = 20 + Math.random() * 15;
    }

    update() {
        if (this.popped) {
            this.popAnim += 0.15;
            return this.popAnim < 1;
        }
        this.y -= this.speed;
        this.wobble += this.wobbleSpeed;
        this.x += Math.sin(this.wobble) * this.wobbleAmt;
        return this.y > -this.size - 20;
    }

    draw(ctx) {
        ctx.save();

        if (this.popped) {
            // Pop burst effect
            ctx.globalAlpha = 1 - this.popAnim;
            ctx.translate(this.x, this.y);
            const scale = 1 + this.popAnim * 1.5;
            ctx.scale(scale, scale);

            for (let i = 0; i < 8; i++) {
                const ang = (i / 8) * Math.PI * 2;
                const d = this.popAnim * this.size * 0.6;
                ctx.beginPath();
                ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d, 5 * (1 - this.popAnim), 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.fill();
            }
            ctx.restore();
            return;
        }

        // String
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + this.size * 0.4);
        ctx.quadraticCurveTo(this.x + Math.sin(this.wobble * 2) * 4, this.y + this.size * 0.4 + this.stringLen / 2, this.x, this.y + this.size * 0.4 + this.stringLen);
        ctx.stroke();

        // Balloon body
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.size * 0.4, this.size * 0.45, 0, 0, Math.PI * 2);

        const grad = ctx.createRadialGradient(this.x - this.size * 0.1, this.y - this.size * 0.1, 0, this.x, this.y, this.size * 0.45);
        grad.addColorStop(0, this.lighten(this.color, 50));
        grad.addColorStop(0.6, this.color);
        grad.addColorStop(1, this.darken(this.color, 30));
        ctx.fillStyle = grad;
        ctx.fill();

        // Shine
        ctx.beginPath();
        ctx.ellipse(this.x - this.size * 0.1, this.y - this.size * 0.12, this.size * 0.07, this.size * 0.1, -0.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fill();

        // Knot
        ctx.beginPath();
        ctx.moveTo(this.x - 3, this.y + this.size * 0.36);
        ctx.lineTo(this.x, this.y + this.size * 0.44);
        ctx.lineTo(this.x + 3, this.y + this.size * 0.36);
        ctx.closePath();
        ctx.fillStyle = this.darken(this.color, 40);
        ctx.fill();

        ctx.restore();
    }

    hitTest(x, y, r = 25) {
        if (this.popped) return false;
        const dx = x - this.x, dy = y - this.y;
        return Math.sqrt(dx * dx + dy * dy) < this.size * 0.4 + r;
    }

    pop() {
        if (this.popped) return false;
        this.popped = true;
        return true;
    }

    lighten(c, p) {
        const n = parseInt(c.slice(1), 16);
        const R = Math.min(255, (n >> 16) + Math.round(2.55 * p));
        const G = Math.min(255, ((n >> 8) & 0xFF) + Math.round(2.55 * p));
        const B = Math.min(255, (n & 0xFF) + Math.round(2.55 * p));
        return `rgb(${R},${G},${B})`;
    }

    darken(c, p) {
        const n = parseInt(c.slice(1), 16);
        const R = Math.max(0, (n >> 16) - Math.round(2.55 * p));
        const G = Math.max(0, ((n >> 8) & 0xFF) - Math.round(2.55 * p));
        const B = Math.max(0, (n & 0xFF) - Math.round(2.55 * p));
        return `rgb(${R},${G},${B})`;
    }
}

// ===== Particle =====
class Particle {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color;
        this.size = 3 + Math.random() * 5;
        this.vx = (Math.random() - 0.5) * 10;
        this.vy = (Math.random() - 0.5) * 10 - 3;
        this.gravity = 0.35;
        this.life = 1;
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        this.vy += this.gravity;
        this.life -= 0.025;
        return this.life > 0;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.restore();
    }
}

// ===== Score Popup =====
class ScorePopup {
    constructor(x, y, pts, combo, color) {
        this.x = x; this.y = y; this.pts = pts; this.combo = combo; this.color = color;
        this.life = 1; this.vy = -2;
    }
    update() {
        this.y += this.vy; this.vy += 0.08; this.life -= 0.02;
        return this.life > 0;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.font = `bold ${18 + this.combo * 2}px Fredoka`;
        ctx.textAlign = 'center';
        ctx.fillStyle = this.color;
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 6;
        ctx.fillText(`+${this.pts}`, this.x, this.y);
        if (this.combo > 1) {
            ctx.font = '12px Fredoka';
            ctx.fillText(`x${this.combo}`, this.x, this.y + 16);
        }
        ctx.restore();
    }
}

// ===== Main Game =====
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.video = document.getElementById('video-feed');
        this.poseCanvas = document.getElementById('pose-canvas');
        this.poseCtx = this.poseCanvas.getContext('2d');

        this.startScreen = document.getElementById('start-screen');
        this.gameContainer = document.getElementById('game-container');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.countdown = document.getElementById('countdown');

        // HUD
        this.scoreP1El = document.getElementById('score-p1');
        this.scoreP2El = document.getElementById('score-p2');
        this.timeEl = document.getElementById('time-value');
        this.hudP2 = document.getElementById('hud-p2');

        // Game over
        this.finalP1 = document.getElementById('final-p1');
        this.finalP2 = document.getElementById('final-p2');
        this.winnerEl = document.getElementById('winner-text');
        this.scoreCardP2 = document.getElementById('score-card-p2');

        // Objects
        this.balloons = [];
        this.particles = [];
        this.popups = [];

        // Body tracking points for each player
        this.p1Points = {}; // Points on left side of screen
        this.p2Points = {}; // Points on right side of screen

        // Pose detector
        this.pose = null;

        // Audio
        this.audioCtx = null;

        this.init();
    }

    async init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());

        document.getElementById('btn-solo').onclick = () => this.startMode('solo');
        document.getElementById('btn-vs').onclick = () => this.startMode('vs');
        document.getElementById('btn-restart').onclick = () => this.restart();
        document.getElementById('btn-menu').onclick = () => this.goMenu();

        // Mouse fallback
        this.canvas.addEventListener('mousemove', e => this.onMouse(e));
        this.canvas.addEventListener('click', e => this.onClick(e));

        this.initAudio();
        await this.loadPose();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.poseCanvas.width = 320;
        this.poseCanvas.height = 240;
    }

    initAudio() {
        try { this.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { }
    }

    playPop(pitch = 1) {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain); gain.connect(this.audioCtx.destination);
        osc.frequency.value = 280 + Math.random() * 180 * pitch;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.2, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);
        osc.start(); osc.stop(this.audioCtx.currentTime + 0.1);
    }

    async loadPose() {
        try {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js';
            script.crossOrigin = 'anonymous';
            await new Promise((res, rej) => { script.onload = res; script.onerror = rej; document.head.appendChild(script); });

            this.pose = new Pose({
                locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${f}`
            });
            this.pose.setOptions({ modelComplexity: 0, smoothLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
            this.pose.onResults(r => this.onPose(r));

            this.loadingOverlay.classList.add('hidden');
        } catch (e) {
            console.error('Pose load error:', e);
            this.loadingOverlay.classList.add('hidden');
        }
    }

    async startMode(mode) {
        gameState.mode = mode;

        // Setup UI
        this.hudP2.style.display = mode === 'vs' ? 'flex' : 'none';
        this.scoreCardP2.style.display = mode === 'vs' ? 'block' : 'none';

        this.startScreen.classList.add('hidden');
        this.gameContainer.classList.add('active');

        await this.startCamera();
        await this.showCountdown();
        this.startGame();
    }

    async startCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
            this.video.srcObject = stream;
            await this.video.play();
            this.detectLoop();
        } catch (e) {
            console.error('Camera error:', e);
        }
    }

    detectLoop() {
        if (!gameState.isPlaying || !this.pose) return;

        const detect = async () => {
            if (!gameState.isPlaying) return;
            try { await this.pose.send({ image: this.video }); } catch (e) { }
            requestAnimationFrame(detect);
        };
        detect();
    }

    onPose(results) {
        const ctx = this.poseCtx;
        ctx.clearRect(0, 0, this.poseCanvas.width, this.poseCanvas.height);

        if (!results.poseLandmarks) {
            this.p1Points = {}; this.p2Points = {};
            return;
        }

        const lm = results.poseLandmarks;
        const cw = this.canvas.width, ch = this.canvas.height;
        const midX = cw / 2;

        // Draw skeleton on preview
        this.drawPoseSkeleton(ctx, lm);

        // In VS mode, determine which player each body part belongs to based on X position
        // P1 = anyone on left half, P2 = anyone on right half
        // We use the nose/center of the body to determine which player

        if (gameState.mode === 'vs') {
            // Get center of detected body
            const nose = lm[LANDMARKS.nose];
            const bodyX = (1 - nose.x) * cw; // Mirror

            // Determine which player this body belongs to
            const player = bodyX < midX ? 'p1' : 'p2';
            const points = {};

            // Extract all body parts
            ['leftWrist', 'rightWrist', 'leftElbow', 'rightElbow', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle'].forEach(part => {
                const pt = lm[LANDMARKS[part]];
                if (pt.visibility > 0.5) {
                    points[part] = {
                        x: (1 - pt.x) * cw, // Mirror
                        y: pt.y * ch
                    };
                }
            });

            if (player === 'p1') {
                this.p1Points = points;
            } else {
                this.p2Points = points;
            }

            // Check collisions for the detected player
            this.checkCollisions(player === 'p1' ? 'p1' : 'p2', points);

        } else {
            // Solo mode - all points belong to P1 and can hit any balloon
            const points = {};
            ['leftWrist', 'rightWrist', 'leftElbow', 'rightElbow', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle'].forEach(part => {
                const pt = lm[LANDMARKS[part]];
                if (pt.visibility > 0.5) {
                    points[part] = {
                        x: (1 - pt.x) * cw,
                        y: pt.y * ch
                    };
                }
            });
            this.p1Points = points;
            this.checkCollisions('p1', points);
        }
    }

    drawPoseSkeleton(ctx, lm) {
        const w = this.poseCanvas.width, h = this.poseCanvas.height;

        // Connections
        const conns = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        conns.forEach(([a, b]) => {
            if (lm[a].visibility > 0.5 && lm[b].visibility > 0.5) {
                ctx.beginPath();
                ctx.moveTo((1 - lm[a].x) * w, lm[a].y * h);
                ctx.lineTo((1 - lm[b].x) * w, lm[b].y * h);
                ctx.stroke();
            }
        });

        ctx.fillStyle = '#fff';
        lm.forEach(p => {
            if (p.visibility > 0.5) {
                ctx.beginPath();
                ctx.arc((1 - p.x) * w, p.y * h, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    checkCollisions(player, points) {
        const cw = this.canvas.width;
        const midX = cw / 2;

        Object.values(points).forEach(pt => {
            const radius = 28;

            this.balloons.forEach(b => {
                // In VS mode, player can only pop balloons on their side
                if (gameState.mode === 'vs') {
                    if (player === 'p1' && b.side !== 'left') return;
                    if (player === 'p2' && b.side !== 'right') return;
                }

                if (b.hitTest(pt.x, pt.y, radius) && b.pop()) {
                    this.onPop(b, player, pt.x, pt.y);
                }
            });
        });
    }

    onPop(balloon, player, x, y) {
        const p = gameState[player];
        const now = Date.now();

        // Combo
        if (now - p.lastPopTime < CONFIG.comboTimeout) {
            p.combo = Math.min(p.combo + 1, 10);
        } else {
            p.combo = 1;
        }
        p.lastPopTime = now;

        // Score
        const pts = CONFIG.pointsPerPop * p.combo;
        p.score += pts;

        // Update HUD
        if (player === 'p1') this.scoreP1El.textContent = p.score;
        else this.scoreP2El.textContent = p.score;

        // Particles
        for (let i = 0; i < 10; i++) {
            this.particles.push(new Particle(balloon.x, balloon.y, balloon.color));
        }

        // Popup
        const color = player === 'p1' ? '#4ECDC4' : '#FF6B6B';
        this.popups.push(new ScorePopup(balloon.x, balloon.y, pts, p.combo, color));

        this.playPop(1 + p.combo * 0.08);
    }

    onMouse(e) {
        if (!gameState.isPlaying) return;
        const rect = this.canvas.getBoundingClientRect();
        this.p1Points = { mouse: { x: e.clientX - rect.left, y: e.clientY - rect.top } };
    }

    onClick(e) {
        if (!gameState.isPlaying) return;
        const rect = this.canvas.getBoundingClientRect();
        const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        this.checkCollisions('p1', { click: pt });
    }

    showCountdown() {
        return new Promise(res => {
            let n = 3;
            this.countdown.classList.add('active');

            const tick = () => {
                if (n > 0) {
                    this.countdown.textContent = n;
                    this.countdown.style.animation = 'none';
                    setTimeout(() => this.countdown.style.animation = 'countPulse 0.8s ease', 10);
                    n--;
                    setTimeout(tick, 800);
                } else {
                    this.countdown.textContent = 'GO!';
                    setTimeout(() => { this.countdown.classList.remove('active'); res(); }, 400);
                }
            };
            tick();
        });
    }

    spawnBalloon() {
        const cw = this.canvas.width, ch = this.canvas.height;

        if (gameState.mode === 'vs') {
            // Spawn on both sides
            if (this.balloons.filter(b => b.side === 'left' && !b.popped).length < CONFIG.maxBalloonsPerSide) {
                this.balloons.push(new Balloon('left', cw, ch));
            }
            if (this.balloons.filter(b => b.side === 'right' && !b.popped).length < CONFIG.maxBalloonsPerSide) {
                this.balloons.push(new Balloon('right', cw, ch));
            }
        } else {
            if (this.balloons.filter(b => !b.popped).length < CONFIG.maxBalloonsPerSide * 2) {
                this.balloons.push(new Balloon(null, cw, ch));
            }
        }
    }

    startGame() {
        gameState.isPlaying = true;
        gameState.timeLeft = CONFIG.gameDuration;
        gameState.p1 = { score: 0, combo: 1, lastPopTime: 0 };
        gameState.p2 = { score: 0, combo: 1, lastPopTime: 0 };

        this.balloons = [];
        this.particles = [];
        this.popups = [];
        this.p1Points = {};
        this.p2Points = {};

        this.scoreP1El.textContent = '0';
        this.scoreP2El.textContent = '0';
        this.timeEl.textContent = CONFIG.gameDuration;

        if (this.audioCtx?.state === 'suspended') this.audioCtx.resume();

        this.detectLoop();

        this.spawnInterval = setInterval(() => this.spawnBalloon(), CONFIG.balloonSpawnRate);

        // Initial spawn
        for (let i = 0; i < 5; i++) setTimeout(() => this.spawnBalloon(), i * 150);

        this.timerInterval = setInterval(() => {
            gameState.timeLeft--;
            this.timeEl.textContent = gameState.timeLeft;
            if (gameState.timeLeft <= 0) this.endGame();
        }, 1000);

        this.render();
    }

    endGame() {
        gameState.isPlaying = false;
        clearInterval(this.spawnInterval);
        clearInterval(this.timerInterval);

        if (this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(t => t.stop());
        }

        this.finalP1.textContent = gameState.p1.score;
        this.finalP2.textContent = gameState.p2.score;

        if (gameState.mode === 'vs') {
            if (gameState.p1.score > gameState.p2.score) {
                this.winnerEl.textContent = '🏆 PLAYER 1 WINS!';
                this.winnerEl.style.color = '#4ECDC4';
            } else if (gameState.p2.score > gameState.p1.score) {
                this.winnerEl.textContent = '🏆 PLAYER 2 WINS!';
                this.winnerEl.style.color = '#FF6B6B';
            } else {
                this.winnerEl.textContent = "🤝 IT'S A TIE!";
                this.winnerEl.style.color = '#FFD700';
            }
        } else {
            if (gameState.p1.score > gameState.highScore) {
                gameState.highScore = gameState.p1.score;
                localStorage.setItem('balloonHighScore', gameState.highScore);
                this.winnerEl.textContent = '🏆 NEW HIGH SCORE!';
            } else {
                this.winnerEl.textContent = `High Score: ${gameState.highScore}`;
            }
            this.winnerEl.style.color = '#FFD700';
        }

        this.gameOverScreen.classList.add('active');
    }

    restart() {
        this.gameOverScreen.classList.remove('active');
        this.startMode(gameState.mode);
    }

    goMenu() {
        this.gameOverScreen.classList.remove('active');
        this.gameContainer.classList.remove('active');
        this.startScreen.classList.remove('hidden');
    }

    render() {
        if (!gameState.isPlaying) return;

        const ctx = this.ctx;
        const cw = this.canvas.width, ch = this.canvas.height;

        // Background
        const bg = ctx.createLinearGradient(0, 0, cw, ch);
        bg.addColorStop(0, '#667eea');
        bg.addColorStop(0.5, '#764ba2');
        bg.addColorStop(1, '#f093fb');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);

        // VS divider
        if (gameState.mode === 'vs') {
            // Left side tint
            ctx.fillStyle = 'rgba(78, 205, 196, 0.1)';
            ctx.fillRect(0, 0, cw / 2, ch);

            // Right side tint
            ctx.fillStyle = 'rgba(255, 107, 107, 0.1)';
            ctx.fillRect(cw / 2, 0, cw / 2, ch);

            // Center line
            ctx.strokeStyle = 'rgba(255,255,255,0.4)';
            ctx.lineWidth = 3;
            ctx.setLineDash([15, 15]);
            ctx.beginPath();
            ctx.moveTo(cw / 2, 0);
            ctx.lineTo(cw / 2, ch);
            ctx.stroke();
            ctx.setLineDash([]);

            // VS badge
            ctx.font = 'bold 48px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillText('VS', cw / 2, ch / 2);

            // Side labels
            ctx.font = 'bold 24px Fredoka';
            ctx.fillStyle = '#4ECDC4';
            ctx.fillText('P1', cw / 4, 80);
            ctx.fillStyle = '#FF6B6B';
            ctx.fillText('P2', cw * 3 / 4, 80);
        }

        // Draw body points
        this.drawBodyPoints(ctx, this.p1Points, '#4ECDC4');
        if (gameState.mode === 'vs') {
            this.drawBodyPoints(ctx, this.p2Points, '#FF6B6B');
        }

        // Update & draw balloons
        this.balloons = this.balloons.filter(b => {
            const alive = b.update();
            if (alive) b.draw(ctx);
            return alive;
        });

        // Particles
        this.particles = this.particles.filter(p => {
            const alive = p.update();
            if (alive) p.draw(ctx);
            return alive;
        });

        // Popups
        this.popups = this.popups.filter(p => {
            const alive = p.update();
            if (alive) p.draw(ctx);
            return alive;
        });

        requestAnimationFrame(() => this.render());
    }

    drawBodyPoints(ctx, points, color) {
        Object.values(points).forEach(pt => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 20, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.globalAlpha = 0.6;
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Glow
            ctx.shadowColor = color;
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 15, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.fill();
            ctx.shadowBlur = 0;
        });
    }
}

// Start
document.addEventListener('DOMContentLoaded', () => new Game());
