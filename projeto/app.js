import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from "../../libs/utils.js";
import { ortho, lookAt, flatten, perspective } from "../../libs/MV.js";
import { modelView, loadMatrix, multRotationX, multRotationY, multRotationZ, multScale, multTranslation, popMatrix, pushMatrix } from "../../libs/stack.js";

import * as CUBE from '../../libs/objects/cube.js';
import * as CYLINDER from '../../libs/objects/cylinder.js';
import * as SPHERE from '../../libs/objects/sphere.js';
import * as TORUS from '../../libs/objects/torus.js';
import * as MV from '../../libs/MV.js';
import { vec3 } from "../libs/MV.js";

// Multi / single viewport control
let mode;
let multiView = true; // start with 4 viewports
let activeView = 2;   // when in single view, which camera to use (1..4)
let view4Oblique = true; // toggle axonometric/oblique for view 4 with '8'
let usePerspective = false; // toggle with '9'
let renderMode = 0; 
let cameraTheta = 45;
let cameraGamma = 35; 
let cameraDistance = 10;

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
            },
            "runOnce": false
        },
        'Q': {"command": () => {
                tankPos[0] -= Math.cos(tankDir * Math.PI / 180) * moveSpeed;
                tankPos[2] += Math.sin(tankDir * Math.PI / 180) * moveSpeed;
                rg += 10 * speedMultiplier;
            },
            "runOnce": false
        },
        'O': {"command": () => { // gira o tanque para a esquerda
                tankDir += 2 * speedMultiplier;
            },
            "runOnce": false
        },
        'P': {"command": () => { // gira o tanque para a direita
                tankDir -= 2 * speedMultiplier;
            }, 
            "runOnce": false
        },
        'S': {"command": () => {
                if (rc < 20) rc += 2 * speedMultiplier; // limite superior para não atravessar o corpo
            },
            "runOnce": false
        },
        'W': {"command": () => {
                if (rc > -20) rc -= 2 * speedMultiplier; // limite inferior
            },
            "runOnce": false
        },
        'A': {"command": () => {
                rb += 3 * speedMultiplier; // roda cabine para a esquerda
            },
            "runOnce": false
        },
        'D': {"command": () => {
                rb -= 3 * speedMultiplier; // roda cabine para a direita
            },
            "runOnce": false
        },
        'R': {"command": () => {
                // Reset posição e rotações do tanque
                tankPos = [0, 0.2, 0];
                tankDir = 0;
                rg = 0;  // rodas
                rb = 0;  // cabine
                rc = 0;  // canhão
                zoom = 1.0; // zoom normal
                cameraTheta = 45;
                cameraGamma = 35;
                view4Oblique = true;
                usePerspective = false;
            },
            "runOnce": true
        },
        'Z': {"command": () => {
                // Usa a posição e direção do canhão que foram calculadas
                tomatoes.push({
                    pos: vec3([...cannonTipPosition]), // Trabalha com cópia em coordenadas globais
                    vel: vec3([
                        cannonDirection[0] * tomatoSpeed * speedMultiplier,
                        cannonDirection[1] * tomatoSpeed * speedMultiplier,
                        cannonDirection[2] * tomatoSpeed * speedMultiplier
                    ])
                });
            },
            "runOnce": false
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
let ag = 0; // Exemplo para o futuro tomate/garra
let rg = 0; // Rotação das rodas
let rb = 0; // Rotação da cabine (Y-axis)
let rc = 0; // Rotação do canhão (X-axis)
let tankDir = 0;

let tankPos = vec3([0, 0.2, 0]); // posição global do tanque
let tankSpeed = 0.02;      // velocidade de movimento

// Parâmetros de Câmera/Projeção
let zoom = 1.0;
let mProjection;
let mView;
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

// Posição inicial do Tanque: Centro do chassis é [0, 0.5, 0] para ficar no chão (Y=0)
function setup(shaders) {
    let canvas = document.getElementById("gl-canvas");

    /** @type WebGL2RenderingContext */
    let gl = setupWebGL(canvas);
    let program = buildProgramFromSources(gl, shaders["shader.vert"], shaders["shader.frag"]);
    mode = gl.LINES; 

    resize_canvas();
    window.addEventListener("resize", resize_canvas);

    gl.clearColor(0.25, 0.25, 0.25, 1.0);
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

    function getDynamicView() {
        const cameraPos = calculateCameraPosition(cameraTheta, cameraGamma, cameraDistance);
        return lookAt(cameraPos, vec3([0, 0.4, 0]), vec3([0, 1, 0]));
    }

    const targetPoint = [0, 0.4, 0, 1];

    function getView4Matrix() {
        const dynamicView = getDynamicView();
        if (!view4Oblique) return dynamicView;

        const targetInView = MV.mult(dynamicView, targetPoint);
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

    function uploadMatrix(name, m) {
        gl.uniformMatrix4fv(gl.getUniformLocation(program, name), false, flatten(m));
    }

    function uploadProjection() { uploadMatrix("u_projection", mProjection); }
    function uploadModelView() { uploadMatrix("u_model_view", modelView()); }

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
        const half = (num_tiles * tile_size) / 2;
        for (let i = -num_tiles / 2; i < num_tiles / 2; i++) {
            for (let j = -num_tiles / 2; j < num_tiles / 2; j++) {
                pushMatrix();
                multTranslation([i * tile_size, -0.01, j * tile_size]);
                multScale([tile_size, 0.01, tile_size]);
                gl.uniform4fv(gl.getUniformLocation(program, "u_color"),
                    ((i + j) % 2 === 0) ? [0.8, 0.8, 0.8, 1] : [0.4, 0.4, 0.4, 1]);
                uploadModelView();
                CUBE.draw(gl, program, gl.TRIANGLES);
                popMatrix();
            }
        }
    }

        // --- Lagartas do tanque ---
    function drawTrackSegment() {
        // Segmento individual da lagarta (retângulo achatado)
        pushMatrix();
        multScale([0.35, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode);
        popMatrix();
    }


    function drawTrack(side) {
        // side: 1 para direito, -1 para esquerdo
        const trackZ = 0.48 * side;
        const trackY = -0.03; // Posição vertical da lagarta
        
        pushMatrix();
        multTranslation([0, trackY + 0.08, trackZ]);
        multScale([2.0, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        pushMatrix();
        multTranslation([0, trackY - 0.18, trackZ]);
        drawTrackSegment();
        multScale([1.75, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        // Segmentos frontais (ligam superior e inferior)
        pushMatrix();
        multTranslation([-0.92, trackY - 0.05, trackZ]);
        multRotationZ(-65);
        multScale([0.29, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        pushMatrix();
        multTranslation([0.92, trackY - 0.05, trackZ]);
        multRotationZ(65);
        multScale([0.29, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        
    }


    // --- Roda melhorada ---
    function drawWheel(isLeft) {
        // Aro da roda
        pushMatrix();
        multRotationZ(90);
        multRotationX(90);
        multScale([0.18, 0.18, 0.18]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.1, 0.1, 0.1, 1]);
        uploadModelView();
        TORUS.draw(gl, program, mode);
        popMatrix();

        // Centro da roda
        pushMatrix();
        multRotationZ(90);
        multRotationX(90);
        multScale([0.13, 0.02, 0.13]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.3, 0.3, 0.3, 1]);
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        // “Raios” (efeito de jante)
        for (let i = 0; i < 5; i++) {
            pushMatrix(); 
            multRotationY(i * (360 / 5));  // 5 braços
            const offsetZ = isLeft ? -0.9 : 0.9;
            multTranslation([0.2, offsetZ, 0.07]);
            multScale([0.08, 0.02, 0.02]);
            gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.9, 0.9, 0.9, 1]);
            uploadModelView();
            CUBE.draw(gl, program, mode);
            popMatrix(); 
        }
        popMatrix();   
    }

    // --- Base melhorada ---
    function drawBase() {
        // Corpo principal da base
        pushMatrix();
        multScale([1.50, 0.25, 0.9]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.15, 0.35, 0.15, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode);
        popMatrix(); 

        // Detalhes laterais
        pushMatrix();
        multTranslation([0, 0.1, 0.45]);
        multScale([1.61, 0.1, 0.05]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.1, 0.3, 0.1, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode);
        popMatrix();

        pushMatrix();
        multTranslation([0, 0.1, -0.45]);
        multScale([1.61, 0.1, 0.05]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.1, 0.3, 0.1, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode);
        popMatrix();

        // Rodas
        const wheelY = -0.08;
        const wheelZ = 0.48;
        const xPos = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75];
        for (let x of xPos) {
            // lado direito
            pushMatrix();
            multTranslation([x, wheelY, wheelZ]);
            multRotationZ(rg);
            drawWheel(false);
            popMatrix();
            // lado esquerdo
            pushMatrix();
            multTranslation([x, wheelY, -wheelZ]);
            multRotationZ(rg);
            drawWheel(true);
            popMatrix();
        }

        //lagarta direita
        pushMatrix();
        drawTrack(1);
        popMatrix();

        pushMatrix();
        drawTrack(-1);
        popMatrix();
    }


    // Canhão
     function drawCannon() {
        pushMatrix();

        // --- Parte móvel do canhão (inclui a base cilíndrica agora) ---
        // 1. Move o pivô para o centro de rotação
        multTranslation([0, -0.3, -0.05]);
        // 2. Aplica a rotação de elevação do canhão (rc)
        multRotationX(rc); 

        // Base esférica/Cilíndrica (AGORA MÓVEL)
        // Posiciona o cilindro relativo ao pivô para que pareça no mesmo lugar,
        // mas agora gira com o canhão.
        pushMatrix();
        // A posição do cilindro é [0, -0.28, 0] e o pivô é [0, -0.3, -0.05]
        // Ajustamos a translação local: [0, 0.02, 0.05]
        multTranslation([0, 0.02, 0.05]); 
        multScale([0.15, 0.15, 0.15]); 
        multRotationZ(90);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.25, 0.25, 0.25, 1]);
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();

        // --- Corpo do canhão (dois tubos alinhados) ---
        const barrelLength = 1.0;
        const barrelRadius = 0.055;

        // Tubo principal (cinzento)
        pushMatrix();
        multRotationX(90);
        multTranslation([0, 0, barrelLength / 2]); // desloca metade para a frente
        multTranslation([0, 0.5, -0.53]);
        multScale([barrelRadius, barrelLength, barrelRadius]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.35, 0.35, 0.35, 1]); // cinzento
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();

        // Boca do canhão (Torus)
        pushMatrix();
        multTranslation([0, 0.03, barrelLength]); // ponta final do canhão

        const cannonMatrix = modelView(); // matriz acumulada até à boca do canhão
        const modelMatrix = MV.mult(currentViewInverse, cannonMatrix); // remove componente da view

        // Posição: extrai da matriz (coluna 3)
        cannonTipPosition = [modelMatrix[0][3], modelMatrix[1][3], modelMatrix[2][3]];

        const forwardVec = MV.mult(modelMatrix, [0, 0, -1, 0]);
        cannonDirection = MV.normalize([-forwardVec[0], -forwardVec[1], -forwardVec[2]]);
        
        multRotationX(90); // roda o torus para o plano certo
        multScale([0.05, 0.11, 0.05]); // tamanho e espessura do aro

        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.1, 0.1, 0.1, 1]);
        uploadModelView();
        TORUS.draw(gl, program, mode);
        popMatrix();

        popMatrix();
    }

    // --- Cúpula no topo da torre ---
    function drawDome() {
        pushMatrix();
        // Posiciona a cúpula no topo da torre
        multTranslation([0, 0.17, 0]);
        // Escala para fazer uma semi-esfera (achatada na vertical)
        multScale([0.25, 0.15, 0.25]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.08, 0.12, 0.08, 1]);
        uploadModelView();
        SPHERE.draw(gl, program, mode);
        popMatrix();

        pushMatrix();
        multTranslation([0, 0.234, 0]);   
        multScale([0.1, 0.028, 0.1]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.08, 0.32, 0.08, 1]);
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();
    }

    // --- Cabine melhorada ---
    function drawCabin() {
        // Corpo principal da cabine
        pushMatrix();
        multTranslation([0, 0, 0]);
        multScale([0.8, 0.25, 0.7]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.12, 0.4, 0.12, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode);
        popMatrix();

        multRotationY(rb);
        // Torre da cabine
        pushMatrix();
        multTranslation([0, 0.22, 0]);
        multScale([0.5, 0.24, 0.5]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.1, 0.35, 0.1, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode);
        popMatrix();

        pushMatrix();
        multRotationY(rb); // A cúpula também roda com a cabine
        multTranslation([0, 0.17, 0]); // Posição no topo da torre
        drawDome();
        popMatrix();

        // Ponto de fixação do canhão
        pushMatrix();
        multRotationY(-90);
        multTranslation([0, 0.52, 0.25]);
        drawCannon();
        popMatrix();
    }

    // --- Tanque completo ---
    function drawTank() {
        pushMatrix();
        multTranslation(tankPos); // posição global
        multRotationY(tankDir);

        // Escala global do tanque
        multScale([0.45, 0.45, 0.45]);
        multTranslation([0, -0.2, 0]);

        tankMatrix = modelView().slice();
        
        drawBase();

        pushMatrix();
        multTranslation([0, 0.25, 0]);
        drawCabin();
        popMatrix();

        popMatrix();
    }

    function drawTomatoes() {
        for (let t of tomatoes) {
            pushMatrix();
            multTranslation(t.pos);
            multScale([0.08, 0.08, 0.08]);
            gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [1, 0.1, 0.1, 1]);
            uploadModelView();
            SPHERE.draw(gl, program, mode);
            popMatrix();
        }
    }

    function drawScene() {
        const viewMatrix = modelView();
        currentViewInverse = MV.inverse(viewMatrix);

        drawGround(0.3, 24);

        if (renderMode === 0) {
            mode = gl.LINES;
            drawTank();
            drawTomatoes();
        } else {
            mode = gl.TRIANGLES;
            drawTank();
            mode = gl.LINES;
            gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0, 0, 0, 1]);
            gl.lineWidth(2.0);
            drawTank();
            drawTomatoes();
        }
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
            loadMatrix(views[1]);
            drawScene();

            // --- View 2 ---
            gl.viewport(halfWidth, halfHeight, halfWidth, halfHeight);
            mProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 50)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 50);
            uploadProjection();
            loadMatrix(views[2]);
            drawScene();

            // --- View 3 ---
            gl.viewport(0, 0, halfWidth, halfHeight);
            mProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();
            loadMatrix(views[3]);
            drawScene();

            // --- View 4 (Alternância Axonometrica/Oblíqua) ---
            gl.viewport(halfWidth, 0, halfWidth, halfHeight);
            const baseProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            mProjection = view4Oblique ? MV.mult(baseProjection, obliqueMatrix) : baseProjection;
            uploadProjection();
            
            // 1. Inicia sempre com a vista dinâmica (Axonométrica) ou compensada para oblíqua
            loadMatrix(getView4Matrix());
            
            drawScene();
            
        } else {
            // Modo de 1 view ativa
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
            const fov = 45 / zoom; // quanto maior o zoom, menor o ângulo de visão (efeito de zoom)
            const baseProjection = usePerspective
                ? perspective(fov, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            const shouldShear = view4Oblique && activeView === 4;
            mProjection = shouldShear ? MV.mult(baseProjection, obliqueMatrix) : baseProjection;
            uploadProjection();

            // Usa a view ativa baseada no activeView
            switch (activeView) {
                case 1: loadMatrix(views[1]); break;
                case 2: loadMatrix(views[2]); break;
                case 3: loadMatrix(views[3]); break;
                case 4: {
                    // Inicia sempre com a vista dinâmica (Axonométrica) ou compensada para oblíqua
                    loadMatrix(getView4Matrix());
                    break;
                }
                default: loadMatrix(views[activeView] || views[2]); // Default para View 2
            }
            drawScene();
        }
    }


}

const urls = ["shader.vert", "shader.frag"];
loadShadersFromURLS(urls).then(shaders => setup(shaders))
