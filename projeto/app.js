import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from "../../libs/utils.js";
import { ortho, lookAt, flatten, perspective } from "../../libs/MV.js";
import { modelView, loadMatrix, multRotationX, multRotationY, multRotationZ, multScale, multTranslation, popMatrix, pushMatrix } from "../../libs/stack.js";

import * as CUBE from '../../libs/objects/cube.js';
import * as CYLINDER from '../../libs/objects/cylinder.js';
import * as SPHERE from '../../libs/objects/sphere.js';
import * as TORUS from '../../libs/objects/torus.js';


// Multi / single viewport control
let mode;
let multiView = true; // start with 4 viewports
let activeView = 2;   // when in single view, which camera to use (1..4)
let view4Oblique = true; // toggle axonometric/oblique for view 4 with '8'
let usePerspective = false; // toggle with '9'
let renderMode = 0; // 0: Sólido+Contorno, 1: Apenas Wireframe


// import * as CONTROLER from './controller.js';
class KeyController {
    instance = null;

    static keyHandlers = {
        "0": () => { 
            multiView = !multiView; 
        },
        "1": () => { 
            activeView = 1; 
            multiView = false; 
        },
        "2": () => { 
            activeView = 2; 
            multiView = false; 
        },
        "3": () => { 
            activeView = 3; 
            multiView = false;
        },
        "4": () => { 
            activeView = 4; 
            multiView = false;
        },
        "8": () => { 
            view4Oblique = !view4Oblique;
        },
        "9": () => { 
            usePerspective = !usePerspective; 
        },
        ' ': () => {
            renderMode = (renderMode + 1) % 2; // Alterna entre 0 e 1
        },
        'E': () => {
            tankPos[0] += Math.sin(rb * Math.PI / 180) * tankSpeed;
            tankPos[2] -= Math.cos(rb * Math.PI / 180) * tankSpeed;
            rg -= 10; // rodas rodam no sentido correto
        },
        'Q': () => {
            tankPos[0] -= Math.sin(rb * Math.PI / 180) * tankSpeed;
            tankPos[2] += Math.cos(rb * Math.PI / 180) * tankSpeed;
            rg += 10; // rodas rodam no sentido inverso
        },
        'S': () => {
            if (rc < 20) rc += 2; // limite superior para não atravessar o corpo
        },
        'W': () => {
            if (rc > -20) rc -= 2; // limite inferior
        },
        'A': () => {
            rb += 3; // roda cabine para a esquerda
        },
        'D': () => {
            rb -= 3; // roda cabine para a direita
        },
        'R': () => {
            // Reset posição e rotações do tanque
            tankPos = [0, 0.2, 0];
            rg = 0;  // rodas
            rb = 0;  // cabine
            rc = 0;  // canhão
            zoom = 1.0; // zoom normal
        },
        'Z': () => {
            // Usa a posição e direção do canhão que foram calculadas
            tomatoes.push({
                pos: [...cannonTipPosition], // Cópia da posição da boca
                vel: [
                    cannonDirection[0] * tomatoSpeed, 
                    cannonDirection[1] * tomatoSpeed, 
                    cannonDirection[2] * tomatoSpeed
                ],
                life: 300
            });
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
        if (!this.activatedKeys.includes(k)) { // evita duplicados
            this.activatedKeys.push(k);
        }
    }


    deactivateKey(key) {
        let keyIdx = this.activatedKeys.indexOf(key.toUpperCase());

        if(keyIdx != -1) {
            this.activatedKeys.splice(keyIdx, 1);
        }
    }

    executeKeys() {
    // teclas contínuas
    this.activatedKeys.forEach((key) => {
        if (["W", "A", "S", "D", "Q", "E", "Z"].includes(key)) {
        KeyController.keyHandlers[key]();
        }
    });
    }
}


// --- Variáveis Globais (Parâmetros do Modelo e Vistas) ---
let ag = 0; // Exemplo para o futuro tomate/garra
let rg = 0; // Rotação das rodas
let rb = 0; // Rotação da cabine (Y-axis)
let rc = 0; // Rotação do canhão (X-axis)

let tankPos = [0, 0.2, 0]; // posição global do tanque
let tankSpeed = 0.02;      // velocidade de movimento

// Parâmetros de Câmera/Projeção
let zoom = 1.0;
let mProjection;
let mView;
let aspect;

let tomatoes = [];
let gravity = [0, -0.002, 0]; // gravidade leve
let tomatoSpeed = 0.05;       // velocidade inicial
let tankMatrix = null;
let dt = 1; // Passo de tempo para integração (valor genérico)

let cannonTipPosition = [0, 0, 0]; // Posição da boca do canhão no mundo
let cannonDirection = [0, 0, 1]

// Posição inicial do Tanque: Centro do chassis é [0, 0.5, 0] para ficar no chão (Y=0)
function setup(shaders) {
    let canvas = document.getElementById("gl-canvas");
    aspect = canvas.width / canvas.height;

    /** @type WebGL2RenderingContext */
    let gl = setupWebGL(canvas);
    let program = buildProgramFromSources(gl, shaders["shader.vert"], shaders["shader.frag"]);
    mode = gl.LINES; 

    // Vistas iniciais (perspetiva 2)
    mView = lookAt([2, 1.2, 1], [0, 0.4, 0], [0, 1, 0]);
    mProjection = ortho(-aspect, aspect, -1, 1, 0.01, 3);

    resize_canvas();
    window.addEventListener("resize", resize_canvas);

    gl.clearColor(0.25, 0.25, 0.25, 1.0);
    gl.enable(gl.DEPTH_TEST);

    CUBE.init(gl);
    CYLINDER.init(gl);
    SPHERE.init(gl);
    TORUS.init(gl);

    const views = {
        1: lookAt([0, 0.5, 3.5], [0, 0.4, 0], [0, 1, 0]),     // Vista 1: Lateral (Z+)
        2: lookAt([3.5, 1.8, 3.5], [0, 0.4, 0], [0, 1, 0]),  // Vista 2: Perspetiva
        3: lookAt([0, 4.0, 0], [0, 0.4, 0], [0, 0, -1]),    // Vista 3: Topo
        // Vista 4: Frontal. Será ajustada em setCamera (perspetiva/obliqua)
        4: lookAt([3.5, 0.5, 0], [0, 0.4, 0], [0, 1, 0])     
    };

    canvas.onwheel = function(event) {
        event.preventDefault(); // Evita scroll da página
        const zoomFactor = event.deltaY * 0.005; 
        zoom = Math.max(0.1, zoom + zoomFactor); // Limite mínimo de zoom
    }

    let controller = KeyController.getInstance();

    document.addEventListener("keydown", (event) => {
        const key = event.key.toUpperCase();
        if (["0","1","2","3","4","8","9",' ',"R"].includes(key)) {
            KeyController.keyHandlers[key]();
        } else {
            controller.activateKey(key);
        }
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

    function matrixMultiply(a, b) {
        const result = new Array(16);
        for (let row = 0; row < 4; ++row) {
            for (let col = 0; col < 4; ++col) {
                result[col * 4 + row] =
                    a[0 * 4 + row] * b[col * 4 + 0] +
                    a[1 * 4 + row] * b[col * 4 + 1] +
                    a[2 * 4 + row] * b[col * 4 + 2] +
                    a[3 * 4 + row] * b[col * 4 + 3];
            }
        }
        return result;
    }


    function normalize(v) {
        const len = Math.hypot(v[0], v[1], v[2]);
        return len > 0 ? [v[0]/len, v[1]/len, v[2]/len] : [0,0,0];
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
        multScale([1.7, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        
        pushMatrix();
        multTranslation([0, trackY - 0.18, trackZ]);
        drawTrackSegment();
        multScale([1.45, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        // Segmentos frontais (ligam superior e inferior)
        pushMatrix();
        multTranslation([-0.78, trackY - 0.05, trackZ]);
        multRotationZ(-65);
        multScale([0.29, 0.01, 0.15]); // Comprimento, altura, largura
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.2, 0.2, 0.2, 1]);
        uploadModelView();
        CUBE.draw(gl, program, mode); 
        popMatrix();
        
        pushMatrix();
        multTranslation([0.78, trackY - 0.05, trackZ]);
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
        const xPos = [-0.6, -0.3, 0, 0.3, 0.6];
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

        // Base esférica (fixa)
        pushMatrix();
        multTranslation([0, -0.28, 0]);
        multScale([0.15, 0.15, 0.15]); 
        multRotationZ(90);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.25, 0.25, 0.25, 1]);
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();

        // --- Parte móvel do canhão ---
        // move o pivô para o centro da base da esfera (ponto de rotação)
        multTranslation([0, -0.3, -0.05]);
        multRotationX(rc); // rotação no pivô certo

        // --- Corpo do canhão (dois tubos alinhados) ---
        const barrelLength = 1.0;
        const barrelRadius = 0.055;

        // Tubo principal (cinzento)
        pushMatrix();
        multRotationX(90);
        multTranslation([0, 0, barrelLength / 2]); // desloca metade para a frente
        multTranslation([0, 0.5, -0.5]);
        multScale([barrelRadius, barrelLength, barrelRadius]);
        gl.uniform4fv(gl.getUniformLocation(program, "u_color"), [0.35, 0.35, 0.35, 1]); // cinzento
        uploadModelView();
        CYLINDER.draw(gl, program, mode);
        popMatrix();



        // Boca do canhão (Torus)
        pushMatrix();
        multTranslation([0, 0, barrelLength]); // ponta final do canhão
        multRotationX(90); // roda o torus para o plano certo
        multScale([0.05, 0.11, 0.05]); // tamanho e espessura do aro

        const cannonMatrix = modelView(); // matriz acumulada até à boca do canhão
    
        // Posição: extrai da matriz (coluna 3)
        cannonTipPosition = [cannonMatrix[12], cannonMatrix[13], cannonMatrix[14]];
        
        // Direção: vetor Z local transformado (coluna 2 da matriz, ou índices 8-10)
        // Na direção negativa do eixo Z local do canhão (para onde aponta)
        cannonDirection = normalize([-cannonMatrix[8], -cannonMatrix[9], -cannonMatrix[10]]);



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
        multRotationY(90);

        // 🔹 Escala global do tanque (ajusta aqui o tamanho)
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
        drawGround(0.3, 12);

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

        controller.executeKeys();

        const activeTomatoes = [];
        for (let t of tomatoes) {
            // integração de velocidade (v_i = v_{i-1} + g*dt)
            t.vel[0] += gravity[0] * dt;
            t.vel[1] += gravity[1] * dt;
            t.vel[2] += gravity[2] * dt;

            // integração de posição (p_i = p_{i-1} + v_i*dt)
            t.pos[0] += t.vel[0] * dt;
            t.pos[1] += t.vel[1] * dt;
            t.pos[2] += t.vel[2] * dt;

            // Limpar tomates que caíram (y < 0) ou saíram muito
            if (t.pos[1] > -0.5 && (t.pos[0] < 20 || t.pos[0] > -20)) {
                 activeTomatoes.push(t);
            }
        }
        tomatoes = activeTomatoes; // Atualiza a lista com apenas os ativos

    

        if (multiView) {
            // Modo 4 views
            const halfWidth = gl.canvas.width / 2;
            const halfHeight = gl.canvas.height / 2;

            // --- View 1 ---
            gl.viewport(0, halfHeight, halfWidth, halfHeight);
            mProjection = ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();
            loadMatrix(views[1]);
            drawScene();

            // --- View 2 ---
            gl.viewport(halfWidth, halfHeight, halfWidth, halfHeight);
            mProjection = usePerspective
                ? perspective(45, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();
            loadMatrix(views[2]);
            drawScene();

            // --- View 3 ---
            gl.viewport(0, 0, halfWidth, halfHeight);
            mProjection = ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();
            loadMatrix(views[3]);
            drawScene();

            // --- View 4 ---
            gl.viewport(halfWidth, 0, halfWidth, halfHeight);
            const view4 = view4Oblique
                ? lookAt([3.5, 1.5, 0], [0, 0.4, 0], [0, 1, 0])
                : views[4];
            mProjection = ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();
            loadMatrix(view4);
            drawScene();

        } else {
            // Modo de 1 view ativa
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
            mProjection = usePerspective
                ? perspective(45, aspect, 0.01, 20)
                : ortho(-aspect * zoom, aspect * zoom, -zoom, zoom, 0.01, 20);
            uploadProjection();

            // Usa a view ativa baseada no activeView
            let currentView;
            switch (activeView) {
                case 1: currentView = views[1]; break;
                case 2: currentView = views[2]; break;
                case 3: currentView = views[3]; break;
                case 4: 
                    currentView = view4Oblique
                        ? lookAt([3.5, 1.5, 0], [0, 0.4, 0], [0, 1, 0])
                        : views[4];
                    break;
                default: currentView = views[2];
            }
            loadMatrix(currentView);
            drawScene();
        }
    }


}

const urls = ["shader.vert", "shader.frag"];
loadShadersFromURLS(urls).then(shaders => setup(shaders))