// The three 3D pieces: a spinning barber pole (hero), a brass booking token
// that flips in with the booking code, and a rotating brass 8-point star (TV).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BRASS = 0xC9A24A, RED = 0xA8121A, CREAM = 0xF5ECDD;

function stage(canvas, { fov = 30, z = 9, exposure = 1.15 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch { canvas.parentElement?.classList.add('no3d'); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.set(0, 0, z);
  const key = new THREE.DirectionalLight(0xffe2b8, 2.2); key.position.set(4, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff6a5a, 1.2); rim.position.set(-5, 1, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, .35));

  const frames = new Set();
  let visible = true, raf = 0, last = performance.now(), t = 0;
  const size = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  new ResizeObserver(size).observe(canvas);
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    frames.forEach(f => f(t, dt));
    renderer.render(scene, camera);
    raf = visible && !REDUCE ? requestAnimationFrame(tick) : 0;
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } });
  return { renderer, scene, camera, onFrame: f => frames.add(f), kick: () => { if (!raf) raf = requestAnimationFrame(tick); }, renderOnce: () => renderer.render(scene, camera) };
}

const brass = (rough = .26) => new THREE.MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: rough });

/* ---------- barber pole ---------- */
function stripeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#F5ECDD'; g.fillRect(0, 0, 512, 512);
  const band = (color, offset, width) => {
    g.fillStyle = color;
    for (let k = -1024; k < 1536; k += 256) {
      g.beginPath();
      g.moveTo(k + offset, 0); g.lineTo(k + offset + width, 0);
      g.lineTo(k + offset + width - 512, 512); g.lineTo(k + offset - 512, 512); g.closePath(); g.fill();
    }
  };
  band('#A8121A', 0, 92);
  band('#7E0D13', 92, 10);
  band('#C9A24A', 150, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2.4); t.anisotropy = 4;
  return t;
}

export function mountPole(canvas) {
  const s = stage(canvas, { fov: 26, z: 17.5 });
  if (!s) return;
  const pole = new THREE.Group();
  const H = 4.2;
  const stripes = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, H, 64, 1, true), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: .32, metalness: .05 }));
  pole.add(stripes);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, H, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, opacity: .16, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide }));
  pole.add(glass);
  const capGeo = new THREE.CylinderGeometry(.84, .84, .34, 64);
  const topCap = new THREE.Mesh(capGeo, brass()); topCap.position.y = H / 2 + .17; pole.add(topCap);
  const botCap = new THREE.Mesh(capGeo, brass()); botCap.position.y = -H / 2 - .17; pole.add(botCap);
  [H / 2 + .36, -H / 2 - .36].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(.78, .06, 16, 64), brass(.2)); r.rotation.x = Math.PI / 2; r.position.y = y; pole.add(r); });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), brass(.18)); dome.position.y = H / 2 + .36; pole.add(dome);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 16), brass(.15)); knob.position.y = H / 2 + 1.08; pole.add(knob);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.08, .16, .3, 24), brass()); neck.position.y = H / 2 + .9; pole.add(neck);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.5, .2, .7, 48), brass()); base.position.y = -H / 2 - .69; pole.add(base);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), brass(.15)); tip.position.y = -H / 2 - 1.08; pole.add(tip);
  pole.rotation.z = -.08;
  s.scene.add(pole);
  const glow = new THREE.PointLight(0xff3030, 3, 6); glow.position.set(0, 0, 2.2); s.scene.add(glow);

  let tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * .5; ty = (e.clientY / innerHeight - .5) * .3; }, { passive: true });
  s.onFrame((t, dt) => {
    stripes.rotation.y -= dt * 1.4;
    pole.position.y = Math.sin(t * .9) * .12;
    pole.rotation.y += ((tx * 1.2 + Math.sin(t * .3) * .25) - pole.rotation.y) * .04;
    pole.rotation.x += (ty - pole.rotation.x) * .04;
    glow.intensity = 2.6 + Math.sin(t * 2) * .5;
  });
  s.kick();
  return s;
}

/* ---------- 8-point star ---------- */
function starShape(R) {
  const r = R / (Math.cos(Math.PI / 8) + Math.sin(Math.PI / 8));
  const sh = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, rad = i % 2 ? r : R;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i ? sh.lineTo(x, y) : sh.moveTo(x, y);
  }
  sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, R * .34, 0, Math.PI * 2, true); sh.holes.push(hole);
  return sh;
}

export function makeStar(R = 1.6, depth = .28) {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(starShape(R), { depth, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 4, curveSegments: 48 });
  geo.center();
  g.add(new THREE.Mesh(geo, brass(.22)));
  const gem = new THREE.Mesh(new THREE.CylinderGeometry(R * .3, R * .3, depth * .7, 48), new THREE.MeshPhysicalMaterial({ color: RED, roughness: .15, metalness: .1, clearcoat: 1, clearcoatRoughness: .08 }));
  gem.rotation.x = Math.PI / 2; g.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * .34, .045, 12, 64), brass(.18)); g.add(ring);
  return g;
}

export function mountStar(canvas, { speed = .5 } = {}) {
  const s = stage(canvas, { fov: 28, z: 7.5 });
  if (!s) return;
  const star = makeStar(1.6);
  s.scene.add(star);
  s.onFrame((t, dt) => { star.rotation.y += dt * speed; star.rotation.x = Math.sin(t * .7) * .25; star.position.y = Math.sin(t * 1.1) * .08; });
  s.kick();
  return { ...s, pulse() { const t0 = performance.now(); const f = () => { const k = (performance.now() - t0) / 900; star.scale.setScalar(1 + Math.sin(Math.min(1, k) * Math.PI) * .25); star.rotation.y += .25; if (k < 1) requestAnimationFrame(f); }; f(); } };
}

/* ---------- booking token ---------- */
function faceTexture(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(400, 360, 60, 512, 512, 560);
  grad.addColorStop(0, '#F6E3AE'); grad.addColorStop(.55, '#D9B565'); grad.addColorStop(1, '#9C7A2E');
  g.fillStyle = grad; g.beginPath(); g.arc(512, 512, 512, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(90,60,15,.55)'; g.lineWidth = 10; g.beginPath(); g.arc(512, 512, 470, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(512, 512, 445, 0, Math.PI * 2); g.stroke();
  // dotted ring
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; g.fillStyle = 'rgba(90,60,15,.5)'; g.beginPath(); g.arc(512 + Math.cos(a) * 458, 512 + Math.sin(a) * 458, 4, 0, Math.PI * 2); g.fill(); }
  draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const engrave = (g, text, y, font, color = '#4A2F0A') => {
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,240,200,.55)'; g.fillText(text, 512, y + 3);
  g.fillStyle = color; g.fillText(text, 512, y);
};
function arcText(g, text, radius, start, font, bottom = false) {
  g.save(); g.font = font; g.fillStyle = '#4A2F0A'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = [...text]; const step = .085;
  const dir = bottom ? -1 : 1;
  let a = start - dir * (chars.length - 1) * step / 2;
  for (const ch of chars) { g.save(); g.translate(512 + Math.cos(a) * radius, 512 + Math.sin(a) * radius); g.rotate(a + dir * Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); a += dir * step; }
  g.restore();
}
function miniStar(g, cx, cy, R) {
  const r = R / (Math.cos(Math.PI / 8) + Math.sin(Math.PI / 8));
  g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rad = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  g.closePath(); g.fillStyle = '#A8121A'; g.fill(); g.strokeStyle = '#4A2F0A'; g.lineWidth = 4; g.stroke();
}

export async function mountCoin(canvas, { code = 'MB-0000', line = '' } = {}) {
  await document.fonts?.ready;
  const s = stage(canvas, { fov: 30, z: 8.2, exposure: 1.05 });
  if (!s) return null;
  const coin = new THREE.Group();
  const R = 2.1, T = .26;
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, 96, 1, true), brass(.3));
  edge.rotation.x = Math.PI / 2; coin.add(edge);
  const front = faceTexture(g => {
    arcText(g, 'MOROCCAN BARBER', 375, -Math.PI / 2, '700 54px Philosopher');
    miniStar(g, 512, 330, 58);
    engrave(g, code, 520, '700 150px Philosopher');
    engrave(g, line, 660, '700 50px Manrope');
    arcText(g, 'JACKAL CREEK', 385, Math.PI / 2, '700 46px Philosopher', true);
  });
  const back = faceTexture(g => { miniStar(g, 512, 512, 230); engrave(g, 'شكراً', 512, '700 120px "Aref Ruqaa"', '#F5ECDD'); });
  const faceMat = map => new THREE.MeshStandardMaterial({ map, metalness: .55, roughness: .38 });
  const f = new THREE.Mesh(new THREE.CircleGeometry(R, 96), faceMat(front)); f.position.z = T / 2; coin.add(f);
  const b = new THREE.Mesh(new THREE.CircleGeometry(R, 96), faceMat(back)); b.position.z = -T / 2; b.rotation.y = Math.PI; coin.add(b);
  const rimGeo = new THREE.TorusGeometry(R, T / 2, 16, 96);
  coin.add(new THREE.Mesh(rimGeo, brass(.22)));
  s.scene.add(coin);
  coin.visible = false;

  let anim = null;
  s.onFrame(t => {
    if (anim) {
      const k = Math.min(1, (performance.now() - anim) / 1700);
      const e = 1 - Math.pow(1 - k, 4);
      coin.rotation.y = (1 - e) * -Math.PI * 4;
      coin.position.y = (1 - e) * 3.5 + Math.sin(k * Math.PI) * .3;
      coin.scale.setScalar(.55 + e * .45);
      if (k >= 1) anim = null;
    } else {
      coin.rotation.y = Math.sin(t * .8) * .32;
      coin.rotation.x = Math.sin(t * .6) * .08;
    }
  });
  return {
    flip() { coin.visible = true; anim = REDUCE ? null : performance.now(); if (REDUCE) s.renderOnce(); s.kick(); },
  };
}

export { THREE, CREAM };
