import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTank, SWIM_BOUNDS, TANK } from './tank.js';
import { Fish, SPECIES, GROWTH_JUVENILE } from './fish.js';
import * as ui from './ui.js';

// ---------- Trạng thái game ----------
const SAVE_KEY = 'aqua-fish-3d-save-v2';
const START_COINS = 100;

const state = {
  coins: START_COINS,
  feedCost: 5,
  feedPerDrop: 5,
  fishes: [],
  pellets: [],      // { mesh, targetFish }
  selected: null,
  nameCounter: 0,   // đếm để đặt tên cá mua thêm, tránh trùng
};

// ---------- Lưu / tải tiến trình (localStorage) ----------
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 2,
      coins: state.coins,
      nameCounter: state.nameCounter,
      fishes: state.fishes.map((f) => f.serialize()),
    }));
  } catch {
    // localStorage không khả dụng (chế độ riêng tư...) — bỏ qua, game vẫn chơi được
  }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.fishes)) return null;
    // Chỉ giữ cá có loài hợp lệ
    data.fishes = data.fishes.filter((f) => f && SPECIES[f.species]);
    if (typeof data.coins !== 'number' || data.coins < 0) return null;
    return data;
  } catch {
    return null;
  }
}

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

// ---------- Tạo cá ----------
function addFish(speciesKey, name, opts) {
  const fish = new Fish(speciesKey, name, SWIM_BOUNDS, opts);
  state.fishes.push(fish);
  scene.add(fish.group);
  return fish;
}

// Đàn cá mặc định khi chơi mới
const STARTERS = [
  ['guppy', 'Cam Nhỏ'],
  ['guppy', 'Tia Chớp'],
  ['goldfish', 'Vàng Ơi'],
  ['goldfish', 'Bụng Bự'],
  ['koi', 'Đốm Đỏ'],
  ['betta', 'Xanh Dương'],
];

// Khôi phục từ bản lưu nếu có, không thì bắt đầu mới
const saved = loadSave();
if (saved) {
  state.coins = saved.coins;
  state.nameCounter = saved.nameCounter || 0;
  for (const f of saved.fishes) {
    addFish(f.species, f.name || SPECIES[f.species].label, {
      growth: f.growth, hunger: f.hunger, eaten: f.eaten,
    });
  }
} else {
  for (const [species, name] of STARTERS) addFish(species, name);
  saveGame();
}

// ---------- Cửa hàng: mua cá con ----------
const NAME_POOL = [
  'Bé Bỏng', 'Lấp Lánh', 'Sóng Nhỏ', 'Mây Trắng', 'San Hô',
  'Bọt Biển', 'Nắng Vàng', 'Trăng Non', 'Cầu Vồng', 'Tí Hon',
];

function buyFish(speciesKey) {
  const spec = SPECIES[speciesKey];
  if (!spec || state.coins < spec.price) return;
  state.coins -= spec.price;
  state.nameCounter += 1;
  const base = NAME_POOL[(state.nameCounter - 1) % NAME_POOL.length];
  const cycle = Math.floor((state.nameCounter - 1) / NAME_POOL.length);
  const name = cycle > 0 ? base + ' ' + (cycle + 1) : base;
  // Cá mới mua là cá con: nhỏ (growth 0.5), hơi đói một chút
  addFish(speciesKey, name, { growth: GROWTH_JUVENILE, hunger: 0.7, eaten: 0 });
  ui.updateHUD(state);
  saveGame();
}
ui.buildShop(buyFish);
ui.updateHUD(state);

// ---------- Bán cá đang chọn ----------
function sellSelected() {
  const fish = state.selected;
  if (!fish) return;
  state.coins += fish.sellPrice();
  // Gỡ mọi viên thức ăn đang nhắm vào con cá này
  for (const p of state.pellets) {
    if (p.targetFish === fish) p.targetFish = null;
  }
  scene.remove(fish.group);
  state.fishes = state.fishes.filter((f) => f !== fish);
  state.selected = null;
  ui.hideFishInfo();
  ui.updateHUD(state);
  saveGame();
}
ui.onSell(sellSelected);

// ---------- Chơi lại từ đầu ----------
ui.onReset(() => {
  if (!window.confirm('Chơi lại từ đầu? Toàn bộ cá và xu hiện tại sẽ bị xóa.')) return;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* bỏ qua */ }
  window.location.reload();
});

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
  saveGame();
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

    // Cá chạm viên -> ăn (cá lớn thêm, no lại — xử lý trong Fish.grow)
    if (p.targetFish && p.targetFish.group.position.distanceTo(p.mesh.position) < 0.35) {
      p.targetFish.grow(0.02);
      p.targetFish.foodTarget = null;
      if (state.selected === p.targetFish) ui.showFishInfo(p.targetFish);
      scene.remove(p.mesh);
      state.pellets.splice(i, 1);
      saveGame();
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
let saveTimer = 0;
let infoTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  tank.update(dt, elapsed);
  for (const fish of state.fishes) fish.update(dt, elapsed);
  updatePellets(dt);
  controls.update();
  renderer.render(scene, camera);

  // Lưu định kỳ (growth/hunger thay đổi liên tục theo thời gian)
  saveTimer += dt;
  if (saveTimer > 5) {
    saveTimer = 0;
    saveGame();
  }

  // Bảng thông tin đang mở thì cập nhật giai đoạn/độ no/giá bán theo thời gian thực
  infoTimer += dt;
  if (state.selected && infoTimer > 0.5) {
    infoTimer = 0;
    ui.showFishInfo(state.selected);
  }
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
