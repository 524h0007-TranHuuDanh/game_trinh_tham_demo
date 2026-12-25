import { download, getBytes, getFloats, getJson, latestOnly } from './api.js';
import { Mesh, PackedMesh } from './gl.js';

const PAGE = 2048;

/** Giữ lưới và texture khớp với engine: chỉ tải phần mới, bỏ phần không còn nhìn thấy. */
export class Assets {
  constructor(gl) {
    this.gl = gl;
    this.scene = '';
    this.chunks = new Map();
    this.models = new Map();
    this.loading = new Set();
    this.atlasRevision = -1;
    this.pages = 0;
    this.atlas = null;
    this.syncAtlas = latestOnly(() => this.loadAtlas());
  }

  /** Phần đồ trong cảnh đã tải xong, 0..1. */
  progress(frame) {
    const wanted = [...frame.chunks.map(c => this.chunks.has(c[0])), ...frame.actors.map(a => this.models.has(a.model)), this.atlasRevision >= 0];
    return wanted.filter(Boolean).length / wanted.length;
  }

  sync(frame) {
    if (frame.scene !== this.scene) {
      this.chunks.forEach(c => c.mesh.dispose());
      this.chunks.clear();
      this.scene = frame.scene;
    }
    for (const [key, rev] of frame.chunks) {
      const known = this.chunks.get(key);
      if (!known || known.rev !== rev) this.loadChunk(key, rev);
    }
    for (const actor of frame.actors) {
      const known = this.models.get(actor.model);
      if (!known || known.rev !== actor.rev) this.loadModel(actor.model, actor.rev);
    }
    for (const [key, rev] of frame.ahead ?? []) { // vành đệm: tải trước, chưa vẽ
      const known = this.chunks.get(key);
      if (!known || known.rev !== rev) this.loadChunk(key, rev);
    }
    if (this.chunks.size > (frame.ahead ? frame.chunks.length + frame.ahead.length + 6 : 160)) this.forgetHidden(frame);
    if (frame.atlas !== this.atlasRevision) this.syncAtlas();
  }

  forgetHidden(frame) {
    const visible = new Set([...frame.chunks, ...frame.ahead ?? []].map(c => c[0]));
    for (const [key, chunk] of this.chunks) {
      if (visible.has(key)) continue;
      chunk.mesh.dispose();
      this.chunks.delete(key);
    }
  }

  async once(id, task) {
    if (this.loading.has(id)) return;
    this.loading.add(id);
    try {
      await task();
    } catch (error) {
      console.error(error);
    } finally {
      this.loading.delete(id);
    }
  }

  loadChunk(key, rev) {
    const scene = this.scene;
    return this.once(`chunk ${scene} ${key}`, async () => {
      const bytes = await getBytes(`/api/chunk?scene=${encodeURIComponent(scene)}&key=${key}`);
      if (scene !== this.scene || bytes.byteLength < 8) return;
      this.chunks.get(key)?.mesh.dispose();
      this.chunks.set(key, { rev, mesh: new PackedMesh(this.gl, bytes) });
    });
  }

  loadModel(id, rev) {
    return this.once(`model ${id}`, async () => {
      const { data, headers } = await getFloats(`/api/actor?model=${encodeURIComponent(id)}`);
      this.models.get(id)?.mesh.dispose();
      const counts = (headers.get('X-Counts') || '').split(',').map(Number);
      this.models.set(id, { rev, counts, mesh: new Mesh(this.gl, data) });
    });
  }

  async loadAtlas() {
    const gl = this.gl;
    let changes = await getJson(`/api/atlas/changes?since=${this.atlasRevision}`);
    if (changes.pages !== this.pages) {
      changes = await getJson('/api/atlas/changes?since=-1');
      gl.deleteTexture(this.atlas);
      this.atlas = gl.createTexture();
      this.pages = changes.pages;
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 4, gl.RGBA8, PAGE, PAGE, Math.max(1, this.pages));
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
      if (sharper) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    for (const [page, x, y, w, h] of changes.areas) {
      const response = await download(`/api/atlas/region?page=${page}&x=${x}&y=${y}&w=${w}&h=${h}`);
      const pixels = new Uint8Array(await response.arrayBuffer());
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, x, y, page, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    this.atlasRevision = changes.revision;
  }
}
