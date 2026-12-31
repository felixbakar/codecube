import { lookAt, multiply, normalize, perspective, scale, translate } from './math.js';
import { DEPTH, SURFACES, VERTEX } from './shaders.js';
import { Shape } from './geometry.js';
import { SURFACE } from './materials.js';

const ATTRIBUTES = [['aPosition', 3, 0], ['aNormal', 3, 12], ['aColor', 3, 24], ['aMaterial', 1, 36]];
const UNIFORMS = [
  'uCamera', 'uModel', 'uLight', 'uShadow', 'uEye', 'uFace', 'uBeacon', 'uCube', 'uAltitude', 'uFloorAlpha', 'uFloorKind', 'uMirror',
  'uFloorDark', 'uFloorLight', 'uSun', 'uSky', 'uGround', 'uGhost', 'uFog', 'uHoles', 'uHoleCount',
];
const STRIDE = 40;
const SHADOW_SIZE = 1536;
const NEAR = 6;
const FAR = 60;
const MAX_HOLES = 12;

/** Drawing quality, best first. The view steps down when a phone can't keep up. */
export const QUALITY = [
  { pixelRatio: 2.5, mirror: true },
  { pixelRatio: 1.75, mirror: true },
  { pixelRatio: 1.25, mirror: false },
];

const SUN = normalize([-0.42, 1, 0.52]);
const SUN_TARGET = [2.5, 0, 1.3];
const LIGHT_MATRIX = multiply(
  [1 / 5, 0, 0, 0, 0, 1 / 4.4, 0, 0, 0, 0, -1 / 9, 0, 0, 0, -1, 1],
  lookAt(SUN_TARGET.map((c, i) => c + SUN[i] * 9), SUN_TARGET).matrix,
);

/**
 * Thin WebGL layer: turns shapes into meshes and draws a list of
 * { mesh, matrix } with sun, shadows and a floor. An item can also have
 *   noShadow  true for things that shine
 *   ghost     [r, g, b] to draw it half see-through in one color
 *   onTop     true to never be hidden behind anything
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
      shape.vertices.push(p(-40, -40), p(45, -40), p(45, 40), p(-40, -40), p(45, 40), p(-40, 40));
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

  /**
   * `camera` = { eye, target, halfAngleTan }
   * `look` = { quality, setting, face, beacon, cube, altitude, holes }, where
   * `setting` is the light and floor of a stage, see stages/index.js.
   */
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
    for (const item of items) if (!item.noShadow) this.#draw(this.depth, item.mesh, item.matrix);

    // 2. The picture.
    const { light, floor, sky } = look.setting;
    const mirrored = quality.mirror && floor.mirror;
    const view = multiply(perspective(camera.halfAngleTan, width / height, NEAR, FAR), lookAt(camera.eye, camera.target).matrix);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(...sky, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.#use(this.surfaces, view);
    const u = this.surfaces.uniforms;
    const holes = look.holes.slice(0, MAX_HOLES);
    gl.uniform1i(u.uShadow, 0);
    gl.uniform3fv(u.uEye, camera.eye);
    gl.uniform3fv(u.uFace, look.face);
    gl.uniform3fv(u.uBeacon, look.beacon);
    gl.uniform4fv(u.uCube, look.cube);
    gl.uniform1f(u.uAltitude, look.altitude);
    gl.uniform1f(u.uFloorAlpha, mirrored ? 0.86 : 1);
    gl.uniform1f(u.uFloorKind, floor.kind);
    gl.uniform3fv(u.uFloorDark, floor.dark);
    gl.uniform3fv(u.uFloorLight, floor.light);
    gl.uniform3fv(u.uSun, light.sun);
    gl.uniform3fv(u.uSky, light.sky);
    gl.uniform3fv(u.uGround, light.ground);
    gl.uniform4fv(u.uFog, [...sky, look.setting.fog ?? 0]);
    gl.uniform3fv(u.uHoles, Array.from({ length: MAX_HOLES }, (_, i) => holes[i] ?? [0, 0, 0]).flat());
    gl.uniform1f(u.uHoleCount, holes.length);
    gl.uniform4fv(u.uGhost, [0, 0, 0, 0]);
    if (mirrored) {
      const mirror = scale(1, -1, 1);
      gl.uniform1f(u.uMirror, 1);
      for (const item of items) this.#draw(this.surfaces, item.mesh, multiply(mirror, item.matrix));
      gl.uniform1f(u.uMirror, 0);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    gl.enable(gl.BLEND);
    this.#draw(this.surfaces, this.floor, translate(0, 0, 0));
    gl.disable(gl.BLEND);
    for (const item of items) if (!item.ghost && !item.onTop) this.#draw(this.surfaces, item.mesh, item.matrix);
    for (const item of items) {
      if (!item.ghost) continue;
      gl.uniform4fv(u.uGhost, [...item.ghost, 1]);
      this.#draw(this.surfaces, item.mesh, item.matrix);
    }
    gl.uniform4fv(u.uGhost, [0, 0, 0, 0]);
    gl.depthRange(0, 0.02);
    for (const item of items) if (item.onTop) this.#draw(this.surfaces, item.mesh, item.matrix);
    gl.depthRange(0, 1);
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
    return { program, uniforms: Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) };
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
