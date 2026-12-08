
import * as THREE from '/three/three.module.js';

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc8e0ee);
scene.fog = new THREE.Fog(0xc8e0ee, 40, 80);

const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x8b9c8c, 2.4));
const sun = new THREE.DirectionalLight(0xfff4dd, 2.1);
sun.position.set(-12, 22, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: .5, far: 65 });
sun.shadow.bias = -.0004;
scene.add(sun);

const wood = 0xb28b61, cream = 0xf1eee5, steel = 0xa9b9c0, dark = 0x263b43, blue = 0x176f9a;
const blockers = [];
const decorAnimals = [];

const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
function box(x, y, z, w, h, d, c, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cylinder(x, y, z, r, h, c, r2 = r, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat(c));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
function texture(kind) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = kind === 'grass' ? '#66834c' : '#c3aa88';
  c.fillRect(0, 0, 256, 256);
  let seed = kind === 'grass' ? 17 : 39;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256, y = rand() * 256;
    c.fillStyle = kind === 'grass'
      ? `rgba(${60 + rand() * 90},${90 + rand() * 100},${30 + rand() * 50},.35)`
      : `rgba(90,60,34,${rand() * .12})`;
    c.fillRect(x, y, kind === 'grass' ? 2 : 1, kind === 'grass' ? 4 : 20 + rand() * 90);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(12, 12);
  return t;
}
function floor(x, z, w, d, kind) {
  const m = box(x, -.075, z, w, .15, d, 0xffffff);
  m.material = new THREE.MeshStandardMaterial({ map: texture(kind), roughness: .9 });
  return m;
}
function photoTexture(file) {
  const t = new THREE.TextureLoader().load('/assets/' + file);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function photo(file, x, y, z, w, h, rot = 0, transparent = false) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: photoTexture(file), side: THREE.DoubleSide, transparent })
  );
  m.position.set(x, y, z);
  m.rotation.y = rot;
  scene.add(m);
  return m;
}
function glassPanel(x, y, z, w, h, d) {
  const g = box(x, y, z, w, h, d, 0xffffff);
  g.material = new THREE.MeshPhysicalMaterial({
    color: 0xb5d9e2, transparent: true, opacity: .16, roughness: .15,
    metalness: .08, depthWrite: false
  });
  g.castShadow = false;
  return g;
}
function label(text, x, y, z, w = 3.4, h = .65, bg = '#255b42') {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 35px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64, 490);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true })
  );
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}
function addBlocker(x, z, w, d, pad = .25) {
  blockers.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad });
}
function frontWithDoor(x, z, w, doorW = 1.7, frameColor = dark, wallDepth = .13) {
  const sideW = (w - doorW) / 2;
  box(x - (doorW + sideW) / 2, 1.65, z, sideW, 3.3, wallDepth, cream);
  box(x + (doorW + sideW) / 2, 1.65, z, sideW, 3.3, wallDepth, cream);
  box(x - w / 2, 1.65, z, .075, 3.3, wallDepth, frameColor);
  box(x + w / 2, 1.65, z, .075, 3.3, wallDepth, frameColor);
  box(x - doorW / 2, .05, z, sideW, .09, wallDepth, frameColor);
  box(x + doorW / 2, .05, z, sideW, .09, wallDepth, frameColor);
  box(x, 3.3, z, w, .09, wallDepth, frameColor);
  // door frame
  box(x - doorW / 2, 1.65, z, .08, 3.1, wallDepth, frameColor);
  box(x + doorW / 2, 1.65, z, .08, 3.1, wallDepth, frameColor);
  box(x, 3.05, z, doorW + .08, .08, wallDepth, frameColor);
  // glass sidelights
  glassPanel(x - (doorW + sideW / 2) / 2, 1.65, z + .005, sideW * .72, 2.7, .04);
  glassPanel(x + (doorW + sideW / 2) / 2, 1.65, z + .005, sideW * .72, 2.7, .04);
  // open double doors
  const doorMat = new THREE.MeshPhysicalMaterial({ color: 0xd7eef3, transparent: true, opacity: .35, metalness: .08, roughness: .15 });
  const doorGeo = new THREE.BoxGeometry(doorW / 2 - .08, 2.6, .05);
  const leftPivot = new THREE.Group();
  leftPivot.position.set(x - .03, 1.3, z - .02);
  const leftDoor = new THREE.Mesh(doorGeo, doorMat);
  leftDoor.position.x = -(doorW / 4 - .04);
  leftDoor.castShadow = false;
  leftPivot.add(leftDoor);
  leftPivot.rotation.y = .95;
  scene.add(leftPivot);
  const rightPivot = new THREE.Group();
  rightPivot.position.set(x + .03, 1.3, z - .02);
  const rightDoor = new THREE.Mesh(doorGeo, doorMat);
  rightDoor.position.x = doorW / 4 - .04;
  rightDoor.castShadow = false;
  rightPivot.add(rightDoor);
  rightPivot.rotation.y = -.95;
  scene.add(rightPivot);
  // collision on front wall segments only, keep door opening passable
  addBlocker(x - (doorW + sideW) / 2, z, sideW, .28, .08);
  addBlocker(x + (doorW + sideW) / 2, z, sideW, .28, .08);
}
function room(x, z, w, d, name, doorW = 1.7) {
  floor(x, z, w, d, 'wood');
  box(x, 1.65, z - d / 2, w, 3.3, .15, cream);
  box(x - w / 2, 1.65, z, .14, 3.3, d, cream);
  box(x + w / 2, 1.65, z, .14, 3.3, d, cream);
  frontWithDoor(x, z + d / 2, w, doorW);
  label(name, x, 3.0, z + d / 2 + .12, w - .3, .42);
  // side/back wall collision
  addBlocker(x, z - d / 2, w, .28, .08);
  addBlocker(x - w / 2, z, .28, d, .08);
  addBlocker(x + w / 2, z, .28, d, .08);
}
function plant(x, z) {
  cylinder(x, .24, z, .31, .48, 0xe2e0d8, .23);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const m = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), mat(i % 2 ? 0x477b42 : 0x75934b));
    m.scale.set(.55, 1.4, .35);
    m.rotation.z = Math.sin(a) * .75;
    m.position.set(x + Math.cos(a) * .24, .75 + i * .085, z + Math.sin(a) * .24);
    m.castShadow = true;
    scene.add(m);
  }
}
function bench(x, z) {
  box(x, .45, z, 2, .22, .65, wood);
  box(x, .85, z - .3, 2, .65, .12, 0x98a99e);
  for (const a of [-.8, .8]) box(x + a, .2, z, .12, .4, .55, dark);
  addBlocker(x, z, 2.1, .75, .12);
}
function table(x, z, w = 2, d = .9) {
  const top = box(x, .9, z, w, .12, d, steel);
  top.material.metalness = .65;
  top.material.roughness = .28;
  box(x, .45, z, .45, .85, .4, steel);
  box(x, .09, z, 1, .12, .65, steel);
  addBlocker(x, z, w, d, .15);
}
function cabinet(x, z, w) {
  box(x, .49, z, w, .98, .65, cream);
  box(x, 1.02, z, w + .08, .08, .75, steel);
  for (let a = -w / 2 + .35; a < w / 2; a += .7) {
    box(x + a, .55, z + .335, .025, .8, .02, 0xc0c2bb);
    box(x + a + .15, .78, z + .36, .22, .035, .04, dark);
  }
  addBlocker(x, z, w, .75, .12);
}
function device(x, z, file, name, w = .8) {
  box(x, 1.35, z, w, .6, .55, 0xe9eeee);
  photo(file, x, 1.38, z + .282, w * .95, .56);
  label(name, x, 1.9, z + .25, 1.35, .24, '#3f5f79');
  addBlocker(x, z, w, .55, .1);
}
function framedArt(x, y, z, w, h, kind = 'pet', rot = 0) {
  const outer = box(x, y, z, w + .12, h + .12, .06, 0x9e6d44);
  outer.rotation.y = rot;
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  const grd = c.createLinearGradient(0, 0, 512, 512);
  grd.addColorStop(0, '#fffdfa'); grd.addColorStop(1, '#e8efe7');
  c.fillStyle = grd; c.fillRect(0, 0, 512, 512);
  c.strokeStyle = '#1f556a'; c.lineWidth = 16;
  if (kind === 'dog') {
    c.beginPath(); c.arc(256, 250, 120, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(170, 160); c.lineTo(110, 120); c.lineTo(135, 220); c.stroke();
    c.beginPath(); c.moveTo(342, 160); c.lineTo(402, 120); c.lineTo(377, 220); c.stroke();
    c.beginPath(); c.arc(210, 235, 9, 0, Math.PI * 2); c.arc(302, 235, 9, 0, Math.PI * 2); c.fillStyle = '#1f556a'; c.fill();
    c.beginPath(); c.moveTo(256, 260); c.lineTo(228, 295); c.lineTo(284, 295); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(210, 330); c.quadraticCurveTo(256, 370, 302, 330); c.stroke();
  } else if (kind === 'cat') {
    c.beginPath(); c.arc(256, 260, 110, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(185, 155); c.lineTo(145, 85); c.lineTo(225, 140); c.stroke();
    c.beginPath(); c.moveTo(327, 155); c.lineTo(367, 85); c.lineTo(287, 140); c.stroke();
    c.beginPath(); c.arc(220, 250, 8, 0, Math.PI * 2); c.arc(292, 250, 8, 0, Math.PI * 2); c.fillStyle = '#1f556a'; c.fill();
    for (let side of [-1, 1]) for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(256 + 30 * side, 285 + i * 18); c.lineTo(256 + 120 * side, 275 + i * 10); c.stroke(); }
    c.beginPath(); c.moveTo(256, 275); c.lineTo(235, 300); c.lineTo(277, 300); c.closePath(); c.stroke();
  } else {
    c.fillStyle = '#e8f7fa'; c.fillRect(60, 60, 392, 392);
    c.fillStyle = '#176f9a'; c.font = 'bold 180px sans-serif'; c.textAlign = 'center'; c.fillText('ECO', 256, 315);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  inner.position.set(x, y, z + (rot ? 0 : .035)); inner.rotation.y = rot;
  scene.add(inner);
  return inner;
}
function makePet(type = 'dog', color = 0xc48a57) {
  const g = new THREE.Group();
  const furMat = mat(color);
  const darkMat = mat(0x3a2c23);
  const whiteMat = mat(0xf7f1e6);
  const body = new THREE.Mesh(new THREE.BoxGeometry(type === 'dog' ? 1.05 : .82, .5, type === 'dog' ? .42 : .34), furMat);
  body.position.y = .55; body.castShadow = true; g.add(body);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(.35, .32, .26), whiteMat);
  chest.position.set(type === 'dog' ? .28 : .16, .43, 0); chest.castShadow = true; g.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(type === 'dog' ? .24 : .19, 16, 12), furMat);
  head.position.set(type === 'dog' ? .58 : .45, .78, 0); head.castShadow = true; g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(type === 'dog' ? .25 : .17, .14, .14), whiteMat);
  snout.position.set(type === 'dog' ? .78 : .59, .69, 0); snout.castShadow = true; g.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 8), darkMat);
  nose.position.set(type === 'dog' ? .89 : .67, .69, 0); g.add(nose);
  for (const z of [-.1, .1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 8), darkMat);
    eye.position.set(type === 'dog' ? .67 : .53, .79, z); g.add(eye);
  }
  if (type === 'dog') {
    for (const z of [-.16, .16]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .08), furMat);
      ear.position.set(.5, .92, z); ear.rotation.z = z > 0 ? -.35 : .35; ear.castShadow = true; g.add(ear);
    }
  } else {
    for (const z of [-.1, .1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(.08, .16, 4), furMat);
      ear.position.set(.42, .98, z); ear.rotation.z = z > 0 ? -1.1 : 1.1; ear.rotation.x = Math.PI / 2; ear.castShadow = true; g.add(ear);
    }
  }
  for (const lx of [-.28, .18]) for (const lz of [-.13, .13]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.08, .44, .08), furMat);
    leg.position.set(lx, .24, lz); leg.castShadow = true; g.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(type === 'dog' ? .12 : .08, type === 'dog' ? .38 : .35, .07), furMat);
  tail.position.set(type === 'dog' ? -.56 : -.43, .8, 0);
  tail.rotation.z = type === 'dog' ? .55 : 1.1;
  tail.castShadow = true;
  g.add(tail);
  g.userData = { body, head, tail, type };
  scene.add(g);
  return g;
}
function roamingPet(type, path, speed, color, bob = .08) {
  const mesh = makePet(type, color);
  decorAnimals.push({ mesh, path, speed, t: Math.random(), bob });
}

// Floors / shell
box(0, -.22, 0, 35, .3, 29, 0xbdbcb2);
floor(0, 3, 15, 11, 'grass');
for (const x of [-9, 9]) floor(x, 3, 3, 13, 'wood');
floor(0, -3.2, 22, 2, 'wood');

// Perimeter collision bounds
addBlocker(0, -14.1, 34.8, .6, .05); addBlocker(0, 14.1, 34.8, .6, .05);
addBlocker(-17.3, 0, .6, 28.6, .05); addBlocker(17.3, 0, .6, 28.6, .05);

// Rooms
room(-12, 1, 7, 12, 'SPA & GROOMING', 1.9);
room(12, 1, 7, 12, 'PET HOTEL', 1.9);
room(-11, -8, 7, 7, 'X-QUANG', 1.6);
room(0, -8, 14, 7, 'KHÁM • XÉT NGHIỆM', 2.1);
room(11, -8, 7, 7, 'PHÒNG MỔ', 1.6);

// Reception pavilion facing courtyard
box(0, .58, -3.6, 4.8, 1.16, .85, wood);
for (let x = -2.3; x < 2.4; x += .14) box(x, .58, -3.14, .065, 1.12, .06, 0x936e48);
box(0, 1.19, -3.6, 5, .12, 1.02, cream);
box(-1.1, 1.5, -3.6, .65, .42, .08, dark);
box(-1.1, 1.25, -3.6, .09, .2, .1, dark);
box(0, 2.1, -4.2, 4.5, 1.7, .12, cream);
photo('logo.webp', 0, 2.15, -4.12, 1.15, 1.65, 0, true);
label('ECO VET RETREAT', 0, 3.32, -3.8, 4.5, .45, '#125479');
addBlocker(0, -3.6, 5.1, 1.1, .12);

for (const x of [-6, 6]) { bench(x, -3); plant(x + 1.4, -3.8); }
for (const x of [-7.8, 7.8]) for (const z of [-1, 3, 7]) plant(x, z);

// clinic furnishings and equipment
cabinet(0, -10.65, 12);
device(-3.5, -10.65, 'cbc.webp', 'CBC');
device(-1.5, -10.65, 'chem.webp', 'SINH HÓA', 1);
device(1, -10.65, 'micro.webp', 'KÍNH HIỂN VI');
table(0, -7, 2.4, 1.15);
box(-4.5, .55, -7, .55, 1.1, .65, cream);
box(-4.5, 1.25, -7, .7, .13, .6, dark);
box(-4.5, 1.7, -7, .8, .6, .09, dark);
photo('us.webp', -4.5, 1.69, -6.94, .74, .55);
for (const a of [-.25, .25]) for (const b of [-.28, .28]) cylinder(-4.5 + a, .12, -7 + b, .13, .1, dark);
addBlocker(-4.5, -7, 1.1, 1.1, .1);
framedArt(-6.2, 1.8, -10.95, 1.1, 1.4, 'dog');
framedArt(6.2, 1.8, -10.95, 1.1, 1.4, 'cat');

// radiography suite
 table(-11, -8, 3, 1.25);
box(-13, 1.55, -9, .24, 3, .28, steel);
box(-12.25, 2.6, -9, 1.7, .2, .25, steel);
box(-11.5, 2.35, -9, .5, .45, .5, cream);
photo('xray.webp', -11, 2.2, -11.4, 3, 1.5);
cabinet(-10, -10.5, 2);
framedArt(-8.5, 1.8, -5.1, 1.1, 1.3, 'logo');

// surgery and recovery representation
 table(11, -8, 2.5, 1.1);
for (const x of [10.3, 11.7]) {
  box(x, 2.85, -8, .09, .75, .09, steel);
  cylinder(x, 2.45, -8, .48, .17, blue);
  for (let j = 0; j < 8; j++) cylinder(x + Math.cos(j * .785) * .31, 2.35, -8 + Math.sin(j * .785) * .31, .065, .04, 0xffffff);
}
box(13, .65, -9, .65, 1.3, .65, cream);
box(13, 1.5, -9, .7, .45, .1, dark);
photo('surgery.webp', 11, 1.95, -11.4, 3.4, 1.8);
addBlocker(13, -9, 1, 1, .1);

// grooming: bath, workstations and bottles
for (const z of [-2, 2, 5]) {
  table(-12, z, 1.6, .8);
  box(-13.8, .55, z, .9, 1.1, 1.1, cream);
  box(-13.8, 1.13, z, 1, .12, 1.2, steel);
  for (let i = 0; i < 5; i++) cylinder(-14 + i * .12, 1.32, z, .045, .24, [blue, cream, 0x78a68a][i % 3]);
}
framedArt(-9.4, 1.8, 6.95, 1.2, 1.4, 'dog');
framedArt(-14.6, 1.8, -3.4, 1.1, 1.3, 'cat', Math.PI / 2);

// hotel: individual glass suites, beds and cat climbing wall
for (const z of [-3, 0, 3]) {
  box(13.6, .08, z, 2.4, .16, 2.5, wood);
  box(13.6, .6, z, 2, .16, 1.1, 0xe1d7c0);
  box(13.6, 1.3, z - 1.2, 2.4, 2.6, .12, wood);
  const g = glassPanel(12.35, 1.35, z, .08, 2.55, 2.4); g.scale.y = .78;
  for (let j = 0; j < 3; j++) box(14.4, .6 + j * .65, z - .65 + j * .35, .65, .12, .55, wood);
  addBlocker(13.6, z, 2.3, 2.5, .08);
}
framedArt(9.3, 1.8, 6.95, 1.2, 1.4, 'cat');
framedArt(14.6, 1.8, -3.4, 1.1, 1.3, 'dog', -Math.PI / 2);

// Courtyard agility and pergola
for (let i = 0; i < 2; i++) {
  const m = box(-3.2 + i * 1.5, .65, 3, 1.75, .12, 1.2, wood);
  m.rotation.z = i ? -.65 : .65;
  addBlocker(-3.2 + i * 1.5, 3, 1.8, 1.25, .08);
}
for (let i = 0; i < 6; i++) {
  cylinder(2.6 + i * .55, .58, 3, .045, 1.16, i % 2 ? blue : 0xffffff);
  cylinder(2.6 + i * .55, .05, 3, .18, .1, cream);
}
for (const x of [-8, 8]) {
  for (const z of [-1, 3, 7]) box(x, 1.8, z, .14, 3.6, .14, dark);
  box(x, 3.5, 3, .18, .18, 9, dark);
}
for (let z = -1; z <= 7; z += 1.15) {
  box(0, 3.5, z, 16, .055, .055, dark);
  for (let x = -6; x <= 6; x += 3) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe4ac, emissive: 0xffc36a, emissiveIntensity: 1.3 }));
    bulb.position.set(x, 3.35, z);
    bulb.castShadow = false;
    scene.add(bulb);
  }
}
for (const x of [-5, 5]) plant(x, 8.6);

// Decorative posters / concept board
photo('concept.webp', 0, 1.7, 13.75, 5.6, 2.8, Math.PI);
framedArt(0, 1.7, -1.95, 1.1, 1.35, 'logo');

// Ambient pets
roamingPet('dog', [[-5.5, 6.2], [-1, 7.4], [3.8, 5.6], [2.2, 1.8], [-2.5, 2.4]], .12, 0xc79457);
roamingPet('cat', [[10.2, 2], [11.8, 5.1], [13.2, 3.4], [11.3, -.4]], .09, 0xe7dcc9, .05);
roamingPet('dog', [[-13.2, 1.6], [-11.5, 4.2], [-10.2, .8], [-12.5, -2.2]], .08, 0xb88a63, .06);

let yaw = 0, pitch = .48, distance = 6, firstPerson = false;
const socket = io(), avatars = new Map();
let myId = null, joined = false, nickname = 'Khách', myRole='visitor', petType='none', latestPlayers=[];
const petLabels={dog:'Nuôi chó',cat:'Nuôi mèo',both:'Nuôi chó & mèo',none:'Tham quan'};
const displayName=p=>(p.role==='admin'?'[ADMIN] ':'')+p.name;
function renderAdmin(){const el=$('adminList');el.replaceChildren();if(myRole!=='admin')return;for(const p of latestPlayers.filter(p=>p.joined)){const row=document.createElement('div'),t=document.createElement('span');t.textContent=displayName(p)+' · '+petLabels[p.pet];row.append(t);if(p.id!==myId&&p.role!=='admin'){const b=document.createElement('button');b.textContent='Mời ra';b.onclick=()=>{if(confirm('Mời '+p.name+' ra khỏi phòng?'))socket.emit('adminKick',p.id);};row.append(b);}el.append(row);}}
let pos = { x: 0, z: 8 }, keys = new Set(), joy = { x: 0, y: 0 }, lastSend = 0;

function avatar(p) {
  const g = new THREE.Group();
  box(0, .75, 0, .52, .7, .35, p.color, g);
  for (const x of [-.17, .17]) { box(x, .25, 0, .17, .5, .2, 0x45564d, g); box(x * 2.1, .77, 0, .15, .58, .18, p.color, g); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 8), mat(0xf1c7a2));
  head.position.y = 1.34; g.add(head);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.position.y = 1.88; sp.scale.set(2, .5, 1); g.add(sp);
  scene.add(g);
  const a = { g, cv, tex, name: '' }; avatars.set(p.id, a); updateName(a, displayName(p)); return a;
}
function updateName(a, n) {
  if (a.name === n) return; a.name = n;
  const c = a.cv.getContext('2d');
  c.clearRect(0, 0, 256, 64); c.fillStyle = '#255b42'; c.fillRect(0, 4, 256, 56);
  c.fillStyle = 'white'; c.font = 'bold 25px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 128, 32, 245);
  a.tex.needsUpdate = true;
}
function presence(ps) {
  latestPlayers=ps;renderAdmin();
  const ids = new Set(ps.map(p => p.id));
  for (const [id, a] of avatars) if (!ids.has(id)) { scene.remove(a.g); avatars.delete(id); }
  for (const p of ps) { const a = avatars.get(p.id) || avatar(p); updateName(a, displayName(p)); if (p.id !== myId) a.g.position.set(p.x, 0, p.z); }
  $('status').textContent = ps.length + ' người online';
}
socket.on('init', d => { myId = d.id; presence(d.players); if(joined){joined=false;myRole='visitor';$('adminBtn').hidden=true;$('adminPanel').hidden=true;$('modal').hidden=false;} });
socket.on('presence', presence);
socket.on('move', p => { const a = avatars.get(p.id) || avatar(p); a.g.position.set(p.x, 0, p.z); });
socket.on('disconnect', () => { $('status').textContent = 'Mất kết nối'; });
socket.on('full', () => { $('status').textContent = 'Phòng đang đầy'; });
$('adminCheck').onchange=()=>{$('adminPassword').hidden=!$('adminCheck').checked;};
$('enter').onclick=()=>{nickname=$('nickname').value.trim().slice(0,24)||'Khách';petType=$('petType').value;if(!petType){$('joinError').textContent='Vui lòng chọn thú cưng.';return;}if(!socket.connected){$('joinError').textContent='Chưa kết nối máy chủ.';return;}const admin=$('adminCheck').checked,password=$('adminPassword').value;$('enter').disabled=true;socket.timeout(5000).emit('join',{name:nickname,pet:petType,admin,password:admin?password:''},(err,r)=>{$('enter').disabled=false;$('adminPassword').value='';if(err||!r?.ok){$('joinError').textContent=r?.error||'Không kết nối được.';return;}joined=true;myRole=r.role;$('adminBtn').hidden=myRole!=='admin';$('modal').hidden=true;$('joinError').textContent='';renderAdmin();});};
$('adminBtn').onclick=()=>{if(myRole==='admin'){$('adminPanel').hidden=!$('adminPanel').hidden;renderAdmin();}};$('adminClose').onclick=()=>{$('adminPanel').hidden=true;};socket.on('removed',()=>{joined=false;myRole='visitor';$('adminBtn').hidden=true;$('adminPanel').hidden=true;$('modal').hidden=false;$('joinError').textContent='Bạn đã được quản trị viên mời ra. Tải lại trang để kết nối lại.';});
$('chatBtn').onclick = () => { $('chat').hidden = !$('chat').hidden; $('service').hidden = true; };
$('servicesBtn').onclick = () => { $('service').hidden = !$('service').hidden; $('chat').hidden = true; };
$('chatForm').onsubmit = e => { e.preventDefault(); if (joined) socket.emit('chat', $('msg').value); $('msg').value = ''; };
socket.on('chat', d => { const line = document.createElement('p'); line.textContent = (d.role==='admin'?'[ADMIN] ':'')+d.name + ': ' + d.msg; const el = $('messages'); el.appendChild(line); while (el.children.length > 50) el.firstChild.remove(); el.scrollTop = el.scrollHeight; });

window.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys.add(e.key.toLowerCase()); });
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); resetJoy(); });
let pad = $('pad');
function steer(e) { const r = pad.getBoundingClientRect(); const x = (e.clientX - r.left - r.width / 2) / 42, y = (e.clientY - r.top - r.height / 2) / 42, l = Math.max(1, Math.hypot(x, y)); joy = { x: x / l, y: y / l }; $('knob').style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; }
function resetJoy() { joy = { x: 0, y: 0 }; $('knob').style.transform = ''; }
pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); steer(e); };
pad.onpointermove = e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); };
pad.onpointerup = pad.onpointercancel = resetJoy;

function resolveCollisions(target, radius = .4) {
  let p = { ...target };
  for (let pass = 0; pass < 2; pass++) {
    for (const b of blockers) {
      if (p.x + radius > b.minX && p.x - radius < b.maxX && p.z + radius > b.minZ && p.z - radius < b.maxZ) {
        const pushX = Math.min(Math.abs((b.minX - radius) - p.x), Math.abs((b.maxX + radius) - p.x));
        const pushZ = Math.min(Math.abs((b.minZ - radius) - p.z), Math.abs((b.maxZ + radius) - p.z));
        if (pushX < pushZ) p.x = p.x < (b.minX + b.maxX) / 2 ? b.minX - radius : b.maxX + radius;
        else p.z = p.z < (b.minZ + b.maxZ) / 2 ? b.minZ - radius : b.maxZ + radius;
      }
    }
  }
  p.x = THREE.MathUtils.clamp(p.x, -16.3, 16.3);
  p.z = THREE.MathUtils.clamp(p.z, -13.3, 13.3);
  return p;
}

function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
window.addEventListener('resize', resize);
let clock = new THREE.Clock();
function animateDecor(t) {
  for (const a of decorAnimals) {
    const pts = a.path;
    a.t = (a.t + a.speed * Math.min(clock.getDelta?.() ?? 0, .05)) % pts.length;
  }
}
function updateRoamingAnimals(dt, now) {
  for (const a of decorAnimals) {
    const pts = a.path;
    a.t = (a.t + a.speed * dt) % pts.length;
    const i = Math.floor(a.t), f = a.t - i;
    const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
    const x = THREE.MathUtils.lerp(p0[0], p1[0], f);
    const z = THREE.MathUtils.lerp(p0[1], p1[1], f);
    a.mesh.position.set(x, .02 + Math.abs(Math.sin(now * 6 + i)) * a.bob, z);
    const heading = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
    a.mesh.rotation.y = heading;
    const bob = Math.sin(now * 8 + i * 1.7) * .08;
    a.mesh.userData.head.position.y = (a.mesh.userData.type === 'dog' ? .78 : .74) + bob * .5;
    a.mesh.userData.tail.rotation.z = (a.mesh.userData.type === 'dog' ? .55 : 1.1) + Math.sin(now * 10 + i) * .4;
    a.mesh.userData.body.rotation.z = bob * .12;
  }
}
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .05);
  const now = performance.now() / 1000;
  let x = joy.x + (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let z = joy.y + (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const l = Math.max(1, Math.hypot(x, z));
  if (joined && (x || z)) {
    const target = {
      x: pos.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) / l * 3.3 * dt,
      z: pos.z + (z * Math.cos(yaw) - x * Math.sin(yaw)) / l * 3.3 * dt
    };
    pos = resolveCollisions(target);
    if (performance.now() - lastSend > 65) { socket.emit('move', pos); lastSend = performance.now(); }
  }
  const me = avatars.get(myId);
  if (me) { me.g.position.set(pos.x, 0, pos.z); me.g.visible = !firstPerson; }
  if (firstPerson) {
    camera.position.set(pos.x, 1.48, pos.z);
    camera.lookAt(pos.x - Math.sin(yaw) * Math.cos(pitch), 1.48 - Math.sin(pitch), pos.z - Math.cos(yaw) * Math.cos(pitch));
  } else {
    camera.position.set(pos.x + Math.sin(yaw) * Math.cos(pitch) * distance, 1.25 + Math.sin(pitch) * distance, pos.z + Math.cos(yaw) * Math.cos(pitch) * distance);
    camera.lookAt(pos.x, 1.25, pos.z);
  }
  updateRoamingAnimals(dt, now);
  renderer.render(scene, camera);
}
loop();

const canvas = renderer.domElement, pointers = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const old = pointers.get(e.pointerId); if (!old) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    yaw -= (e.clientX - old.x) * .008;
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - old.y) * .006, firstPerson ? -.9 : .12, 1.25);
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) distance = THREE.MathUtils.clamp(distance * pinch / Math.max(d, 1), 2, 14);
    pinch = d;
  }
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, e => { pointers.delete(e.pointerId); pinch = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance + e.deltaY * .012, 2, 14); }, { passive: false });
$('cameraBtn').onclick = () => { firstPerson = !firstPerson; pitch = firstPerson ? 0 : .48; $('cameraBtn').textContent = firstPerson ? 'Camera 1' : 'Camera 3'; };

// Public opt-in voice: peer-to-peer WebRTC, signaling through Socket.IO.
const peers = new Map(); let stream = null, voiceOn = false, listenOn = false, voiceIds = [];
function voiceNote(t) { $('voiceStatus').hidden = false; $('voiceStatus').textContent = t; }
function closePeer(id) { const p = peers.get(id); if (!p) return; peers.delete(id); p.pc.close(); p.audio.remove(); }
function makePeer(id) {
  if (peers.has(id)) return peers.get(id);
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  const audio = document.createElement('audio'); audio.autoplay = true; audio.playsInline = true; audio.muted = !listenOn; document.body.append(audio);
  const tr = pc.addTransceiver('audio', { direction: 'sendrecv' }); if (stream) tr.sender.replaceTrack(stream.getAudioTracks()[0]).catch(console.warn);
  const p = { pc, audio, tr, pending: [], making: false, ignore: false }; peers.set(id, p);
  pc.ontrack = e => { audio.srcObject = e.streams[0] || new MediaStream([e.track]); if (listenOn) audio.play().catch(() => voiceNote('Chạm nút Nghe để cho phép âm thanh.')); };
  pc.onicecandidate = e => { if (e.candidate) socket.emit('voiceSignal', { to: id, candidate: e.candidate.toJSON() }); };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') voiceNote('Một kết nối thoại thất bại (có thể cần TURN).'); };
  return p;
}
async function syncVoice() {
  const ids = listenOn ? voiceIds.filter(id => id !== myId) : [];
  for (const id of peers.keys()) if (!ids.includes(id)) closePeer(id);
  for (const id of ids) {
    if (peers.has(id)) continue;
    const p = makePeer(id);
    if (myId < id) {
      try { p.making = true; await p.pc.setLocalDescription(await p.pc.createOffer()); socket.emit('voiceSignal', { to: id, description: p.pc.localDescription }); }
      catch (e) { console.warn(e); } finally { p.making = false; }
    }
  }
}
socket.on('voicePresence', ids => { voiceIds = ids; syncVoice(); });
socket.on('voiceSignal', async d => {
  if (!listenOn || !voiceIds.includes(d.from)) return;
  const p = makePeer(d.from);
  try {
    if (d.description) {
      const collision = d.description.type === 'offer' && (p.making || p.pc.signalingState !== 'stable');
      p.ignore = collision && myId < d.from; if (p.ignore) return;
      await p.pc.setRemoteDescription(d.description);
      for (const c of p.pending.splice(0)) await p.pc.addIceCandidate(c);
      if (d.description.type === 'offer') { await p.pc.setLocalDescription(await p.pc.createAnswer()); socket.emit('voiceSignal', { to: d.from, description: p.pc.localDescription }); }
    } else if (d.candidate && !p.ignore) {
      if (p.pc.remoteDescription) await p.pc.addIceCandidate(d.candidate); else p.pending.push(d.candidate);
    }
  } catch (e) { console.warn('Voice signaling', e); }
});
function setListening(v) { listenOn = v; $('listenBtn').textContent = v ? 'Nghe bật' : 'Nghe tắt'; $('listenBtn').setAttribute('aria-pressed', String(v)); socket.emit('voiceJoin', v); if (!v) { for (const id of peers.keys()) closePeer(id); } else { for (const p of peers.values()) { p.audio.muted = false; p.audio.play().catch(() => {}); } syncVoice(); } }
async function stopMic() { voiceOn = false; if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } for (const p of peers.values()) await p.tr.sender.replaceTrack(null).catch(() => {}); $('micBtn').classList.remove('active'); $('micBtn').textContent = 'Mic tắt'; $('micBtn').setAttribute('aria-pressed', 'false'); }
$('listenBtn').onclick = async () => { if (!joined || !socket.connected) return voiceNote('Vào phòng khám và kết nối trước.'); if (listenOn) { await stopMic(); setListening(false); voiceNote('Đã tắt nghe và micro.'); } else { setListening(true); voiceNote('Đang nghe kênh công cộng. Micro vẫn tắt.'); } };
let micBusy = false;
$('micBtn').onclick = async () => {
  if (micBusy) return;
  if (voiceOn) { await stopMic(); voiceNote('Micro đã tắt.'); return; }
  if (!joined || !socket.connected) return voiceNote('Vào phòng khám trước.');
  if (!navigator.mediaDevices?.getUserMedia) return voiceNote('Micro cần HTTPS và trình duyệt hỗ trợ.');
  micBusy = true;
  try {
    const acquired = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
    if (!socket.connected || document.hidden) { acquired.getTracks().forEach(t => t.stop()); return; }
    stream = acquired; voiceOn = true; if (!listenOn) setListening(true);
    for (const p of peers.values()) await p.tr.sender.replaceTrack(stream.getAudioTracks()[0]);
    $('micBtn').classList.add('active'); $('micBtn').textContent = 'Mic bật'; $('micBtn').setAttribute('aria-pressed', 'true');
    voiceNote('Micro đang bật · mọi người tham gia kênh thoại có thể nghe.');
    stream.getAudioTracks()[0].onended = () => stopMic();
  } catch (e) {
    await stopMic(); voiceNote('Không mở được micro: kiểm tra quyền trình duyệt.');
  } finally { micBusy = false; }
};
socket.on('disconnect', () => { stopMic(); setListening(false); voiceIds = []; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopMic(); setListening(false); } });
socket.on('voiceFull', () => { stopMic(); setListening(false); voiceNote('Kênh thoại đã đủ 8 người.'); });

const spots = { yard: [0, 7], reception: [0, -1.8], clinic: [0, -6], xray: [-11, -6], surgery: [11, -6], spa: [-12, 4], hotel: [12, 4] };
document.querySelectorAll('[data-zone]').forEach(b => b.onclick = () => { if (!joined) return; const [x, z] = spots[b.dataset.zone]; pos = resolveCollisions({ x, z }); socket.emit('move', pos); yaw = 0; $('mapPanel').hidden = true; });
$('mapBtn').onclick = () => { $('mapPanel').hidden = !$('mapPanel').hidden; };
$('galleryBtn').onclick = () => { $('gallery').hidden = !$('gallery').hidden; };
