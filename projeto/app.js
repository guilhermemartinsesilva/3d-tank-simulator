import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from "../../libs/utils.js";
import { ortho, lookAt, flatten, perspective } from "../../libs/MV.js";
import { modelView, loadMatrix, multRotationX, multRotationY, multRotationZ, multScale, multTranslation, popMatrix, pushMatrix } from "../../libs/stack.js";

import * as CUBE from '../../libs/objects/cube.js';
import * as CYLINDER from '../../libs/objects/cylinder.js';
import * as SPHERE from '../../libs/objects/sphere.js';
import * as TORUS from '../../libs/objects/torus.js';
import * as MV from '../../libs/MV.js';
import { vec3 } from "../libs/MV.js";
import { loadJSONFile } from "../../libs/utils.js";

// --- Variáveis Globais de Jogo ---
let isGameModeActive = false;
let score = 0;
let currentTarget = null;

const mapLimit = 6.0;     // Limite de coordenadas X/Z para aparecer alvos
const targetRadius = 0.2; // Raio do alvo em unidades de mundo
const targetY = 0.2;      // Y-offset para o alvo
const tomatoRadius = 0.05; // Raio do projétil (aproximado)
const safeDistance = 3.0; // Distância mínima do tanque para gerar o alvo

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

    do {
        // Gera x e z aleatórios
        x = (Math.random() * 2 * mapLimit - mapLimit);
        z = (Math.random() * 2 * mapLimit - mapLimit);

        // Calcula distância do tanque
        distance = Math.sqrt((x - tankX) ** 2 + (z - tankZ) ** 2);

    } while (
        distance < safeDistance ||
        Math.abs(x) > mapLimit * 0.5 || // evita frente e trás
        Math.abs(z) < mapLimit * 0.3    // evita muito perto do centro
    );

    currentTarget = {
        pos: [x, targetY, z],
        radius: targetRadius
    };
}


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

        const minDistance = tomatoRadius + targetRadius;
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


// Multi / single viewport control
let multiView = true; // start with 4 viewports
let activeView = 2;   // when in single view, which camera to use (1..4)
let view4Oblique = true; // toggle axonometric/oblique for view 4 with '8'
let usePerspective = false; // toggle with '9'
let renderMode = 1; 
let cameraTheta = 30;
let cameraGamma = 55; 
let cameraDistance = 15;
let tankModel = null;

let showKeysPanel = true; // começa visível

// --- Variáveis para Projeção Oblíqua ---
// Cavalier (rho=1.0, alpha=45deg)
const rho = 1;
const alphaRad = Math.PI / 4;
const lambdaX = rho * Math.cos(alphaRad);
const lambdaY = rho * Math.sin(alphaRad);

// const TANK_COLOUR = [153/255, 128/255, 77/255, 1]; // Cor do tanque

// Matriz de Cisalhamento para Obliqua
const obliqueMatrix = MV.mat4(
    1, 0, lambdaX, 0,
    0, 1, lambdaY, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
);
// --- Fim das variáveis de Projeção Oblíqua ---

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
                tankPos[0] += Math.cos(tankDir * Math.PI / 180) * moveSpeed;
                tankPos[2] -= Math.sin(tankDir * Math.PI / 180) * moveSpeed;
                rg -= 10 * speedMultiplier;
                updateTankParameters();
            },
            "runOnce": false
        },
        'Q': {"command": () => {
                tankPos[0] -= Math.cos(tankDir * Math.PI / 180) * moveSpeed;
                tankPos[2] += Math.sin(tankDir * Math.PI / 180) * moveSpeed;
                rg += 10 * speedMultiplier;
                updateTankParameters();
            },
            "runOnce": false
        },
        'O': {"command": () => { // gira o tanque para a esquerda
                tankDir += 2 * speedMultiplier;
                updateTankParameters();
            },
            "runOnce": false
        },
        'P': {"command": () => { // gira o tanque para a direita
                tankDir -= 2 * speedMultiplier;
                updateTankParameters();
            }, 
            "runOnce": false
        },
        'S': {"command": () => {
                if (rc < 10) rc += 2 * speedMultiplier; // limite superior para não atravessar o corpo
                updateTankParameters();
            },
            "runOnce": false
        },
        'W': {"command": () => {
                if (rc > -10) rc -= 2 * speedMultiplier; // limite inferior
                updateTankParameters();
            },
            "runOnce": false
        },
        'A': {"command": () => {
                rb += 3 * speedMultiplier; // roda cabine para a esquerda
                updateTankParameters();
            },
            "runOnce": false
        },
        'D': {"command": () => {
                rb -= 3 * speedMultiplier; // roda cabine para a direita
                updateTankParameters();
            },
            "runOnce": false
        },
        'R': {"command": () => {
                // Reset posição e rotações do tanque
                loadDefaultTankParameters();
                updateTankParameters();
                zoom = 1.0; // zoom normal
                cameraTheta = 45;
                cameraGamma = 60;
                view4Oblique = true;
                usePerspective = false;
            },
            "runOnce": true
        },
        'Z': {"command": () => {
                const startOffset = 0.57; // Ajuste pequeno para garantir que começa no canhão
                    
                const startPos = vec3([
                    cannonTipPosition[0] - cannonDirection[0] * startOffset,
                    cannonTipPosition[1] - cannonDirection[1] * startOffset,
                    cannonTipPosition[2] - cannonDirection[2] * startOffset 
                ]);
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
        this.activatedKeys.forEach((key) => {
            KeyController.keyHandlers[key]["command"]();

            if (KeyController.keyHandlers[key]["runOnce"]) {
                this.deactivateKey(key);
            }
        });
    }
}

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

let gl;
let program;
let mode;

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

function loadNode(node, path="/") {
    if(typeof node === "string") {
        uploadModelView();

        switch(node.toUpperCase()) {
            case "CUBE":
                CUBE.draw(gl, program, mode);
                break;
            case "CYLINDER":
                CYLINDER.draw(gl, program, mode);
                break;
            case "SPHERE":
                SPHERE.draw(gl, program, mode);
                break;
            case "TORUS":
                TORUS.draw(gl, program, mode);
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

        setColor(color)
    }

    switch(currentPath.toUpperCase()) {
        case "/TANK/":
            tankMatrix = modelView().slice();
            break;
        case "/TANK/TURRET/CANNON/BARREL/":
            const cannonMatrix = modelView(); // matriz acumulada até à boca do canhão
            const modelMatrix = MV.mult(currentViewInverse, cannonMatrix); // remove componente da view

            // Posição: extrai da matriz (coluna 3)
            cannonTipPosition = [modelMatrix[0][3], modelMatrix[1][3], modelMatrix[2][3]];

            const forwardVec = MV.mult(modelMatrix, [0, 0, -1, 0]);
            cannonDirection = MV.normalize([-forwardVec[0], -forwardVec[1], -forwardVec[2]]);
            break;
    }
    
    let children = node["children"];

    if(!children || typeof children != "object") {
        throw new Error(`Node children is not an object: ${currentPath}`);
    }

    if(children.length != 0) {
        for(let n of children) {
            loadNode(n, currentPath);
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

async function loadDefaultTankParameters() {
    return await loadJSONFile("tank.json").then(tankData => {
        tankModel = tankData;

        let tankNode = getNode("/TANK/", tankModel);
        let tankPosTransf = getNodeTransformation(tankNode, {"type": "translation"});
        
        tankPos = tankPosTransf["value"];
        
        let tankRotTransf = getNodeTransformation(tankNode, {"type": "rotation", "axis": "Y"});
        
        tankDir = tankRotTransf["value"];
        
        let turretNode = getNode("/TANK/TURRET/", tankModel);
        let turretRotTransf = getNodeTransformation(turretNode, {"type": "rotation", "axis": "Y"});
        
        rb = turretRotTransf["value"];
        
        let barrelNode = getNode("/TANK/TURRET/CANNON/", tankModel);
        let barrelRotTransf = getNodeTransformation(barrelNode, {"type": "rotation", "axis": "X"});
        
        rc = barrelRotTransf["value"];

        let leftWheel0Node = getNode(`/TANK/WHEEL_LEFT_0/`, tankModel);
        let leftWheel0RotTransf = getNodeTransformation(leftWheel0Node, {"type": "rotation", "axis": "X"});

        rg = leftWheel0RotTransf["value"];
    });
}

function updateTankParameters() {
    let tankNode = getNode("/TANK/", tankModel);
    
    let tankPosTransf = getNodeTransformation(tankNode, {"type": "translation"});
    updateNodeTransformation(tankPosTransf, {"type": "translation", "value": tankPos});
    
    let tankRotTransf = getNodeTransformation(tankNode, {"type": "rotation", "axis": "Y"});
    updateNodeTransformation(tankRotTransf, {"type": "rotation", "axis": "Y", "value": tankDir});

    let turretNode = getNode("/TANK/TURRET/", tankModel);
    let turretRotTransf = getNodeTransformation(turretNode, {"type": "rotation", "axis": "Y"});
    updateNodeTransformation(turretRotTransf, {"type": "rotation", "axis": "Y", "value": rb});

    let barrelNode = getNode("/TANK/TURRET/CANNON/BARREL/", tankModel);
    let barrelRotTransf = getNodeTransformation(barrelNode, {"type": "rotation", "axis": "X"});
    updateNodeTransformation(barrelRotTransf, {"type": "rotation", "axis": "X", "value": rc});

    for(let i=0; i<6; i++) {
        let leftWheelNode = getNode(`/TANK/WHEEL_LEFT_${i}/`, tankModel);
        let rightWheelNode = getNode(`/TANK/WHEEL_RIGHT_${i}/`, tankModel);

        let leftWheelRotTransf = getNodeTransformation(leftWheelNode, {"type": "rotation", "axis": "Z"});
        let rightWheelRotTransf = getNodeTransformation(rightWheelNode, {"type": "rotation", "axis": "Z"});

        updateNodeTransformation(leftWheelRotTransf, {"type": "rotation", "axis": "Z", "value": rg});
        updateNodeTransformation(rightWheelRotTransf, {"type": "rotation", "axis": "Z", "value": rg});
    }
}

// Posição inicial do Tanque: Centro do chassis é [0, 0.5, 0] para ficar no chão (Y=0)
function setup(shaders) {
    let canvas = document.getElementById("gl-canvas");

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

    const views = {
        1: lookAt(vec3([0, 0.4, 3.5]), vec3([0, 0.4, 0]), vec3([0, 1, 0])),     // Vista 1: Frontal (Z+)
        2: lookAt(vec3([-3.5, 0.4, 0]), vec3([0, 0.4, 0]), vec3([0, 1, 0])),  // Vista 2: Lateral Esquerda (X-)
        3: lookAt(vec3([0, 4.0, 0]), vec3([0, 0.4, 0]), vec3([0, 0, -1])),    // Vista 3: Topo (Y+)
        // Vista 4: Frontal. Será ajustada em setCamera (perspetiva/obliqua)
        4: lookAt(vec3([0, 0.4, 3.5]), vec3([0, 0.4, 0]), vec3([0, 1, 0]))
    };

    const cameraTargetY = 0.4;
    function getDynamicView() {
        const cameraPos = calculateCameraPosition(cameraTheta, cameraGamma, cameraDistance);
        // O alvo da câmara é a posição atual do tanque
        const lookAtTarget = vec3([tankPos[0], cameraTargetY, tankPos[2]]);
        
        // lookAt(posição da câmara, alvo, up)
        return lookAt(cameraPos, lookAtTarget, vec3([0, 1, 0]));
    }

    const targetPoint = [0, 0.4, 0, 1];

    function getView4Matrix() {
        const dynamicView = getDynamicView();
        if (!view4Oblique) return dynamicView;
        const tankTarget = [tankPos[0], cameraTargetY, tankPos[2], 1];

        const targetInView = MV.mult(dynamicView, tankTarget);
        const zRef = targetInView[2];
        const compensation = MV.translate([-lambdaX * zRef, -lambdaY * zRef, 0]);
        return MV.mult(compensation, dynamicView);
    }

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

    window.requestAnimationFrame(render);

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

    // --- Chão xadrez melhorado ---
    function drawGround(tile_size, num_tiles) {
        for (let i = -num_tiles / 2; i < num_tiles / 2; i++) {
            for (let j = -num_tiles / 2; j < num_tiles / 2; j++) {
                pushMatrix();
                multTranslation([i * tile_size, -0.01, j * tile_size]);
                multScale([tile_size, 0.01, tile_size]);
                gl.uniform4fv(gl.getUniformLocation(program, "u_color"), ((i + j) % 2 === 0) ? [0.8, 0.8, 0.8, 1] : [0.4, 0.4, 0.4, 1]);
                uploadModelView();
                CUBE.draw(gl, program, gl.TRIANGLES);
                popMatrix();
            }
        }
    }

    function drawTarget() {
        if (!currentTarget) return;
        pushMatrix();
        multTranslation(currentTarget.pos);
        multRotationX(90);
        multRotationY(90);
        multScale([currentTarget.radius * 0.5, currentTarget.radius * 0.11, currentTarget.radius * 0.5]);
        setColor([1, 0, 0, 1]);
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();
    
        pushMatrix();
        multTranslation(currentTarget.pos); 
        multRotationX(90);
        multRotationY(90);
        multScale([currentTarget.radius * 0.8, currentTarget.radius * 0.1, currentTarget.radius * 0.8]); 
        setColor([1, 1, 1, 1]); 
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();
    
        pushMatrix();
        multTranslation(currentTarget.pos);
        multRotationX(90);
        multRotationY(90);
        multScale([currentTarget.radius * 1.1, currentTarget.radius * 0.09, currentTarget.radius * 1.1]);
        setColor([1, 0, 0, 1]);
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();
    }


    // Canhão
    // function drawCannon() {
    //     // --- Parte móvel do canhão (inclui a base cilíndrica agora) ---
    //     // 2. Aplica a rotação de elevação do canhão (rc)
    //     multRotationX(rc); 

    //     // Base esférica/Cilíndrica (AGORA MÓVEL)
    //     // Posiciona o cilindro relativo ao pivô para que pareça no mesmo lugar,
    //     // mas agora gira com o canhão.
    //     pushMatrix();
    //     // A posição do cilindro é [0, -0.28, 0] e o pivô é [0, -0.3, -0.05]
    //     // Ajustamos a translação local: [0, 0.02, 0.05]
    //     multTranslation([0, 0.02, 0.05]); 
    //     multRotationZ(90);
    //     multScale([0.15, 0.15, 0.15]); 
    //     setColor(TANK_COLOUR);
    //     uploadModelView();
    //     CYLINDER.draw(gl, program, mode);
    //     popMatrix();

    //     // --- Corpo do canhão (dois tubos alinhados) ---
    //     const barrelLength = 1.0;
    //     const barrelRadius = 0.055;

    //     // Tubo principal (cinzento)
    //     pushMatrix();
    //     multTranslation([0, 0.03, barrelLength / 2]); // desloca metade para a frente
    //     multRotationX(90);
    //     multScale([barrelRadius, barrelLength, barrelRadius]);
    //     setColor([0.35, 0.35, 0.35, 1]); // cinzento
    //     uploadModelView();
    //     CYLINDER.draw(gl, program, mode);
    //     popMatrix();

    //     // Boca do canhão (Torus)
    //     pushMatrix();
    //     multTranslation([0, 0.03, barrelLength]); // ponta final do canhão
    
        // const cannonMatrix = modelView(); // matriz acumulada até à boca do canhão
        // const modelMatrix = MV.mult(currentViewInverse, cannonMatrix); // remove componente da view

        // // Posição: extrai da matriz (coluna 3)
        // cannonTipPosition = [modelMatrix[0][3], modelMatrix[1][3], modelMatrix[2][3]];

        // const forwardVec = MV.mult(modelMatrix, [0, 0, -1, 0]);
        // cannonDirection = MV.normalize([-forwardVec[0], -forwardVec[1], -forwardVec[2]]);
        
    //     multRotationX(90); // roda o torus para o plano certo
    //     multScale([0.05, 0.11, 0.05]); // tamanho e espessura do aro

    //     setColor([0.1, 0.1, 0.1, 1]);
    //     uploadModelView();
    //     TORUS.draw(gl, program, mode);
    //     popMatrix();

    //     // popMatrix();
    // }

    // --- Cabine melhorada ---
    // function drawCabin() {
    //     multRotationY(rb);
    //     // Torre da cabine
    //     pushMatrix();
    //     multScale([0.8, 0.24, 0.6]);
    //     uploadModelView();
    //     CUBE.draw(gl, program, mode);
    //     popMatrix();

    //     // Posição no topo da torre
    //     drawDome();

    //     // Ponto de fixação do canhão
    //     pushMatrix();
    //     multTranslation([-0.35, 0, 0]);
    //     multRotationY(-90);
    //     drawCannon();
    //     popMatrix();
    // }

    // --- Tanque completo ---
    function drawTank() {
        if(tankModel == null) {
            loadDefaultTankParameters().then(() => {
                loadNode(tankModel);
            });
        } else {
            loadNode(tankModel);
        }
        

        // pushMatrix();
        // multTranslation(tankPos); // posição global
        // multRotationY(tankDir);

        
        // // Escala global do tanque
        // multScale([0.45, 0.45, 0.45]);
        // multTranslation([0, -0.2, 0]);
        
        // tankMatrix = modelView().slice();
        
        // drawBase();
        
        // pushMatrix();
        // multTranslation([0, 0.25, 0]);
        // drawCabin();
        // popMatrix();

        // popMatrix();
    }

    function drawTomatoes() {
        for (let t of tomatoes) { 
            pushMatrix(); 
            multTranslation(t.pos); 
            multScale([tomatoRadius, tomatoRadius, tomatoRadius]); 
            // --- Corpo do tomate --- 
            setColor([1, 0, 0, 1]); // vermelho tomate 
            uploadModelView(); 
            SPHERE.draw(gl, program, gl.TRIANGLES); 
            // --- “Cabo” verde --- 
            pushMatrix(); 
            multTranslation([0, 0.8, 0]); 
            multScale([0.1, 0.3, 0.1]); 
            setColor([0, 0.5, 0, 1]); // verde escuro 
            uploadModelView(); 
            CYLINDER.draw(gl, program, gl.TRIANGLES); 
            popMatrix(); 
            
            // --- Folhinhas --- 
            for (let i = 0; i < 5; i++) {
                pushMatrix(); 
                multRotationY(i * 72); 
                multTranslation([0.2, 0.75, 0]); 
                multScale([0.25, 0.02, 0.1]); 
                setColor([0, 0.6, 0.1, 1]); 
                uploadModelView(); 
                CUBE.draw(gl, program, gl.TRIANGLES); 
                popMatrix(); 
            } 
            popMatrix(); 
        } 
    }

    function drawScene() {
        const viewMatrix = modelView();
        currentViewInverse = MV.inverse(viewMatrix);

        drawGround(0.3, 24);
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
            if (t.pos[1] > 0 && (Math.abs(t.pos[0]) < 25 && Math.abs(t.pos[2]) < 25)) {
                activeTomatoes.push(t);
            }
        }

        tomatoes = activeTomatoes; // Atualiza a lista com apenas os ativos

        if (isGameModeActive) {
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
            
            // 1. Inicia sempre com a vista dinâmica (Axonométrica) ou compensada para oblíqua
            loadMatrix(getView4Matrix());
            
            drawScene();
            
        } else {
            // Modo de 1 view ativa
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

            if (activeView == 4) {
                const baseProjection = ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
                const shouldShear = view4Oblique && activeView === 4;
                mProjection = shouldShear ? MV.mult(baseProjection, obliqueMatrix) : baseProjection;
                uploadProjection();
            } else {
                const fov = 45 / zoom; // quanto maior o zoom, menor o ângulo de visão (efeito de zoom)
            const baseProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            const shouldShear = view4Oblique && activeView === 4;
            mProjection = shouldShear ? MV.mult(baseProjection, obliqueMatrix) : baseProjection;
            uploadProjection();
            }
            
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
loadShadersFromURLS(urls).then(shaders => setup(shaders))
