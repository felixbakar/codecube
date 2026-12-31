import { lookAt, multiply, normalize, perspective, scale, translate } from './math.js';
import { DEPTH, SURFACES, VERTEX } from './shaders.js';
import { Shape } from './geometry.js';
import { SURFACE } from './materials.js';

const ATTRIBUTES = [['aPosition', 3, 0], ['aNormal', 3, 12], ['aColor', 3, 24], ['aMaterial', 1, 36]];
const STRIDE = 40;
const SHADOW_SIZE = 1536;
const NEAR = 8;
const FAR = 32;

/** Drawing quality, best first. The scene steps down when a phone can't keep up. */
export const QUALITY = [
  { pixelRatio: 2.5, mirror: true },
  { pixelRatio: 1.75, mirror: true },
  { pixelRatio: 1.25, mirror: false },
];

const SUN = normalize([-0.42, 1, 0.52]);
const SUN_TARGET = [2.5, 0, 1.3];
const LIGHT_MATRIX = multiply(
  [1 / 4.4, 0, 0, 0, 0, 1 / 4, 0, 0, 0, 0, -1 / 9, 0, 0, 0, -1, 1],
  lookAt(SUN_TARGET.map((c, i) => c + SUN[i] * 9), SUN_TARGET).matrix,
);

/**
 * Thin WebGL layer: turns shapes into meshes and draws a list of
 * { mesh, matrix } with sun, shadows and a polished floor.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.shapes = new Map(); // mesh → function that builds it, to restore after a lost context
    canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      this.#setUp();
      for (const [mesh, build] of this.shapes) this.#upload(mesh, build);
      this.onRestore?.();
    });
    this.#setUp();
    this.floor = this.mesh((shape) => {
      const p = (x, z) => [x, 0, z, 0, 1, 0, 1, 1, 1, SURFACE.FLOOR];
      shape.vertices.push(p(-9, -9), p(14, -9), p(14, 12), p(-9, -9), p(14, 12), p(-9, 12));
    });
  }

  mesh(build) {
    const mesh = { buffer: null, count: 0 };
    this.shapes.set(mesh, build);
    this.#upload(mesh, build);
    return mesh;
  }

  remove(mesh) {
    this.gl.deleteBuffer(mesh.buffer);
    this.shapes.delete(mesh);
  }

  /** `camera` = { eye, target, halfAngleTan }, `look` = { face, beacon, cube, quality }. */
  render(items, camera, look) {
    const { gl, canvas } = this;
    if (gl.isContextLost()) return;
    const quality = QUALITY[look.quality];
    const ratio = Math.min(window.devicePixelRatio || 1, quality.pixelRatio);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }

    // 1. Shadows, seen from the sun.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTarget);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.#use(this.depth, LIGHT_MATRIX);
    for (const item of items) this.#draw(this.depth, item.mesh, item.matrix);

    // 2. The picture.
    const view = multiply(perspective(camera.halfAngleTan, width / height, NEAR, FAR), lookAt(camera.eye, camera.target).matrix);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0.45, 0.47, 0.5, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.#use(this.surfaces, view);
    const u = this.surfaces.uniforms;
    gl.uniform1i(u.uShadow, 0);
    gl.uniform3fv(u.uEye, camera.eye);
    gl.uniform3fv(u.uFace, look.face);
    gl.uniform3fv(u.uBeacon, look.beacon);
    gl.uniform4fv(u.uCube, look.cube);
    gl.uniform1f(u.uFloorAlpha, quality.mirror ? 0.86 : 1);
    if (quality.mirror) {
      const mirror = scale(1, -1, 1);
      for (const item of items) this.#draw(this.surfaces, item.mesh, multiply(mirror, item.matrix));
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    gl.enable(gl.BLEND);
    this.#draw(this.surfaces, this.floor, translate(0, 0, 0));
    gl.disable(gl.BLEND);
    for (const item of items) this.#draw(this.surfaces, item.mesh, item.matrix);
  }

  #setUp() {
    const gl = this.canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    this.depth = this.#program(DEPTH);
    this.surfaces = this.#program(SURFACES);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW_SIZE, SHADOW_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [key, value] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) {
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], gl[value]);
    }
    const depthBuffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADOW_SIZE, SHADOW_SIZE);
    this.shadowTarget = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuffer);

    ATTRIBUTES.forEach((_, index) => gl.enableVertexAttribArray(index));
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  #program(fragment) {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    ATTRIBUTES.forEach(([name], index) => gl.bindAttribLocation(program, index, name));
    gl.linkProgram(program);
    const names = ['uCamera', 'uModel', 'uLight', 'uShadow', 'uEye', 'uFace', 'uBeacon', 'uCube', 'uFloorAlpha'];
    return { program, uniforms: Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) };
  }

  #upload(mesh, build) {
    const { gl } = this;
    const shape = new Shape();
    build(shape);
    mesh.buffer = gl.createBuffer();
    mesh.count = shape.vertices.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, shape.toArray(), gl.STATIC_DRAW);
  }

  #use(target, cameraMatrix) {
    this.gl.useProgram(target.program);
    this.gl.uniformMatrix4fv(target.uniforms.uCamera, false, cameraMatrix);
    this.gl.uniformMatrix4fv(target.uniforms.uLight, false, LIGHT_MATRIX);
  }

  #draw(target, mesh, matrix) {
    const { gl } = this;
    if (!mesh.count) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    ATTRIBUTES.forEach(([, size, offset], index) => gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE, offset));
    gl.uniformMatrix4fv(target.uniforms.uModel, false, matrix);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }
}
