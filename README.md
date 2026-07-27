<div align="center">

# 3D Tank Simulator

**An interactive WebGL tank simulator built with vanilla JavaScript and a hierarchical JSON scene graph.**

![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-black?logo=javascript)
![WebGL](https://img.shields.io/badge/WebGL-Interactive%203D-990000?logo=webgl)
![GLSL](https://img.shields.io/badge/Shaders-GLSL-5586A4)
![Project](https://img.shields.io/badge/Project-Computer%20Graphics-555555)

</div>

<!--
Add the main screenshot here after creating docs/images/overview.png:

<p align="center">
  <img src="docs/images/overview.png" alt="3D Tank Simulator shown through four camera views" width="100%">
</p>
-->

## Overview

3D Tank Simulator is a browser-based computer graphics project focused on real-time 3D rendering and interactive scene manipulation.

The tank is represented through a hierarchical scene graph, allowing its body, turret, cannon, tracks and wheels to be transformed independently while preserving their parent-child relationships. The simulator also includes several camera and projection modes, physics-based projectiles, targets, collision detection, scoring and multiple difficulty levels.

## Features

- Hierarchical scene graph loaded from JSON
- Independent tank movement, turret rotation and cannon elevation
- Animated wheels during movement
- Four simultaneous camera views
- Individual front, side, top and dynamic views
- Parallel and perspective projections
- Oblique and axonometric visualisation modes
- Solid and wireframe rendering
- Projectile motion with initial velocity and gravity
- Target collision detection and score tracking
- Easy, medium and hard difficulty levels
- Moving targets in hard mode
- Adjustable tank speed
- Support for multiple simultaneous key presses

## Technical Concepts

The project applies several core computer graphics concepts:

- Model, view and projection matrices
- Hierarchical transformations
- Matrix stacks
- Reusable geometric primitives
- Custom vertex and fragment shaders
- Multiple viewports
- Scene loading from JSON
- Real-time keyboard input
- Animation loops
- Basic projectile physics
- Collision detection

## Scene Graph

```text
SCENE
├── TANK
│   ├── BODY
│   ├── TURRET
│   │   └── CANNON
│   └── TRACKS
│       ├── LEFT_TRACK
│       └── RIGHT_TRACK
├── TOMATO
├── TARGET
└── GROUND
```

The tank position and orientation are controlled at the root level. The turret rotates independently around the Y axis, while the cannon changes its elevation around the X axis. The cannon tip is used to calculate the initial position and direction of each projectile.

## Controls

| Action | Key |
|---|---|
| Move forward / backward | `E` / `Q` |
| Rotate tank left / right | `O` / `P` |
| Rotate turret left / right | `A` / `D` |
| Raise / lower cannon | `W` / `S` |
| Shoot | `Z` |
| Start or end game | `X` |
| Toggle four-view mode | `0` |
| Select camera | `1`–`4` |
| Toggle oblique / axonometric view | `8` |
| Toggle parallel / perspective projection | `9` |
| Toggle solid / wireframe rendering | `Space` |
| Adjust dynamic camera | Arrow keys |
| Increase / decrease tank speed | `+` / `-` |
| Toggle controls panel | `H` |
| Reset scene | `R` |

## Run Locally

The application loads JavaScript modules, shaders and JSON files, so it must be opened through a local web server rather than directly from the file system.

```bash
git clone https://github.com/guilhermemartinsesilva/3d-tank-simulator.git
cd 3d-tank-simulator
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/projeto/
```

## Project Structure

```text
.
├── libs/
│   ├── objects/               # Reusable geometric primitives
│   ├── MV.js                  # Matrix and vector utilities
│   ├── stack.js               # Matrix stack implementation
│   └── utils.js               # WebGL and file-loading helpers
├── projeto/
│   ├── shaders/               # GLSL vertex and fragment shaders
│   ├── app.js                 # Rendering, controls, physics and game logic
│   ├── index.html             # Application interface
│   ├── scene_new_tank.json    # Main scene graph
│   ├── style.css              # Interface styling
│   └── report.pdf             # Academic project report
└── README.md
```

## Project Report

The complete academic report is available [here](projeto/report.pdf).

## Team

Developed by **Guilherme Silva** and **João Francisco Barata** as a two-person Computer Graphics project during the 2025/2026 academic year.

## Status

The academic project is complete. Future repository improvements may include a hosted live demo and a short gameplay recording.
