import { Hands } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';

export class HandTracker {
    constructor(videoElement, canvasElement, onResults) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.onResultsHandled = onResults;

        this.hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        this.hands.onResults((results) => this.handleResults(results));

        this.camera = new Camera(this.video, {
            onFrame: async () => {
                await this.hands.send({ image: this.video });
            },
            width: 640,
            height: 480
        });
    }

    async start() {
        await this.camera.start();
    }

    handleResults(results) {
        // Draw on tracking canvas for feedback
        this.ctx.save();
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            // Draw landmarks
            this.drawLandmarks(landmarks);

            // Get pointer position (index finger tip - landmark 8)
            const pointer = landmarks[8];

            // Map to world coordinates (normalized 0-1)
            const x = (pointer.x - 0.5) * 2; // -1 to 1
            const y = (0.5 - pointer.y) * 2; // -1 to 1

            if (this.onResultsHandled) {
                this.onResultsHandled({ x, y, z: pointer.z });
            }
        }
        this.ctx.restore();
    }

    drawLandmarks(landmarks) {
        this.ctx.fillStyle = '#00f2ff';
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;

        landmarks.forEach((landmark, index) => {
            const x = landmark.x * this.canvas.width;
            const y = landmark.y * this.canvas.height;

            this.ctx.beginPath();
            this.ctx.arc(x, y, 3, 0, 2 * Math.PI);
            this.ctx.fill();

            // Highlight index tip
            if (index === 8) {
                this.ctx.beginPath();
                this.ctx.arc(x, y, 8, 0, 2 * Math.PI);
                this.ctx.stroke();
            }
        });
    }

    stop() {
        this.camera.stop();
    }
}
