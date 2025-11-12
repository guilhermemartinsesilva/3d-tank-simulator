import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from "../libs/utils.js";
import { ortho, lookAt, flatten, perspective } from "../libs/MV.js";
import { modelView, loadMatrix, multRotationX, multRotationY, multRotationZ, multScale, multTranslation, popMatrix, pushMatrix } from "../libs/stack.js";

import * as CUBE from '../libs/objects/cube.js';
import * as CYLINDER from '../libs/objects/cylinder.js';
import * as SPHERE from '../libs/objects/sphere.js';
import * as TORUS from '../libs/objects/torus.js';
import * as PYRAMID from '../libs/objects/pyramid.js';
import * as RECTANGULAR_TRIANGLE from '../libs/objects/rectangularTriangle.js';
import * as RHOMBUS from '../libs/objects/rhombus.js';
import * as MV from '../libs/MV.js';
import { vec3 } from "../libs/MV.js";
import { loadJSONFile } from "../libs/utils.js";

class KeyController {
    instance = null;

    static keyHandlers = {
        '0': {"command": () => { 
                multiView = !multiView; 
            },
            "runOnce": true
        },
        '1': {"command": () => { 
                activeView = 1; 
                multiView = false; 
            },
            "runOnce": true
        },
        '2': {"command": () => { 
                activeView = 2; 
                multiView = false; 
            },
            "runOnce": true
        },
        '3': {"command": () => { 
                activeView = 3; 
                multiView = false;
            },
            "runOnce": true
        },
        '4': {"command": () => { 
                activeView = 4; 
                multiView = false;
            },
            "runOnce": true
        },
        '8': {"command": () => { 
                view4Oblique = !view4Oblique;
            },
            "runOnce": true
        },
        '9': {"command": () => { 
                usePerspective = !usePerspective; 
            },
            "runOnce": true
        },
        ' ': {"command": () => {
                renderMode = (renderMode + 1) % 2; // Alterna entre 0 e 1
            },
            "runOnce": true
        },
        'H': {"command": () => {
                showKeysPanel = !showKeysPanel;
                document.getElementById("keys-panel").style.display = showKeysPanel ? "block" : "none";
            },
            "runOnce": true
        },
        'E': {"command": () => {
                const stepX = Math.cos(tankDir * Math.PI / 180) * moveSpeed;
                const stepZ = -Math.sin(tankDir * Math.PI / 180) * moveSpeed;
                const nextX = tankPos[0] + stepX;
                const nextZ = tankPos[2] + stepZ;

                if (isWithinTankBounds(nextX, nextZ)) {
                    tankPos[0] = nextX;
                    tankPos[2] = nextZ;
                    rg -= 10 * speedMultiplier;
                    updateTankParameters();
                }
            },
            "runOnce": false
        },
        'Q': {"command": () => {
                const stepX = Math.cos(tankDir * Math.PI / 180) * moveSpeed;
                const stepZ = -Math.sin(tankDir * Math.PI / 180) * moveSpeed;
                const nextX = tankPos[0] - stepX;
                const nextZ = tankPos[2] - stepZ;

                if (isWithinTankBounds(nextX, nextZ)) {
                    tankPos[0] = nextX;
                    tankPos[2] = nextZ;
                    rg += 10 * speedMultiplier;
                    updateTankParameters();
                }
            },
            "runOnce": false
        },
        'O': {"command": () => { // gira o tanque para a esquerda
                tankDir += 1.5 * speedMultiplier;
                updateTankParameters();
            },
            "runOnce": false
        },
        'P': {"command": () => { // gira o tanque para a direita
                tankDir -= 1.5 * speedMultiplier;
                updateTankParameters();
            }, 
            "runOnce": false
        },
        'S': {"command": () => {
                if (rc < 5) rc += 1 * speedMultiplier; // limite superior para não atravessar o corpo
                updateTankParameters();
            },
            "runOnce": false
        },
        'W': {"command": () => {
                if (rc > -10) rc -= 1 * speedMultiplier; // limite inferior
                updateTankParameters();
            },
            "runOnce": false
        },
        'A': {"command": () => {
                rb += 2 * speedMultiplier; // roda cabine para a esquerda
                updateTankParameters();
            },
            "runOnce": false
        },
        'D': {"command": () => {
                rb -= 2 * speedMultiplier; // roda cabine para a direita
                updateTankParameters();
            },
            "runOnce": false
        },
        'R': {"command": () => {
                // Reset posição e rotações do tanque
                loadDefaultTankParameters();
                updateTankParameters();
                zoom = 1.0; // zoom normal
                score = 0;
                isGameModeActive = false;
                cameraTheta = 40;
                cameraGamma = 55;
                cameraDistance = 4.0;
                view4Oblique = true;
                usePerspective = false;
            },
            "runOnce": true
        },
        'Z': {"command": () => {
                const startOffset = 0.57; // Ajuste pequeno para garantir que começa no canhão
                const startOffset2 = 0.11;
                let startPos = vec3([
                    cannonTipPosition[0] - cannonDirection[0] * startOffset2, 
                    cannonTipPosition[1] - cannonDirection[2] * startOffset2, 
                    cannonTipPosition[2] - cannonDirection[2] * startOffset2
                ]);
                if (multiView) {
                    startPos = vec3([
                        cannonTipPosition[0] - cannonDirection[0] * startOffset,
                        cannonTipPosition[1] - cannonDirection[1] * startOffset,
                        cannonTipPosition[2] - cannonDirection[2] * startOffset 
                    ]);
                } 
                // Usa a posição e direção do canhão que foram calculadas
                tomatoes.push({
                    pos: startPos, // Trabalha com cópia em coordenadas globais
                    vel: vec3([
                        cannonDirection[0] * tomatoSpeed * speedMultiplier,
                        cannonDirection[1] * tomatoSpeed * speedMultiplier,
                        cannonDirection[2] * tomatoSpeed * speedMultiplier
                    ])
                });
            },
            "runOnce": false
        },
        'X': {"command": () => {
                isGameModeActive ? endGame() : startGame();
            },
            "runOnce": true
        },
        '+': {"command": () => {
                if (tankSpeed < 0.049) tankSpeed += 0.005;
                document.getElementById("speed-value").innerHTML = `<u>Speed:</u> ${Math.round(tankSpeed * 200)}`;
            },
            "runOnce": true
        },
        '-': {"command": () => {
                if (tankSpeed > 0.0051) tankSpeed -= 0.005;
                document.getElementById("speed-value").innerHTML = `<u>Speed:</u> ${Math.round(tankSpeed * 200)}`;
            },
            "runOnce": true
        },
        "ARROWUP": {"command": () => {
                cameraGamma += 2 * speedMultiplier;
            },
            "runOnce": false
        },
        "ARROWDOWN": {"command": () => {
                cameraGamma -= 2 * speedMultiplier;
            },
            "runOnce": false
        },
        "ARROWLEFT": {"command": () => {
                cameraTheta += 2 * speedMultiplier;
            },
            "runOnce": false
        },
        "ARROWRIGHT": {"command": () => {
                cameraTheta -= 2 * speedMultiplier;
            },
            "runOnce": false
        }
    }
    
    activatedKeys;

    constructor() {
        this.activatedKeys = [];
    }
    
    static getInstance() {
        if(this.instance == null) {
            this.instance = new KeyController();
        }

        return this.instance;
    }

    activateKey(key) {
        const k = key.toUpperCase();
        if (!KeyController.keyHandlers.hasOwnProperty(k)) return;

        if (!this.activatedKeys.includes(k)) {
            this.activatedKeys.push(k);
        }
    }

    deactivateKey(key) {
        const k = key.toUpperCase();
        let keyIdx = this.activatedKeys.indexOf(k);

        if(keyIdx != -1) {
            this.activatedKeys.splice(keyIdx, 1);
        }
    }

    executeKeys() {
        const keysToRemove = [];

        this.activatedKeys.forEach((key) => {
            const handler = KeyController.keyHandlers[key];

            handler["command"]();

            if (handler["runOnce"]) {
                keysToRemove.push(key);
            }
        });

        keysToRemove.forEach((key) => {
            this.deactivateKey(key);
        });
    }
}

// Multi / single viewport control
let multiView = true; // start with 4 viewports
let activeView = 2;   // when in single view, which camera to use (1..4)
let view4Oblique = true; // toggle axonometric/oblique for view 4 with '8'
let usePerspective = false; // toggle with '9'
let renderMode = 1; 
let cameraTheta = 40;
let cameraGamma = 55; 
let cameraDistance = 4.0;

let showKeysPanel = true; // começa visível

// --- Variáveis para Projeção Oblíqua ---
// Cavalier (rho=1.0, alpha=45deg)
const rho = 1;
const alphaRad = Math.PI / 4;
const lambdaX = rho * Math.cos(alphaRad);
const lambdaY = rho * Math.sin(alphaRad);

// Matriz de Cisalhamento para Obliqua
const obliqueMatrix = MV.mat4(
    1, 0, lambdaX, 0,
    0, 1, lambdaY, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
);
// --- Fim das variáveis de Projeção Oblíqua ---

const cameraTargetY = 0.4;

// --- Variáveis Globais (Parâmetros do Modelo e Vistas) ---
let rg = 0; // Rotação das rodas
let rb = 0; // Rotação da cabine (Y-axis)
let rc = 0; // Rotação do canhão (X-axis)
let tankDir = 0;

let tankPos = vec3([0, 0.185, 0]); // posição global do tanque
let tankSpeed = 0.02;      // velocidade de movimento

// Parâmetros de Câmera/Projeção
let zoom = 1.0;
let mProjection;
let aspect;

let tomatoes = [];
let gravity = -9.8;
let tomatoSpeed = 9;       // velocidade inicial
let tankMatrix = null;
let dt = 0.017; // Passo de tempo para integração em segundos (assumindo refresh rate de 60 Hz)
let speedMultiplier = null;
let moveSpeed = null;
let cannonTipPosition = vec3([0, 0, 0]); // Posição da boca do canhão no mundo
let cannonDirection = vec3([0, 0, 1]);
let currentViewInverse = MV.mat4();

let sceneGraph = null;
let tankModel = null;
let targetModel = null;
let tomatoModel = null;

let gl;
let program;
let mode;
let canvas;

// --- Variáveis Globais de Jogo ---
let isGameModeActive = false;
let score = 0;
let currentTarget = null;

const mapLimit = 6.0;     // Limite de coordenadas X/Z para o cenário principal
const groundTileSize = 0.3; // Tamanho de cada tile do chão
const tankBoundaryRadius = 0.6; // Aproximação do semi-comprimento do tanque para evitar atravessar limites
const targetY = 0.2;      // Y-offset para o alvo
const tomatoRadius = 0.05; // Raio do projétil (aproximado)
const safeDistance = 3.0; // Distância mínima do tanque para gerar o alvo

// --- Níveis de Dificuldade ---
const difficultyLevels = ["EASY", "MEDIUM", "HARD"];
let currentDifficultyIndex = 0; // Começa no EASY
let targetBaseRadius = 0.5;

// Estado do movimento do alvo (usado no modo HARD)
const targetMovementState = {
    speed: 3.0, // unidades por segundo
    limit: 1.0  // desvio máximo para cada lado
};

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function getPlayableBoundary(padding = 0) {
    return Math.max(0, mapLimit - padding);
}

function isWithinTankBounds(x, z) {
    const boundary = getPlayableBoundary(tankBoundaryRadius);
    return Math.abs(x) <= boundary && Math.abs(z) <= boundary;
}


// --- Funções de Lógica de Jogo ---
function startGame() {
    isGameModeActive = true;
    score = 0;

    document.getElementById("start-button").textContent = "End Game (X)";
    document.getElementById("game-score").textContent = `Score: 0`;
    spawnTarget();
}

function endGame() {
    if (!isGameModeActive) return; // Evita terminar se já estiver terminado

    isGameModeActive = false;
    currentTarget = null;
    document.getElementById("start-button").textContent = "Start Game (X)";
}

document.getElementById("start-button").addEventListener("click", () => {
    isGameModeActive ? endGame() : startGame();
});

function spawnTarget() {
    let x, z, distance;
    const tankX = tankPos[0];
    const tankZ = tankPos[2];
    const targetRadius = targetBaseRadius;
    const boundary = getPlayableBoundary(targetRadius);
    const lateralLimit = boundary * 0.5;
    const depthThreshold = boundary * 0.3;

    do {
        // Gera x e z aleatórios dentro dos limites do mapa
        x = (Math.random() * 2 * boundary) - boundary;
        z = (Math.random() * 2 * boundary) - boundary;

        // Calcula distância do tanque
        distance = Math.sqrt((x - tankX) ** 2 + (z - tankZ) ** 2);

    } while (
        distance < safeDistance ||
        Math.abs(x) > lateralLimit  || // Evita alvos demasiado afastados lateralmente
        Math.abs(z) < depthThreshold    // Evita alvos demasiado perto do centro
    );
    
    // Determina o eixo de movimento: o alvo move-se no eixo que está mais perto do centro.
    // Assumimos que a zona de spawn é nas laterais (alto |X|, baixo |Z|) ou na frente/trás (alto |Z|, baixo |X|).
    const movementAxis = (Math.abs(x) > Math.abs(z)) ? 'Z' : 'X';
    let isMoving = difficultyLevels[currentDifficultyIndex] === "HARD";

    currentTarget = {
        pos: [x, targetY, z],
        radius: targetRadius, 
        moving: isMoving,
        movementAxis: movementAxis,
        movementDir: 1, // 1 ou -1 para o movimento ping-pong
        initialPos: [x, targetY, z] // Posição inicial para o limite de movimento
    };
}

// NOVA FUNÇÃO: Move o alvo no modo Difícil (HARD)
function updateTargetMovement() {
    if (!currentTarget || !currentTarget.moving) return;

    const boundary = getPlayableBoundary(currentTarget.radius);
    const baseLimit = targetMovementState.limit;
    // A velocidade é escalada por dt * 60 para ser independente da frame rate (assumindo 60Hz)
    const speed = targetMovementState.speed * dt; 

    const axis = currentTarget.movementAxis;
    let index = (axis === 'X') ? 0 : 2;
    
    let p = currentTarget.pos[index];
    let p0 = currentTarget.initialPos[index];
    const effectiveLimit = Math.min(baseLimit, Math.max(0, boundary - Math.abs(p0)));

    // Atualiza a posição
    p += currentTarget.movementDir * speed;

    // Verifica os limites (movimento ping-pong)
    if (p > p0 + effectiveLimit) {
        p = p0 + effectiveLimit;
        currentTarget.movementDir = -1;
    } else if (p < p0 - effectiveLimit) {
        p = p0 - effectiveLimit;
        currentTarget.movementDir = 1;
    }

    p = clamp(p, -boundary, boundary);

    // Atualiza a posição no objeto currentTarget
    currentTarget.pos[index] = p;
}

// NOVA FUNÇÃO: Atualiza a dificuldade e o tamanho do alvo
function updateDifficulty() {
    const difficulty = difficultyLevels[currentDifficultyIndex];
    
    // 1. Atualiza o painel
    let difficultyElement = document.getElementById("difficulty-level");
    if (!difficultyElement) {
        // Cria o elemento se não existir (assumindo que o painel de jogo existe)
        difficultyElement = document.createElement("p");
        difficultyElement.id = "difficulty-level";
        document.body.appendChild(difficultyElement);
    }
    difficultyElement.textContent = `${difficulty}`;

    // 2. Define o tamanho do alvo
    switch(difficulty) {
        case "EASY":
            targetBaseRadius = 0.6; // Alvo maior
            break;
        case "MEDIUM":
            targetBaseRadius = 0.3; // Alvo médio/pequeno
            break;
        case "HARD":
            targetBaseRadius = 0.3; // Alvo pequeno e em movimento
            break;
    }
    
    // 3. Atualiza o alvo existente e a lógica de movimento
    if (currentTarget) {
        currentTarget.radius = targetBaseRadius;
        currentTarget.moving = (difficulty === "HARD");
        // Re-spawn para garantir que o movimento começa a partir de um ponto inicial fixo
        spawnTarget(); 
    }
}

document.getElementById("inc-difficulty").addEventListener("click", () => {
    currentDifficultyIndex = (currentDifficultyIndex + 1) % difficultyLevels.length;
    updateDifficulty();
});

document.getElementById("dec-difficulty").addEventListener("click", () => {
    currentDifficultyIndex = (currentDifficultyIndex - 1 + difficultyLevels.length) % difficultyLevels.length;
    updateDifficulty();
});

document.getElementById("difficulty-level").textContent = difficultyLevels[currentDifficultyIndex];

function checkCollisions() {
    if (!isGameModeActive || !currentTarget) return;

    let hitTomatoIndex = -1;

    for (let i = 0; i < tomatoes.length; i++) {
        const t = tomatoes[i];
        
        // Distância 3D entre o centro do tomate e o centro do alvo
        const dx = t.pos[0] - currentTarget.pos[0];
        const dy = t.pos[1] - currentTarget.pos[1];
        const dz = t.pos[2] - currentTarget.pos[2];
        const distanceSquared = dx * dx + dy * dy + dz * dz;

        const minDistance = tomatoRadius + currentTarget.radius;
        const minDistanceSquared = minDistance * minDistance;

        if (distanceSquared < minDistanceSquared) {
            // Colisão!
            hitTomatoIndex = i;
            break; // Encontrada a primeira colisão, processa
        }
    }
    
    if (hitTomatoIndex !== -1) {
        // Remove o tomate que atingiu
        tomatoes.splice(hitTomatoIndex, 1);
        
        // Aumenta a pontuação
        score++;
        document.getElementById("game-score").textContent = `Score: ${score}`;
        
        // Gera um novo alvo
        spawnTarget();
    }
}

function uploadMatrix(name, m) {
    gl.uniformMatrix4fv(gl.getUniformLocation(program, name), false, flatten(m));
}

function uploadProjection() { uploadMatrix("u_projection", mProjection); }
function uploadModelView() { uploadMatrix("u_model_view", modelView()); }

function setColor(color) {
    if(mode == gl.TRIANGLES) {
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), color);
    } else {
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.05, 0.05, 0.05, 1]);
    }
}

function loadNode(node, path="/", draw_mode=null) {
    if(typeof node === "string") {
        uploadModelView();

        switch(node.toUpperCase()) {
            case "CUBE":
                CUBE.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
            case "CYLINDER":
                CYLINDER.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
            case "SPHERE":
                SPHERE.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
            case "TORUS":
                TORUS.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
            case "PYRAMID":
                PYRAMID.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
            case "RECTANGULAR_TRIANGLE":
                RECTANGULAR_TRIANGLE.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
            case "RHOMBUS":
                RHOMBUS.draw(gl, program, draw_mode ? draw_mode : mode);
                break;
        }

        return;
    }

    pushMatrix();

    let name = node["name"];
    let currentPath = path + name + "/";

    let color = node["color"];

    if(!node["transformations"] || typeof node["transformations"] != "object") {
        throw new Error(`Node transformations is not an object: ${currentPath}`);
    }

    for(let t of node["transformations"]) {
        let type = t["type"]
        let value = t["value"]

        switch(type.toUpperCase()) {
            case "TRANSLATION":
                multTranslation(value);

                if(currentPath.toUpperCase() == "/TANK/TURRET/CANNON/TIP/") {
                    const cannonMatrix = modelView(); // matriz acumulada até à boca do canhão
                    const modelMatrix = MV.mult(currentViewInverse, cannonMatrix); // remove componente da view

                    // Posição: extrai da matriz (coluna 3)
                    cannonTipPosition = [modelMatrix[0][3], modelMatrix[1][3], modelMatrix[2][3]];

                    const forwardVec = MV.mult(modelMatrix, [0, 0, -1, 0]);
                    cannonDirection = MV.normalize([-forwardVec[0], -forwardVec[1], -forwardVec[2]]);
                }

                break;
            
            case "ROTATION": 
                switch(t["axis"].toUpperCase()) {
                    case "X":
                        multRotationX(value);
                        break;
                    case "Y":
                        multRotationY(value);
                        break;
                    case "Z":
                        multRotationZ(value);
                        break;
                };
                break;

            case "SCALE":
                multScale(value);
                break;
        }
    }
    
    if(color) {
        if(typeof color != "object" || color.length != 4) {
            throw new Error(`Node color is invalid: ${currentPath}`);
        }

        draw_mode ? gl.uniform4fv(gl.getUniformLocation(program, "u_color"), color) : setColor(color)
    }

    if(currentPath.toUpperCase() == "/TANK/") {
        tankMatrix = modelView().slice();
    }
    
    let children = node["children"];

    if(!children || typeof children != "object") {
        throw new Error(`Node children is not an object: ${currentPath}`);
    }

    if(children.length != 0) {
        for(let n of children) {
            loadNode(n, currentPath, draw_mode);
        }
    }

    popMatrix();
}

function getNodeTransformation(node, transformation) {
    let transformations = node["transformations"];

    for(let t of transformations) {
        let found = true;

        for(let [k, v] of Object.entries(t)) {
            if(k != "value" && (!transformation[k] || transformation[k] != v)) {
                found = false;
                break;
            }
        }

        if(found) {
            return t;
        }
    }
}

function updateNodeTransformation(transformation, newTransformation) {
    Object.assign(transformation, newTransformation);
}

function getNode(target, node, currentPath="/") {
    if(target.charAt(target.length-1) != "/") {
        target = target + "/";
    }

    if(typeof node === "string") {
        return null;
    }

    let name = node["name"];
    currentPath = currentPath + name + "/";

    if(currentPath === target) {
        return node;
    }
    
    if (target.startsWith(currentPath) && node["children"].length > 0) {
        for(let n of node["children"]) {
            let result = getNode(target, n, currentPath);

            if (result !== null) {
                return result;
            }
        }
    }

    return null;
}

function insertChildNode(node, childNode) {
    if(typeof node === "string") {
        return;
    }

    node["children"].push(childNode);
}

async function loadSceneGraph() {
    return await loadJSONFile("scene_new_tank.json").then(sceneData => {
        sceneGraph = sceneData;
    });
}

function loadDefaultTankParameters() {
    tankModel = JSON.parse(JSON.stringify(getNode("/SCENE/TANK/", sceneGraph)));

    let tankPosTransf = getNodeTransformation(tankModel, {"type": "translation"});
    
    tankPos = tankPosTransf["value"];
    
    let tankRotTransf = getNodeTransformation(tankModel, {"type": "rotation", "axis": "Y"});
    
    tankDir = tankRotTransf["value"];
    
    let turretNode = getNode("/TANK/TURRET/CANNON/", tankModel);
    let turretRotTransf = getNodeTransformation(turretNode, {"type": "rotation", "axis": "Y"});
    
    rb = turretRotTransf["value"];
    
    let barrelNode = getNode("/TANK/TURRET/CANNON/", tankModel);
    let barrelRotTransf = getNodeTransformation(barrelNode, {"type": "rotation", "axis": "X"});
    
    rc = barrelRotTransf["value"];

    let leftWheel0Node = getNode("/TANK/TRACKS/LEFT_TRACK/WHEELS/WHEEL_0/", tankModel);
    let leftWheel0RotTransf = getNodeTransformation(leftWheel0Node, {"type": "rotation", "axis": "Y"});

    rg = leftWheel0RotTransf["value"];
}

function updateTankParameters() {
    let tankNode = getNode("/TANK/", tankModel);
    
    let tankPosTransf = getNodeTransformation(tankNode, {"type": "translation"});
    updateNodeTransformation(tankPosTransf, {"type": "translation", "value": tankPos});
    
    let tankRotTransf = getNodeTransformation(tankNode, {"type": "rotation", "axis": "Y"});
    updateNodeTransformation(tankRotTransf, {"type": "rotation", "axis": "Y", "value": tankDir});

    let turretNode = getNode("/TANK/TURRET/CANNON/", tankModel);
    let turretRotTransf = getNodeTransformation(turretNode, {"type": "rotation", "axis": "Y"});
    updateNodeTransformation(turretRotTransf, {"type": "rotation", "axis": "Y", "value": rb});

    let cannonNode = getNode("/TANK/TURRET/CANNON/", tankModel);
    let cannonRotTransf = getNodeTransformation(cannonNode, {"type": "rotation", "axis": "X"});
    updateNodeTransformation(cannonRotTransf, {"type": "rotation", "axis": "X", "value": rc});

    for(let i=0; i<7; i++) {
        let leftWheelNode = getNode(`/TANK/TRACKS/LEFT_TRACK/WHEELS/WHEEL_${i}/`, tankModel);
        let rightWheelNode = getNode(`/TANK/TRACKS/RIGHT_TRACK/WHEELS/WHEEL_${i}/`, tankModel);
    
        let leftWheelRotTransf = getNodeTransformation(leftWheelNode, {"type": "rotation", "axis": "Y"});
        let rightWheelRotTransf = getNodeTransformation(rightWheelNode, {"type": "rotation", "axis": "Y"});
    
        updateNodeTransformation(leftWheelRotTransf, {"type": "rotation", "axis": "Y", "value": rg * tankSpeed * speedMultiplier});
        updateNodeTransformation(rightWheelRotTransf, {"type": "rotation", "axis": "Y", "value": rg * tankSpeed * speedMultiplier});
    }
}

function getDynamicView() {
    const orbitOffset = calculateCameraPosition(cameraTheta, cameraGamma, cameraDistance);
    
    const cameraPos = vec3([
        tankPos[0] + orbitOffset[0],
        tankPos[1] + orbitOffset[1],
        tankPos[2] + orbitOffset[2]
    ]);

    // O alvo da câmara é a posição atual do tanque
    const lookAtTarget = vec3([tankPos[0], cameraTargetY, tankPos[2]]);
    
    // lookAt(posição da câmara, alvo, up)
    return lookAt(cameraPos, lookAtTarget, vec3([0, 1, 0]));
}

function getView4Matrix() {
    const dynamicView = getDynamicView();
    if (!view4Oblique) return dynamicView;
    const tankTarget = [tankPos[0], cameraTargetY, tankPos[2], 1];

    const targetInView = MV.mult(dynamicView, tankTarget);
    const zRef = targetInView[2];
    const compensation = MV.translate([-lambdaX * zRef, -lambdaY * zRef, 0]);
    return MV.mult(compensation, dynamicView);
}

function resize_canvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    aspect = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
}

function calculateCameraPosition(theta, gamma, distance) {
    // Converte ângulos para radianos
    const thetaRad = theta * Math.PI / 180;
    const gammaRad = gamma * Math.PI / 180;
    
    // Calcula posição da câmara usando coordenadas esféricas
    const x = distance * Math.cos(gammaRad) * Math.sin(thetaRad);
    const y = distance * Math.sin(gammaRad);
    const z = distance * Math.cos(gammaRad) * Math.cos(thetaRad);
    
    return vec3([x, y, z]);
}

// --- Chão xadrez ---
function drawGround() {
    let groundModel = JSON.parse(JSON.stringify(getNode("/SCENE/GROUND/", sceneGraph)));

    const tileSize = groundTileSize;
    const minIndex = Math.floor(-mapLimit / tileSize);
    const maxIndex = Math.ceil(mapLimit / tileSize);
    const template = {"name": "GROUND_TILE", "transformations": [], "children": ["CUBE"]};

    for (let i = minIndex; i <= maxIndex; i++) {
        for (let j = minIndex; j <= maxIndex; j++) {
            const tile = JSON.parse(JSON.stringify(template));

            tile["name"] += `_${i}_${j}`;

            tile["transformations"].push({"type": "translation", "value": [i * tileSize, -0.01, j * tileSize]});
            tile["transformations"].push({"type": "scale", "value": [tileSize, 0.01, tileSize]});
            tile["color"] = ((i + j) % 2 === 0) ? [0.8, 0.8, 0.8, 1] : [0.4, 0.4, 0.4, 1];

            insertChildNode(groundModel, tile);
        }
    }

    loadNode(groundModel, "/", gl.TRIANGLES);
}

function drawTarget() {
    if (!currentTarget) return;

    if(!targetModel) {
        targetModel = JSON.parse(JSON.stringify(getNode("/SCENE/TARGET/", sceneGraph)));
    }

    let targetPos = getNodeTransformation(targetModel, {"type": "translation"});
    updateNodeTransformation(targetPos, {"type": "translation", "value": currentTarget.pos});

    let ring_0 = getNode("/TARGET/RING_0/", targetModel);
    let ring_1 = getNode("/TARGET/RING_1/", targetModel);
    let ring_2 = getNode("/TARGET/RING_2/", targetModel);

    let ring_0_scale = getNodeTransformation(ring_0, {"type": "scale"});
    updateNodeTransformation(ring_0_scale, {"type": "scale", "value": [currentTarget.radius * 0.4, currentTarget.radius * 0.12, currentTarget.radius * 0.4]});

    let ring_1_scale = getNodeTransformation(ring_1, {"type": "scale"});
    updateNodeTransformation(ring_1_scale, {"type": "scale", "value": [currentTarget.radius * 0.75, currentTarget.radius * 0.11, currentTarget.radius * 0.75]});

    let ring_2_scale = getNodeTransformation(ring_2, {"type": "scale"});
    updateNodeTransformation(ring_2_scale, {"type": "scale", "value": [currentTarget.radius, currentTarget.radius * 0.1, currentTarget.radius]});

    loadNode(targetModel, '/', gl.TRIANGLES);
}

// --- Tanque completo ---
function drawTank() {
    if(tankModel == null) {
        loadDefaultTankParameters();
    }

    loadNode(tankModel);
}

function drawTomatoes() {
    if (tomatoes.length === 0) {
        return;
    }

    if (!tomatoModel) {
        tomatoModel = getNode("/SCENE/TOMATO/", sceneGraph)
    }

    for (let t of tomatoes) {
        const tomatoInstance = JSON.parse(JSON.stringify(tomatoModel));

        const tomatoPos = getNodeTransformation(tomatoInstance, {"type": "translation"});
        updateNodeTransformation(tomatoPos, {"type": "translation", "value": t.pos});

        loadNode(tomatoInstance, "/", gl.TRIANGLES);
    }
}

function drawScene() {
    const viewMatrix = modelView();
    currentViewInverse = MV.inverse(viewMatrix);

    drawGround();
    drawTarget();

    if (renderMode != 0) {
        mode = gl.TRIANGLES;
        drawTank();
        drawTarget();
        drawTomatoes();
    }

    mode = gl.LINES;
    gl.lineWidth(0.1);
    drawTank();
    drawTomatoes();
}

// Posição inicial do Tanque: Centro do chassis é [0, 0.5, 0] para ficar no chão (Y=0)
async function setup(shaders) {
    canvas = document.getElementById("gl-canvas");

    /** @type WebGL2RenderingContext */
    gl = setupWebGL(canvas);
    program = buildProgramFromSources(gl, shaders["shader.vert"], shaders["shader.frag"]);
    mode = gl.LINES; 

    resize_canvas();
    window.addEventListener("resize", resize_canvas);

    gl.clearColor(0.5, 0.6, 0.7, 1.0);
    gl.enable(gl.DEPTH_TEST);

    CUBE.init(gl);
    CYLINDER.init(gl);
    SPHERE.init(gl);
    TORUS.init(gl);
    PYRAMID.init(gl);
    RECTANGULAR_TRIANGLE.init(gl);
    RHOMBUS.init(gl);

    const views = {
        1: lookAt(vec3([0, 0.4, 3.5]), vec3([0, 0.4, 0]), vec3([0, 1, 0])),     // Vista 1: Frontal (Z+)
        2: lookAt(vec3([-3.5, 0.4, 0]), vec3([0, 0.4, 0]), vec3([0, 1, 0])),  // Vista 2: Lateral Esquerda (X-)
        3: lookAt(vec3([0, 4.0, 0]), vec3([0, 0.4, 0]), vec3([0, 0, -1])),    // Vista 3: Topo (Y+)
        // Vista 4: Frontal. Será ajustada em setCamera (perspetiva/obliqua)
        4: lookAt(vec3([0, 0.4, 3.5]), vec3([0, 0.4, 0]), vec3([0, 1, 0]))
    };

    
    canvas.onwheel = function(event) {
        event.preventDefault(); // Evita scroll da página
        const zoomFactor = event.deltaY * 0.005; 
        zoom = Math.max(0.1, zoom + zoomFactor); // Limite mínimo de zoom
    }
    
    let controller = KeyController.getInstance();
    
    document.addEventListener("keydown", (event) => {
        controller.activateKey(event.key);
    });
    
    document.addEventListener("keyup", (event) => {
        controller.deactivateKey(event.key);
    });
    
    await loadSceneGraph().then(() => {
        window.requestAnimationFrame(render);
    });
    
    // --- Renderização ---
    function render() {
        window.requestAnimationFrame(render);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(program);

        speedMultiplier = multiView ? 4 : 1;
        moveSpeed = tankSpeed * speedMultiplier;

        controller.executeKeys();

        const activeTomatoes = [];
        for (let t of tomatoes) {
            // integração de velocidade (v_i = v_{i-1} + g*dt)
            t.vel[1] += gravity * dt;

            // integração de posição (p_i = p_{i-1} + v_i*dt)
            t.pos[0] += t.vel[0] * dt;
            t.pos[1] += t.vel[1] * dt;
            t.pos[2] += t.vel[2] * dt;

            // Limpar tomates que caíram (y < 0) ou saíram muito
            if (t.pos[1] > 0) {
                activeTomatoes.push(t);
            }
        }

        tomatoes = activeTomatoes; // Atualiza a lista com apenas os ativos

        if (isGameModeActive) {
            updateTargetMovement();
            checkCollisions(); // Verifica se algum tomate acertou no alvo
        }

        if (multiView) {
            // Modo 4 views
            const halfWidth = gl.canvas.width / 2;
            const halfHeight = gl.canvas.height / 2;
            const fov = 45 / zoom; // quanto maior o zoom, menor o ângulo de visão (efeito de zoom)

            // --- View 1 ---
            gl.viewport(0, halfHeight, halfWidth, halfHeight);
            mProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 50)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 50);
            uploadProjection();

            pushMatrix(); // Salva a matriz de identidade
            loadMatrix(views[1]);
            multTranslation([-tankPos[0], -tankPos[1], -tankPos[2]]); // Move o centro de coordenadas para o tanque
            drawScene();
            popMatrix();

            // --- View 2 ---
            gl.viewport(halfWidth, halfHeight, halfWidth, halfHeight);
            mProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 50)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 50);

            uploadProjection();
            pushMatrix();
            loadMatrix(views[2]);
            multTranslation([-tankPos[0], -tankPos[1], -tankPos[2]]);
            drawScene();
            popMatrix();

            // --- View 3 ---
            gl.viewport(0, 0, halfWidth, halfHeight);
            mProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();
            pushMatrix();
            loadMatrix(views[3]);
            multTranslation([-tankPos[0], -tankPos[1], -tankPos[2]]);
            drawScene();
            popMatrix();

            // --- View 4 (Alternância Axonometrica/Oblíqua) ---
            gl.viewport(halfWidth, 0, halfWidth, halfHeight);
            const baseProjection = ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            mProjection = view4Oblique ? MV.mult(baseProjection, obliqueMatrix) : baseProjection;
            uploadProjection();
            
            loadMatrix(getView4Matrix());
            
            drawScene();
            
        } else {
            // Modo de 1 view ativa
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

            // Variáveis comuns para a projeção
            const fov = 45 / zoom;
            // Para as Views 1, 2, 3
            const baseProjStatic = usePerspective
                ? perspective(fov, aspect, 0.5, 20) // near clipping 0.5
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.5, 20); // near clipping 0.5
            // Para a View 4 (Axonométrica/Oblíqua)
            const baseProjView4 = ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.5, 20); // near clipping 0.5

            if (activeView == 4) {
                // View 4: Aplica cisalhamento se view4Oblique for TRUE
                mProjection = view4Oblique ? MV.mult(baseProjView4, obliqueMatrix) : baseProjView4;
            } else {
                // Views 1, 2, 3: Aplica Perspetiva ou Ortogonal
                mProjection = baseProjStatic;
            }

            uploadProjection();
            
            pushMatrix();
            // Usa a view ativa baseada no activeView
            switch (activeView) {
                case 1: 
                case 2: 
                case 3: 
                    loadMatrix(views[activeView]);
                    multTranslation([-tankPos[0], -tankPos[1], -tankPos[2]]);
                    break;
                case 4: {
                    // Inicia sempre com a vista dinâmica (Axonométrica) ou compensada para oblíqua
                    loadMatrix(getView4Matrix());
                    break;
                }
                default: 
                    loadMatrix(views[activeView] || views[2]); // Default para View 2
                    multTranslation([-tankPos[0], -tankPos[1], -tankPos[2]]);
            }
            drawScene();
            popMatrix();
        }
    }
}

const urls = ["shader.vert", "shader.frag"];
loadShadersFromURLS(urls).then(shaders => setup(shaders));
