import { BackdropPass } from './backdrop.js';
import { FogVeil } from './fog.js';
import { project } from './camera.js';
import { Program } from './gl.js';
import { InkPass } from './ink.js';
import { Rain, paintedSky } from './sky.js';
import { PencilPass } from './pencil/pass.js';
import * as shader from './shaders.js';

const SHADOW_SIZE = 2048;
const SHADOW_REACH = 20;
/** Khung tấm ảnh diễn viên tính theo mét: trái, đáy, rộng, cao. */
const ACTOR_BOX = [-1024 / 560 / 2, -0.16, 1024 / 560, 1216 / 560];
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

const rgb = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
const normalize = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Vẽ cảnh: bóng đổ trước, rồi trời, đất, giấy, quầng đèn và đường hướng dẫn. */
export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Trình duyệt không hỗ trợ WebGL2');
    this.gl = gl;
    this.canvas = canvas;
    this.paper = new Program(gl, shader.paperVertex, shader.paperFragment);
    this.shadow = new Program(gl, shader.shadowVertex, shader.shadowFragment);
    this.ground = new Program(gl, shader.groundVertex, shader.groundFragment);
    this.sky = new Program(gl, shader.skyVertex, shader.skyFragment);
    this.glow = new Program(gl, shader.glowVertex, shader.glowFragment);
    this.lines = new Program(gl, shader.lineVertex, shader.lineFragment);
    this.actor = new Program(gl, shader.actorVertex, shader.actorFragment);
    this.actorShadow = new Program(gl, shader.actorVertex, shader.actorShadowFragment);
    this.contact = new Program(gl, shader.contactVertex, shader.contactFragment);
    this.quad = this.createVertices(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2);
    this.lineData = this.createVertices(new Float32Array(3), 3);
    this.fadeLevels = new Float32Array(256 * 64);
    this.createFadeTexture();
    this.createShadowMap();
    // Tấm pháp tuyến của diễn viên lấy mẫu mềm khi dán vào cảnh, còn lúc dò nét thì vẫn lấy đúng điểm.
    this.smooth = gl.createSampler();
    gl.samplerParameteri(this.smooth, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.samplerParameteri(this.smooth, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.backdrop = new BackdropPass(gl);
    this.pencilPass = null;
    this.inkPass = null;
    this.veil = new FogVeil(gl);
  }

  createVertices(data, size) {
    const gl = this.gl, vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { vao, buffer };
  }

  createFadeTexture() {
    const gl = this.gl;
    this.fadeTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.fadeTexture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, 256, 64);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  createShadowMap() {
    const gl = this.gl;
    this.shadowTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTexture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.shadowBuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** scale: phần độ phân giải giữ lại khi máy yếu. */
  resize(camera, scale = 1) {
    const ratio = Math.min(devicePixelRatio || 1, 2) * scale;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
    camera.aspect = w / h;
    camera.height = Math.max(1, this.canvas.clientHeight);
  }

  /** frame là trạng thái từ engine; actors đã được nội suy; lines là các đường hướng dẫn. */
  draw({ frame, assets, camera, actors, hero, lines, mode, time, seconds, people, scale, lens }) {
    const gl = this.gl;
    this.resize(camera, scale);
    if (!assets.atlas) return;
    const scene = { frame, assets, camera, actors, hero, mode, time, people, view: camera.matrix(), chunks: [] };
    for (const [key] of frame.chunks) {
      const chunk = assets.chunks.get(key);
      if (chunk) scene.chunks.push(chunk.mesh);
    }
    this.updateFade(frame.fade, seconds);
    this.veil.update(frame.fog, seconds);
    for (const person of people) if (person.veiled) person.shown = this.veil.level(person.feet[0], person.feet[1]);
    scene.people = people.filter(person => (person.shown ?? 1) > 0.03);
    scene.shadowView = this.shadowMatrix(frame.theme.light, camera.state.focus, frame.theme.reach ?? SHADOW_REACH);
    scene.pencil = frame.style?.mode === 'pencil';
    const ink = !scene.pencil && !frame.viewer?.active && frame.ink;
    this.drawShadows(scene);
    if (scene.pencil) (this.pencilPass ||= new PencilPass(gl)).begin(this.canvas.width, this.canvas.height);
    if (ink) (this.inkPass ||= new InkPass(gl)).begin(this.canvas.width, this.canvas.height);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const plain = !!frame.viewer?.active; // soi nhân vật trên nền trơn: không trời, không đất, không phông
    if (plain) gl.clearColor(0.64, 0.64, 0.66, 1); else gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const plate = !plain && frame.cutscene?.plate; // cắt cảnh có tranh phông riêng thay trời, đất và đồ đạc
    if (!plain && !plate) this.drawSky(scene);
    gl.enable(gl.DEPTH_TEST);
    if (plate) this.backdrop.drawPlate(plate, camera.aspect);
    this.bindTextures(assets);
    // Map có phông vẽ tay thì nền gạch của phông thay cho mặt đất dựng.
    if (!plain && !plate && !frame.backdrop?.layers.length) this.drawGround(scene);
    if (!plain && !plate) this.backdrop.draw(frame.backdrop?.layers, scene.view, frame.theme.name === 'cinema');
    this.drawContact(scene);
    if (!plain && !plate) this.drawPaper(scene); // đồ đạc, phông cũng là map
    this.drawActor(scene);
    this.drawGlow(scene);
    if (scene.pencil) this.pencilPass.end(frame.style, scene);
    if (ink) this.inkPass.end(ink, camera, lens);
    if (frame.theme.rain > 0 && !plain && !scene.pencil) (this.rain ||= new Rain(gl, Program)).draw(frame.theme.rain, time);
    this.drawLines(scene, lines);
  }

  updateFade(slots, seconds) {
    const wanted = slots.join();
    if (wanted === this.fadeWanted && this.fadeSettled) return;
    this.fadeWanted = wanted;
    this.fadeSettled = true;
    const target = new Set(slots), k = 1 - Math.exp(-seconds * 10), levels = this.fadeLevels;
    for (let i = 0; i < levels.length; i++) {
      const goal = target.has(i) ? 1 : 0;
      if (levels[i] === goal) continue;
      levels[i] = Math.abs(goal - levels[i]) < 0.01 ? goal : levels[i] + (goal - levels[i]) * k;
      this.fadeSettled = false;
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fadeTexture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 64, gl.RED, gl.FLOAT, levels);
  }

  /** Khung bóng bám theo từng texel để bóng không rung khi camera chạy. */
  shadowMatrix(light, focus, r) {
    const right = normalize(cross(light, [0, 0, 1])), up = cross(right, light), depth = r * 3.5;
    const texel = 2 * r / SHADOW_SIZE, center = [focus[0] + r / 4, focus[1], focus[2]];
    const x = Math.round(dot(right, center) / texel) * texel, y = Math.round(dot(up, center) / texel) * texel;
    const z = dot(light, center), m = [];
    for (let i = 0; i < 3; i++) m.push(right[i] / r, up[i] / r, light[i] / depth, 0);
    m.push(-x / r, -y / r, -z / depth, 1);
    return m;
  }

  drawShadows(scene) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBuffer);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    const p = this.shadow.use();
    p.mat4('uView', scene.shadowView);
    this.drawMeshes(p, scene);
    this.drawActorShadow(scene);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Trời vẽ tay, chỉ map khai clouds, stars hay city mới có. */
  drawPaintedSky({ frame, camera, time, hero }) {
    const gl = this.gl, t = frame.theme, tan = Math.tan(camera.fov / 2);
    const p = (this.painted ||= new Program(gl, shader.skyVertex, paintedSky)).use(), orb = t.orb ?? [0, 0, 0, 0];
    gl.disable(gl.DEPTH_TEST);
    p.float('uVignette', t.vignette ?? 0.75);
    p.float('uHorizon', Math.tan(camera.state.pitch) / tan);
    p.vec2('uLens', [tan * camera.aspect, tan]);
    p.float('uYaw', camera.state.yaw);
    p.float('uTime', time);
    p.float('uWalk', hero?.[1] ?? 0);
    p.vec3('uTop', rgb(t.skyTop));
    p.vec3('uBottom', rgb(t.skyBottom));
    p.vec3('uLight', rgb(t.cloudLight ?? t.key));
    p.vec3('uDark', rgb(t.cloudDark ?? t.skyTop));
    p.vec3('uOrbColor', rgb(t.orbColor ?? 0xfff2d0));
    p.vec4('uOrb', orb);
    p.vec3('uAmount', [t.clouds ?? 0, t.stars ?? 0, t.city ?? 0]);
    this.drawQuad();
  }

  drawSky(scene) {
    const { frame, camera, pencil } = scene;
    if (!pencil && (frame.theme.clouds || frame.theme.stars || frame.theme.city)) return this.drawPaintedSky(scene);
    const gl = this.gl, p = this.sky.use();
    gl.disable(gl.DEPTH_TEST);
    p.float('uVignette', pencil ? 0 : frame.theme.vignette ?? 0.75);
    p.float('uCinematic', frame.theme.name === 'cinema' && !pencil ? 1 : 0);
    p.vec3('uTop', rgb(frame.theme.skyTop));
    p.vec3('uBottom', rgb(frame.theme.skyBottom));
    p.float('uHorizon', Math.tan(camera.state.pitch) / Math.tan(camera.fov / 2));
    this.drawQuad();
  }

  bindTextures(assets) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTexture);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, assets.atlas);
  }

  setLighting(p, { frame, camera, view, shadowView, time, pencil }) {
    const t = frame.theme, positions = [], colors = [];
    frame.lights.forEach(([x, y, z, r, g, b, radius, power, flicker], i) => {
      const k = power * (1 + flicker * (Math.sin(time * 9 + i * 2.1) * 0.5 + Math.sin(time * 23 + i * 5.3) * 0.5));
      positions.push(x, y, z, radius);
      colors.push(r * k, g * k, b * k);
    });
    p.mat4('uView', view);
    p.mat4('uShadowView', shadowView);
    p.vec3('uEye', camera.eye());
    p.vec3('uAmbient', rgb(t.ambient));
    p.vec3('uKey', rgb(t.key).map(v => v * (t.power ?? 1)));
    p.float('uFill', t.fill ?? 0.15);
    p.float('uCel', t.cel ?? 0);
    p.vec3('uLight', t.light);
    p.vec3('uFog', rgb(t.fog));
    p.vec3('uFocus', camera.state.focus);
    p.float('uDensity', pencil ? 0 : t.density);
    p.float('uVignette', pencil || frame.viewer?.active ? 0 : t.vignette ?? 0.75); // soi nhân vật trên nền trơn: không tối góc, nếu không trán sát mép khung bị tối giả
    p.float('uCinematic', t.name === 'cinema' && !pencil ? 1 : 0);
    p.vec2('uScreen', [this.canvas.width, this.canvas.height]);
    p.int('uShadow', 1);
    p.int('uLightCount', frame.lights.length);
    if (positions.length) {
      p.vec4('uLightPos', positions);
      p.vec3('uLightColor', colors);
    }
  }

  drawGround(scene) {
    const p = this.ground.use();
    this.setLighting(p, scene);
    this.veil.apply(p);
    p.vec3('uGround', rgb(scene.frame.theme.ground));
    p.float('uGrid', scene.mode === 'PLAY' ? 0 : 1);
    this.drawQuad();
  }

  drawPaper(scene) {
    const p = this.paper.use(), at = project(scene.view, [scene.hero[0], scene.hero[1], scene.hero[2] + 0.9]) || [9, 9];
    this.setLighting(p, scene);
    this.veil.apply(p);
    p.int('uFade', 0);
    p.int('uAtlas', 2);
    p.vec3('uHero', [(at[0] * 0.5 + 0.5) * this.canvas.width, (at[1] * 0.5 + 0.5) * this.canvas.height, this.canvas.height * (scene.frame.theme.hole ?? 0.3)]);
    this.setOutside(p, scene.frame);
    this.drawMeshes(p, scene);
  }

  /** Trời ngoài cửa sổ và số trên đồng hồ của phòng; map không có thì tắt. */
  setOutside(p, { outside, clock }) {
    p.float('uSkyAt', outside?.beyond ?? 1e9);
    p.vec4('uSkyOrb', outside ? [...outside.orb, outside.size, outside.sky] : [0, 0, 0, 0]);
    p.vec3('uSkyTop', rgb(outside?.top ?? 0));
    p.vec3('uSkyLow', rgb(outside?.low ?? 0));
    p.vec3('uSkyGlow', rgb(outside?.glow ?? 0));
    p.vec4('uClock', clock ? [...clock.at, clock.size[0]] : [0, 0, 0, 0]);
    p.float('uClockTall', clock?.size[1] ?? 1);
    p.vec4('uDigits', clock?.digits ?? [0, 0, 0, 0]);
    p.vec3('uClockColor', clock?.color ?? [0, 0, 0]);
  }

  drawMeshes(p, { chunks, actors, assets }) {
    p.mat4('uModel', IDENTITY);
    for (const mesh of chunks) mesh.draw();
    for (const actor of actors) {
      const model = assets.models.get(actor.model);
      if (!model || model.counts.length * 12 !== actor.m.length) continue;
      let first = 0;
      model.counts.forEach((count, i) => {
        const m = actor.m, k = i * 12;
        p.mat4('uModel', [m[k], m[k + 1], m[k + 2], 0, m[k + 3], m[k + 4], m[k + 5], 0, m[k + 6], m[k + 7], m[k + 8], 0, m[k + 9], m[k + 10], m[k + 11], 1]);
        model.mesh.draw(first, count);
        first += count;
      });
    }
  }

  placeActor(p, scene, person, right, up) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, person.image);
    p.int('uActor', 3);
    p.vec3('uFeet', person.feet);
    p.vec3('uRight', right);
    p.vec3('uUp', up);
    const [x, y, w, h] = ACTOR_BOX.map(v => v * person.scale), [left, low, wide, tall] = person.box ?? [0, 0, 1, 1]; // tấm vẽ có khi chỉ ôm một phần người
    p.vec4('uBox', [x + left * w, y + low * h, wide * w, tall * h]);
  }

  /** Bóng đổ: tấm ảnh đứng thẳng, quay mặt về phía nguồn sáng. */
  drawActorShadow(scene) {
    for (const person of scene.people.filter(q => !q.lying)) {
      const p = this.actorShadow.use();
      this.placeActor(p, scene, person, normalize(cross(scene.frame.theme.light, [0, 0, 1])), [0, 0, 1]);
      p.mat4('uView', scene.shadowView);
      p.vec3('uEyeAt', scene.camera.eye());
      p.float('uPull', 0);
      p.float('uLean', 0);
      this.drawQuad();
    }
  }

  drawContact({ people, view }) {
    if (!people.length) return;
    const gl = this.gl, p = this.contact.use();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    p.mat4('uView', view);
    for (const person of people) {
      if (person.lying) continue;
      p.vec3('uFeet', person.feet);
      this.drawQuad();
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  drawActor(scene) {
    // Xếp theo chiều sâu nhìn từ máy quay, chênh dưới 25 cm coi như ngang hàng: hai người đứng ngang hàng giữ nguyên thứ tự, máy lia không làm đổi lớp.
    const { forward } = scene.camera.basis(), far = q => Math.round(q.feet.reduce((sum, v, i) => sum + v * forward[i], 0) * 20);
    // Người xa vẽ trước để viền mờ của người gần chồng lên đúng.
    const sorted = [...scene.people].sort((a, b) => Math.abs(far(b) - far(a)) > 5 ? far(b) - far(a) : 0);
    // Người vẽ sau nhô thêm một chút: cùng mặt phẳng thì phép so độ sâu không cắt mất nhau.
    sorted.forEach((person, i) => this.drawPerson(scene, person, person.pull ?? 0.4 + i * 0.02));
  }

  drawPerson(scene, person, pull = 0.4) {
    const gl = this.gl, p = this.actor.use(), { forward, right, up } = scene.camera.basis();
    this.setLighting(p, scene);
    this.placeActor(p, scene, person, right, up);
    p.vec3('uEyeAt', scene.camera.eye());
    p.float('uPull', pull);
    p.float('uLean', person.lean ?? 0);
    p.vec3('uFacing', forward.map(v => -v));
    p.vec3('uAcross', right);
    p.vec3('uAbove', up);
    p.float('uShown', person.shown ?? 1);
    p.float('uGhost', person.ghost ?? 0);
    p.float('uSoft', (person.blur ?? 0) * this.canvas.height); // điểm ảnh màn hình
    p.float('uForm', person.normals ? person.light?.form ?? 0.35 : 0);
    p.int('uNormals', 4);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, person.normals ?? null);
    gl.bindSampler(4, this.smooth);
    p.float('uPencil', scene.pencil ? 1 : 0);
    p.float('uShare', person.light?.share ?? 0.62);
    p.vec3('uTint', person.light?.tint ?? [1, 1, 1]);
    if (person.light?.grade !== undefined && !scene.pencil && scene.frame.theme.name === 'cinema') p.float('uCinematic', person.light.grade);
    if (!scene.pencil) gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.drawQuad();
    gl.bindSampler(4, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.disable(gl.BLEND);
  }

  drawGlow({ frame, camera, view }) {
    const gl = this.gl, p = this.glow.use(), { right, up } = camera.basis();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    p.mat4('uView', view);
    p.vec3('uRight', right);
    p.vec3('uUp', up);
    for (const [x, y, z, r, g, b, radius, power] of frame.lights.filter(l => l[9] !== 0 && this.veil.shows(l[0], l[1]))) {
      p.vec3('uCenter', [x, y, z]);
      p.float('uSize', radius * 0.3);
      p.vec3('uColor', [r * power, g * power, b * power]);
      this.drawQuad();
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  drawLines({ view }, lines) {
    const gl = this.gl, p = this.lines.use();
    p.mat4('uView', view);
    gl.bindVertexArray(this.lineData.vao);
    for (const line of lines) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineData.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(line.points.flat()), gl.DYNAMIC_DRAW);
      p.vec3('uColor', line.color);
      gl.drawArrays(line.loop ? gl.LINE_LOOP : gl.LINES, 0, line.points.length);
    }
  }

  drawQuad() {
    this.gl.bindVertexArray(this.quad.vao);
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }
}
