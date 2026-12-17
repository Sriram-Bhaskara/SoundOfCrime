import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const canvas = document.getElementById('world');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }

if (renderer) {
  const V = THREE.Vector3;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0812, 0.05);
  scene.background = new THREE.Color(0x0a0812);
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.05, 80);
  const CAM_HOME = new V(0, 1.6, 1.5);
  camera.position.copy(CAM_HOME);
  scene.add(camera);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.14;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.55, 0.8);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.62 }, uGrain: { value: 0.035 }, uAspect: { value: 1 }, uSat: { value: 1.1 }, uLow: { value: new THREE.Color(0x1d3150) }, uHigh: { value: new THREE.Color(0xffb46e) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uAspect, uSat; uniform vec3 uLow, uHigh; varying vec2 vUv;
      float hsh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat);
        c += uLow * (1.0 - smoothstep(0.0, 0.42, l)) * 0.075 + uHigh * smoothstep(0.45, 1.0, l) * 0.07;
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.2);
        vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0);
        c *= 1.0 - uVig * smoothstep(0.4, 1.12, length(d));
        c += (hsh(floor(vUv * vec2(1920.0, 1080.0)) + uTime) - 0.5) * uGrain;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), t.a);
      }`
  });
  composer.addPass(grade);

  const torch = new THREE.SpotLight(0xfff0d8, 26, 16, 0.3, 0.7, 1.6);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.bias = -0.0004;
  torch.shadow.normalBias = 0.02;
  torch.shadow.radius = 3;
  torch.shadow.camera.near = 0.3;
  torch.shadow.camera.far = 16;
  torch.position.set(0.3, -0.25, 0.1);
  camera.add(torch);
  scene.add(torch.target);

  let seed = 7;
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + rand() * (b - a);
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const shadeHex = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

  function cvs(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  const ANISO = renderer.capabilities.getMaxAnisotropy();
  function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; }
  function speckle(g, w, h, n, colors, a0, a1, s0 = 1, s1 = 3) { for (let i = 0; i < n; i++) { g.fillStyle = hexA(colors[(rand() * colors.length) | 0], rr(a0, a1)); const s = rr(s0, s1); g.fillRect(rand() * w, rand() * h, s, s); } }
  function blotch(g, w, h, n, color, a, r0, r1) { for (let i = 0; i < n; i++) { const x = rand() * w, y = rand() * h, r = rr(r0, r1); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, hexA(color, a * rand())); gr.addColorStop(1, hexA(color, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }

  const TX = {};
  function woodTex(base, key, planks = 6) {
    if (TX[key]) return TX[key];
    const c = cvs(1024, 1024, (g, w, h) => {
      const ph = h / planks;
      for (let p = 0; p < planks; p++) {
        const off = rand() * w; g.fillStyle = shadeHex(base, rr(0.8, 1.15)); g.fillRect(0, p * ph, w, ph);
        for (let l = 0; l < 46; l++) { g.strokeStyle = hexA('#1a0d05', rr(0.05, 0.22)); g.lineWidth = rr(0.6, 2.2); g.beginPath(); const y0 = p * ph + rand() * ph; g.moveTo(0, y0); for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin((x + off) / rr(60, 140)) * rr(1, 4)); g.stroke(); }
        if (rand() < 0.6) { const kx = rand() * w, ky = p * ph + ph * rr(0.3, 0.7); g.fillStyle = hexA('#140a04', 0.5); g.beginPath(); g.ellipse(kx, ky, rr(8, 16), rr(4, 7), 0, 0, 6.28); g.fill(); }
        g.fillStyle = 'rgba(8,4,2,.75)'; g.fillRect(0, p * ph, w, 3);
        const seam = (off * 1.7) % w; g.fillRect(seam, p * ph, 3, ph);
      }
      speckle(g, w, h, 4000, ['#000000', '#ffffff'], 0.02, 0.06);
    });
    return (TX[key] = c);
  }
  function plasterTex(base, key) {
    if (TX[key]) return TX[key];
    const c = cvs(512, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      blotch(g, w, h, 60, '#000000', 0.18, 30, 120);
      blotch(g, w, h, 40, '#fff4e0', 0.1, 20, 90);
      speckle(g, w, h, 9000, ['#000000', '#ffffff'], 0.02, 0.07, 1, 2);
      for (let i = 0; i < 10; i++) { const x = rand() * w; const gr = g.createLinearGradient(0, h, 0, h - rr(60, 200)); gr.addColorStop(0, 'rgba(20,12,6,.35)'); gr.addColorStop(1, 'rgba(20,12,6,0)'); g.fillStyle = gr; g.fillRect(x, 0, rr(10, 40), h); }
    });
    return (TX[key] = c);
  }
  function stoneTex(base, key, n = 4, mortar = '#1b1612') {
    if (TX[key]) return TX[key];
    const c = cvs(1024, 1024, (g, w, h) => {
      g.fillStyle = mortar; g.fillRect(0, 0, w, h);
      const s = w / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const o = (y % 2) * s * 0.5;
        g.fillStyle = shadeHex(base, rr(0.78, 1.12)); g.fillRect(x * s + o + 4, y * s + 4, s - 8, s - 8);
        if (o) g.fillRect(-s + o + 4 + x * 0, y * s + 4, s - 8, s - 8);
      }
      blotch(g, w, h, 80, '#000000', 0.25, 20, 90);
      speckle(g, w, h, 16000, ['#000000', '#ffffff', base], 0.03, 0.1, 1, 3);
    });
    return (TX[key] = c);
  }
  function rugTex() {
    if (TX.rug) return TX.rug;
    const c = cvs(1024, 640, (g, w, h) => {
      g.fillStyle = '#5a1018'; g.fillRect(0, 0, w, h);
      const band = (m, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(m, m, w - 2 * m, h - 2 * m); };
      band(18, '#c8962e', 14); band(46, '#1b2a4a', 26); band(72, '#c8962e', 6);
      for (let i = 0; i < 40; i++) { const x = 60 + i * ((w - 120) / 39); g.fillStyle = '#d9b25a'; g.beginPath(); g.arc(x, 46, 6, 0, 6.28); g.arc(x, h - 46, 6, 0, 6.28); g.fill(); }
      g.save(); g.translate(w / 2, h / 2);
      for (let r = 5; r > 0; r--) { g.fillStyle = r % 2 ? '#1b2a4a' : '#c8962e'; g.beginPath(); g.moveTo(0, -r * 44); g.lineTo(r * 70, 0); g.lineTo(0, r * 44); g.lineTo(-r * 70, 0); g.closePath(); g.fill(); }
      for (let a = 0; a < 16; a++) { g.rotate(Math.PI / 8); g.fillStyle = '#e8d3a0'; g.beginPath(); g.ellipse(0, 60, 8, 22, 0, 0, 6.28); g.fill(); }
      g.restore();
      for (let i = 0; i < 18000; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,220,180'},${rr(0.03, 0.09)})`; g.fillRect(rand() * w, rand() * h, 1, rr(1, 3)); }
      blotch(g, w, h, 20, '#000000', 0.25, 40, 160);
    });
    return (TX.rug = c);
  }
  function tileTex() {
    if (TX.tile) return TX.tile;
    const c = cvs(512, 512, (g, w, h) => {
      g.fillStyle = '#8f8a7c'; g.fillRect(0, 0, w, h); const s = w / 4;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        g.fillStyle = shadeHex('#e7dfcc', rr(0.9, 1.03)); g.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
        g.save(); g.translate(x * s + s / 2, y * s + s / 2); g.strokeStyle = '#2f5d8a'; g.lineWidth = 4;
        for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(18, 30, 0, 50); g.quadraticCurveTo(-18, 30, 0, 8); g.stroke(); }
        g.restore();
      }
      blotch(g, w, h, 30, '#3a2a10', 0.25, 20, 70);
      speckle(g, w, h, 4000, ['#000000'], 0.03, 0.08);
    });
    return (TX.tile = c);
  }
  function grassTex() {
    if (TX.grass) return TX.grass;
    const c = cvs(512, 512, (g, w, h) => {
      g.fillStyle = '#1c2a14'; g.fillRect(0, 0, w, h);
      blotch(g, w, h, 50, '#3a2a14', 0.5, 20, 70);
      for (let i = 0; i < 14000; i++) { g.strokeStyle = hexA(['#2f4a1c', '#3d5c22', '#24381a', '#4f6b2a'][(rand() * 4) | 0], rr(0.4, 0.9)); g.lineWidth = 1; const x = rand() * w, y = rand() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y - rr(4, 10)); g.stroke(); }
    });
    return (TX.grass = c);
  }
  function mudTex() {
    if (TX.mud) return TX.mud;
    const c = cvs(512, 512, (g, w, h) => {
      g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, w, h);
      blotch(g, w, h, 70, '#1a120a', 0.6, 20, 80);
      blotch(g, w, h, 30, '#5a4630', 0.4, 10, 50);
      speckle(g, w, h, 8000, ['#000000', '#7a6650'], 0.05, 0.2, 1, 3);
    });
    return (TX.mud = c);
  }
  function cardTex() {
    if (TX.card) return TX.card;
    const c = cvs(256, 256, (g, w, h) => {
      g.fillStyle = '#8a6438'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x, 0, 2, h); }
      const gr = g.createLinearGradient(0, h, 0, h * 0.3); gr.addColorStop(0, 'rgba(30,18,8,.75)'); gr.addColorStop(1, 'rgba(30,18,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(170,20,20,.8)'; g.font = 'bold 34px Georgia'; g.fillText('DIWALI', 40, 90); g.font = 'bold 20px Georgia'; g.fillText('SKY ROCKETS', 44, 120);
      blotch(g, w, h, 20, '#1a0e06', 0.4, 10, 50);
    });
    return (TX.card = c);
  }
  function clockFaceTex() {
    if (TX.clock) return TX.clock;
    const c = cvs(512, 512, (g, w) => {
      const r = w / 2; const gr = g.createRadialGradient(r, r, 10, r, r, r); gr.addColorStop(0, '#f2e6c8'); gr.addColorStop(1, '#bfa877'); g.fillStyle = gr; g.beginPath(); g.arc(r, r, r - 4, 0, 6.28); g.fill();
      g.strokeStyle = '#3b2a12'; g.lineWidth = 6; g.beginPath(); g.arc(r, r, r - 30, 0, 6.28); g.stroke();
      g.fillStyle = '#2a1c0c'; g.font = 'bold 44px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i / 12 * 6.283 - 1.5708; g.fillText(t, r + Math.cos(a) * (r - 80), r + Math.sin(a) * (r - 80)); });
      for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; g.fillRect(r + Math.cos(a) * (r - 40) - 2, r + Math.sin(a) * (r - 40) - 2, 4, 4); }
      blotch(g, w, w, 20, '#5a4010', 0.25, 20, 80);
    });
    return (TX.clock = c);
  }
  function paintingTex(hue) {
    return cvs(256, 320, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hue[0]); gr.addColorStop(1, hue[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(20,10,6,.85)'; g.beginPath(); g.ellipse(w / 2, h * 0.42, 46, 58, 0, 0, 6.28); g.fill();
      g.beginPath(); g.moveTo(40, h); g.quadraticCurveTo(w / 2, h * 0.5, w - 40, h); g.fill();
      g.fillStyle = 'rgba(232,176,75,.5)'; g.beginPath(); g.ellipse(w / 2, h * 0.3, 52, 18, 0, 0, 6.28); g.fill();
      blotch(g, w, h, 30, '#000000', 0.3, 20, 80);
      speckle(g, w, h, 6000, ['#000000', '#ffe0a0'], 0.03, 0.08);
    });
  }
  function softDot() {
    if (TX.dot) return TX.dot;
    return (TX.dot = new THREE.CanvasTexture(cvs(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })));
  }

  const M = (o) => new THREE.MeshStandardMaterial(o);
  const IMG = {}, PBRT = {};
  function pbrTex(n, k, rx, ry) {
    const id = n + '_' + k + ':' + rx.toFixed(2) + ':' + ry.toFixed(2);
    if (PBRT[id]) return PBRT[id];
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = ANISO; if (k === 'col') t.colorSpace = THREE.SRGBColorSpace;
    const f = 'assets/tex/' + n + '_' + k + '.webp';
    (IMG[f] = IMG[f] || new Promise(ok => new THREE.ImageLoader().load(f, ok, undefined, () => ok(null)))).then(img => { if (img) { t.image = img; t.needsUpdate = true; } });
    return (PBRT[id] = t);
  }
  const pbr = (n, rx = 1, ry = rx, o = {}) => M(Object.assign({ map: pbrTex(n, 'col', rx, ry), normalMap: pbrTex(n, 'nor', rx, ry), roughnessMap: pbrTex(n, 'arm', rx, ry), aoMap: pbrTex(n, 'arm', rx, ry), roughness: 1, metalness: 0 }, o));
  const MAT = {
    darkWood: () => pbr('dark_wood', 1, 1, { roughness: 0.8 }),
    teak: () => pbr('wood_table_worn', 1, 1, { color: 0xc89060, roughness: 0.75 }),
    brass: () => M({ color: 0xc8962e, metalness: 1, roughness: 0.32 }),
    copper: () => M({ color: 0xb4683a, metalness: 1, roughness: 0.35 }),
    steel: () => M({ color: 0xcfd3d6, metalness: 1, roughness: 0.22 }),
    iron: () => M({ color: 0x2a2826, metalness: 0.8, roughness: 0.6 }),
    stone: () => pbr('old_sandstone_02', 1, 1),
    cloth: (c) => M({ color: c, roughness: 0.95, side: THREE.DoubleSide }),
    velvet: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(c).multiplyScalar(1.6), sheenRoughness: 0.5, side: THREE.DoubleSide }),
    glow: (c, k = 3) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: k }),
    leaf: (c) => M({ color: c, roughness: 0.7, flatShading: true }),
    water: () => new THREE.MeshPhysicalMaterial({ color: 0x0d1c22, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.88 }),
    puddle: () => new THREE.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 })
  };

  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; return m; };
  const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const cyl = (rt, rb, h, mat, x, y, z, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
  const lathe = (pts, mat, seg = 40) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat);

  function archShape(w, h, x = 0, y = 0) { const s = new THREE.Shape(); const r = w / 2; s.moveTo(x - r, y); s.lineTo(x - r, y + h - r); s.absarc(x, y + h - r, r, Math.PI, 0, true); s.lineTo(x + r, y); s.lineTo(x - r, y); return s; }
  function archFrame(w, h, t, depth, mat) {
    const outer = archShape(w, h); const hole = archShape(w - t * 2, h - t); outer.holes.push(new THREE.Path(hole.getPoints(32)));
    const g = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 24 });
    return mesh(g, mat);
  }
  function archNiche(w, h, mat) { const g = new THREE.ShapeGeometry(archShape(w, h), 24); return mesh(g, mat, 0, 0, 0, false, true); }

  function lantern(x, y, z, color = 0xffa040, power = 9) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const chain = cyl(0.008, 0.008, 1.2, MAT.iron(), 0, 0.75, 0, 6); chain.castShadow = false; g.add(chain);
    const brass = MAT.brass();
    g.add(cyl(0.12, 0.2, 0.08, brass, 0, 0.18, 0, 8));
    g.add(cyl(0.2, 0.12, 0.06, brass, 0, -0.2, 0, 8));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.add(cyl(0.008, 0.008, 0.36, brass, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, 4)); }
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x331a05, emissive: color, emissiveIntensity: 1.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    g.add(glass);
    const flame = mesh(new THREE.SphereGeometry(0.05, 12, 8), MAT.glow(color, 8), 0, -0.02, 0, false, false); flame.scale.y = 1.6; g.add(flame);
    const L = new THREE.PointLight(color, power, 9, 2); L.position.y = -0.05; g.add(L);
    g.add(halo(1.3, color, 0.3));
    g.userData.flick = { L, base: power, flame, ph: rand() * 10 };
    return g;
  }
  function diya(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.add(lathe([[0, 0], [0.06, 0.005], [0.08, 0.03], [0.07, 0.035], [0, 0.02]], M({ color: 0x8a3e1a, roughness: 0.8 }), 16));
    const f = mesh(new THREE.SphereGeometry(0.018, 8, 6), MAT.glow(0xffb040, 10), 0.05, 0.06, 0, false, false); f.scale.y = 2; g.add(f);
    const L = new THREE.PointLight(0xff9a3a, 1.6, 3, 2); L.position.set(0.05, 0.12, 0); g.add(L);
    g.userData.flick = { L, base: 1.6, flame: f, ph: rand() * 10 };
    return g;
  }
  function halo(size, color, k = 0.32) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s; }
  const BEAM_VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const BEAM_FS = 'uniform vec3 uC; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = uK * e * pow(vUv.y, 1.4) * smoothstep(0.0, 0.12, vUv.y); gl_FragColor = vec4(uC * a, a); }';
  function beam(from, to, r0, r1, color, k = 0.16) {
    const dir = to.clone().sub(from), len = dir.length();
    const geo = new THREE.CylinderGeometry(r0, r1, len, 28, 1, true); geo.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } }, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.copy(from); m.quaternion.setFromUnitVectors(new V(0, -1, 0), dir.normalize()); m.userData.beam = k; m.renderOrder = 5; return m;
  }
  function dust(n, x0, x1, y0, y1, z0, z1, color = 0xffd9a0) {
    const pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = rr(x0, x1); pos[i * 3 + 1] = rr(y0, y1); pos[i * 3 + 2] = rr(z0, z1); ph[i] = rand() * 6.283; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDot(), color, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    pts.frustumCulled = false;
    pts.userData.update = (t, dt, calm) => { if (calm) return; const p = geo.attributes.position.array; for (let i = 0; i < n; i++) { const o = i * 3; p[o] += Math.sin(t * 0.3 + ph[i]) * 0.04 * dt; p[o + 1] += (Math.sin(t * 0.2 + ph[i] * 1.3) * 0.03 - 0.012) * dt; p[o + 2] += Math.cos(t * 0.25 + ph[i]) * 0.04 * dt; if (p[o + 1] < y0) p[o + 1] = y1; } geo.attributes.position.needsUpdate = true; };
    return pts;
  }
  function curtain(w, h, color) {
    const geo = new THREE.PlaneGeometry(w, h, 40, 20); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * 0.05 + Math.sin(p.getX(i) * 31) * 0.015);
    geo.computeVertexNormals();
    const m = mesh(geo, MAT.velvet(color)); m.userData.sway = true; return m;
  }
  function garland(a, b, sag, n, colors, size = 0.045) {
    const curve = new THREE.QuadraticBezierCurve3(a, new V((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2), b);
    const geo = new THREE.IcosahedronGeometry(size, 1);
    const im = new THREE.InstancedMesh(geo, M({ roughness: 0.75 }), n); const d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { d.position.copy(curve.getPoint(i / (n - 1))); d.rotation.set(rand() * 6, rand() * 6, 0); d.scale.setScalar(rr(0.8, 1.2)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(colors[i % colors.length])); }
    im.castShadow = true; return im;
  }
  function bulbString(a, b, sag, n) {
    const curve = new THREE.QuadraticBezierCurve3(a, new V((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2), b);
    const g = new THREE.Group();
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.006, 4), MAT.iron()); g.add(wire);
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), MAT.glow(0xffc070, 6), n); const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { d.position.copy(curve.getPoint((i + 0.5) / n)); d.position.y -= 0.04; d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    g.add(im); return g;
  }
  function tree(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    g.add(cyl(0.12, 0.22, 3, M({ color: 0x2a1e14, roughness: 0.95 }), 0, 1.5, 0, 10));
    const lm = MAT.leaf(0x1c3318);
    for (let i = 0; i < 9; i++) { const geo = new THREE.IcosahedronGeometry(rr(0.7, 1.2), 1); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * rr(0.85, 1.15), p.getY(k) * rr(0.8, 1.1), p.getZ(k) * rr(0.85, 1.15)); geo.computeVertexNormals(); g.add(mesh(geo, lm, rr(-1, 1), rr(2.8, 4), rr(-1, 1))); }
    g.userData.sway = true; return g;
  }
  function bush(r, leafC, flowerC, nFlowers) {
    const g = new THREE.Group(); const lm = MAT.leaf(leafC);
    for (let i = 0; i < 6; i++) { const geo = new THREE.IcosahedronGeometry(rr(r * 0.4, r * 0.6), 1); g.add(mesh(geo, lm, rr(-r, r) * 0.6, rr(0.15, 0.4) * r * 1.5, rr(-r, r) * 0.4)); }
    if (nFlowers) { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.03, 0), M({ color: flowerC, roughness: 0.6, emissive: flowerC, emissiveIntensity: 0.06 }), nFlowers); const d = new THREE.Object3D(); for (let i = 0; i < nFlowers; i++) { const a = rand() * 6.28, h = rand(); d.position.set(Math.cos(a) * r * rr(0.4, 0.75), r * (0.25 + h * 0.6), Math.sin(a) * r * 0.45); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } g.add(im); }
    return g;
  }
  function footprints(from, to, n, mat) {
    const g = new THREE.Group(); const geo = new THREE.CircleGeometry(0.06, 16);
    for (let i = 0; i < n; i++) { const t = i / (n - 1); const p = from.clone().lerp(to, t); const side = i % 2 ? 1 : -1; const dir = Math.atan2(to.x - from.x, to.z - from.z);
      const f = mesh(geo, mat, p.x + Math.cos(dir) * 0.09 * side, 0.004, p.z - Math.sin(dir) * 0.09 * side, false, true); f.rotation.x = -Math.PI / 2; f.rotation.z = dir; f.scale.set(1, 1.9, 1); g.add(f); }
    return g;
  }
  function puddle(x, z, r) { const geo = new THREE.CircleGeometry(r, 40); const p = geo.attributes.position; for (let i = 1; i < p.count; i++) { const k = 1 + Math.sin(i * 1.7) * 0.12 + Math.sin(i * 0.6) * 0.1; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } const m = mesh(geo, MAT.puddle(), x, 0.003, z, false, true); m.rotation.x = -Math.PI / 2; return m; }
  function ring() {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.48, 48), new THREE.MeshBasicMaterial({ color: 0xfdba21, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; return m;
  }

  function shell(o) {
    const g = new THREE.Group(); const { w, d, h } = o;
    const floorMap = typeof o.floor === 'string' ? null : tex(o.floor, w / (o.floorTile || 3), d / (o.floorTile || 3));
    const fT = o.floorTile || 3;
    const floor = mesh(new THREE.PlaneGeometry(w, d), typeof o.floor === 'string' ? pbr(o.floor, w / fT, d / fT, { roughness: o.floorRough ?? 1, normalScale: new THREE.Vector2(1.4, 1.4) }) : M({ map: floorMap, bumpMap: tex(o.floor, w / fT, d / fT, false), bumpScale: 0.8, roughness: o.floorRough ?? 0.55, metalness: 0 }), 0, 0, -d / 2 + 2.5, false, true);
    floor.rotation.x = -Math.PI / 2; g.add(floor);
    if (o.wall) {
      const WM = (a, b) => typeof o.wall === 'string' ? pbr(o.wall, a / 3, b / 3, { color: o.wallTint ?? 0xffffff }) : M({ map: tex(o.wall, a / 4, b / 4), bumpMap: tex(o.wall, a / 4, b / 4, false), bumpScale: 1.2, roughness: 0.92 });
      const wm = WM(w, h);
      const back = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, -d + 2.5, false, true); g.add(back);
      const wmS = WM(d, h);
      const L = mesh(new THREE.PlaneGeometry(d, h), wmS, -w / 2, h / 2, -d / 2 + 2.5, false, true); L.rotation.y = Math.PI / 2; g.add(L);
      const R = mesh(new THREE.PlaneGeometry(d, h), wmS, w / 2, h / 2, -d / 2 + 2.5, false, true); R.rotation.y = -Math.PI / 2; g.add(R);
      const F = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, 2.5, false, true); F.rotation.y = Math.PI; g.add(F);
      if (o.skirt) { const sk = M({ map: tex(o.skirt, w / 2, 0.4), roughness: 0.6 }); g.add(box(w, 0.9, 0.04, sk, 0, 0.45, -d + 2.52)); const s1 = box(d, 0.9, 0.04, sk, -w / 2 + 0.02, 0.45, -d / 2 + 2.5); s1.rotation.y = Math.PI / 2; g.add(s1); const s2 = s1.clone(); s2.position.x = w / 2 - 0.02; g.add(s2); }
    }
    if (o.ceil) { const c = mesh(new THREE.PlaneGeometry(w, d), M({ map: tex(o.ceil, w / 3, d / 3), roughness: 0.8 }), 0, h, -d / 2 + 2.5, false, true); c.rotation.x = Math.PI / 2; g.add(c);
      const beamM = MAT.darkWood(); for (let i = 0; i < 6; i++) g.add(box(w, 0.22, 0.24, beamM, 0, h - 0.11, 2.2 - i * (d / 6))); }
    return g;
  }

  function rainSystem(n, area) {
    const pos = new Float32Array(n * 6), vel = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = rr(area[0], area[1]), y = rr(0, 7), z = rr(area[2], area[3]); pos.set([x, y, z, x + 0.03, y + 0.38, z], i * 6); vel[i] = rr(8, 11); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xa8b8d8, transparent: true, opacity: 0.32, depthWrite: false }));
    ls.frustumCulled = false;
    ls.userData.update = (dt, k) => { const p = geo.attributes.position.array; for (let i = 0; i < n; i++) { const o = i * 6; const dy = vel[i] * dt * k, dx = -0.06 * dy; p[o + 1] -= dy; p[o + 4] -= dy; p[o] += dx; p[o + 3] += dx; if (p[o + 1] < 0) { const x = rr(area[0], area[1]), z = rr(area[2], area[3]); p[o] = x; p[o + 1] = 7; p[o + 2] = z; p[o + 3] = x + 0.03; p[o + 4] = 7.38; p[o + 5] = z; } } geo.attributes.position.needsUpdate = true; };
    return ls;
  }
  function windowRain() {
    const W = 256, H = 384, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const st = THEME === 'necklace' ? 'diwali' : THEME === 'sword' ? 'storm' : 'rain';
    const lc = st === 'diwali' ? ['255,190,110', '255,120,180', '120,255,170', '255,220,120', '150,180,255'] : st === 'storm' ? ['200,220,255', '255,200,140'] : ['255,190,110'];
    const lights = Array.from({ length: st === 'diwali' ? 22 : st === 'storm' ? 6 : 9 }, (_, i) => ({ x: rr(0, W), y: rr(H * 0.55, H * 0.92), r: rr(6, 18), c: lc[i % lc.length] }));
    const drops = Array.from({ length: st === 'storm' ? 140 : st === 'diwali' ? 40 : 70 }, () => ({ x: rr(0, W), y: rr(0, H), r: rr(1.5, 4), v: rr(10, 60) }));
    const sky = st === 'diwali' ? ['#1a0f2e', '#2e1a46', '#3a2236'] : st === 'storm' ? ['#050b14', '#0d1a28', '#16222c'] : ['#0b1426', '#1a2440', '#2a2230'];
    const bursts = []; let nextB = 0.5;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const draw = (dt) => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(0.7, sky[1]); gr.addColorStop(1, sky[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (st === 'diwali' && dt > 0) {
        nextB -= dt; if (nextB <= 0) { nextB = rr(2.2, 4); bursts.push({ x: rr(40, W - 40), y: rr(40, H * 0.4), t: 0, c: lc[(rand() * lc.length) | 0], n: 18 + ((rand() * 10) | 0) }); }
        for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.t += dt; if (b.t > 3) { bursts.splice(i, 1); continue; } const k = Math.min(1, b.t / 1.2), r = 6 + 34 * (1 - Math.pow(1 - k, 3)), a = Math.min(1, b.t / 0.5) * Math.max(0, 1 - b.t / 3) * 0.55; for (let j = 0; j < b.n; j++) { const an = j / b.n * 6.283; g.fillStyle = 'rgba(' + b.c + ',' + a.toFixed(3) + ')'; g.beginPath(); g.arc(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r + b.t * 6, 1.6, 0, 6.28); g.fill(); } }
      }
      lights.forEach(l => { const rg = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 2.5); rg.addColorStop(0, 'rgba(' + l.c + ',.5)'); rg.addColorStop(1, 'rgba(' + l.c + ',0)'); g.fillStyle = rg; g.fillRect(l.x - l.r * 3, l.y - l.r * 3, l.r * 6, l.r * 6); });
      drops.forEach(d => { d.y += d.v * dt * (d.r / 3); if (d.y > H + 8) { d.y = -6; d.x = rr(0, W); } g.strokeStyle = 'rgba(200,220,255,.12)'; g.lineWidth = d.r * 0.8; g.beginPath(); g.moveTo(d.x, d.y - d.r * 6); g.lineTo(d.x, d.y); g.stroke(); g.fillStyle = 'rgba(210,225,255,.35)'; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 6.28); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(d.x - d.r * 0.4, d.y - d.r * 0.5, 1.2, 1.2); });
      t.needsUpdate = true;
    };
    draw(0); return { tex: t, draw };
  }

  const ANG = 0.62, RAD = 3.4;
  const spotDir = pos => pos * ANG;
  const along = (pos, dist) => { const a = spotDir(pos); return new V(Math.sin(a) * dist, 0, -Math.cos(a) * dist); };
  const facing = (obj, p) => { obj.rotation.y = Math.atan2(-p.x, CAM_HOME.z - p.z); };

  const BUILD = {};
  let THEME = 'veena';
  const THEMES = {
    veena: { sky: {}, fogK: 1, rain: 1800, rainOp: 0.32, hemi: 0x3a4060, moon: 0x8ea8ff },
    necklace: { sky: { music: 0x140a1c, courtyard: 0x150b26, kitchen: 0x120a10, garden: 0x0c0a1e }, fogK: 0.75, rain: 650, rainOp: 0.22, hemi: 0x5a3a70, moon: 0xb08cff },
    sword: { sky: { music: 0x070d12, courtyard: 0x05101a, kitchen: 0x0a0d0c, garden: 0x040b10 }, fogK: 1.25, rain: 2800, rainOp: 0.4, hemi: 0x2a4a5a, moon: 0x7ab0ff }
  };
  const lineP = (a, b, n) => Array.from({ length: n }, (_, i) => a.clone().lerp(b, n === 1 ? 0.5 : i / (n - 1)));
  const circleP = (cx, cz, r, n, y = 0) => Array.from({ length: n }, (_, i) => new V(cx + Math.cos(i / n * 6.283) * r, y, cz + Math.sin(i / n * 6.283) * r));
  const archP = (cx, by, z, w, h, step = 0.17) => { const r = w / 2, sh = h - r, pts = [], ns = Math.max(2, Math.round(sh / step)), na = Math.max(6, Math.round(Math.PI * r / step)); for (let i = 0; i < ns; i++) pts.push(new V(cx - r, by + sh * i / ns, z)); for (let i = 0; i <= na; i++) { const a = Math.PI - Math.PI * i / na; pts.push(new V(cx + Math.cos(a) * r, by + sh + Math.sin(a) * r, z)); } for (let i = ns - 1; i >= 0; i--) pts.push(new V(cx + r, by + sh * i / ns, z)); return pts; };
  function diyas(points) {
    const g = new THREE.Group(), d = new THREE.Object3D();
    const body = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, 0], [0.06, 0.005], [0.08, 0.03], [0.07, 0.035], [0, 0.02]].map(p => new THREE.Vector2(p[0], p[1])), 12), M({ color: 0x8a3e1a, roughness: 0.8 }), points.length);
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), MAT.glow(0xffb040, 10), points.length);
    points.forEach((p, i) => { d.position.copy(p); d.scale.set(1, 1, 1); d.updateMatrix(); body.setMatrixAt(i, d.matrix); d.position.set(p.x + 0.05, p.y + 0.06, p.z); d.scale.set(1, 2, 1); d.updateMatrix(); fl.setMatrixAt(i, d.matrix); });
    body.receiveShadow = true; g.add(body, fl); return g;
  }
  function bulbs(points, color = 0xffc070, k = 2.4, size = 0.034) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }), points.length); const d = new THREE.Object3D();
    points.forEach((p, i) => { d.position.copy(p); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); return im;
  }
  function fairyLights(a, b, sag, n, colors) {
    const curve = new THREE.QuadraticBezierCurve3(a, new V((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2), b);
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.005, 4), MAT.iron()));
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n); const d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { d.position.copy(curve.getPoint((i + 0.5) / n)); d.position.y -= 0.03; d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(colors[i % colors.length]).multiplyScalar(2.2)); }
    g.add(im); return g;
  }
  function rangoliTex(pal) {
    return cvs(512, 512, (g) => {
      g.clearRect(0, 0, 512, 512); g.translate(256, 256);
      const ringC = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill(); };
      const petals = (n, r, len, wid, c, off = 0) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.283 + off); g.beginPath(); g.ellipse(r, 0, len, wid, 0, 0, 6.283); g.fill(); g.restore(); } };
      const dots = (n, r, sz, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, sz, 0, 6.283); g.fill(); } };
      petals(16, 188, 60, 28, pal[0]); petals(16, 188, 40, 15, pal[1]);
      ringC(150, pal[2]); petals(12, 118, 36, 18, pal[3], 0.26); ringC(88, pal[1]); petals(8, 62, 28, 14, pal[0]); ringC(34, pal[3]); ringC(15, '#fff6d8');
      dots(36, 238, 6, '#fff6d8'); dots(24, 152, 4, '#fff6d8');
    });
  }
  function rangoli(x, z, r, pal) { const m = mesh(new THREE.CircleGeometry(r, 48), M({ map: tex(rangoliTex(pal)), transparent: true, alphaTest: 0.05, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 }), x, 0.009, z, false, true); m.rotation.x = -Math.PI / 2; return m; }
  function kandil(x, y, z, color) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.add(cyl(0.006, 0.006, 0.9, MAT.iron(), 0, 0.62, 0, 4));
    const pm = new THREE.MeshStandardMaterial({ color: 0x1a0800, emissive: color, emissiveIntensity: 2.4, roughness: 0.6, flatShading: true, side: THREE.DoubleSide });
    const a = mesh(new THREE.OctahedronGeometry(0.2, 0), pm, 0, 0, 0, false, false); a.scale.y = 1.3; g.add(a);
    const b = a.clone(); b.rotation.y = Math.PI / 4; b.scale.set(0.8, 1.05, 0.8); g.add(b);
    for (let i = 0; i < 5; i++) { const t = box(0.012, rr(0.3, 0.45), 0.004, MAT.cloth(color), (i - 2) * 0.04, -0.45, 0); t.castShadow = false; g.add(t); }
    g.userData.sway = true; return g;
  }
  function toran(a, b, n, sag = 0.06) {
    const curve = new THREE.QuadraticBezierCurve3(a, new V((a.x + b.x) / 2, Math.min(a.y, b.y) - sag, (a.z + b.z) / 2), b);
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.008, 4), M({ color: 0xb45309, roughness: 0.8 })));
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.055, -0.09, 0, -0.26); sh.quadraticCurveTo(-0.055, -0.09, 0, 0);
    const lf = new THREE.InstancedMesh(new THREE.ShapeGeometry(sh, 6), M({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }), n);
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 1), M({ color: 0xf59e0b, roughness: 0.7 }), Math.ceil(n / 3));
    const d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { d.position.copy(curve.getPoint((i + 0.5) / n)); d.rotation.set(0, rr(-0.4, 0.4), rr(-0.2, 0.2)); d.updateMatrix(); lf.setMatrixAt(i, d.matrix); lf.setColorAt(i, col.set(i % 2 ? 0x2f6b1f : 0x3d7d24)); if (i % 3 === 0) { d.rotation.set(0, 0, 0); d.position.y -= 0.02; d.updateMatrix(); fl.setMatrixAt(i / 3, d.matrix); } }
    g.add(lf, fl); return g;
  }
  function banana(x, z, sc = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc);
    g.add(cyl(0.08, 0.13, 1.8, M({ color: 0x5b7a2e, roughness: 0.8 }), 0, 0.9, 0, 10));
    const lm = M({ color: 0x3f8a2a, roughness: 0.55, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) { const geo = new THREE.PlaneGeometry(0.4, 1.4, 1, 8); geo.translate(0, 0.7, 0); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const yy = p.getY(k); p.setZ(k, yy * yy * 0.32); } geo.computeVertexNormals(); const piv = new THREE.Group(); piv.position.y = 1.75; piv.rotation.y = i / 6 * 6.283 + rr(-0.2, 0.2); const leaf = mesh(geo, lm, 0, 0, 0, true, false); leaf.rotation.x = -rr(0.95, 1.35); piv.add(leaf); g.add(piv); }
    g.userData.sway = true; return g;
  }
  function kalasha(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.add(lathe([[0, 0], [0.12, 0.01], [0.17, 0.12], [0.15, 0.24], [0.08, 0.3], [0.1, 0.33]], MAT.brass(), 28));
    for (let i = 0; i < 7; i++) { const piv = new THREE.Group(); piv.position.y = 0.33; piv.rotation.y = i / 7 * 6.283; const lf = mesh(new THREE.PlaneGeometry(0.07, 0.26), M({ color: 0x2f6b1f, side: THREE.DoubleSide, roughness: 0.6 }), 0, 0.05, 0.09, false, false); lf.rotation.x = 1; piv.add(lf); g.add(piv); }
    const co = mesh(new THREE.SphereGeometry(0.1, 14, 10), M({ color: 0x6b4a2a, roughness: 0.95 }), 0, 0.43, 0); co.scale.y = 1.2; g.add(co);
    g.add(mesh(new THREE.SphereGeometry(0.022, 8, 6), M({ color: 0xb3122e, roughness: 0.6 }), 0, 0.45, 0.095, false, false));
    return g;
  }
  function brassLamp(x, z, h = 1.1, light = true) {
    const g = new THREE.Group(); g.position.set(x, 0, z); const b = MAT.brass();
    g.add(lathe([[0, 0], [0.22, 0], [0.22, 0.03], [0.08, 0.08], [0.04, 0.12]], b, 28)); g.add(cyl(0.025, 0.03, h, b, 0, h / 2 + 0.1, 0, 12));
    const top = lathe([[0, 0], [0.16, 0.02], [0.18, 0.06], [0.17, 0.07]], b, 28); top.position.y = h + 0.1; g.add(top);
    const fl = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; const f = mesh(new THREE.SphereGeometry(0.018, 8, 6), MAT.glow(0xffb040, 10), Math.cos(a) * 0.15, h + 0.21, Math.sin(a) * 0.15, false, false); f.scale.y = 2.2; g.add(f); fl.push(f); }
    if (light) { const L = new THREE.PointLight(0xffa040, 2.6, 4.5, 2); L.position.y = h + 0.35; g.add(L); g.userData.flick = { L, base: 2.6, flame: fl[0], ph: rand() * 10 }; }
    return g;
  }
  function petals(cx, y, cz, rx, rz, n, colors) {
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0), M({ color: 0xffffff, roughness: 0.7 }), n); const d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { d.position.set(cx + rr(-rx, rx), y, cz + rr(-rz, rz)); d.scale.set(1, 0.4, 1); d.rotation.y = rand() * 6; d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(colors[i % colors.length])); }
    return im;
  }
  const DIWALI = [0xff3d7f, 0x3dff9a, 0xffd23d, 0x5a8cff, 0xff8a3d, 0xc44dff];
  const RANG = ['#E11D48', '#F59E0B', '#7C3AED', '#10B981'];
  const MARI = [0xf59e0b, 0xfbbf24, 0xea580c];
  const DRESS = {
    necklace: {
      music: (r) => {
        r.add(rangoli(0, -1.45, 0.62, RANG));
        r.add(diyas([...lineP(new V(-4.6, 0, -5.05), new V(-1.8, 0, -5.05), 9), ...lineP(new V(1.0, 0, -5.05), new V(2.2, 0, -5.05), 4), ...lineP(new V(2.45, 0.66, -5.3), new V(3.55, 0.66, -5.3), 4), ...circleP(0, -1.45, 0.75, 12)]));
        r.add(kandil(0.3, 3.35, -4.4, 0xff3d7f), kandil(-3.1, 3.3, -3.8, 0xffb020), kandil(3.6, 3.35, -1.6, 0x3dd6ff));
        r.add(fairyLights(new V(-4.9, 4.2, -5.4), new V(4.9, 4.2, -5.4), 0.45, 46, DIWALI), fairyLights(new V(-4.9, 4.2, -5.4), new V(-4.9, 4.2, 1.5), 0.4, 30, DIWALI), fairyLights(new V(4.9, 4.2, -5.4), new V(4.9, 4.2, 1.5), 0.4, 30, DIWALI));
      },
      courtyard: (r) => {
        r.add(rangoli(-1.5, -2.1, 1.05, ['#DB2777', '#FACC15', '#2563EB', '#16A34A']));
        r.add(diyas([...circleP(0.14, -4.6, 1.65, 20), ...circleP(-1.5, -2.1, 1.2, 16), ...lineP(new V(-8, 0, -7.6), new V(8, 0, -7.6), 26)]));
        for (let i = 0; i < 3; i++) r.add(fairyLights(new V(-8.4, 4.1, -0.5 - i * 2.6), new V(8.4, 4.1, -1.8 - i * 2.6), 1.1, 40, DIWALI));
        [[-4.5, -2.2, 0xff3d7f], [-1.2, -4.2, 0xffb020], [2.4, -2.8, 0x3dd6ff], [5.2, -5.4, 0x3dff9a], [-6.2, -6.2, 0xc44dff]].forEach(([x, z, c]) => r.add(kandil(x, 3.4, z, c)));
      },
      kitchen: (r) => {
        r.add(rangoli(3.2, -3.0, 0.5, RANG));
        r.add(diyas([...lineP(new V(2.6, 0, -3.95), new V(4.2, 0, -3.95), 5), ...lineP(new V(-2.9, 1.66, -4.2), new V(0.2, 1.66, -4.2), 6), ...circleP(3.2, -3.0, 0.6, 10)]));
        r.add(kandil(-2.6, 2.9, -2.4, 0xff3d7f), kandil(1.8, 2.9, -1.8, 0xffb020));
        r.add(fairyLights(new V(-4.4, 3.3, -4.4), new V(4.4, 3.3, -4.4), 0.35, 40, DIWALI));
      },
      garden: (r) => {
        const pts = []; for (let i = 0; i < 9; i++) { pts.push(new V(-0.95, 0, -1.8 - i * 0.8), new V(0.95, 0, -1.8 - i * 0.8)); }
        r.add(diyas(pts));
        r.add(kandil(-6, 2.8, -6.6, 0xff3d7f), kandil(6.3, 3.1, -8.4, 0xffb020), kandil(-8.6, 2.6, -2.8, 0x3dd6ff), kandil(8.6, 2.8, -3.8, 0x3dff9a));
        r.add(fairyLights(new V(-11, 6.8, -12.7), new V(11, 6.8, -12.7), 0.3, 70, DIWALI), fairyLights(new V(-11, 5.1, -12.7), new V(11, 5.1, -12.7), 0.3, 70, DIWALI));
      }
    },
    sword: {
      music: (r) => {
        [-3.6, 0].forEach(x => r.add(toran(new V(x - 1.1, 3.45, -5.3), new V(x + 1.1, 3.45, -5.3), 18)));
        r.add(garland(new V(-2.62, 2.45, -4.95), new V(-1.98, 2.45, -4.95), 0.55, 40, MARI), garland(new V(-4.9, 3.9, -5.4), new V(4.9, 3.9, -5.4), 0.5, 150, MARI));
        r.add(brassLamp(-1.25, -3.25, 1.0, true), brassLamp(1.25, -3.25, 1.0, false));
        r.add(kalasha(-0.85, 0, -2.4), banana(-1.6, -5.0, 0.95), banana(1.65, -5.0, 0.95));
        r.add(petals(0, 0.01, -2.3, 0.9, 0.35, 90, [0xea580c, 0xfbbf24, 0xb91c1c]));
      },
      courtyard: (r) => {
        const P = [];
        for (let i = -3; i < 3; i++) P.push(...archP(i * 2.4 + 1.2, 1.75, -8.45, 2.2, 1.4), ...archP(i * 2.4 + 1.2, 4, -8.9, 0.8, 1.2, 0.14));
        P.push(...lineP(new V(-8.6, 3.5, -7.75), new V(8.6, 3.5, -7.75), 90), ...lineP(new V(-8.6, 5.95, -8.95), new V(8.6, 5.95, -8.95), 90));
        for (let i = -3; i <= 3; i++) P.push(...lineP(new V(i * 2.4, 0.2, -8.35), new V(i * 2.4, 3.0, -8.35), 14));
        r.add(bulbs(P, 0xffc880, 2.6));
        r.add(banana(-5.3, -6.8, 1.1), banana(-1.1, -6.8, 1.1), brassLamp(-4.6, -5.6, 1.3, true));
        r.add(toran(new V(-8.4, 4.4, -0.6), new V(8.4, 4.4, -0.6), 70, 0.5));
      },
      kitchen: (r) => {
        r.add(toran(new V(2.62, 2.52, -4.15), new V(4.18, 2.52, -4.15), 10));
        const leafM = M({ color: 0x3f8a2a, roughness: 0.45, side: THREE.DoubleSide });
        for (let i = 0; i < 3; i++) { const lf = mesh(new THREE.PlaneGeometry(0.42, 0.75), leafM, -3.6 + i * 0.55, 0.012, -1.9, false, true); lf.rotation.x = -Math.PI / 2; r.add(lf); r.add(petals(-3.6 + i * 0.55, 0.03, -1.9, 0.12, 0.22, 10, [0xfef3c7, 0xf59e0b, 0x92400e])); }
        r.add(kalasha(-0.6, 0.9, -4.25), brassLamp(1.0, -4.0, 0.7, true));
        r.add(garland(new V(-2.9, 2.55, -4.25), new V(0.5, 2.55, -4.25), 0.3, 70, MARI));
      },
      garden: (r) => {
        const P = [];
        for (let i = -4; i <= 4; i++) P.push(...archP(i * 2.3, 3.6, -12.7, 0.9, 1.4, 0.15));
        P.push(...lineP(new V(-11, 6.95, -12.7), new V(11, 6.95, -12.7), 110), ...lineP(new V(-11, 3.3, -12.7), new V(11, 3.3, -12.7), 110), ...lineP(new V(-11, 5.4, -12.7), new V(11, 5.4, -12.7), 110));
        r.add(bulbs(P, 0xffc880, 2.4, 0.04));
        r.add(banana(-4.4, -6.4, 1), banana(2.4, -8.4, 1.1), banana(-2.6, -8.6, 1.2));
      }
    }
  };
  const PROPDRESS = {
    necklace: {
      stand: (g) => {
        const bust = lathe([[0, 0], [0.17, 0], [0.19, 0.04], [0.11, 0.12], [0.07, 0.3], [0.08, 0.38], [0.045, 0.44], [0, 0.45]], MAT.velvet(0x0f3a2a), 32); bust.position.set(0, 0.1, 0); g.add(bust);
        const box2 = new THREE.Group(); box2.add(box(0.3, 0.1, 0.2, MAT.velvet(0x6b1424), 0, 0.05, 0)); const lid = box(0.3, 0.02, 0.2, MAT.velvet(0x6b1424), 0, 0.1, -0.1); lid.geometry.translate(0, 0, 0.1); lid.rotation.x = -1.1; box2.add(lid); box2.position.set(0.32, 0.1, 0.12); g.add(box2);
      }
    },
    sword: {
      stand: (g) => { g.add(garland(new V(-0.6, 0.76, 0.02), new V(0.55, 0.76, 0.02), 0.18, 44, MARI), petals(0, 0.105, 0, 0.7, 0.2, 40, [0xea580c, 0xfbbf24, 0xb91c1c])); g.add(mesh(new THREE.CircleGeometry(0.05, 16), M({ color: 0xb3122e, roughness: 0.7 }), -0.6, 0.45, 0.045, false, false)); }
    }
  };

  function solid(room, x, z, r) { (room.userData.solids || (room.userData.solids = [])).push([x, z, r]); }
  const GLTF = new GLTFLoader(), GLB = {};
  function glb(n) { return GLB[n] || (GLB[n] = new Promise(ok => GLTF.load('assets/props/' + n + '.glb', g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); ok(g.scene); }, undefined, () => ok(null)))); }
  function model(room, n, x, y, z, ry = 0, s = 1, col = 0) {
    const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; h.scale.setScalar(s); room.add(h);
    glb(n).then(sc => { if (sc) h.add(sc.clone()); });
    if (col) solid(room, x, z, col);
    return h;
  }
  function harmonium(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const w = MAT.teak();
    g.add(box(0.9, 0.08, 0.6, MAT.velvet(0x7a1e3a), 0, 0.04, 0));
    g.add(box(0.72, 0.26, 0.36, w, 0, 0.21, 0));
    for (let i = 0; i < 6; i++) g.add(box(0.74, 0.025, 0.02, MAT.darkWood(), 0, 0.12 + i * 0.035, -0.19));
    const keys = box(0.6, 0.02, 0.1, M({ color: 0xf2ead8, roughness: 0.4 }), 0, 0.35, 0.12); g.add(keys);
    for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) g.add(box(0.018, 0.018, 0.06, M({ color: 0x111111, roughness: 0.3 }), -0.28 + i * 0.043, 0.37, 0.1));
    for (let i = 0; i < 6; i++) { const k = cyl(0.014, 0.014, 0.03, MAT.brass(), -0.25 + i * 0.1, 0.36, -0.05, 8); k.rotation.x = Math.PI / 2; g.add(k); }
    const tabla = new THREE.Group(); tabla.position.set(0.68, 0.08, 0.05);
    const dr = lathe([[0, 0], [0.09, 0.005], [0.11, 0.09], [0.1, 0.2], [0.095, 0.21], [0, 0.21]], MAT.darkWood(), 24); tabla.add(dr);
    const bay = lathe([[0, 0], [0.08, 0], [0.15, 0.08], [0.14, 0.15], [0.12, 0.17], [0, 0.17]], MAT.copper(), 24); bay.position.x = 0.27; tabla.add(bay);
    [[0, 0.212, 0.095], [0.27, 0.172, 0.12]].forEach(([tx, ty, r]) => { const hd = mesh(new THREE.CircleGeometry(r, 24), M({ color: 0xe8dcc0, roughness: 0.7 }), tx, ty, 0, false, true); hd.rotation.x = -Math.PI / 2; tabla.add(hd); const ey = mesh(new THREE.CircleGeometry(r * 0.38, 20), M({ color: 0x151515, roughness: 0.5 }), tx, ty + 0.001, 0, false, false); ey.rotation.x = -Math.PI / 2; tabla.add(ey); });
    g.add(tabla); return g;
  }
  function tanpura(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const body = lathe([[0, 0], [0.18, 0.02], [0.26, 0.16], [0.24, 0.32], [0.12, 0.42], [0.05, 0.46]], MAT.teak(), 32); body.scale.z = 0.75; g.add(body);
    g.add(cyl(0.045, 0.05, 1.25, MAT.darkWood(), 0, 1.05, 0, 12));
    g.add(box(0.1, 0.16, 0.05, MAT.darkWood(), 0, 1.72, 0));
    for (let i = 0; i < 4; i++) { const pg = cyl(0.008, 0.008, 0.08, M({ color: 0xf2ead8 }), (i % 2 ? 0.06 : -0.06), 1.62 + Math.floor(i / 2) * 0.08, 0, 6); pg.rotation.z = Math.PI / 2; g.add(pg); }
    for (let i = 0; i < 4; i++) { const st = cyl(0.0015, 0.0015, 1.45, MAT.steel(), -0.024 + i * 0.016, 0.95, 0.06, 4); st.castShadow = false; g.add(st); }
    g.rotation.x = -0.12; return g;
  }
  function gaddi(x, z, ry, c) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const mat = mesh(new THREE.BoxGeometry(1.4, 0.1, 0.7), MAT.velvet(c), 0, 0.05, 0); g.add(mat);
    const bol = mesh(new THREE.CapsuleGeometry(0.11, 0.9, 6, 14), MAT.velvet(0xc8962e), 0, 0.2, -0.3); bol.rotation.z = Math.PI / 2; g.add(bol);
    [-0.4, 0.4].forEach(px => { const c2 = mesh(new THREE.SphereGeometry(0.16, 16, 10), MAT.velvet(0x1b2a4a), px, 0.2, -0.05); c2.scale.set(1, 0.5, 1); g.add(c2); });
    return g;
  }
  function sconce(x, y, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const b = MAT.brass();
    g.add(box(0.12, 0.3, 0.03, b, 0, 0, 0)); g.add(box(0.03, 0.03, 0.16, b, 0, -0.08, 0.08));
    g.add(lathe([[0, 0], [0.06, 0.005], [0.07, 0.03], [0, 0.02]], b, 16).translateY(-0.07).translateZ(0.16));
    const f = mesh(new THREE.SphereGeometry(0.016, 8, 6), MAT.glow(0xffb040, 10), 0, -0.02, 0.16, false, false); f.scale.y = 2.2; g.add(f);
    const h = halo(0.5, 0xffa040, 0.2); h.position.set(0, -0.02, 0.17); g.add(h);
    g.userData.flick = { L: { intensity: 0 }, base: 0, flame: f, ph: rand() * 10 };
    return g;
  }
  function matka(x, z, s = 1, c = 0x8a3e1a) { const g = lathe([[0, 0], [0.12, 0.01], [0.2, 0.12], [0.21, 0.24], [0.15, 0.36], [0.08, 0.4], [0.1, 0.44], [0.09, 0.45]], M({ color: c, roughness: 0.85, bumpMap: tex(cvs(64, 64, (g2, w, h) => speckle(g2, w, h, 600, ['#000000', '#ffffff'], 0.2, 0.5)), 3, 3, false), bumpScale: 1 }), 24); g.position.set(x, 0, z); g.scale.setScalar(s); return g; }
  function sack(x, z, ry, c = 0xb59a6a) {
    const geo = new THREE.SphereGeometry(0.26, 18, 14); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (1 - Math.max(0, y) * 0.9), y < 0 ? y * 0.75 : y * 1.4, p.getZ(i) * (1 - Math.max(0, y) * 0.9)); } geo.computeVertexNormals();
    const m = mesh(geo, M({ color: c, roughness: 1, bumpMap: heroTex('weave'), bumpScale: 2 }), x, 0.2, z); m.rotation.y = ry; return m;
  }
  function basket(x, y, z, fruitC) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.add(lathe([[0, 0], [0.16, 0.01], [0.22, 0.12], [0.23, 0.13]], M({ color: 0x9a7444, roughness: 0.95, bumpMap: heroTex('weave'), bumpScale: 3, side: THREE.DoubleSide }), 24));
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), M({ color: fruitC, roughness: 0.55 }), 12); const d = new THREE.Object3D();
    for (let i = 0; i < 12; i++) { const a = rand() * 6.28, r = rand() * 0.15; d.position.set(Math.cos(a) * r, 0.1 + rand() * 0.06, Math.sin(a) * r); d.scale.setScalar(rr(0.8, 1.2)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } g.add(im);
    return g;
  }
  function chilliString(x, y, z, n = 14) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.add(cyl(0.004, 0.004, n * 0.05, MAT.iron(), 0, -n * 0.025, 0, 4));
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.1, 6), M({ color: 0x9b1c1c, roughness: 0.5 }), n * 3); const d = new THREE.Object3D();
    for (let i = 0; i < n * 3; i++) { const a = (i % 3) / 3 * 6.283 + i; d.position.set(Math.cos(a) * 0.03, -(Math.floor(i / 3) * 0.05) - 0.03, Math.sin(a) * 0.03); d.rotation.set(Math.PI + Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } g.add(im);
    return g;
  }
  function bench(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const st = MAT.stone();
    g.add(box(1.6, 0.1, 0.5, st, 0, 0.46, 0)); [-0.62, 0.62].forEach(px => g.add(box(0.14, 0.42, 0.42, st, px, 0.21, 0))); return g;
  }
  function tulsi(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); const st = M({ color: 0xc9b89a, roughness: 0.85, map: tex(plasterTex('#c9b89a', 'tulsi'), 1, 1) });
    g.add(box(0.7, 0.7, 0.7, st, 0, 0.35, 0)); g.add(box(0.8, 0.08, 0.8, st, 0, 0.74, 0));
    [[0, 0.36], [0.36, 0], [0, -0.36], [-0.36, 0]].forEach(([a, b]) => { const n = archNiche(0.22, 0.3, M({ color: 0x3a2a1e, roughness: 0.9 })); n.position.set(a, 0.2, b); n.rotation.y = Math.atan2(a, b); n.position.x *= 1.01; n.position.z *= 1.01; g.add(n); });
    const b = bush(0.32, 0x2f5a22, 0x6b2a8a, 18); b.position.y = 0.78; g.add(b);
    const f = diya(0, 0.4, 0.37); g.add(f); return g;
  }
  function lampPost(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); const ir = MAT.iron();
    g.add(cyl(0.12, 0.16, 0.25, ir, 0, 0.12, 0, 10)); g.add(cyl(0.04, 0.05, 2.4, ir, 0, 1.4, 0, 10));
    g.add(cyl(0.16, 0.12, 0.08, ir, 0, 2.6, 0, 8)); g.add(mesh(new THREE.ConeGeometry(0.22, 0.2, 8), ir, 0, 3.02, 0));
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.3, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffb050, emissiveIntensity: 2.2, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); gl.position.y = 2.8; g.add(gl);
    g.add(halo(1.6, 0xffa850, 0.28).translateY(2.8));
    return g;
  }
  BUILD.music = () => {
    const room = new THREE.Group();
    room.add(shell({ w: 10, d: 8, h: 4.4, floor: 'wood_floor_worn', floorTile: 2.2, floorRough: 0.7, wall: 'red_plaster_weathered', wallTint: 0xd8b8a8, ceil: plasterTex('#3a2a22', 'ceilMusic'), skirt: woodTex('#3a2412', 'skirt', 3) }));
    const rug = mesh(new THREE.PlaneGeometry(4.2, 2.6), M({ map: tex(rugTex()), roughness: 1 }), 0, 0.006, -3.3, false, true); rug.rotation.x = -Math.PI / 2; room.add(rug);
    const frameM = MAT.teak();
    [-3.6, 0].forEach((x, i) => { const f = archFrame(2.2, 3.1, 0.22, 0.14, frameM); f.position.set(x, 0.3, -5.48); room.add(f); const n = archNiche(1.8, 2.9, M({ color: 0x24140f, roughness: 0.9 })); n.position.set(x, 0.32, -5.49); room.add(n); });
    room.add(lantern(-1.6, 3.2, -2.2), lantern(1.8, 3.2, -3.4, 0xff9a40, 7));
    model(room, 'vintage_day_bed', -4.45, 0, -2.2, Math.PI / 2, 1.1);
    model(room, 'throw_pillows_01', -4.3, 0.45, -2.2, Math.PI / 2, 0.9);
    model(room, 'hanging_picture_frame_02', -4.97, 2.5, -2.2, Math.PI / 2, 1.6);
    model(room, 'Chandelier_02', 0, 3.25, -2.6, 0, 1.25);
    model(room, 'painted_wooden_cabinet', 4.62, 0, 1.15, -Math.PI / 2, 1, 0.75);
    model(room, 'book_encyclopedia_set_01', 4.62, 1.18, 1.35, -Math.PI / 2, 1);
    model(room, 'brass_vase_03', 4.62, 1.18, 0.82, 0, 1.4);
    model(room, 'ornate_mirror_01', -4.97, 1.9, 0.9, Math.PI / 2, 1.5);
    model(room, 'brass_vase_01', -4.55, 0, 1.85, 0, 1.1, 0.35);
    model(room, 'carved_wooden_elephant', 4.5, 0.9, -0.82, -Math.PI / 2, 2.4);
    model(room, 'tea_set_01', 3.35, 0, -1.95, -Math.PI / 2, 0.75, 0.4);
    model(room, 'brass_diya_lantern', -4.5, 0.9, -4.38, 0, 1.2);
    [[4.5, -1], [-4.5, -4.6]].forEach(([x, z]) => { const hb = new THREE.Group(); hb.add(box(0.5, 0.9, 0.5, frameM, 0, 0.45, 0)); hb.add(diya(0, 0.92, 0)); hb.position.set(x, 0, z); room.add(hb); solid(room, x, z, 0.5); });
    solid(room, -4.4, -2.2, 0.9);
    room.add(harmonium(4.15, -3.1, -Math.PI / 2), tanpura(4.55, -4.75, -0.5), gaddi(3.75, -1.95, -Math.PI / 2, 0x6b1424));
    solid(room, 4.15, -3.1, 0.7); solid(room, 4.5, -4.7, 0.45); solid(room, 3.75, -1.95, 0.6);
    room.add(sconce(-1.8, 2.5, -5.46), sconce(1.6, 2.5, -5.46), sconce(-4.96, 2.6, -3.8, Math.PI / 2), sconce(4.96, 2.6, -0.4, -Math.PI / 2));
    room.add(matka(-4.4, -0.6, 1.3, 0x7a3a1e), matka(-4.1, -0.4, 0.9, 0xa0522d)); solid(room, -4.3, -0.5, 0.45);
    return room;
  };
  BUILD.courtyard = () => {
    const room = new THREE.Group();
    room.add(shell({ w: 18, d: 14, h: 6, floor: 'large_sandstone_blocks', floorTile: 3, floorRough: 0.55 }));
    const wallM = pbr('plastered_stone_wall', 4, 1.5, { color: 0xd8b090 });
    const back = new THREE.Group();
    back.add(box(18, 6, 0.4, wallM, 0, 3, -9.2));
    for (let i = -3; i <= 3; i++) { const x = i * 2.4; back.add(cyl(0.18, 0.2, 3, MAT.stone(), x, 1.5, -8.6, 16)); back.add(box(0.5, 0.2, 0.5, MAT.stone(), x, 0.1, -8.6)); back.add(box(0.5, 0.2, 0.5, MAT.stone(), x, 3.05, -8.6));
      if (i < 3) { const a = archFrame(2.2, 1.4, 0.12, 0.2, MAT.stone()); a.position.set(x + 1.2, 1.75, -8.7); back.add(a); }
      const win = mesh(new THREE.ShapeGeometry(archShape(0.8, 1.2), 16), MAT.glow(i % 2 ? 0xffa850 : 0xff8f3a, 1.8), x + 1.2, 4, -8.98, false, false); if (i < 3) back.add(win); }
    back.add(box(18, 0.3, 1.2, MAT.stone(), 0, 3.3, -8.4));
    room.add(back);
    [[-8.6, -2], [8.6, -2]].forEach(([x, z]) => { const s = box(0.4, 6, 14, wallM, x, 3, z - 3); room.add(s); });
    for (let i = 0; i < 4; i++) room.add(bulbString(new V(-8.4, 4.6, -1 - i * 2), new V(8.4, 4.6, -2 - i * 2), 0.9, 22));
    room.add(puddle(-1.6, -2.4, 0.7), puddle(2.4, -4.6, 0.9), puddle(0.6, -1.2, 0.4), puddle(-3.4, -5.2, 0.6));
    room.add(lantern(-6.5, 3.4, -6, 0xffa040, 10), lantern(6.5, 3.4, -6, 0xffa040, 10));
    [[-7.7, -0.6], [7.7, -0.9], [-7.7, -7.5], [7.7, -7.4]].forEach(([x, z]) => model(room, 'potted_plant_02', x, 0, z, rr(0, 6), 1.5, 0.6));
    model(room, 'ceramic_pot', -7.6, 0, -4.1, Math.PI / 2, 1.3, 0.55); model(room, 'ceramic_pot', 7.6, 0, -4.3, -Math.PI / 2, 1.3, 0.55);
    model(room, 'painted_wooden_bench', 7.85, 0, -2.6, -Math.PI / 2, 1.3, 0.8);
    model(room, 'planter_pot_clay', -6.9, 0, -8.1, 0, 1.6, 0.3); model(room, 'planter_pot_clay', 6.9, 0, -8.1, 1, 1.6, 0.3);
    model(room, 'wooden_bucket_01', -7.9, 0, -2.4, 0.4, 1, 0.3);
    room.userData.rain = [-9, 9, -9, 2];
    room.userData.moon = true;
    return room;
  };
  BUILD.kitchen = () => {
    const room = new THREE.Group();
    room.add(shell({ w: 9, d: 7, h: 3.6, floor: 'terracotta_floor_tiles', floorTile: 1.6, floorRough: 0.8, wall: 'clay_plaster', wallTint: 0xd8c0a0, ceil: plasterTex('#2a2218', 'ceilK'), skirt: tileTex() }));
    const shelfM = MAT.darkWood();
    [1.6, 2.3].forEach(y => { room.add(box(3.4, 0.06, 0.34, shelfM, -1.2, y, -4.3)); });
    model(room, 'brass_pot_01', -2.6, 1.63, -4.3, 0.3, 1.38); model(room, 'wicker_basket_01', -1.8, 1.63, -4.3, 0, 1.23); model(room, 'jug_01', -1.05, 1.63, -4.3, -0.4, 1.45); model(room, 'pot_enamel_01', -0.3, 1.63, -4.3, 0.2, 1.45);
    [[-1.88, -4.32], [-1.74, -4.26], [-1.8, -4.38]].forEach(([x, z], i) => model(room, 'lemon', x, 1.7, z, i, 1.45));
    model(room, 'brass_pot_02', -2.45, 2.33, -4.3, 0, 1.23); model(room, 'wooden_bowl_01', -1.6, 2.33, -4.3, 0, 1.38); model(room, 'bananas', -0.75, 2.36, -4.3, 0.2, 1.3); model(room, 'ceramic_vase_03', 0.05, 2.33, -4.3, 0, 1.3);
    [[-1.66, -4.3], [-1.54, -4.26], [-1.6, -4.36]].forEach(([x, z], i) => model(room, 'yellow_onion', x, 2.36, z, i * 2, 1.59));
    model(room, 'wooden_bucket_01', -4.0, 0, -2.3, 0.6, 1, 0.32);
    model(room, 'wooden_stool_01', 3.95, 0, -1.65, 0.3, 1, 0.32); model(room, 'wooden_cutting_board', 3.95, 0.44, -1.65, 0.3, 0.8); model(room, 'food_ginger_01', 3.9, 0.465, -1.62, 1, 0.5);
    model(room, 'brass_pan_01', 4.1, 0, -2.4, 1.2, 1);
    const rail = cyl(0.015, 0.015, 3, MAT.iron(), 1.6, 2.7, -4.25, 6); rail.rotation.z = Math.PI / 2; room.add(rail);
    for (let i = 0; i < 5; i++) { const pan = new THREE.Group(); pan.add(cyl(0.16 - i * 0.015, 0.13 - i * 0.015, 0.06, MAT.copper(), 0, -0.25, 0, 24)); pan.add(box(0.03, 0.3, 0.02, MAT.copper(), 0, -0.07, 0)); pan.rotation.x = Math.PI / 2 - 0.05; pan.position.set(0.5 + i * 0.5, 2.65, -4.2); room.add(pan); }
    const pend = new THREE.Group(); pend.add(cyl(0.01, 0.01, 1, MAT.iron(), 0, 0.5, 0, 6)); pend.add(lathe([[0.02, 0], [0.25, -0.18], [0.27, -0.2]], M({ color: 0x1d3b2a, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }), 32)); pend.add(mesh(new THREE.SphereGeometry(0.06, 16, 10), MAT.glow(0xffd090, 10), 0, -0.14, 0, false, false));
    const pl = new THREE.PointLight(0xffc27a, 5, 7, 2); pl.position.y = -0.25; pend.add(pl); pend.position.set(0.2, 3, -2.6); room.add(pend);
    room.add(sack(-3.8, -0.9, 0.3), sack(-3.45, -0.55, 1.2, 0xc4ab78), sack(-3.95, -0.35, 2.1, 0xa88a5a)); solid(room, -3.7, -0.6, 0.6);
    room.add(matka(3.8, -0.6, 1.25), matka(3.5, -0.2, 0.95, 0x6b3a20), matka(3.95, -0.15, 0.8, 0xa0522d)); solid(room, 3.7, -0.35, 0.55);
    room.add(chilliString(-3.9, 3.3, -4.4), chilliString(-3.6, 3.3, -4.4, 11), chilliString(4.3, 3.3, -2.0, 12));
    room.add(sconce(-4.46, 2.2, -1.6, Math.PI / 2), sconce(4.46, 2.2, -1.1, -Math.PI / 2));
    return room;
  };
  BUILD.garden = () => {
    const room = new THREE.Group();
    const ground = mesh(new THREE.PlaneGeometry(26, 20), pbr('leafy_grass', 11, 8.5, { color: 0xc0d0b0 }), 0, 0, -6, false, true); ground.rotation.x = -Math.PI / 2; room.add(ground);
    const hav = new THREE.Group(); hav.add(box(22, 7, 0.5, pbr('worn_plaster_wall', 5, 2, { color: 0xc8a888 }), 0, 3.5, -13));
    for (let i = -4; i <= 4; i++) { const w = mesh(new THREE.ShapeGeometry(archShape(0.9, 1.4), 16), MAT.glow(i % 3 ? 0xff9a40 : 0x3a2a20, i % 3 ? 1.6 : 0.2), i * 2.3, 3.6, -12.74, false, false); hav.add(w); }
    room.add(hav);
    room.add(tree(-6.5, -7, 1.2), tree(6.8, -9, 1.4), tree(-9, -3, 1), tree(9, -4, 1.1), tree(-3, -11, 1.3));
    for (let i = 0; i < 6; i++) { const b = bush(0.6, 0x223d1a, 0xf5f0e0, 0); b.position.set(rr(-9, 9), 0, rr(-10, -6)); room.add(b); }
    room.add(lantern(-2.8, 2.8, -4.4, 0xffa040, 8));
    room.add(puddle(1.1, -2.2, 0.6), puddle(-0.4, -4.8, 0.5), puddle(3.6, -6, 0.8));
    room.add(tulsi(-4.2, -8.6), lampPost(-5.2, -0.6), lampPost(5.6, -1.2), lampPost(4.8, -9.4));
    model(room, 'painted_wooden_bench', -6.2, 0, -2.4, Math.PI / 2 - 0.3, 1.35);
    model(room, 'watering_can_metal_01', -5.5, 0, -1.7, 0.8, 1.2);
    model(room, 'shrub_02', -5.5, 0, -12.2, 0, 1); model(room, 'shrub_02', 5.5, 0, -12.2, Math.PI, 1);
    model(room, 'planter_box_01', 7.6, 0, -6.2, -Math.PI / 2, 1.4, 0.6); model(room, 'planter_box_01', -7.8, 0, -5.4, Math.PI / 2, 1.4, 0.6);
    model(room, 'rock_moss_set_01', -8.5, 0, -9.5, 0.5, 0.35, 1.4);
    model(room, 'planter_pot_clay', -3.6, 0, -8.0, 0, 1.5, 0.25); model(room, 'Lantern_01', -4.2, 0.82, -8.25, 0, 1.3); solid(room, -6.2, -2.4, 0.9); solid(room, -4.2, -8.6, 0.6); [[-5.2, -0.6], [5.6, -1.2], [4.8, -9.4]].forEach(([x, z]) => solid(room, x, z, 0.3));
    room.userData.rain = [-10, 10, -12, 2];
    room.userData.moon = true;
    return room;
  };

  const PROPS = {};
  PROPS.music = {
    clock: (p) => {
      const g = new THREE.Group(); const w = MAT.darkWood(); const brass = MAT.brass();
      g.add(box(0.7, 0.35, 0.45, w, 0, 0.175, 0)); g.add(box(0.56, 1.3, 0.36, w, 0, 1.0, 0)); g.add(box(0.7, 0.62, 0.45, w, 0, 1.96, 0));
      const top = cyl(0.35, 0.35, 0.45, w, 0, 2.27, 0, 24); top.rotation.x = Math.PI / 2; top.scale.y = 1; g.add(top);
      g.add(box(0.76, 0.06, 0.5, w, 0, 2.27, 0)); g.add(box(0.76, 0.06, 0.5, w, 0, 0.36, 0));
      const face = mesh(new THREE.CircleGeometry(0.24, 40), M({ map: (() => { const t = new THREE.CanvasTexture(clockFaceTex()); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.4 }), 0, 1.98, 0.232, false); g.add(face);
      const bezel = mesh(new THREE.TorusGeometry(0.245, 0.018, 8, 40), brass, 0, 1.98, 0.232); g.add(bezel);
      const hand = (len, wid, z) => { const h = new THREE.Group(); h.add(box(wid, len, 0.008, M({ color: 0x111111, roughness: 0.3, metalness: 0.6 }), 0, len / 2 - 0.02, 0)); h.position.set(0, 1.98, z); g.add(h); return h; };
      const hr = hand(0.13, 0.018, 0.24), mn = hand(0.2, 0.012, 0.245), sc = hand(0.21, 0.004, 0.25);
      hr.rotation.z = -(10 + 40 / 60) / 12 * 6.283; mn.rotation.z = -40 / 60 * 6.283;
      const glass = mesh(new THREE.PlaneGeometry(0.36, 0.95), new THREE.MeshPhysicalMaterial({ color: 0x223344, roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1 }), 0, 1.02, 0.185, false, false); g.add(glass);
      const pend = new THREE.Group(); pend.add(box(0.015, 0.7, 0.01, brass, 0, -0.35, 0)); const disc = cyl(0.085, 0.085, 0.02, brass, 0, -0.72, 0, 32); disc.rotation.x = Math.PI / 2; pend.add(disc); pend.position.set(0, 1.55, 0.15); g.add(pend);
      return { g, center: new V(0, 1.4, 0), update(t, dt, imp) { pend.rotation.z = Math.sin(t * Math.PI) * 0.16; sc.rotation.z = -Math.floor(t) / 60 * 6.283; } };
    },
    stand: (p) => {
      const g = new THREE.Group(); const w = MAT.teak();
      g.add(box(1.6, 0.1, 0.5, w, 0, 0.05, 0));
      [-0.6, 0.55].forEach(x => { g.add(box(0.08, 0.55, 0.08, w, x, 0.37, 0)); const cr = mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 24, Math.PI), w, x, 0.68, 0); cr.rotation.z = Math.PI; g.add(cr); });
      const cloth = curtain(1.3, 0.5, 0x8a1424); cloth.rotation.x = -Math.PI / 2 + 0.2; cloth.position.set(0, 0.16, 0.15); cloth.userData.sway = false; g.add(cloth);
      const pud = puddle(0.3, 0.5, 0.32); g.add(pud);
      const fp = footprints(new V(0.3, 0, 0.6), new V(2.4, 0, 0.2), 8, MAT.puddle()); g.add(fp);
      const drop = mesh(new THREE.SphereGeometry(0.018, 10, 8), MAT.water(), 0.3, 5, 0.5, false, false); drop.scale.y = 1.5; g.add(drop);
      const rip = mesh(new THREE.RingGeometry(0.02, 0.035, 32), new THREE.MeshBasicMaterial({ color: 0xbcd4ff, transparent: true, opacity: 0, depthWrite: false }), 0.3, 0.008, 0.5, false, false); rip.rotation.x = -Math.PI / 2; g.add(rip);
      let fall = -1, rt = 2;
      return { g, center: new V(0, 0.4, 0.1), pulse() { fall = 0; }, update(t, dt) { if (fall >= 0) { fall += dt; drop.position.y = Math.max(0.01, 4.3 - 0.5 * 9.8 * fall * fall); if (drop.position.y <= 0.01) { fall = -1; rt = 0; drop.position.y = 5; } } rt += dt; const k = Math.min(rt / 0.9, 1); rip.scale.setScalar(1 + k * 6); rip.material.opacity = (1 - k) * 0.6; } };
    },
    window: (p) => {
      const g = new THREE.Group(); const w = MAT.teak();
      const fr = archFrame(1.7, 2.5, 0.16, 0.18, w); fr.position.set(0, 0.55, -0.05); g.add(fr);
      const wr = windowRain();
      const glass = mesh(new THREE.ShapeGeometry(archShape(1.4, 2.35), 24), new THREE.MeshBasicMaterial({ map: wr.tex }), 0, 0.56, -0.06, false, false); g.add(glass);
      g.add(box(0.05, 2.3, 0.06, w, 0, 1.7, 0.02)); g.add(box(1.4, 0.05, 0.06, w, 0, 1.6, 0.02)); g.add(box(1.6, 0.1, 0.35, w, 0, 0.55, 0.1));
      const sh = new THREE.Group(); const leaf = box(0.68, 1.6, 0.04, w, 0.34, 0, 0); sh.add(leaf); for (let i = 0; i < 7; i++) sh.add(box(0.6, 0.03, 0.06, MAT.darkWood(), 0.34, -0.7 + i * 0.22, 0.02)); sh.position.set(0.72, 1.4, 0.12); sh.rotation.y = -1.1; g.add(sh);
      const cur = curtain(0.8, 2.8, 0x5a1020); cur.position.set(-1.15, 1.75, 0.25); g.add(cur);
      const thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(0.62, 0.62, 0.3), new V(0.7, 0.5, 0.34), new V(0.66, 0.36, 0.32), new V(0.74, 0.22, 0.36)]), 20, 0.006, 5), new THREE.MeshStandardMaterial({ color: 0x7a0f22, emissive: 0x3a0610, roughness: 0.6 })); g.add(thread);
      const moon = new THREE.SpotLight(0x8aa4ff, 18, 9, 0.6, 0.8, 1.5); moon.position.set(0, 2.4, -1.2); moon.target.position.set(-0.6, 0, 2.6); g.add(moon, moon.target);
      g.add(beam(new V(0, 1.75, 0.0), new V(-0.7, 0, 3.1), 0.55, 1.25, THEME === 'necklace' ? 0xb79cff : 0x9db6ff, 0.13));
      let imp = 0;
      return { g, center: new V(0, 1.6, 0), pulse() { imp = 1; }, update(t, dt, _, calm) { wr.draw(dt * (calm ? 0.4 : 1)); imp = Math.max(0, imp - dt * 2.5); sh.rotation.y = -1.1 + Math.sin(t * 40) * 0.05 * imp + Math.sin(t * 0.7) * 0.03; } };
    }
  };
  PROPS.courtyard = {
    stage: (p) => {
      const g = new THREE.Group(); const w = MAT.teak();
      g.add(box(3.2, 0.5, 2.2, M({ color: 0x5a1418, roughness: 0.9 }), 0, 0.25, 0));
      g.add(box(3.24, 0.08, 2.24, MAT.brass(), 0, 0.5, 0));
      [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]].forEach(([x, z]) => g.add(cyl(0.05, 0.05, 3, MAT.brass(), x, 1.75, z, 10)));
      const can = new THREE.PlaneGeometry(3.3, 2.3, 20, 14); const cp = can.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, -Math.cos(cp.getX(i) / 1.65 * 1.57) * Math.cos(cp.getY(i) / 1.15 * 1.57) * -0.35); can.computeVertexNormals();
      const canopy = mesh(can, MAT.cloth(THEME === 'necklace' ? 0x6d28d9 : THEME === 'sword' ? 0xd97706 : 0xb8402a), 0, 3.2, 0); canopy.rotation.x = -Math.PI / 2; g.add(canopy);
      g.add(garland(new V(-1.5, 3.1, 1), new V(1.5, 3.1, 1), 0.5, 60, [0xf59e0b, 0xfbbf24, 0xea580c]));
      g.add(garland(new V(-1.5, 3.1, 1), new V(-1.5, 0.6, 1), 0.05, 40, [0xf59e0b, 0xfbbf24]));
      g.add(garland(new V(1.5, 3.1, 1), new V(1.5, 0.6, 1), 0.05, 40, [0xf59e0b, 0xfbbf24]));
      [-0.6, 0.6].forEach(x => { const ch = new THREE.Group(); ch.add(box(0.5, 0.06, 0.5, w, 0, 0.45, 0)); ch.add(box(0.5, 0.6, 0.06, w, 0, 0.78, -0.22)); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([a, b]) => ch.add(box(0.04, 0.45, 0.04, w, a, 0.22, b))); ch.position.set(x, 0.5, -0.3); g.add(ch); });
      const nad = new THREE.Group(); nad.add(lathe([[0.012, 0], [0.018, 0.5], [0.03, 0.62], [0.09, 0.75], [0.1, 0.76]], MAT.darkWood(), 20)); nad.position.set(0.6, 1.0, -0.15); nad.rotation.z = 1.2; g.add(nad);
      const sp = new THREE.Group(); sp.add(box(0.5, 0.9, 0.45, M({ color: 0x151515, roughness: 0.7 }), 0, 0.45, 0)); const cone = cyl(0.17, 0.17, 0.02, M({ color: 0x050505, roughness: 0.9 }), 0, 0.6, 0.23, 24); cone.rotation.x = Math.PI / 2; sp.add(cone); sp.position.set(-1.25, 0.5, 0.6); g.add(sp);
      const L = new THREE.PointLight(0xffb060, 8, 6, 2); L.position.set(0, 2.6, 0.2); g.add(L);
      let imp = 0;
      return { g, center: new V(0, 1.3, 0), pulse() { imp = 1; }, update(t, dt) { imp = Math.max(0, imp - dt * 3); cone.scale.setScalar(1 + imp * 0.04); } };
    },
    fountain: (p) => {
      const g = new THREE.Group(); const st = MAT.stone();
      g.add(cyl(1.25, 1.35, 0.55, st, 0, 0.275, 0, 8)); const inner = cyl(1.1, 1.1, 0.02, MAT.water(), 0, 0.48, 0, 8); inner.castShadow = false; g.add(inner);
      g.add(cyl(0.16, 0.22, 1.1, st, 0, 0.8, 0, 12));
      g.add(lathe([[0, 0], [0.5, 0.02], [0.55, 0.15], [0.45, 0.12], [0, 0.08]], st, 16).translateY(1.3));
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const pt = lathe([[0, 0], [0.06, 0.02], [0.08, 0.12], [0, 0.2]], M({ color: 0xe8a4b8, roughness: 0.7 }), 8); pt.position.set(Math.cos(a) * 0.38, 1.42, Math.sin(a) * 0.38); pt.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); g.add(pt); }
      const stream = mesh(new THREE.CylinderGeometry(0.03, 0.07, 0.9, 12, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xa0c4e0, roughness: 0.05, transparent: true, opacity: 0.35, emissive: 0x203040, depthWrite: false }), 0, 1.0, 0, false, false); g.add(stream);
      const rips = [0, 1, 2].map(i => { const r = mesh(new THREE.RingGeometry(0.2, 0.24, 40), new THREE.MeshBasicMaterial({ color: 0xc8dcff, transparent: true, opacity: 0, depthWrite: false }), 0, 0.5, 0, false, false); r.rotation.x = -Math.PI / 2; g.add(r); return r; });
      const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), M({ color: 0xf59e0b, roughness: 0.7 }), 14); const d = new THREE.Object3D(); for (let i = 0; i < 14; i++) { const a = rand() * 6.28, r = rr(0.3, 1); d.position.set(Math.cos(a) * r, 0.5, Math.sin(a) * r); d.updateMatrix(); fl.setMatrixAt(i, d.matrix); } g.add(fl);
      return { g, center: new V(0, 0.9, 0), update(t, dt, _, calm) { rips.forEach((r, i) => { const k = ((t * (calm ? 0.25 : 0.5) + i / 3) % 1); r.scale.setScalar(1 + k * 4); r.material.opacity = (1 - k) * 0.35; }); fl.rotation.y = t * 0.03; } };
    },
    fireworks: (p) => {
      const g = new THREE.Group(); const cm = M({ map: tex(cardTex()), roughness: 0.95 });
      const b = box(0.9, 0.55, 0.6, cm, 0, 0.27, 0); b.rotation.y = 0.2; g.add(b);
      [[-0.45, 0.35], [0.45, -0.35]].forEach(([x, r], i) => { const fl = box(0.9, 0.02, 0.3, cm, 0, 0.56, i ? 0.42 : -0.42); fl.rotation.x = i ? 0.9 : -0.9; b.add(fl); fl.position.y = 0.28; fl.position.x = 0; });
      for (let i = 0; i < 6; i++) { const r = new THREE.Group(); r.add(cyl(0.035, 0.035, 0.45, M({ color: [0xb91c1c, 0x1d4ed8, 0xeab308][i % 3], roughness: 0.6 }), 0, 0.22, 0, 10)); r.add(mesh(new THREE.ConeGeometry(0.04, 0.1, 10), M({ color: 0xd4d4d4, roughness: 0.6 }), 0, 0.5, 0)); r.add(cyl(0.004, 0.004, 0.9, MAT.teak(), 0, -0.2, 0, 4)); r.position.set(-0.25 + (i % 3) * 0.22, 0.4, -0.1 + Math.floor(i / 3) * 0.2); r.rotation.set(rr(-0.3, 0.3), 0, rr(-0.3, 0.3)); b.add(r); }
      g.add(puddle(0.2, 0.3, 0.6));
      const tarp = curtain(1.2, 0.9, 0x1d4a7a); tarp.userData.sway = false; tarp.rotation.x = -1.3; tarp.position.set(-0.8, 0.12, 0.5); g.add(tarp);
      return { g, center: new V(0, 0.4, 0) };
    }
  };
  PROPS.kitchen = {
    stove: (p) => {
      const g = new THREE.Group();
      g.add(box(1.8, 0.85, 0.8, M({ map: tex(stoneTex('#7a3a24', 'brick', 6, '#3a1e12'), 1, 0.5), roughness: 0.9 }), 0, 0.425, 0));
      g.add(box(1.9, 0.06, 0.86, M({ color: 0x2a2622, roughness: 0.35, metalness: 0.2 }), 0, 0.88, 0));
      const flames = []; const fl = [];
      [-0.45, 0.45].forEach((x, i) => { const bur = mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), MAT.iron(), x, 0.92, 0); bur.rotation.x = Math.PI / 2; g.add(bur);
        for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const f = mesh(new THREE.ConeGeometry(0.018, 0.08, 6), MAT.glow(k % 2 ? 0x3b82f6 : 0xff8a30, 6), x + Math.cos(a) * 0.12, 0.96, Math.sin(a) * 0.12, false, false); g.add(f); flames.push(f); }
        const L = new THREE.PointLight(0xff8a3a, 3.5, 4, 2); L.position.set(x, 1.05, 0.1); g.add(L); fl.push(L); });
      const pot = lathe([[0, 0], [0.24, 0.01], [0.3, 0.12], [0.3, 0.3], [0.26, 0.36], [0.28, 0.38]], MAT.brass(), 36); pot.position.set(-0.45, 0.95, 0); g.add(pot);
      const brew = cyl(0.25, 0.25, 0.01, M({ color: 0x8a4a10, roughness: 0.3 }), -0.45, 1.27, 0, 28); g.add(brew);
      const kad = lathe([[0, 0], [0.18, 0.03], [0.3, 0.12], [0.33, 0.14]], M({ color: 0x1a1a1a, metalness: 0.8, roughness: 0.45, side: THREE.DoubleSide }), 32); kad.position.set(0.45, 0.95, 0); g.add(kad);
      const oil = cyl(0.27, 0.27, 0.01, M({ color: 0xa06a10, roughness: 0.08, metalness: 0.2 }), 0.45, 1.06, 0, 28); g.add(oil);
      const dot = softDot(); const steam = Array.from({ length: 10 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xd8d0c8, transparent: true, opacity: 0, depthWrite: false })); s.position.set(-0.45, 1.3, 0); s.userData.t = i / 10; g.add(s); return s; });
      return { g, center: new V(0, 1.0, 0), update(t, dt, _, calm) { const k = calm ? 0.02 : 0.12; flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 9 + i * 1.7) * k * 2; }); fl.forEach((L, i) => { L.intensity = 3.5 * (1 + Math.sin(t * 7 + i) * k); }); steam.forEach(s => { s.userData.t = (s.userData.t + dt * 0.25) % 1; const u = s.userData.t; s.position.set(-0.45 + Math.sin(u * 6 + t) * 0.06, 1.3 + u * 1.3, Math.cos(u * 5) * 0.05); s.scale.setScalar(0.15 + u * 0.6); s.material.opacity = Math.sin(u * Math.PI) * 0.22; }); brew.position.y = 1.27 + Math.sin(t * 3) * 0.004; } };
    },
    tray: (p) => {
      const g = new THREE.Group(); const w = MAT.teak();
      g.add(box(1.4, 0.06, 0.8, w, 0, 0.78, 0)); [[-0.62, -0.33], [0.62, -0.33], [-0.62, 0.33], [0.62, 0.33]].forEach(([x, z]) => g.add(box(0.06, 0.75, 0.06, w, x, 0.375, z)));
      const tray = lathe([[0, 0], [0.38, 0], [0.42, 0.04], [0.43, 0.045]], MAT.steel(), 48); tray.position.set(0, 0.81, 0); g.add(tray);
      const lm = M({ color: 0xe08a1a, roughness: 0.85, bumpMap: tex(cvs(128, 128, (c, w2, h2) => speckle(c, w2, h2, 3000, ['#000000', '#ffffff'], 0.2, 0.6, 1, 3)), 2, 2, false), bumpScale: 3 });
      const lad = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 * 2, r = i < 7 ? 0.27 : 0.13; const l = mesh(new THREE.SphereGeometry(0.06, 20, 14), lm, Math.cos(a) * r, 0.87, Math.sin(a) * r * 0.9); tray.add(l); l.position.y = 0.06; lad.push(l); }
      const note = mesh(new THREE.PlaneGeometry(0.2, 0.14), M({ color: 0xf2ead8, roughness: 0.9, side: THREE.DoubleSide }), 0.16, 0.145, 0.06, true, true); note.rotation.set(-Math.PI / 2 + 0.25, 0, 0.4); tray.add(note);
      const ink = mesh(new THREE.PlaneGeometry(0.14, 0.06), new THREE.MeshBasicMaterial({ map: (() => { const t = new THREE.CanvasTexture(cvs(128, 64, (c) => { c.clearRect(0, 0, 128, 64); c.strokeStyle = '#1a2a6a'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(6, 12 + k * 12); for (let x = 6; x < 120; x += 6) c.lineTo(x, 12 + k * 12 + Math.sin(x * 0.7 + k) * 3); c.stroke(); } })); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true }), 0, 0, 0.002, false, false); note.add(ink);
      let imp = 0;
      return { g, center: new V(0, 0.9, 0), pulse() { imp = 1; }, update(t, dt) { imp = Math.max(0, imp - dt * 4); tray.rotation.z = Math.sin(t * 50) * 0.01 * imp; lad.forEach((l, i) => l.position.y = 0.06 + Math.abs(Math.sin(t * 40 + i)) * 0.01 * imp); } };
    },
    door: (p) => {
      const g = new THREE.Group(); const w = MAT.darkWood();
      g.add(box(0.14, 2.3, 0.2, w, -0.62, 1.15, 0), box(0.14, 2.3, 0.2, w, 0.62, 1.15, 0), box(1.38, 0.16, 0.2, w, 0, 2.38, 0));
      const night = mesh(new THREE.PlaneGeometry(1.1, 2.3), new THREE.MeshBasicMaterial({ color: 0x0c1830 }), 0, 1.15, -0.08, false, false); g.add(night);
      const hinge = new THREE.Group(); hinge.position.set(-0.55, 0, 0);
      const leaf = box(1.08, 2.26, 0.06, MAT.teak(), 0.54, 1.14, 0); hinge.add(leaf);
      for (let i = 0; i < 3; i++) { hinge.add(box(0.9, 0.55, 0.02, w, 0.54, 0.45 + i * 0.72, 0.04)); }
      const knob = mesh(new THREE.SphereGeometry(0.035, 12, 10), MAT.brass(), 0.98, 1.05, 0.07); hinge.add(knob);
      g.add(hinge);
      const L = new THREE.PointLight(0x7a9cff, 2.5, 4, 2); L.position.set(0.2, 1.4, -0.6); g.add(L);
      g.add(beam(new V(0, 1.4, -0.05), new V(-0.4, 0, 2.4), 0.45, 0.9, 0x8fa8ff, 0.1));
      let imp = 0;
      return { g, center: new V(0, 1.2, 0), pulse() { imp = 1; }, update(t, dt, _, calm) { imp = Math.max(0, imp - dt * 0.8); hinge.rotation.y = 0.45 + Math.sin(t * 0.6) * (calm ? 0.02 : 0.06) + imp * 0.12 * Math.sin(t * 3); } };
    }
  };
  PROPS.garden = {
    flowers: (p) => {
      const g = new THREE.Group();
      g.add(box(2.4, 0.25, 1.4, M({ map: tex(stoneTex('#7a3a24', 'brick', 6, '#3a1e12'), 1, 0.3), roughness: 0.9 }), 0, 0.125, 0));
      const soil = box(2.25, 0.02, 1.25, M({ map: tex(mudTex()), roughness: 0.9 }), 0, 0.25, 0); g.add(soil);
      [[-0.7, 0], [0.1, -0.2], [0.75, 0.15]].forEach(([x, z], i) => { const b = bush(0.5, [0x1f3a18, 0x24401c, 0x1a3014][i], i === 1 ? 0xf59e0b : 0xf5f0e0, 40); b.position.set(x, 0.25, z); g.add(b); });
      const phone = new THREE.Group(); phone.add(box(0.08, 0.012, 0.16, M({ color: 0x111111, roughness: 0.3, metalness: 0.5 }), 0, 0, 0)); const scr = mesh(new THREE.PlaneGeometry(0.07, 0.14), MAT.glow(0x9ad0ff, 0.6), 0, 0.007, 0, false, false); scr.rotation.x = -Math.PI / 2; phone.add(scr);
      phone.position.set(0.25, 0.27, 0.42); phone.rotation.y = 0.5; g.add(phone);
      const pl = new THREE.PointLight(0x9ad0ff, 0.6, 1.6, 2); pl.position.set(0.25, 0.4, 0.42); g.add(pl);
      let imp = 0;
      return { g, center: new V(0, 0.5, 0.2), pulse() { imp = 1; }, update(t, dt) { imp = Math.max(0, imp - dt * 1.2); scr.material.emissiveIntensity = 0.6 + imp * 3.5; pl.intensity = 0.4 + imp * 2.6; phone.position.x = 0.25 + Math.sin(t * 90) * 0.004 * imp; } };
    },
    path: (p) => {
      const g = new THREE.Group(); const mudM = M({ map: tex(mudTex(), 2, 4), roughness: 0.35, metalness: 0 });
      const strip = mesh(new THREE.PlaneGeometry(1.6, 7), mudM, 0, 0.004, -1.2, false, true); strip.rotation.x = -Math.PI / 2; g.add(strip);
      for (let i = 0; i < 7; i++) { const s = mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 9), M({ color: shadeHex('#8a8070', rr(0.8, 1.1)), roughness: 0.6 }), rr(-0.15, 0.15), 0.025, 1.6 - i * 0.9); s.scale.z = rr(0.7, 1); g.add(s); }
      g.add(footprints(new V(-0.2, 0, 1.8), new V(0.5, 0, -3.8), 14, MAT.puddle()));
      g.add(puddle(0.3, 0.4, 0.35));
      return { g, center: new V(0, 0.2, 0) };
    },
    garage: (p) => {
      const g = new THREE.Group(); const wallM = M({ map: tex(plasterTex('#7a6a5a', 'plGarage'), 2, 1), roughness: 0.95 });
      g.add(box(0.2, 2.8, 4, wallM, -1.6, 1.4, -1.6), box(0.2, 2.8, 4, wallM, 1.6, 1.4, -1.6), box(3.4, 0.2, 4.2, wallM, 0, 2.9, -1.6), box(3.4, 2.8, 0.2, wallM, 0, 1.4, -3.6));
      const shut = new THREE.Group(); for (let i = 0; i < 10; i++) shut.add(box(3.0, 0.09, 0.05, M({ color: 0x5a5e62, metalness: 0.7, roughness: 0.55 }), 0, 2.2 + i * 0.07, 0.35)); g.add(shut);
      const prof = new THREE.Shape(); prof.moveTo(-1.9, 0.25); prof.lineTo(-1.95, 0.62); prof.quadraticCurveTo(-1.8, 0.78, -1.2, 0.8); prof.lineTo(-0.7, 1.22); prof.quadraticCurveTo(0.1, 1.3, 0.7, 1.2); prof.lineTo(1.2, 0.82); prof.quadraticCurveTo(1.85, 0.78, 1.95, 0.6); prof.lineTo(1.9, 0.25); prof.closePath();
      const bodyG = new THREE.ExtrudeGeometry(prof, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4, curveSegments: 16 }); bodyG.translate(0, 0, -0.75);
      const car = new THREE.Group(); const paint = new THREE.MeshPhysicalMaterial({ color: THEME === 'necklace' ? 0x8f8570 : THEME === 'sword' ? 0x16181c : 0x5a0f18, roughness: 0.35, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
      car.add(mesh(bodyG, paint));
      const winG = new THREE.Shape(); winG.moveTo(-0.65, 0.85); winG.lineTo(-0.38, 1.16); winG.lineTo(0.62, 1.14); winG.lineTo(0.95, 0.85); winG.closePath();
      const wm = new THREE.MeshPhysicalMaterial({ color: 0x0a0e14, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
      [-0.84, 0.84].forEach(z => { const w = mesh(new THREE.ShapeGeometry(winG), wm, 0, 0, z, false, false); if (z < 0) w.rotation.y = Math.PI, w.scale.x = -1; car.add(w); });
      const tyre = M({ color: 0x111111, roughness: 0.9 }); const rim = MAT.steel();
      [[-1.2, -0.78], [1.2, -0.78], [-1.2, 0.78], [1.2, 0.78]].forEach(([x, z]) => { const t = cyl(0.32, 0.32, 0.22, tyre, x, 0.32, z, 24); t.rotation.x = Math.PI / 2; car.add(t); const r = cyl(0.18, 0.18, 0.23, rim, x, 0.32, z, 16); r.rotation.x = Math.PI / 2; car.add(r); });
      [-0.5, 0.5].forEach(z => car.add(mesh(new THREE.SphereGeometry(0.08, 12, 8), MAT.glow(0xffe8b0, 1.2), 1.98, 0.62, z, false, false)));
      const boot = new THREE.Group(); const lid = box(0.7, 0.04, 1.4, paint, -0.35, 0, 0); boot.add(lid); boot.position.set(-1.25, 0.82, 0); boot.rotation.z = -0.5; car.add(boot);
      const blanket = curtain(0.6, 0.5, THEME === 'necklace' ? 0x9f1239 : THEME === 'sword' ? 0x2a2d33 : 0x8a6a3a); blanket.userData.sway = false; blanket.rotation.x = -Math.PI / 2; blanket.position.set(-1.55, 0.86, 0.1); car.add(blanket);
      if (THEME === 'sword') { const bag = cyl(0.07, 0.07, 1.25, M({ color: 0x0c0d10, roughness: 0.55 }), -1.5, 0.95, 0.05, 14); bag.rotation.x = Math.PI / 2; car.add(bag); }
      if (THEME === 'necklace') { const bun = mesh(new THREE.SphereGeometry(0.13, 14, 10), MAT.velvet(0x9f1239), -1.5, 0.95, -0.2); bun.scale.set(1.3, 0.7, 1); car.add(bun); [-0.25, 0.25].forEach(z => car.add(box(0.22, 0.12, 0.16, M({ color: 0xdc2626, roughness: 0.8 }), -1.55, 0.94, z + 0.25))); }
      car.rotation.y = Math.PI / 2; car.scale.setScalar(0.92); car.position.set(0, 0, -1.6); g.add(car);
      const bulb = mesh(new THREE.SphereGeometry(0.06, 12, 8), MAT.glow(0xffd090, 3), 0, 2.75, -1.6, false, false); g.add(bulb);
      const L = new THREE.PointLight(0xffc880, 10, 7, 2); L.position.set(0, 2.5, -0.8); g.add(L);
      let imp = 0;
      return { g, center: new V(0, 0.9, -0.6), pulse() { imp = 1; }, update(t, dt) { imp = Math.max(0, imp - dt * 2.5); shut.position.y = Math.sin(t * 60) * 0.006 * imp; } };
    }
  };
  const PLACE = { music: { clock: 5.1, stand: 3.4, window: 5.25 }, courtyard: { stage: 8.0, fountain: 4.6, fireworks: 4.2 }, kitchen: { stove: 4.6, tray: 3.1, door: 4.95 }, garden: { flowers: 4.4, path: 3.8, garage: 6.6 } };
  const ROT = { music: { clock: 'wall', window: 'wall' }, kitchen: { door: 'wall', stove: 'wall' }, courtyard: {}, garden: {} };
  const SKY = { music: 0x0d0a10, courtyard: 0x0b0f1c, kitchen: 0x0e0b08, garden: 0x070d10 };
  const FOG = { music: 0.035, courtyard: 0.045, kitchen: 0.03, garden: 0.055 };

  const ROOMS = {};
  let cur = null, focusI = 1, calm = false, visible = false, rain = null, rainArea = null;
  const moon = new THREE.DirectionalLight(0x8ea8ff, 0.9); moon.position.set(-6, 12, 4); scene.add(moon);
  const hemi = new THREE.HemisphereLight(0x3a4060, 0x3a2414, 0.5); scene.add(hemi);

  function buildRoom(id, spots, key) {
    seed = id.length * 9973;
    const group = BUILD[id] ? BUILD[id]() : new THREE.Group();
    if (DRESS[THEME] && DRESS[THEME][id]) DRESS[THEME][id](group);
    const props = spots.map((s, i) => {
      const maker = PROPS[id] && PROPS[id][s.id];
      const pr = maker ? maker() : { g: box(0.5, 0.5, 0.5, MAT.teak(), 0, 0.25, 0), center: new V(0, 0.3, 0) };
      const pd = PROPDRESS[THEME] && PROPDRESS[THEME][s.id]; if (pd && id === 'music') pd(pr.g);
      const dist = (PLACE[id] && PLACE[id][s.id]) || RAD;
      const p = along(s.pos, dist);
      if (ROT[id] && ROT[id][s.id] === 'wall') {
        const a = spotDir(s.pos); const z = -Math.min(dist * Math.cos(a), id === 'music' ? 5.4 : 4.4);
        p.set(Math.tan(a) * -z, 0, z);
        const wx = s.pos > 0.3 ? 1 : s.pos < -0.3 ? -1 : 0;
        if (id === 'music' && s.id === 'clock') { p.set(2.3 * wx, 0, -5.2); }
        if (id === 'music' && s.id === 'window') { p.set(3.0 * wx, 0, -5.4); }
        if (id === 'kitchen' && s.id === 'stove') { p.set(2.0 * wx, 0, -3.9); }
        if (id === 'kitchen' && s.id === 'door') { p.set(3.4 * wx, 0, -4.36); }
        pr.g.rotation.y = 0;
      } else facing(pr.g, p);
      pr.g.position.copy(p);
      const rg = ring(); rg.position.set(p.x, 0.012, p.z + (ROT[id] && ROT[id][s.id] === 'wall' ? 0.8 : 0)); group.add(rg);
      pr.ring = rg;
      pr.anchor = new V(p.x, 0, p.z + (ROT[id] && ROT[id][s.id] === 'wall' ? 0.7 : 0.5));
      group.add(pr.g);
      return pr;
    });
    let dustP = null;
    if (!group.userData.rain) { const b = BOUNDS[id] || [4, -4, 2]; dustP = dust(id === 'music' ? 320 : 240, -b[0] - 0.4, b[0] + 0.4, 0.15, (CEIL[id] || 4) - 0.4, b[1] - 0.8, b[2] + 0.4, THEME === 'necklace' ? 0xffc8e0 : 0xffd9a0); group.add(dustP); }
    scene.add(group);
    return { id, key, group, props, dust: dustP, rain: group.userData.rain, moon: group.userData.moon, flick: (() => { const a = []; group.traverse(o => { if (o.userData.flick) a.push(o.userData.flick); }); return a; })(), sway: (() => { const a = []; group.traverse(o => { if (o.userData.sway) a.push(o); }); return a; })() };
  }

  const yaw = { cur: 0, to: 0 }, push = { t: 0, on: false, hold: false, to: new V() };
  let peekK = 0;
  let enterT = 0, exposure = 0;
  const camTarget = new V(), torchAim = new V();

  function setRoom(id, spots, states, focus, theme) {
    const th = THEMES[theme] ? theme : 'veena', T = THEMES[th], key = th + ':' + id + ':' + spots.map(s => s.id).join(',');
    if (!cur || cur.key !== key) {
      if (cur) cur.group.visible = false;
      THEME = th;
      ROOMS[key] = ROOMS[key] || buildRoom(id, spots, key);
      cur = ROOMS[key]; cur.group.visible = true;
      scene.background = new THREE.Color(T.sky[id] || SKY[id] || 0x0a0812); scene.fog.color.copy(scene.background); scene.fog.density = (FOG[id] || 0.04) * T.fogK;
      moon.color.setHex(T.moon); hemi.color.setHex(T.hemi);
      moon.intensity = cur.moon ? 0.9 : 0.12; hemi.intensity = cur.moon ? 0.55 : 0.42;
      const GR = { veena: [0x1d3150, 0xffb46e], necklace: [0x2a1846, 0xffa0c8], sword: [0x12303e, 0xffc070] }[th];
      grade.uniforms.uLow.value.setHex(GR[0]); grade.uniforms.uHigh.value.setHex(GR[1]);
      if (rain) { scene.remove(rain); rain.geometry.dispose(); rain = null; }
      if (cur.rain) { rain = rainSystem(T.rain, cur.rain); rain.material.opacity = T.rainOp; scene.add(rain); }
      enterT = 0; exposure = 0;
      camera.position.set(0, 1.5, 3.2);
      walkHome();
    }
    setStates(states); setFocus(focus);
  }
  const STATE_COL = { new: 0xfdba21, checked: 0x94a3b8, clue: 0x34d399 };
  function setStates(states) { if (!cur) return; cur.props.forEach((p, i) => { p.state = states[i] || 'new'; p.ring.material.color.setHex(STATE_COL[p.state]); }); }
  function setFocus(i) {
    if (!cur) return; focusI = i;
    const p = cur.props[i]; if (!p) return;
    const ang = Math.atan2(p.g.position.x, -(p.g.position.z - CAM_HOME.z));
    yaw.to = ang * 0.45;
  }
  function examine(i, hold) { const p = cur && cur.props[i]; if (!p) return; if (walk.on && view === 'third') walk.face = Math.atan2(p.g.position.x - walk.x, -(p.g.position.z - walk.z)); push.on = true; push.t = 0; push.hold = !!hold; peekK = 0; push.to.copy(p.g.position).setY(1.45).lerp(CAM_HOME, hold ? 0.6 : 0.72); }
  function release() { push.hold = false; peekK = 0; if (push.on) push.t = Math.max(push.t, 1.8); setFocus(focusI); }
  function peek(k) { peekK = k; if (!cur) return; const p = cur.props[focusI]; if (!p) return; const ang = Math.atan2(p.g.position.x, -(p.g.position.z - CAM_HOME.z)); yaw.to = ang * 0.45 + k * 0.08; }
  function pulse(i) { const p = cur && cur.props[i]; if (p && p.pulse) p.pulse(); if (p) p.glow = 1; }

  const BOUNDS = { music: [4.4, -4.9, 2.1], courtyard: [8.3, -10.8, 2.1], kitchen: [3.9, -3.9, 2.1], garden: [9, -11.4, 3] };
  const walk = { on: false, x: 0, z: 1.5, yaw: 0, pitch: 0, keys: new Set(), near: -1, dist: 0, moving: false, drag: null, auto: null, arrive: -1, arriveT: 0, face: null };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const mot = { sig: '', rest: 0, bump: '', yaw: 0 };
  function around() {
    if (!cur) return { props: [], wall: 99, near: -1, yaw: 0, room: '' };
    const fx = Math.sin(walk.yaw), fz = -Math.cos(walk.yaw), rx = Math.cos(walk.yaw), rz = Math.sin(walk.yaw), b = BOUNDS[cur.id] || [4, -4, 2.1];
    let wall = 99;
    if (fx > 1e-3) wall = Math.min(wall, (b[0] - walk.x) / fx); else if (fx < -1e-3) wall = Math.min(wall, (-b[0] - walk.x) / fx);
    if (fz > 1e-3) wall = Math.min(wall, (b[2] - walk.z) / fz); else if (fz < -1e-3) wall = Math.min(wall, (b[1] - walk.z) / fz);
    const props = cur.props.map((p, i) => { const dx = p.g.position.x - walk.x, dz = p.g.position.z - walk.z; return { i, d: Math.hypot(dx, dz), ang: Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) }; });
    let y = walk.yaw % (2 * Math.PI); if (y > Math.PI) y -= 2 * Math.PI; if (y < -Math.PI) y += 2 * Math.PI;
    return { props, wall, near: walk.near, yaw: y, room: cur.id };
  }
  function motion(dt, f, st, blk) {
    let dy = walk.yaw - mot.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; mot.yaw = walk.yaw;
    const tr = Math.abs(dy) > dt * 0.35 ? Math.sign(dy) : 0;
    const sig = f || st || tr ? f + ',' + st + ',' + tr : '';
    if (sig) { mot.rest = 0; if (sig !== mot.sig) { mot.sig = sig; if (window.onWalkMove) window.onWalkMove({ f, st, turn: tr }); } }
    else if (mot.sig) { mot.rest += dt; if (mot.rest > 0.45) { mot.sig = ''; if (window.onWalkRest) window.onWalkRest(around()); } }
    if (blk && blk !== mot.bump) { mot.bump = blk; if (window.onWalkBump) window.onWalkBump(blk[0] === 'p' ? { prop: +blk.slice(1) } : { kind: blk }); }
    else if (!blk && (f || st)) mot.bump = '';
  }
  function walkHome() { mot.sig = ''; mot.bump = ''; mot.rest = 0; walk.x = CAM_HOME.x; walk.z = CAM_HOME.z - (view === 'third' && hero ? 0.6 : 0); walk.yaw = 0; walk.pitch = 0; walk.near = -1; walk.keys.clear(); walk.arrive = -1; walk.face = null; if (hero) hero.yaw = 0; heroSnap = true; mot.yaw = 0; }
  function setWalk(on) {
    if (!!on === walk.on) return walk.on;
    walk.on = !!on; walk.keys.clear(); walk.near = -1; walk.auto = null; walk.arrive = -1; walk.face = null; heroSnap = true;
    if (walk.on) { walk.x = camera.position.x; walk.z = camera.position.z; walk.yaw = yaw.cur; walk.pitch = 0; push.on = false; push.hold = false; if (view === 'third' && hero && cur) { const b = BOUNDS[cur.id] || [4, -4, 2.1]; walk.x = Math.max(-b[0], Math.min(b[0], walk.x)); walk.z = Math.max(b[1], Math.min(CAM_HOME.z - 0.6, walk.z)); hero.yaw = walk.yaw; } }
    else { yaw.cur = walk.yaw; setFocus(focusI); }
    return walk.on;
  }
  function walkKey(k, down) { if (down) walk.keys.add(k); else walk.keys.delete(k); }
  function walkStop() { walk.keys.clear(); walk.drag = null; }
  function walkTo(i) {
    const p = cur && cur.props[i]; if (!p || !walk.on) return;
    const px = p.g.position.x, pz = p.g.position.z;
    let dx = walk.x - px, dz = walk.z - pz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const b = BOUNDS[cur.id] || [4, -4, 2.1];
    const tx = Math.max(-b[0], Math.min(b[0], px + dx * 1.5)), tz = Math.max(b[1], Math.min(b[2], pz + dz * 1.5));
    const cy = (p.center ? p.center.y : 0.8) + 0.15, dd = Math.hypot(px - tx, pz - tz) || 1.5;
    walk.auto = { i, x: tx, z: tz, yaw: Math.atan2(px - tx, -(pz - tz)), pitch: Math.max(-0.5, Math.min(0.1, Math.atan2(cy - 1.6, dd))) };
  }
  function pickAt(cx, cy) {
    if (!cur) return -1;
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let best = -1, bd = Infinity;
    cur.props.forEach((p, i) => { const h = ray.intersectObject(p.g, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = i; } });
    return best;
  }
  function walkStep(dt) {
    const K = walk.keys, has = (...a) => a.some(k => K.has(k));
    if (K.size) { walk.auto = null; walk.arrive = -1; walk.face = null; }
    if (walk.arrive >= 0 || walk.auto) { mot.yaw = walk.yaw; mot.sig = ''; mot.rest = 0; }
    if (walk.arrive >= 0) { walk.arriveT -= dt; if (walk.arriveT <= 0) { const i = walk.arrive; walk.arrive = -1; if (window.onWalkArrive) window.onWalkArrive(i); } return; }
    if (walk.face !== null && !walk.auto) { let df = walk.face - walk.yaw; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI; walk.yaw += Math.sign(df) * Math.min(Math.abs(df), dt * 3); if (Math.abs(df) < 0.02) walk.face = null; }
    if (walk.auto) {
      const A = walk.auto, dx = A.x - walk.x, dz = A.z - walk.z, d = Math.hypot(dx, dz);
      let dy = A.yaw - walk.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      walk.yaw += Math.sign(dy) * Math.min(Math.abs(dy), dt * 2.6);
      walk.pitch += (A.pitch - walk.pitch) * Math.min(1, dt * 3);
      const st = Math.min(d, dt * 2.4);
      if (d > 0.02) { walk.x += dx / d * st; walk.z += dz / d * st; walk.moving = true; walk.dist += st; if (walk.dist > 0.65) { walk.dist = 0; if (window.onWalkStep) window.onWalkStep(); } }
      if (d <= 0.02 && Math.abs(dy) < 0.03 && Math.abs(A.pitch - walk.pitch) < 0.03) { walk.auto = null; walk.moving = false; walk.near = A.i; focusI = A.i; if (view === 'third' && hero && !calm) { walk.arrive = A.i; walk.arriveT = 0.35; hero.settle = 1; } else if (window.onWalkArrive) window.onWalkArrive(A.i); }
      return;
    }
    walk.yaw += ((has('ArrowRight', 'e') ? 1 : 0) - (has('ArrowLeft', 'q') ? 1 : 0)) * dt * 1.7;
    const f = (has('ArrowUp', 'w') ? 1 : 0) - (has('ArrowDown', 's') ? 1 : 0), st = (has('d') ? 1 : 0) - (has('a') ? 1 : 0);
    walk.moving = !!(f || st);
    let blk = '';
    if (walk.moving && !walk.drag) walk.pitch += (0 - walk.pitch) * Math.min(1, dt * 2);
    if (walk.moving) {
      const sp = 2.1 * dt / Math.hypot(f, st), sn = Math.sin(walk.yaw), cs = Math.cos(walk.yaw);
      let nx = walk.x + (sn * f + cs * st) * sp, nz = walk.z + (-cs * f + sn * st) * sp;
      const b = BOUNDS[cur.id] || [4, -4, 2.1], want = Math.hypot(nx - walk.x, nz - walk.z);
      const cx = Math.max(-b[0], Math.min(b[0], nx)), cz = Math.max(b[1], Math.min(b[2], nz)); if (cx !== nx || cz !== nz) blk = 'wall'; nx = cx; nz = cz;
      cur.props.forEach((p, i) => { const dx = nx - p.g.position.x, dz = nz - p.g.position.z, d = Math.hypot(dx, dz), r = 0.7; if (d < r && d > 1e-4) { nx = p.g.position.x + dx / d * r; nz = p.g.position.z + dz / d * r; blk = 'p' + i; } });
      (cur.group.userData.solids || []).forEach(([sx, sz, r]) => { const dx = nx - sx, dz = nz - sz, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { nx = sx + dx / d * r; nz = sz + dz / d * r; if (!blk) blk = 'thing'; } });
      if (Math.hypot(nx - walk.x, nz - walk.z) > want * 0.35) blk = '';
      walk.dist += Math.hypot(nx - walk.x, nz - walk.z); walk.x = nx; walk.z = nz;
      if (walk.dist > 0.65) { walk.dist = 0; if (window.onWalkStep) window.onWalkStep(); }
    }
    let best = -1, bd = 2.6;
    const fx = Math.sin(walk.yaw), fz = -Math.cos(walk.yaw);
    cur.props.forEach((p, i) => { const dx = p.g.position.x - walk.x, dz = p.g.position.z - walk.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.45) { bd = d; best = i; } });
    if (best !== walk.near) { walk.near = best; if (best >= 0) focusI = best; if (window.onWalkNear) window.onWalkNear(best); }
    motion(dt, f, st, blk);
  }
  window.addEventListener('pointerdown', e => { if (!walk.on || e.button !== 0 || (e.target.closest && e.target.closest('button, input, textarea, a, select, .overlay, [role="dialog"], aside, #dialogue, .dlg'))) return; walk.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; });
  window.addEventListener('pointermove', e => { if (!walk.on || !walk.drag) return; walk.auto = null; walk.yaw += (e.clientX - walk.drag.x) * 0.0045; walk.pitch = Math.max(-0.6, Math.min(0.5, walk.pitch - (e.clientY - walk.drag.y) * 0.0035)); walk.drag.x = e.clientX; walk.drag.y = e.clientY; });
  window.addEventListener('pointerup', e => {
    const D = walk.drag; walk.drag = null;
    if (!walk.on || !D || Math.hypot(e.clientX - D.sx, e.clientY - D.sy) > 6) return;
    const i = pickAt(e.clientX, e.clientY);
    if (i >= 0 && window.onWalkPick) window.onWalkPick(i);
  });
  window.addEventListener('blur', walkStop);

  const tmp = new V(), tmp2 = new V();
  let orbEls = [], orbScan = 0, stageEl = null;
  function layoutLabels() {
    if (!cur) return;
    if (!stageEl) stageEl = document.getElementById('stage');
    if (--orbScan <= 0) { orbEls = [...document.querySelectorAll('#orbs .orb')]; orbScan = 20; }
    const r = stageEl.getBoundingClientRect();
    cur.props.forEach((p, i) => {
      const el = orbEls[i]; if (!el) return;
      tmp.copy(p.anchor).project(camera);
      const off = walk.on && (tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05); el.style.visibility = off ? 'hidden' : '';
      let x = (tmp.x + 1) / 2 * innerWidth - r.left, y = (1 - tmp.y) / 2 * innerHeight - r.top;
      x = Math.max(70, Math.min(r.width - 70, x)); y = Math.max(60, Math.min(r.height - 90, y));
      el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
    });
  }

  const HG = {};
  const hgeo = (k, make) => HG[k] || (HG[k] = make());
  const limbG = (r, l) => hgeo('l' + r + ':' + l, () => new THREE.CapsuleGeometry(r, l, 4, 10).translate(0, -(l / 2 + r), 0));
  const UG = {
    sph: () => hgeo('sph', () => new THREE.SphereGeometry(1, 20, 14)),
    cap: () => hgeo('cap', () => new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    cyl: () => hgeo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 20)),
    flare: () => hgeo('flare', () => new THREE.CylinderGeometry(0.19, 0.26, 1, 20, 1, true)),
    box: () => hgeo('box', () => new THREE.BoxGeometry(1, 1, 1)),
    tor: () => hgeo('tor', () => new THREE.TorusGeometry(1, 0.14, 6, 18)),
    torso: () => hgeo('torso', () => new THREE.CapsuleGeometry(0.17, 0.28, 4, 12))
  };
  function hp(parent, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m; }
  function grp(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: softDot(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.016; blob.visible = false; scene.add(blob);
  const HEROES = {};
  const HLIGHTS = [[0xffe2c0, 4.5, 3.6, 0.6, 2.0, 1.2], [0x9fb8ff, 3.2, 2.6, -0.45, 1.75, -0.8]].map(([c, k, d, x, y, z]) => { const l = new THREE.PointLight(c, 0, d, 2); l.userData = { k, off: new V(x, y, z) }; scene.add(l); return l; });
  function heroLights(on) { HLIGHTS.forEach(l => { l.intensity = on && hero ? l.userData.k * hero.alpha : 0; if (on && hero) l.position.copy(l.userData.off).applyMatrix4(hero.g.matrixWorld); }); }
  let hero = null, view = 'third', heroSnap = true, slowEma = 0, slowT = 0, slowSaid = false;
  const HT = {};
  function heroTex(k) {
    if (HT[k]) return HT[k];
    const c = k === 'weave' ? cvs(128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = ((x + y) / 4) % 2 ? '#9a9a9a' : '#666666'; g.fillRect(x, y, 4, 2); } speckle(g, w, h, 1200, ['#000000', '#ffffff'], 0.05, 0.15, 1, 2); })
      : cvs(128, 256, (g, w, h) => { g.fillStyle = '#707070'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rand() * w; g.strokeStyle = hexA(rand() < 0.5 ? '#000000' : '#ffffff', rr(0.08, 0.3)); g.lineWidth = rr(0.5, 1.4); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-6, 6), h * 0.3, x + rr(-6, 6), h * 0.7, x + rr(-4, 4), h); g.stroke(); } });
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k === 'weave' ? 3 : 2, k === 'weave' ? 3 : 1);
    return (HT[k] = t);
  }
  function buildHero(L) {
    const old = L.age === 'old', fem = L.sex === 'f';
    const hm = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, emissive: c, emissiveIntensity: 0.07, ...o });
    const cloth = o => hm(o, { bumpMap: heroTex('weave'), bumpScale: 1.2, roughness: 0.88 });
    const mt = { skin: hm(L.skin || '#a36a48', { roughness: 0.55, emissiveIntensity: 0.12 }), hair: hm(L.hc || '#1a1210', { bumpMap: heroTex('hair'), bumpScale: 2, roughness: 0.45, emissiveIntensity: 0.04 }), coat: cloth(L.cloth || '#3b3b4b'), coat2: cloth(L.cloth2 || L.cloth || '#2b2b3b'), shirt: cloth(L.shirt || '#e5e7eb'), acc: hm(L.accent || '#fdba21', { roughness: 0.5 }), dark: hm('#17120f', { roughness: 0.35, emissiveIntensity: 0.02 }), trou: cloth('#26211d') };
    if (L.hat) mt.hat = hm(L.hat);
    if (L.beard) mt.beard = hm(L.beard);
    if (L.tie) mt.tie = hm(L.tie);
    if (old) mt.leather = hm('#4a2e1a'); else if (L.hat) mt.leather = hm('#5a3a22');
    const root = new THREE.Group(), body = grp(root, 0, 0, 0), hips = grp(body, 0, 0.92, 0);
    const legs = [-1, 1].map(s => { const leg = grp(hips, s * 0.09, 0, 0); hp(leg, limbG(0.062, 0.3), mt.trou, 0, 0, 0); const knee = grp(leg, 0, -0.43, 0); hp(knee, limbG(0.055, 0.3), mt.trou, 0, 0, 0); hp(knee, UG.box(), mt.dark, 0, -0.44, -0.035, 0.1, 0.06, 0.21); return [leg, knee]; });
    const skirt = fem || old ? 0.56 : 0.42;
    hp(hips, UG.flare(), mt.coat, 0, 0.12 - skirt / 2, 0, 1, skirt, 0.8).material.side = THREE.DoubleSide;
    const spine = grp(hips, 0, 0.02, 0);
    hp(spine, UG.torso(), mt.coat, 0, 0.3, 0, 1, 1, 0.72);
    hp(spine, UG.box(), mt.shirt, 0, 0.46, -0.112, 0.11, 0.17, 0.02);
    hp(spine, UG.box(), mt.coat2, -0.07, 0.42, -0.118, 0.06, 0.26, 0.02).rotation.z = -0.25;
    hp(spine, UG.box(), mt.coat2, 0.07, 0.42, -0.118, 0.06, 0.26, 0.02).rotation.z = 0.25;
    if (mt.tie) hp(spine, UG.box(), mt.tie, 0, 0.43, -0.126, 0.035, 0.15, 0.015);
    hp(spine, UG.tor(), mt.acc, 0, 0.575, 0, 0.085, 0.085, 0.08).rotation.x = Math.PI / 2;
    [-1, 1].forEach(s => hp(spine, UG.sph(), mt.coat, s * 0.185, 0.505, 0, 0.068, 0.058, 0.074));
    hp(spine, UG.cyl(), mt.coat2, 0, 0.6, 0.01, 0.085, 0.05, 0.075);
    hp(hips, UG.cyl(), mt.dark, 0, 0.1, 0, 0.185, 0.035, 0.135);
    hp(hips, UG.box(), mt.acc, 0, 0.1, -0.135, 0.045, 0.03, 0.012);
    if (fem || old) hp(spine, UG.box(), mt.acc, 0.06, 0.42, -0.125, 0.05, 0.22, 0.02);
    hp(spine, UG.cyl(), mt.skin, 0, 0.64, 0, 0.048, 0.1, 0.048);
    const head = grp(spine, 0, 0.67, 0);
    hp(head, UG.sph(), mt.skin, 0, 0.11, 0, 0.102, 0.122, 0.108);
    [-1, 1].forEach(s => hp(head, UG.sph(), mt.dark, s * 0.037, 0.125, -0.097, 0.012));
    hp(head, UG.sph(), mt.skin, 0, 0.1, -0.108, 0.017, 0.022, 0.02);
    let pony = null;
    if (L.hair === 'pony' || L.hair === 'short' || L.hair === 'wavy' || L.hair === 'bun') { hp(head, UG.cap(), mt.hair, 0, 0.124, 0.008, 0.112, 0.128, 0.117); hp(head, UG.sph(), mt.hair, 0, 0.085, 0.032, 0.1, 0.105, 0.092); }
    if (L.hair === 'pony') { pony = grp(head, 0, 0.16, 0.1); hp(pony, limbG(0.038, 0.2), mt.hair, 0, 0, 0); hp(pony, UG.sph(), mt.acc, 0, 0, 0, 0.03); pony.rotation.x = -0.4; }
    if (L.hair === 'bun') hp(head, UG.sph(), mt.hair, 0, 0.2, 0.07, 0.055);
    if (L.hair === 'bald') hp(head, UG.tor(), mt.hair, 0, 0.1, 0.012, 0.098, 0.098, 0.13).rotation.x = Math.PI / 2;
    if (mt.beard) hp(head, UG.sph(), mt.beard, 0, 0.045, -0.04, 0.085, 0.08, 0.082);
    if (L.mustache) hp(head, UG.box(), mt.hair, 0, 0.078, -0.107, 0.05, 0.012, 0.012);
    if (mt.hat) { hp(head, UG.cyl(), mt.hat, 0, 0.19, 0, 0.19, 0.014, 0.19); hp(head, UG.cyl(), mt.hat, 0, 0.255, 0, 0.112, 0.12, 0.112); hp(head, UG.cyl(), mt.acc, 0, 0.215, 0, 0.115, 0.026, 0.115); }
    if (L.glasses) { [-1, 1].forEach(s => hp(head, UG.tor(), mt.dark, s * 0.038, 0.125, -0.106, 0.026)); hp(head, UG.box(), mt.dark, 0, 0.128, -0.108, 0.025, 0.006, 0.006); }
    const arms = [-1, 1].map(s => { const arm = grp(spine, s * 0.225, 0.5, 0); hp(arm, limbG(0.05, 0.22), mt.coat, 0, 0, 0); const el = grp(arm, 0, -0.32, 0); hp(el, limbG(0.045, 0.2), mt.coat, 0, 0, 0); hp(el, UG.sph(), mt.skin, 0, -0.31, 0, 0.045); arm.rotation.z = s * 0.08; return [arm, el]; });
    let cane = null;
    if (old) { cane = grp(arms[1][1], 0, -0.31, 0); hp(cane, UG.cyl(), mt.leather, 0, -0.42, -0.02, 0.012, 0.86, 0.012); hp(cane, UG.box(), mt.leather, 0, 0.01, -0.05, 0.02, 0.02, 0.11); }
    else if (L.hair === 'pony') hp(arms[1][1], UG.box(), mt.coat2, 0, -0.34, -0.05, 0.11, 0.15, 0.025).rotation.x = 0.3;
    if (!old && mt.leather) { hp(hips, UG.box(), mt.leather, 0.25, 0.04, 0.02, 0.06, 0.2, 0.24); hp(spine, UG.box(), mt.leather, 0, 0.3, 0, 0.36, 0.03, 0.27).rotation.z = 0.78; }
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    root.visible = false;
    return { g: root, body, hips, spine, head, pony, cane, legL: legs[0][0], kneeL: legs[0][1], legR: legs[1][0], kneeR: legs[1][1], armL: arms[0][0], elL: arms[0][1], armR: arms[1][0], elR: arms[1][1], mats: Object.values(mt), stoop: old ? 0.13 : 0, ph: 0, mv: 0, yaw: 0, crouch: 0, settle: 0, alpha: 1 };
  }
  let RIGCFG = null;
  const RIGP = fetch('assets/hero/manifest.json').then(r => r.ok ? r.json() : null).then(m => (RIGCFG = (m && m.heroes) || {})).catch(() => (RIGCFG = {}));
  function loadAny(f) {
    if (!f) return Promise.resolve(null);
    const u = 'assets/hero/' + f;
    return new Promise(ok => { if (/\.gl(b|tf)$/i.test(f)) GLTF.load(u, g => ok({ obj: g.scene, clips: g.animations }), undefined, () => ok(null)); else new FBXLoader().load(u, o => ok({ obj: o, clips: o.animations }), undefined, () => ok(null)); });
  }
  function inPlace(clip) {
    if (!clip) return null;
    clip.tracks.forEach(t => { if (/hips\.position$/i.test(t.name)) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } } });
    return clip;
  }
  function loadRig(cfg) {
    return Promise.all([loadAny(cfg.model), loadAny(cfg.idle), loadAny(cfg.walk), loadAny(cfg.kneel)]).then(([m, i, w, k]) => {
      if (!m) return null;
      const obj = m.obj, mats = [];
      obj.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        const conv = x => { const n = new THREE.MeshStandardMaterial({ color: x.color ? x.color.clone() : 0xffffff, map: x.map || null, normalMap: x.normalMap || null, roughness: x.isMeshStandardMaterial ? x.roughness : 0.75, metalness: 0, alphaTest: x.alphaTest || 0 }); if (n.map) n.map.colorSpace = THREE.SRGBColorSpace; mats.push(n); return n; };
        o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
      });
      obj.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(obj), hgt = Math.max(0.01, bb.max.y - bb.min.y);
      const wrap = new THREE.Group(); wrap.add(obj);
      obj.scale.multiplyScalar((cfg.height || 1.72) / hgt); obj.position.y = -bb.min.y * (cfg.height || 1.72) / hgt; wrap.rotation.y = cfg.face ?? (/\.gl(b|tf)$/i.test(cfg.model) ? 0 : Math.PI);
      const mixer = new THREE.AnimationMixer(obj);
      const pick = (src, own, nm) => (src && src.clips && ((nm && THREE.AnimationClip.findByName(src.clips, nm)) || src.clips[0])) || own;
      const act = c => { if (!c) return null; const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); return a; };
      const idle = act(inPlace(pick(i, m.clips && m.clips[0], cfg.idleClip))), walk2 = act(inPlace(pick(w, null, cfg.walkClip))), kneel = act(pick(k, null, cfg.kneelClip));
      return { wrap, mixer, idle, walk: walk2, kneel, mats };
    });
  }
  function rigFrame(H, dt) {
    const R = H.rig, m = H.mv, c = H.crouch;
    const wI = R.kneel ? (1 - m) * (1 - c) : (1 - m), wW = R.walk ? m * (R.kneel ? 1 - c : 1) : 0;
    if (R.idle) { R.idle.setEffectiveWeight(R.walk ? wI : 1); R.idle.timeScale = calm && m < 0.05 ? 0 : 1; }
    if (R.walk) { R.walk.setEffectiveWeight(wW); R.walk.timeScale = calm ? 0.8 : 1; }
    if (R.kneel) R.kneel.setEffectiveWeight(c);
    R.mixer.update(dt);
  }
  function upgradeHero(H, id) {
    RIGP.then(() => {
      const cfg = RIGCFG[id] || RIGCFG['*'];
      if (!cfg || H.rigTried) return; H.rigTried = true;
      loadRig(cfg).then(R => { if (!R) return; H.body.visible = false; H.g.add(R.wrap); H.rig = R; H.mats = R.mats; H.alpha = -1; });
    });
  }
  function setHero(look, id) {
    if (!look || !id) return;
    if (hero && hero.id === id) return;
    if (hero) scene.remove(hero.g);
    hero = HEROES[id] || (HEROES[id] = buildHero(look)); hero.id = id; scene.add(hero.g); hero.yaw = walk.yaw; heroSnap = true;
    upgradeHero(hero, id);
  }
  function setView(v) { const nv = v === 'first' ? 'first' : 'third'; if (nv !== view) { view = nv; heroSnap = true; if (nv === 'third' && cur) { const b = BOUNDS[cur.id] || [4, -4, 2.1]; walk.x = Math.max(-b[0], Math.min(b[0], walk.x)); walk.z = Math.max(b[1], Math.min(b[2], walk.z)); if (hero) hero.yaw = walk.yaw; } camPos.set(walk.x, 1.6, walk.z); } return view; }
  const CEIL = { music: 4.4, kitchen: 3.6 };
  const SHOULDER = 0.7;
  const camPos = new V(0, 1.6, 1.5), camLook = new V(), camWant = new V(), lookWant = new V(), headV = new V(), propV = new V();
  function heroFrame(dt, ps) {
    const H = hero;
    let dy = walk.yaw - H.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    H.yaw += dy * Math.min(1, dt * 10);
    H.g.position.set(walk.x, 0, walk.z); H.g.rotation.y = -H.yaw;
    H.mv += ((walk.moving ? 1 : 0) - H.mv) * Math.min(1, dt * 8);
    H.ph += dt * 8.5 * H.mv;
    const searching = push.on && push.hold ? 1 : 0;
    H.crouch += (searching - H.crouch) * Math.min(1, dt * 5);
    H.settle = Math.max(0, H.settle - dt * 2.6);
    const c = H.crouch;
    if (H.rig) rigFrame(H, dt); else {
    const amp = calm ? 0.22 : 0.55, s = Math.sin(H.ph), m = H.mv;
    H.legL.rotation.x = s * amp * m + c * 0.75; H.legR.rotation.x = -s * amp * m + c * 0.75;
    H.kneeL.rotation.x = -Math.max(0, Math.sin(H.ph + 1.2)) * amp * 1.3 * m - c * 1.35; H.kneeR.rotation.x = -Math.max(0, Math.sin(H.ph + 1.2 + Math.PI)) * amp * 1.3 * m - c * 1.35;
    const caneK = H.cane ? 0.35 : 1;
    H.armL.rotation.x = -s * amp * 0.8 * m + c * 0.5; H.armR.rotation.x = (s * amp * 0.8 * m) * caneK + c * 0.9;
    H.elL.rotation.x = 0.18 + 0.25 * m + c * 0.4; H.elR.rotation.x = 0.18 + 0.25 * m + c * 0.5;
    if (H.cane) H.cane.rotation.x = -(H.armR.rotation.x + H.elR.rotation.x);
    H.body.position.y = (calm ? 0 : Math.abs(Math.cos(H.ph)) * 0.025 * m) - c * 0.2;
    H.spine.rotation.x = -(H.stoop + c * 0.42 + (calm ? 0 : m * 0.05));
    H.spine.scale.y = 1 + (calm ? 0 : Math.sin(T0 * 1.7) * 0.01 * (1 - m));
    H.head.rotation.z = calm ? 0 : -peekK * 0.3 * c;
    H.head.rotation.y = calm ? 0 : -peekK * 0.25 * c;
    H.head.rotation.x = c * 0.25 + (calm ? 0 : Math.sin(H.settle * Math.PI) * 0.18);
    if (H.pony) H.pony.rotation.x = -0.4 - (calm ? 0 : Math.abs(s) * 0.25 * m);
    }
    const fx = Math.sin(walk.yaw), fz = -Math.cos(walk.yaw);
    headV.set(walk.x, 1.55 - c * 0.2, walk.z);
    const cp = Math.max(0.05, Math.min(0.9, 0.22 - walk.pitch * 0.7)), D = 3.15;
    const sx = Math.cos(walk.yaw), sz = Math.sin(walk.yaw);
    const dx = -fx * Math.cos(cp), dyy = Math.sin(cp), dz = -fz * Math.cos(cp);
    const b = BOUNDS[cur.id] || [4, -4, 2.1], xm = b[0] + 0.4, z0 = b[1] - 0.4, z1 = b[2] + 1.25, ceil = (CEIL[cur.id] || 99) - 0.3;
    let Lb = D;
    if (dx > 1e-4) Lb = Math.min(Lb, (xm - headV.x) / dx); else if (dx < -1e-4) Lb = Math.min(Lb, (-xm - headV.x) / dx);
    if (dz > 1e-4) Lb = Math.min(Lb, (z1 - headV.z) / dz); else if (dz < -1e-4) Lb = Math.min(Lb, (z0 - headV.z) / dz);
    Lb = Math.min(Lb, (ceil - headV.y) / dyy);
    const hl = Math.hypot(dx, dz) || 1e-4, ux = dx / hl, uz = dz / hl;
    for (let i = 0; i < cur.props.length; i++) {
      const p = cur.props[i], px = p.g.position.x - headV.x, pz = p.g.position.z - headV.z, a = px * ux + pz * uz;
      if (a <= 0 || Math.abs(px * uz - pz * ux) > 0.6) continue;
      if (headV.y + dyy * (a / hl) > (p.center ? p.center.y : 0.5) * 2 + 0.15) continue;
      Lb = Math.min(Lb, (a - 0.6) / hl);
    }
    Lb = Math.max(0.3, Lb);
    const lift = Math.max(0, Math.min((D - Lb) * 0.3, ceil - (headV.y + dyy * Lb))), near = 1 - Lb / D, ahead = 0.6 + 4.2 * (1 - near);
    const sh = SHOULDER * (1 - near * 0.7) * (1 - c);
    camWant.set(headV.x + dx * Lb + sx * sh, headV.y + dyy * Lb + lift, headV.z + dz * Lb + sz * sh);
    lookWant.set(headV.x + fx * ahead + sx * sh * 0.9, 1.32 - near * 0.5 + walk.pitch * 2.4 - c * 0.3, headV.z + fz * ahead + sz * sh * 0.9);
    if (ps > 0) {
      const fp = cur.props[focusI];
      if (fp) { propV.copy(fp.center).applyMatrix4(fp.g.matrixWorld); propV.x += peekK * 0.55; lookWant.lerp(propV, ps); }
      camWant.lerp(headV.set(walk.x - fx * 0.15, 1.62 - c * 0.1, walk.z - fz * 0.15), ps);
      headV.set(walk.x, 1.55 - c * 0.2, walk.z);
    }
    if (heroSnap) { camPos.copy(camWant); camLook.copy(lookWant); heroSnap = false; }
    else { const k = 1 - Math.exp(-dt * 7); camPos.lerp(camWant, k); camLook.lerp(lookWant, 1 - Math.exp(-dt * 10)); }
    camPos.x = Math.max(-xm, Math.min(xm, camPos.x)); camPos.z = Math.max(z0, Math.min(z1, camPos.z)); camPos.y = Math.min(ceil, camPos.y);
    const d = camPos.distanceTo(headV);
    const al = Math.max(0, Math.min(1, (d - 0.45) / 0.45));
    if (al !== H.alpha) { const tr = al < 0.995; for (let i = 0; i < H.mats.length; i++) { const m = H.mats[i]; m.opacity = al; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } } H.alpha = al; }
    H.g.visible = al > 0.02;
    H.g.updateMatrixWorld(); heroLights(H.g.visible);
    blob.visible = H.g.visible; blob.position.x = walk.x; blob.position.z = walk.z; blob.material.opacity = 0.5 * al * (1 - c * 0.3);
    camera.position.copy(camPos); camTarget.copy(camLook);
  }

  let last = performance.now(), T0 = 0;
  function frame() {
    const now = performance.now(); const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1); last = now; T0 += dt;
    if (!cur) { composer.render(); return; }
    enterT = Math.min(1, enterT + dt / (calm ? 0.4 : 1.3));
    const e = 1 - Math.pow(1 - enterT, 3);
    exposure += ((visible ? 1.3 : 0) - exposure) * Math.min(1, dt * 3);
    renderer.toneMappingExposure = exposure;
    yaw.cur += (yaw.to - yaw.cur) * Math.min(1, dt * (calm ? 8 : 3.2));
    const bob = calm ? 0 : Math.sin(T0 * 1.3) * 0.012, swayX = calm ? 0 : Math.sin(T0 * 0.37) * 0.04;
    const base = tmp2.set(CAM_HOME.x + swayX, CAM_HOME.y + bob, CAM_HOME.z).lerp(tmp.set(0, 1.5, 3.2), 1 - e);
    let ps = 0;
    if (push.on) { push.t += dt; if (push.hold && push.t > 1) push.t = 1; const k = push.t < 0.6 ? push.t / 0.6 : push.t < 1.8 ? 1 : Math.max(0, 1 - (push.t - 1.8) / 0.9); const s = k * k * (3 - 2 * k); ps = s; base.lerp(push.to, s * (calm ? 0.3 : 1)); if (push.t > 2.7) push.on = false; }
    const third = walk.on && view === 'third' && !!hero;
    if (hero && !third) { hero.g.visible = false; blob.visible = false; heroLights(false); }
    if (third) {
      walkStep(dt);
      heroFrame(dt, ps);
      slowEma += (dt - slowEma) * 0.03; slowT += dt;
      if (!slowSaid && slowT > 6 && slowEma > 0.045 && window.onWalkSlow && window.onWalkSlow() !== false) slowSaid = true;
    } else if (walk.on) {
      walkStep(dt);
      const wb = calm || !walk.moving ? 0 : Math.sin(T0 * 8.5) * 0.022;
      camera.position.set(walk.x, 1.6 + wb, walk.z);
      camTarget.set(walk.x + Math.sin(walk.yaw) * Math.cos(walk.pitch) * 6, 1.6 + Math.sin(walk.pitch) * 6, walk.z - Math.cos(walk.yaw) * Math.cos(walk.pitch) * 6);
    } else {
      camera.position.copy(base);
      camTarget.set(camera.position.x + Math.sin(yaw.cur) * 6, 1.05, camera.position.z - Math.cos(yaw.cur) * 6);
    }
    camera.lookAt(camTarget);
    if (third) { camera.updateMatrixWorld(); torch.position.copy(propV.set(walk.x + Math.sin(walk.yaw) * 0.3, 1.25, walk.z - Math.cos(walk.yaw) * 0.3)); camera.worldToLocal(torch.position); }
    else torch.position.set(0.3, -0.25, 0.1);
    const fp = walk.on && walk.near < 0 ? null : cur.props[focusI];
    if (walk.on && !fp) { torchAim.lerp(camTarget, Math.min(1, dt * 6)); torch.target.position.copy(torchAim); torch.target.updateMatrixWorld(); }
    if (fp) { tmp.copy(fp.center).applyMatrix4(fp.g.matrixWorld); tmp.x += peekK * 0.55; torchAim.lerp(tmp, Math.min(1, dt * 4)); torch.target.position.copy(torchAim); torch.target.updateMatrixWorld(); }
    cur.props.forEach((p, i) => {
      p.glow = Math.max(0, (p.glow || 0) - dt * 1.4);
      const f = i === focusI;
      p.ring.material.opacity = (f ? 0.75 : 0.28) + (p.glow || 0) * 0.3 + (f && !calm ? Math.sin(T0 * 2.4) * 0.08 : 0);
      p.ring.scale.setScalar(f ? 1.12 : 1);
      if (p.update) p.update(T0, dt, p.glow, calm);
    });
    cur.flick.forEach(fl => { const n = calm ? 0 : (Math.sin(T0 * 7.3 + fl.ph) * 0.5 + Math.sin(T0 * 13.1 + fl.ph * 2) * 0.3) * 0.07; fl.L.intensity = fl.base * (1 + n); fl.flame.scale.y = (fl.flame.userData.sy || (fl.flame.userData.sy = fl.flame.scale.y)) * (1 + n * 1.5); });
    cur.sway.forEach((o, i) => { if (!calm) o.rotation.z = Math.sin(T0 * 0.6 + i) * 0.012; });
    if (rain) rain.userData.update(dt, calm ? 0.35 : 1);
    if (cur.dust) cur.dust.userData.update(T0, dt, calm);
    grade.uniforms.uTime.value = calm ? 0.5 : Math.floor(T0 * 12) % 997;
    layoutLabels();
    composer.render();
  }

  function show(v) {
    visible = v; canvas.classList.toggle('on', v);
    if (v) { last = performance.now(); renderer.setAnimationLoop(frame); }
    else setTimeout(() => { if (!visible) renderer.setAnimationLoop(null); }, 900);
  }
  function setCalm(v) { calm = !!v; bloom.strength = calm ? 0.35 : 0.55; }
  function resize() { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth / innerHeight < 1.2 ? 68 : 57; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); bloom.resolution.set(innerWidth, innerHeight); grade.uniforms.uAspect.value = innerWidth / innerHeight; }
  window.addEventListener('resize', resize); resize();

  canvas.addEventListener('webglcontextlost', e => e.preventDefault());

  window.SCENE3D = { setRoom, setStates, setFocus, examine, release, peek, pulse, show, setCalm, setWalk, walkKey, walkStop, walkTo, setHero, setView, around, getView: () => view, isWalking: () => walk.on, nearIndex: () => walk.near, ready: true };
  Object.assign(window, { renderer, scene });
  if (window.sync3D) window.sync3D();
}
