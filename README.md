<div align="center">

# 3D Tank Simulator

**An interactive WebGL tank simulator featuring hierarchical scene graphs, multiple camera views and projectile physics.**

![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-black?logo=javascript)
![WebGL](https://img.shields.io/badge/WebGL-Interactive%203D-990000?logo=webgl)
![GLSL](https://img.shields.io/badge/Shaders-GLSL-5586A4)
![Computer Graphics](https://img.shields.io/badge/Project-Computer%20Graphics-555555)

</div>

<p align="center">
  <img width="1917" height="984" alt="Unknown" src="https://github.com/user-attachments/assets/356f04f0-2855-4c20-9558-94a65af80bbf"
       alt="3D Tank Simulator gameplay"
       width="100%">
</p>

## Overview

3D Tank Simulator is a browser-based computer graphics project developed with WebGL and vanilla JavaScript.

The project features a fully interactive tank constructed through a hierarchical JSON scene graph. Its body, turret, cannon, tracks and wheels can be transformed independently while preserving their parent-child relationships.

The simulator also includes multiple camera and projection modes, projectile physics, target collision detection, scoring and different difficulty levels.

## Demo

<p align="center">
  <img width="800" height="450" alt="giftanque-ezgif com-video-to-gif-converter" src="https://github.com/user-attachments/assets/53a5d5f9-3b57-4ba4-9138-7d23ad23d1b9"
  alt="3D Tank Simulator gameplay demonstration"
  width="100%">
</p>

The demonstration shows the tank movement, independent turret and cannon controls, projectile shooting, target collisions and multiple camera views.

## Features

- Hierarchical scene graph loaded from JSON
- Independent tank movement
- Independent turret rotation
- Adjustable cannon elevation
- Animated wheels during movement
- Four simultaneous camera views
- Front, side, top and dynamic camera modes
- Parallel and perspective projections
- Oblique and axonometric visualisation
- Solid and wireframe rendering
- Projectile motion with initial velocity and gravity
- Target collision detection
- Score tracking
- Easy, medium and hard difficulty levels
- Moving targets in hard mode
- Adjustable movement speed
- Support for simultaneous keyboard inputs

## Multiple Camera Views

<p align="center">
  <img width="1918" height="986" alt="Unknown-2" src="https://github.com/user-attachments/assets/7dca6a1c-f98e-4831-a3f0-900ba465bbf9"
       alt="Tank displayed through four simultaneous camera views"
       width="100%">
</p>

The simulator can render the scene through four viewports simultaneously, providing different perspectives of the same hierarchical 3D scene.

Users can also select each camera individually and alternate between parallel and perspective projections.

## Rendering Modes


<p align="center">
  <img src="https://github.com/user-attachments/assets/7dca6a1c-f98e-4831-a3f0-900ba465bbf9" width="49%" />
  <img src="https://github.com/user-attachments/assets/4a49dfeb-e56a-4dff-9a3e-e41e6238c8b1" width="49%" />
</p>

<p align="center">
  <i>Solid rendering (left) and wireframe rendering (right).</i>
</p>

The scene can be displayed using solid or wireframe rendering. Different projection and visualisation modes can also be selected during execution.

## Technical Concepts

The project applies several core computer graphics concepts:

- Model, view and projection matrices
- Hierarchical transformations
- Matrix stacks
- Parent-child transformations
- Reusable geometric primitives
- Custom vertex and fragment shaders
- Multiple viewports
- JSON-based scene loading
- Real-time keyboard input
- Animation loops
- Projectile motion
- Basic collision detection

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

The tank position and orientation are controlled at the root level.

The turret rotates independently around the Y axis, while the cannon changes its elevation around the X axis. The cannon tip is used to calculate the initial position and direction of each projectile.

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
| Select individual camera | `1`–`4` |
| Toggle oblique / axonometric view | `8` |
| Toggle parallel / perspective projection | `9` |
| Toggle solid / wireframe rendering | `Space` |
| Adjust dynamic camera | Arrow keys |
| Increase / decrease movement speed | `+` / `-` |
| Toggle controls panel | `H` |
| Reset scene | `R` |

## Run Locally

The application loads JavaScript modules, shaders and JSON files, so it must be executed through a local web server.

```bash
git clone https://github.com/guilhermemartinsesilva/3d-tank-simulator.git
cd 3d-tank-simulator
python3 -m http.server 8000
```

Open the following address in your browser:

```text
http://localhost:8000/projeto/
```

## Project Structure

```text
.
├── libs/
│   ├── objects/               # Reusable geometric primitives
│   ├── MV.js                  # Matrix and vector operations
│   ├── stack.js               # Matrix stack implementation
│   └── utils.js               # WebGL and file-loading utilities
│
├── projeto/
│   ├── shaders/               # GLSL vertex and fragment shaders
│   ├── app.js                 # Rendering, input, physics and game logic
│   ├── index.html             # Application interface
│   ├── scene_new_tank.json    # Main hierarchical scene graph
│   ├── style.css              # Interface styling
│   └── report.pdf             # Academic project report
│
├── docs/
│   └── images/                # README images and demonstrations
│
└── README.md
```

## Project Report

A detailed explanation of the scene graph, transformations, controls and additional functionality is available in the [project report](projeto/report.pdf).

## Team

Developed by **Guilherme Silva** and **João Francisco Barata** as a two-person Computer Graphics project during the 2025/2026 academic year.

## Status

The academic project is complete.

Possible future improvements include browser deployment, additional game mechanics and more advanced lighting and visual effects.
