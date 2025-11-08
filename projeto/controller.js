// export {KeyController};

// class KeyController {
//     instance = null;

//     static keyHandlers = {
//         "0": () => { 
//             multiView = !multiView; 
//         },
//         "1": () => { 
//             activeView = 1; 
//             multiView = false; 
//         },
//         "2": () => { 
//             activeView = 2; 
//             multiView = false; 
//         },
//         "3": () => { 
//             activeView = 3; 
//             multiView = false;
//         },
//         "4": () => { 
//             activeView = 4; 
//             multiView = false;
//         },
//         "8": () => { 
//             view4Oblique = !view4Oblique;
//         },
//         "9": () => { 
//             usePerspective = !usePerspective; 
//         },
//         ' ': () => {
//             mode = (mode === gl.LINES) ? gl.TRIANGLES : gl.LINES;
//         },
//         'E': () => {
//             tankPos[1] += Math.sin(rb * Math.PI / 180) * tankSpeed;
//             tankPos[2] -= Math.cos(rb * Math.PI / 180) * tankSpeed;
//             rg -= 10; // rodas rodam no sentido correto
//         },
//         'Q': () => {
//             tankPos[1] -= Math.sin(rb * Math.PI / 180) * tankSpeed;
//             tankPos[2] += Math.cos(rb * Math.PI / 180) * tankSpeed;
//             rg += 10; // rodas rodam no sentido inverso
//         },
//         'S': () => {
//             if (rc < 20) rc += 2; // limite superior para não atravessar o corpo
//         },
//         'W': () => {
//             if (rc > -20) rc -= 2; // limite inferior
//         },
//         'A': () => {
//             rb += 3; // roda cabine para a esquerda
//         },
//         'D': () => {
//             rb -= 3; // roda cabine para a direita
//         },
//         'R': () => {
//             // Reset posição e rotações do tanque
//             tankPos = [0, 0.2, 0];
//             rg = 0;  // rodas
//             rb = 0;  // cabine
//             rc = 0;  // canhão
//             zoom = 1.0; // zoom normal
//         },
//         'Z': () => {
//             // Usa a posição e direção do canhão que foram calculadas
//             tomatoes.push({
//                 pos: [...cannonTipPosition], // Cópia da posição da boca
//                 vel: [
//                     cannonDirection[0] * tomatoSpeed, 
//                     cannonDirection[1] * tomatoSpeed, 
//                     cannonDirection[2] * tomatoSpeed
//                 ],
//                 life: 300
//             });
//         }
//     }
    
//     activatedKeys;

//     constructor() {
//         this.activatedKeys = [];
//     }
    
//     static getInstance() {
//         if(this.instance == null) {
//             this.instance = new KeyController();
//         }

//         return this.instance;
//     }

//     activateKey(key) {
//         this.activatedKeys.push(key.toUpperCase());
//     }

//     deactivateKey(key) {
//         let keyIdx = this.activatedKeys.indexOf(key.toUpperCase());

//         if(keyIdx != -1) {
//             this.activatedKeys.splice(keyIdx, 1);
//         }
//     }

//     executeKeys() {
//         this.activatedKeys.forEach((key) => {
//             KeyController.keyHandlers[key]();
//         });
//     }
// }