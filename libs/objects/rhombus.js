export { init, draw };

import { vec3, subtract, cross, normalize, flatten } from '../MV.js';

// Vertices define a rhombic bipyramid (diamond-like shape) centered at the origin
const vertices = [
    vec3(0.0, 0.0, 0.6),  // 0 top apex
    vec3(0.55, 0.0, 0.0), // 1 east mid
    vec3(0.0, 0.4, 0.0),  // 2 north mid
    vec3(-0.55, 0.0, 0.0),// 3 west mid
    vec3(0.0, -0.4, 0.0), // 4 south mid
    vec3(0.0, 0.0, -0.6)  // 5 bottom apex
];

const points = [];
const normals = [];
const faces = [];
const edges = [];

let points_buffer;
let normals_buffer;
let faces_buffer;
let edges_buffer;

let vao;

function init(gl) {
    _build();
    _uploadData(gl);
}

function _build() {
    if (points.length !== 0) return;

    const top = 0;
    const bottom = 5;
    const ring = [1, 2, 3, 4];

    for (let i = 0; i < ring.length; i++) {
        const current = ring[i];
        const next = ring[(i + 1) % ring.length];
        _addTriangle(top, current, next);
    }

    for (let i = 0; i < ring.length; i++) {
        const current = ring[i];
        const next = ring[(i + 1) % ring.length];
        _addTriangle(bottom, next, current);
    }
}

function _addTriangle(a, b, c) {
    const p0 = vertices[a];
    const p1 = vertices[b];
    const p2 = vertices[c];

    const normal = normalize(cross(subtract(p1, p0), subtract(p2, p0)));

    const offset = points.length;

    points.push(p0);
    points.push(p1);
    points.push(p2);
    for (let i = 0; i < 3; i++) normals.push(normal);

    faces.push(offset);
    faces.push(offset + 1);
    faces.push(offset + 2);

    edges.push(offset);
    edges.push(offset + 1);

    edges.push(offset + 1);
    edges.push(offset + 2);

    edges.push(offset + 2);
    edges.push(offset);
}

function _uploadData(gl) {
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    points_buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points_buffer);
    gl.bufferData(gl.ARRAY_BUFFER, flatten(points), gl.STATIC_DRAW);

    const a_position = 0;
    gl.vertexAttribPointer(a_position, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(a_position);

    normals_buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normals_buffer);
    gl.bufferData(gl.ARRAY_BUFFER, flatten(normals), gl.STATIC_DRAW);

    const a_normal = 1;
    if (a_normal !== -1) {
        gl.enableVertexAttribArray(a_normal);
        gl.vertexAttribPointer(a_normal, 3, gl.FLOAT, false, 0, 0);
    }

    gl.bindVertexArray(null);

    faces_buffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces_buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(faces), gl.STATIC_DRAW);

    edges_buffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, edges_buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(edges), gl.STATIC_DRAW);
}

function draw(gl, program, primitive) {
    gl.useProgram(program);

    gl.bindAttribLocation(program, 0, 'a_position');
    gl.bindAttribLocation(program, 1, 'a_normal');

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, primitive === gl.LINES ? edges_buffer : faces_buffer);
    gl.drawElements(primitive, primitive === gl.LINES ? edges.length : faces.length, gl.UNSIGNED_BYTE, 0);
    gl.bindVertexArray(null);
}
