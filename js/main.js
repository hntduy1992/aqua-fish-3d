import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTank, SWIM_BOUNDS, TANK } from './tank.js';
import { Fish } from './fish.js';
import * as ui from './ui.js';

// ---------- Trạng thái game ----------
const state = {
  coins: 100,
  feedCost: 5,
  feedPerDrop: 5,
  fishes: [],
  pellets: [],      // { mesh, targetFish }
  selected: null,
};

// ---------- Khởi tạo cảnh 3D ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a3d5c);
scene.fog = new THREE.Fog(0x0a3d5c, 25, 60);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(10, 6.5, 12);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, TANK.height / 2, 0);
controls.enableDamping = true;
controls.maxDistance = 40;
controls.minDistance = 4;

// Ánh sáng: sáng dịu từ trên + sáng môi trường
scene.add(new THREE.AmbientLight(0xbfe3ff, 0.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(6, 14, 8);
scene.add(sun);
const fill = new THREE.PointLight(0x66bbdd, 12, 40);
fill.position.set(-6, 4, -4);
scene.add(fill);

// Bể cá
const tank = createTank(scene);

// ---------- Tạo đàn cá ban đầu ----------
const STARTERS = [
  ['guppy', 'Cam Nhỏ'],
  ['guppy', 'Tia Chớp'],
  ['goldfish', 'Vàng Ơi'],
  ['goldfish', 'Bụng Bự'],
  ['koi', 'Đốm Đỏ'],
  ['betta', 'Xanh Dương'],
];
for (const [species, name] of STARTERS) {
  const fish = new Fish(species, name, SWIM_BOUNDS);
  state.fishes.push(fish);
  scene.add(fish.group);
}
ui.updateHUD(state);

// ---------- Thức ăn ----------
const pelletGeo = new THREE.SphereGeometry(0.09, 10, 8);
const pelletMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });

function dropFood() {
  if (state.coins < state.feedCost) return;
  state.coins -= state.feedCost;

  for (let i = 0; i < state.feedPerDrop; i++) {
    const mesh = new THREE.Mesh(pelletGeo, pelletMat);
    mesh.position.set(
      (Math.random() - 0.5) * TANK.width * 0.7,
      TANK.height - 0.3,
      (Math.random() - 0.5) * TANK.depth * 0.7
    );
    scene.add(mesh);
    state.pellets.push({ mesh, targetFish: null, restTime: 0 });
  }
  ui.updateHUD(state);
}
ui.onFeed(dropFood);

function updatePellets(dt) {
  for (let i = state.pellets.length - 1; i >= 0; i--) {
    const p = state.pellets[i];

    // Chìm dần tới đáy cát
    if (p.mesh.position.y > 0.62) {
      p.mesh.position.y -= 0.8 * dt;
    } else {
      p.restTime += dt;
    }

    // Gán viên này cho con cá gần nhất chưa có mục tiêu
    if (!p.targetFish) {
      let best = null;
      let bestDist = Infinity;
      for (const f of state.fishes) {
        if (f.foodTarget) continue;
        const d = f.group.position.distanceTo(p.mesh.position);
        if (d < bestDist) { bestDist = d; best = f; }
      }
      if (best) {
        p.targetFish = best;
        best.foodTarget = p.mesh;
      }
    }

    // Cá chạm viên -> ăn
    if (p.targetFish && p.targetFish.group.position.distanceTo(p.mesh.position) < 0.35) {
      p.targetFish.grow(0.02);
      p.targetFish.foodTarget = null;
      if (state.selected === p.targetFish) ui.showFishInfo(p.targetFish);
      scene.remove(p.mesh);
      state.pellets.splice(i, 1);
      continue;
    }

    // Viên nằm đáy quá lâu thì tan
    if (p.restTime > 12) {
      if (p.targetFish) p.targetFish.foodTarget = null;
      scene.remove(p.mesh);
      state.pellets.splice(i, 1);
    }
  }
}

// ---------- Chọn cá bằng click ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

canvas.addEventListener('pointerdown', (e) => { downPos = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]);
  downPos = null;
  if (moved > 5) return; // vừa kéo xoay camera, không tính là click

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const groups = state.fishes.map((f) => f.group);
  const hits = raycaster.intersectObjects(groups, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj && !obj.userData.fish) obj = obj.parent;
    if (obj) {
      state.selected = obj.userData.fish;
      ui.showFishInfo(state.selected);
      return;
    }
  }
  state.selected = null;
  ui.hideFishInfo();
});

// ---------- Vòng lặp chính ----------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  tank.update(dt, elapsed);
  for (const fish of state.fishes) fish.update(dt, elapsed);
  updatePellets(dt);
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
