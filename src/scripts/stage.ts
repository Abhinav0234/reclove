// The Total Kinematics hidden-line stage, ported from totalkinematics.tech (src/scripts/stage.ts) and drawn in Clove's
// colours. It reads the same model folders: model.json and model.bin.gz for geometry, motion.json and motion.bin.gz
// for one loop of motion. Here the stage sits in a box on the page and shows one model at a time; the recorded run,
// the scroll-driven camera and the pointer sway of the original are left out.
import * as THREE from 'three';
import { BG, INK, place, type Range } from './ink';

interface Manifest {
  meshes: { low: number[]; span: number[]; position: Range; index: Range; wide: boolean; lines: Range }[];
  links: { name: string; group: string; mesh: number | null; instances: { mesh: number; matrix: number[] }[] }[];
}

interface Clip {
  fps: number;
  frames: number;
  speed: number;
  links: string[];
  motion: Range;
}

export interface Shot {
  model: string;
  target: [number, number, number];
  distance: number;
  azimuth: number;
  elevation: number;
  fov: number;
  /** Radius of the shadow under the model, in metres. */
  shadow: number;
  /** How far out from the camera's target the floor's grid shows, in metres. */
  reach: number;
}

/** Groups drawn fainter than the rest of their model. */
const FAINT: Record<string, number> = { wearer: 0.3 };

const still = { fov: 30 };

/** One camera per model, from the original's own shots. */
export const SHOTS: Record<string, Shot> = {
  tk1: { ...still, model: 'tk1', target: [0, 0.56, 0], distance: 3.05, azimuth: 32, elevation: 8, shadow: 0.42, reach: 1.7 },
  hand1: { ...still, model: 'hand1', target: [0, 0.25, 0], distance: 1.55, azimuth: 28, elevation: 10, shadow: 0.14, reach: 0.8 },
  glove1: { ...still, model: 'glove1', target: [0, 0.09, 0], distance: 0.74, azimuth: 50, elevation: 16, shadow: 0.1, reach: 0.42 },
  dog1: { ...still, model: 'dog1', target: [0, 0.2, 0], distance: 1.95, azimuth: 50, elevation: 12, shadow: 0.34, reach: 1.1 },
};

const faceVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

const faceFragment = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uInk;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    float facing = abs(dot(n, v));
    float rim = pow(1.0 - facing, 3.0);
    float key = max(dot(n, normalize(vec3(0.3, 0.8, 0.5))), 0.0);
    vec3 color = uBg + uInk * (0.004 + key * 0.008 + rim * 0.03);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const floorVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const floorFragment = /* glsl */ `
  uniform float uOffset;
  uniform float uShadow;
  uniform float uReach;
  uniform vec2 uCentre;
  uniform vec3 uInk;
  uniform vec3 uBg;
  varying vec3 vWorld;
  float grid(vec2 p, float step, float width) {
    vec2 g = abs(fract(p / step - 0.5) - 0.5) / fwidth(p / step);
    return 1.0 - min(min(g.x, g.y) / width, 1.0);
  }
  void main() {
    vec2 p = vec2(vWorld.x + uOffset, vWorld.z);
    float r = length(vWorld.xz - uCentre);
    float fade = smoothstep(uReach, 0.3, r);
    float minor = grid(p, 0.1, 1.0) * 0.014;
    float major = grid(p, 0.5, 1.2) * 0.04;
    float shadow = smoothstep(uShadow, 0.0, length(vWorld.xz * vec2(1.0, 1.35))) * 0.5;
    vec3 color = uBg + uInk * (minor + major) * fade;
    color = mix(color, uBg * 0.5, shadow);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** One material draws the faces of every model, and one for each shade their lines. */
const FACES = new THREE.ShaderMaterial({
  vertexShader: faceVertex,
  fragmentShader: faceFragment,
  uniforms: { uBg: { value: BG }, uInk: { value: INK } },
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
const LINES = new Map<number, THREE.LineBasicMaterial>();
function lines(opacity: number) {
  let material = LINES.get(opacity);
  if (!material) LINES.set(opacity, (material = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity })));
  return material;
}

class HttpError extends Error {
  constructor(
    url: string,
    readonly status: number,
  ) {
    super(`${url}: ${status}`);
  }
}

function abortError(signal: AbortSignal) {
  return signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError');
}

function waitMs(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(abortError(signal));
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(id);
      reject(abortError(signal));
    };
    const id = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new HttpError(url, response.status);
  return response.json();
}

/** Run a download again when the network drops it or a server returns 5xx, after 1, 2 and 4 s: a phone that loses its
 * signal for a moment must not leave the stage empty. Stops at once when `signal` aborts. */
async function retried<T>(attempt: () => Promise<T>, signal: AbortSignal, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    if (signal.aborted) throw abortError(signal);
    try {
      return await attempt();
    } catch (error) {
      if (signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) throw error;
      const transient = error instanceof TypeError || (error instanceof HttpError && error.status >= 500 && error.status < 600);
      if (i >= tries || !transient) throw error;
      await waitMs(1000 * 2 ** (i - 1), signal);
    }
  }
}

/** Geometry is stored as steps: each number is its difference from the one three before it. The running sum, which
 * wraps at the array's width, gives the numbers back. */
function sums<T extends Uint16Array | Uint32Array>(steps: T): T {
  const out = steps.slice() as T;
  for (let i = 3; i < out.length; i++) out[i] += out[i - 3];
  return out;
}

/** A mesh's points sit on a 16-bit grid over the mesh's own box. */
function metres(grid: Uint16Array, low: number[], span: number[]): Float32Array {
  const out = new Float32Array(grid.length);
  for (let i = 0; i < grid.length; i++) out[i] = low[i % 3] + (grid[i] / 65535) * span[i % 3];
  return out;
}

async function fetchBuffer(url: string, onProgress: (share: number) => void, signal: AbortSignal): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new HttpError(url, response.status);
  if (!response.body) throw new Error(`${url}: empty response body`);
  const total = Number(response.headers.get('content-length')) || 0;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (signal.aborted) throw abortError(signal);
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total) onProgress(Math.min(received / total, 1));
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  onProgress(1);
  // A static host sends the gzip file as it is. A server that adds Content-Encoding has undone it already, and the
  // exporter never writes data that starts the way gzip does, so the first two bytes tell.
  const gzipped = out[0] === 0x1f && out[1] === 0x8b;
  if (!gzipped) return out.buffer;
  return new Response(new Blob([out]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

const damp = (current: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));

/** One model on the stage: its links, the lines that get drawn in, and the loop it plays. */
class Model {
  readonly root = new THREE.Group();
  private links = new Map<string, THREE.Object3D>();
  private geometries: THREE.BufferGeometry[] = [];
  private plotted: THREE.BufferGeometry[] = [];
  private plot = 1;
  private order: THREE.Object3D[] = [];
  private motion: Float32Array;
  private time = 0;

  constructor(
    manifest: Manifest,
    geometry: ArrayBuffer,
    private clip: Clip,
    motion: ArrayBuffer,
  ) {
    this.root.rotation.x = -Math.PI / 2;
    this.root.visible = false;
    this.build(manifest, geometry);
    this.motion = new Float32Array(motion, clip.motion[0], clip.motion[1]);
    this.order = clip.links.map((name) => this.links.get(name)!);
    place(this.order, this.motion, this.clip.frames, 0);
  }

  get speed() {
    return this.clip.speed;
  }

  private build(manifest: Manifest, buffer: ArrayBuffer) {
    const shared = manifest.meshes.map((m) => {
      const points = ([offset, count]: Range) => new THREE.BufferAttribute(metres(sums(new Uint16Array(buffer, offset, count)), m.low, m.span), 3);
      const index = new (m.wide ? Uint32Array : Uint16Array)(buffer, m.index[0], m.index[1]);
      const faces = new THREE.BufferGeometry();
      faces.setAttribute('position', points(m.position));
      faces.setIndex(new THREE.BufferAttribute(sums(index), 1));
      faces.computeVertexNormals();
      const edges = new THREE.BufferGeometry();
      edges.setAttribute('position', points(m.lines));
      return { faces, edges };
    });
    this.geometries = shared.flatMap((m) => [m.faces, m.edges]);
    this.plotted = shared.map((m) => m.edges);
    for (const link of manifest.links) {
      const node = new THREE.Group();
      node.name = link.name;
      const material = lines(0.82 * (FAINT[link.group] ?? 1));
      const parts = [...(link.mesh === null ? [] : [{ mesh: link.mesh, matrix: null as number[] | null }]), ...link.instances];
      for (const part of parts) {
        const { faces, edges } = shared[part.mesh];
        const holder = new THREE.Group();
        if (part.matrix) {
          holder.matrixAutoUpdate = false;
          holder.matrix.fromArray(part.matrix);
        }
        holder.add(new THREE.Mesh(faces, FACES), new THREE.LineSegments(edges, material));
        node.add(holder);
      }
      this.root.add(node);
      this.links.set(link.name, node);
    }
  }

  /** Start drawing the lines in again, from none. */
  replot() {
    this.plot = 0;
  }

  tick(dt: number, still: boolean) {
    if (this.plot < 1) {
      this.plot = still ? 1 : Math.min(this.plot + dt / 2.8, 1);
      const eased = 1 - Math.pow(1 - this.plot, 3);
      for (const geometry of this.plotted) {
        const total = geometry.getAttribute('position').count;
        geometry.setDrawRange(0, this.plot >= 1 ? total : Math.floor((total * eased) / 2) * 2);
      }
    }
    if (!still) this.time += dt;
    place(this.order, this.motion, this.clip.frames, (this.time * this.clip.fps) % this.clip.frames);
    return this.time;
  }

  dispose() {
    for (const geometry of this.geometries) geometry.dispose();
    this.geometries = [];
  }
}

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.02, 50);
  private models = new Map<string, Model>();
  private loading = new Map<string, Promise<void>>();
  private current: Model | null = null;
  private floor!: THREE.ShaderMaterial;
  private floorGeometry!: THREE.PlaneGeometry;
  private abort = new AbortController();
  private rafId = 0;
  private disposed = false;
  private last = 0;
  private started = false;
  private running = false;
  private visible = true;
  private shot: Shot;
  private drag = { active: false, x: 0, azimuth: 0, held: 0 };
  private width = 1;
  private height = 1;
  private motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Kept from the change event: reading `.matches` on a listened query before a frame can swallow the event in Blink.
  private osReduced = this.motion.matches;
  private userPaused = false;
  /** Nothing moves while this is set, by the system or by the visitor. */
  still = this.osReduced;
  /** Holding still, the stage draws only this many frames after each change. */
  private frames = 3;

  private releaseDrag = () => {
    this.drag.active = false;
    this.canvas.classList.remove('dragging');
  };

  /** `base` is the folder that holds one folder per model. */
  constructor(
    private canvas: HTMLCanvasElement,
    private base: string,
    first: string,
  ) {
    this.shot = SHOTS[first];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(BG, 1);
    const { signal } = this.abort;
    // three.js rebuilds what it draws when a lost context comes back, but not the clear colour.
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        this.renderer.setClearColor(BG, 1);
        this.invalidate();
      },
      { signal },
    );
    this.addFloor();
    this.resize();
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(canvas);
    signal.addEventListener('abort', () => observer.disconnect());
    this.motion.addEventListener(
      'change',
      (e) => {
        this.osReduced = e.matches;
        this.applyStill();
      },
      { signal },
    );
    // A mouse turns the model. A finger on the stage is scrolling the page.
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (this.still || e.pointerType !== 'mouse' || e.button !== 0) return;
        this.drag.active = true;
        this.drag.x = e.clientX;
        this.drag.held = this.drag.azimuth;
        canvas.classList.add('dragging');
      },
      { signal },
    );
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!this.drag.active) return;
        if (this.still || (e.buttons & 1) === 0) this.releaseDrag();
        else this.drag.azimuth = this.drag.held + (e.clientX - this.drag.x) * 0.3;
      },
      { signal },
    );
    for (const event of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(event, this.releaseDrag, { signal });
  }

  /** The visitor's own pause, on top of the system setting. */
  setPaused(on: boolean) {
    this.userPaused = on;
    this.applyStill();
  }

  private applyStill() {
    const next = this.osReduced || this.userPaused;
    if (next === this.still) return;
    this.still = next;
    if (next) this.releaseDrag();
    this.invalidate();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.abort.abort();
    this.floorGeometry.dispose();
    this.floor.dispose();
    for (const model of this.models.values()) model.dispose();
    this.models.clear();
    this.renderer.dispose();
    this.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  }

  /** Fetch a model once. It appears when its shot is set. */
  load(name: string, onProgress: (share: number) => void = () => {}): Promise<void> {
    let pending = this.loading.get(name);
    if (!pending) {
      pending = this.fetchModel(name, onProgress);
      this.loading.set(name, pending);
      pending.catch(() => this.loading.delete(name));
    }
    return pending;
  }

  private async fetchModel(name: string, onProgress: (share: number) => void) {
    const folder = `${this.base}/${name}`;
    const { signal } = this.abort;
    let geometryShare = 0;
    let motionShare = 0;
    const report = () => onProgress(geometryShare * 0.93 + motionShare * 0.07);
    // The file names are fixed, so the binaries need not wait for the manifests; each file retries on its own.
    const [manifest, clip, geometry, motion] = await Promise.all([
      retried(() => fetchJson<Manifest>(`${folder}/model.json`, signal), signal),
      retried(() => fetchJson<Clip>(`${folder}/motion.json`, signal), signal),
      retried(() => fetchBuffer(`${folder}/model.bin.gz`, (s) => ((geometryShare = s), report()), signal), signal),
      retried(() => fetchBuffer(`${folder}/motion.bin.gz`, (s) => ((motionShare = s), report()), signal), signal),
    ]);
    if (this.disposed) return;
    const model = new Model(manifest, geometry, clip, motion);
    this.models.set(name, model);
    this.scene.add(model.root);
    if (this.shot.model === name) {
      this.show(model);
      this.invalidate();
    }
  }

  /** Draw again: something on the stage has changed. Only holding still needs telling; otherwise it draws every frame. */
  private invalidate() {
    this.frames = 3;
    this.wake();
  }

  private show(model: Model) {
    if (this.current === model) return;
    if (this.current) this.current.root.visible = false;
    this.current = model;
    model.root.visible = true;
    model.replot();
  }

  private addFloor() {
    this.floor = new THREE.ShaderMaterial({
      vertexShader: floorVertex,
      fragmentShader: floorFragment,
      uniforms: {
        uOffset: { value: 0 },
        uShadow: { value: this.shot.shadow },
        uReach: { value: this.shot.reach },
        uCentre: { value: new THREE.Vector2() },
        uInk: { value: INK },
        uBg: { value: BG },
      },
      depthWrite: false,
    });
    this.floorGeometry = new THREE.PlaneGeometry(24, 24);
    const plane = new THREE.Mesh(this.floorGeometry, this.floor);
    plane.rotation.x = -Math.PI / 2;
    plane.renderOrder = -1;
    this.scene.add(plane);
  }

  /** Show a model. The camera cuts to its shot, and its lines draw in. */
  setShot(name: string) {
    const shot = SHOTS[name];
    if (!shot || shot === this.shot) return;
    this.shot = shot;
    this.drag.azimuth = 0;
    this.invalidate();
    const model = this.models.get(shot.model);
    if (model) {
      this.show(model);
      return;
    }
    if (this.current) this.current.root.visible = false;
    this.current = null;
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    this.wake();
  }

  start() {
    this.started = true;
    this.wake();
  }

  private wake() {
    if (this.disposed || !this.started || !this.visible || this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      this.rafId = 0;
      if (this.disposed || !this.visible || (this.still && this.frames <= 0)) {
        this.running = false;
        return;
      }
      if (this.still) this.frames--;
      // A frame's time can come before the clock read that started the loop, so the first step may be negative.
      const dt = THREE.MathUtils.clamp((now - this.last) / 1000, 0, 0.1);
      this.last = now;
      this.tick(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private resize() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }

  private tick(dt: number) {
    const floor = this.floor.uniforms;
    if (this.current) {
      const time = this.current.tick(dt, this.still);
      floor.uOffset.value = (time * this.current.speed) % 10;
    }
    const shot = this.shot;
    floor.uShadow.value = shot.shadow;
    floor.uReach.value = shot.reach;
    (floor.uCentre.value as THREE.Vector2).set(shot.target[0], shot.target[2]);
    // Let go, the model turns slowly back to where its shot holds it.
    if (!this.drag.active) this.drag.azimuth = this.still ? this.drag.azimuth : damp(this.drag.azimuth, 0, 0.6, dt);

    // A tall narrow stage sits farther back, so a wide model still fits across it.
    const back = Math.max(1, 0.82 / (this.width / this.height));
    const distance = shot.distance * back;
    const azimuth = THREE.MathUtils.degToRad(shot.azimuth + this.drag.azimuth);
    const elevation = THREE.MathUtils.degToRad(shot.elevation);
    const [tx, ty, tz] = shot.target;
    this.camera.position.set(
      tx + distance * Math.cos(elevation) * Math.cos(azimuth),
      ty + distance * Math.sin(elevation),
      tz - distance * Math.cos(elevation) * Math.sin(azimuth),
    );
    this.camera.lookAt(tx, ty, tz);
    this.camera.fov = shot.fov;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }
}
