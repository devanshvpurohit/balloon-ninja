# 🎈 Balloon Pop Game

A fun, full-body motion-controlled balloon popping game using MediaPipe Pose detection!

![Game Preview](https://img.shields.io/badge/Game-Balloon%20Pop-ff6b6b?style=for-the-badge)
![Tech](https://img.shields.io/badge/Tech-MediaPipe%20Pose-4ECDC4?style=for-the-badge)
![Mode](https://img.shields.io/badge/Modes-Solo%20%26%20VS-764ba2?style=for-the-badge)

## 🎮 Game Modes

### 🏃 Solo Mode
- Pop as many balloons as you can in 60 seconds
- Build combos for bonus points
- Beat your high score!

### ⚔️ VS Mode (2 Players)
- Two players compete side-by-side using ONE camera
- Left person = Player 1 (Teal) | Right person = Player 2 (Red)
- Each player can only pop balloons on THEIR side
- Highest score wins!

## 🕹️ How to Play

1. **Stand in front of your webcam**
2. **Use your whole body to pop balloons:**
   - 👋 Hands (wrists)
   - 💪 Elbows
   - 🦵 Knees
   - 🦶 Feet (ankles)
3. **Pop balloons quickly for combo bonuses!**

## 🚀 Quick Start

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/Balloon-Pop-Game.git
cd Balloon-Pop-Game

# Serve locally (any static server works)
npx serve -p 3000

# Open in browser
open http://localhost:3000
```

## 🛠️ Tech Stack

- **MediaPipe Pose** - Full body tracking (33 landmarks)
- **Canvas API** - 2D game rendering
- **Web Audio API** - Sound effects
- **Vanilla JavaScript** - No frameworks needed!

## 📁 Project Structure

```
Balloon-Pop-Game/
├── index.html    # Game UI and styles
├── game.js       # Game logic and pose detection
└── README.md     # This file
```

## ✨ Features

- ✅ Full body pose detection
- ✅ Solo and VS multiplayer modes
- ✅ Combo system with bonus points
- ✅ Particle effects and animations
- ✅ High score tracking (localStorage)
- ✅ Works on desktop browsers with webcam
- ✅ No installation required

## 📸 Screenshots

| Start Screen | Solo Mode | VS Mode |
|--------------|-----------|---------|
| Choose your mode | Pop balloons solo | 2-player split screen |

## 🤝 Contributing

Feel free to fork and submit pull requests!

## 📄 License

MIT License - feel free to use this for any purpose!

---

Made with ❤️ and lots of 🎈
