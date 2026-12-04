import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createTank, SWIM_BOUNDS, TANK,
  DECOR_ITEMS, buildDecoration,
} from './tank.js';
import { Fish, SPECIES, GROWTH_JUVENILE, GROWTH_BABY, GROWTH_ADULT } from './fish.js';
import { Crawler, CREATURE_TYPES } from './creatures.js';
import * as ui from './ui.js';

// ---------- Trạng thái game ----------
const SAVE_KEY = 'aqua-fish-3d-save-v5';
const SAVE_KEY_V4 = 'aqua-fish-3d-save-v4'; // bản lưu cũ — để di trú sang v5
const SAVE_KEY_V3 = 'aqua-fish-3d-save-v3'; // bản lưu cũ hơn — cũng di trú được
const SAVE_KEY_V2 = 'aqua-fish-3d-save-v2'; // bản lưu cũ nhất — cũng di trú được
const START_COINS = 100;
const POP_CAP = 20;               // tối đa 20 cá trong hồ (chỉ tính cá)
const CREATURE_CAP = 10;          // tối đa 10 con tép + ốc cộng lại
const BREED_COOLDOWN_SEC = 60;    // tối thiểu 60 giây giữa 2 lần sinh của cùng một loài
const BREED_CHECK_SEC = 4;        // cứ 4 giây kiểm tra điều kiện sinh sản một lần
const BREED_CHANCE = 0.4;         // xác suất sinh khi đủ điều kiện ở mỗi lần kiểm tra
const DAY_CYCLE_SEC = 90;         // chế độ tự động: 1 vòng ngày/đêm = 90 giây
const WATER_CHANGE_COOLDOWN_SEC = 60; // thay nước xong phải chờ 60 giây mới thay tiếp
// Ngưỡng NH3 (thang 0..1): < 0.4 an toàn, 0.4–0.65 cao, ≥ 0.65 nguy hiểm
const NH3_HIGH = 0.4;
const NH3_DANGER = 0.65;

const state = {
  coins: START_COINS,
  feedCost: 5,
  feedPerDrop: 5,
  fishes: [],
  creatures: [],    // tép / ốc bò đáy
  creatureCap: CREATURE_CAP,
  pellets: [],      // { mesh, targetFish }
  selected: null,         // cá đang chọn (Fish) hoặc null
  selectedCreature: null, // sinh vật đáy đang chọn (Crawler) hoặc null
  nameCounter: 0,   // đếm để đặt tên cá mua/sinh thêm, tránh trùng
  decor: { counts: {}, sandColor: null }, // trang trí đã sở hữu + màu cát ('pink' | null)
  dayNight: 'day',  // 'day' | 'night' | 'auto' — lựa chọn của người chơi (lưu lại)
  breedReadyAt: {}, // speciesKey -> thời điểm (giây) được sinh tiếp
  // Chất lượng nước (v5): nh3 = nồng độ amoniac 0..1, clarity = độ trong 0..1,
  // waterChangeAt = mốc thời gian (ms) lần thay nước gần nhất (cho hồi chiêu)
  water: { nh3: 0.05, clarity: 1, waterChangeAt: 0 },
};

// ---------- Lưu / tải tiến trình (localStorage) ----------
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 5,
      coins: state.coins,
      nameCounter: state.nameCounter,
      fishes: state.fishes.map((f) => f.serialize()),
      creatures: state.creatures.map((c) => c.serialize()),
      decor: state.decor,
      dayNight: state.dayNight,
      water: state.water,
    }));
  } catch {
    // localStorage không khả dụng (chế độ riêng tư...) — bỏ qua, game vẫn chơi được
  }
}

function parseSave(raw, needVersion) {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.fishes)) return null;
    // Chỉ giữ cá có loài hợp lệ
    data.fishes = data.fishes.filter((f) => f && SPECIES[f.species]);
    if (typeof data.coins !== 'number' || data.coins < 0) return null;
    if (needVersion && data.version !== needVersion) return null;
    return data;
  } catch {
    return null;
  }
}

function defaultDecor() {
  return { counts: {}, sandColor: null };
}

function defaultWater() {
  return { nh3: 0.05, clarity: 1, waterChangeAt: 0 };
}

function normalizeLoaded(data, migratedFrom) {
  if (!data.decor || typeof data.decor !== 'object') data.decor = defaultDecor();
  if (!data.decor.counts || typeof data.decor.counts !== 'object') data.decor.counts = {};
  if (!['day', 'night', 'auto'].includes(data.dayNight)) data.dayNight = 'day';
  if (!Array.isArray(data.creatures)) data.creatures = [];
  data.creatures = data.creatures.filter((c) => c && CREATURE_TYPES[c.type]);
  // Chất lượng nước: bản lưu v4 trở xuống chưa có — bắt đầu từ nước sạch
  if (!data.water || typeof data.water !== 'object') data.water = defaultWater();
  if (typeof data.water.nh3 !== 'number') data.water.nh3 = 0.05;
  if (typeof data.water.clarity !== 'number') data.water.clarity = 1;
  if (typeof data.water.waterChangeAt !== 'number') data.water.waterChangeAt = 0;
  data.migratedFrom = migratedFrom; // null nếu là bản v5 sẵn
  return data;
}

function loadSave() {
  let rawV5 = null;
  let rawV4 = null;
  let rawV3 = null;
  let rawV2 = null;
  try {
    rawV5 = localStorage.getItem(SAVE_KEY);
    rawV4 = localStorage.getItem(SAVE_KEY_V4);
    rawV3 = localStorage.getItem(SAVE_KEY_V3);
    rawV2 = localStorage.getItem(SAVE_KEY_V2);
  } catch {
    return null;
  }

  const v5 = parseSave(rawV5, 5);
  if (v5) return normalizeLoaded(v5, null);

  // Di trú từ v4: giữ nguyên mọi thứ (xu, cá, tép ốc, trang trí, ngày/đêm);
  // chất lượng nước bắt đầu từ nước sạch (v4 chưa theo dõi).
  const v4 = parseSave(rawV4, 4);
  if (v4) return normalizeLoaded(v4, 'v4');

  // Di trú từ v3: cá chưa có gender/bornAt — Fish tự gán giới tính ngẫu nhiên
  // và bornAt = hôm nay khi khôi phục. Giữ nguyên xu, cá, trang trí, ngày/đêm.
  const v3 = parseSave(rawV3, 3);
  if (v3) return normalizeLoaded(v3, 'v3');

  // Di trú từ v2: mang xu + cá sang, trang trí/ngày-đêm bắt đầu mặc định
  const v2 = parseSave(rawV2);
  if (v2) {
    return normalizeLoaded({
      coins: v2.coins,
      nameCounter: v2.nameCounter || 0,
      fishes: v2.fishes,
      creatures: [],
      decor: defaultDecor(),
      dayNight: 'day',
    }, 'v2');
  }
  return null;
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

// Ánh sáng: sáng dịu từ trên + sáng môi trường (độ sáng đổi theo ngày/đêm)
const ambient = new THREE.AmbientLight(0xbfe3ff, 0.7);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(6, 14, 8);
scene.add(sun);
const fill = new THREE.PointLight(0x66bbdd, 12, 40);
fill.position.set(-6, 4, -4);
scene.add(fill);

// Bể cá
const tank = createTank(scene);

// ---------- Tạo cá & sinh vật đáy ----------
function addFish(speciesKey, name, opts) {
  const fish = new Fish(speciesKey, name, SWIM_BOUNDS, opts);
  state.fishes.push(fish);
  scene.add(fish.group);
  return fish;
}

function addCreature(typeKey, name, opts) {
  const c = new Crawler(typeKey, name, opts);
  state.creatures.push(c);
  scene.add(c.group);
  return c;
}

// Đàn cá mặc định khi chơi mới (giới tính ngẫu nhiên, tuổi tính từ hôm nay)
const STARTERS = [
  ['guppy', 'Cam Nhỏ'],
  ['guppy', 'Tia Chớp'],
  ['goldfish', 'Vàng Ơi'],
  ['goldfish', 'Bụng Bự'],
  ['koi', 'Đốm Đỏ'],
  ['betta', 'Xanh Dương'],
];

// Tên cho cá mua thêm / cá con mới sinh / tép ốc, xoay vòng danh sách + số khi hết vòng
const NAME_POOL = [
  'Bé Bỏng', 'Lấp Lánh', 'Sóng Nhỏ', 'Mây Trắng', 'San Hô',
  'Bọt Biển', 'Nắng Vàng', 'Trăng Non', 'Cầu Vồng', 'Tí Hon',
];

function nextFishName() {
  state.nameCounter += 1;
  const base = NAME_POOL[(state.nameCounter - 1) % NAME_POOL.length];
  const cycle = Math.floor((state.nameCounter - 1) / NAME_POOL.length);
  return cycle > 0 ? base + ' ' + (cycle + 1) : base;
}

// ---------- Trang trí: vị trí đặt trong hồ ----------
// RNG có hạt giống cố định để bố cục trang trí ổn định giữa các lần tải lại
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const decorRng = mulberry32(20261204);
// Các điểm đã có trang trí mặc định của bể + vị trí cố định của hang/lâu đài
const CAVE_POS = { x: 3.3, z: 0.9 };
const CASTLE_POS = { x: -3.3, z: -0.7 };
const FILTER_POS = { x: -4.3, z: -2.3 };
const usedSpots = [
  [-4.0, -2.2], [-3.4, 2.3], [3.8, -2.3], [4.2, 2.0], [0.5, -2.5], [-1.5, 2.4],
  [-2.4, -1.2], [2.6, 1.4], [1.2, -0.8], [-0.8, 0.9],
  [CAVE_POS.x, CAVE_POS.z], [CASTLE_POS.x, CASTLE_POS.z], [FILTER_POS.x, FILTER_POS.z],
];

function randomDecorSpot() {
  for (let t = 0; t < 12; t++) {
    const x = (decorRng() * 2 - 1) * 4.3;
    const z = (decorRng() * 2 - 1) * 2.3;
    if (usedSpots.every(([ux, uz]) => Math.hypot(x - ux, z - uz) > 0.95)) {
      usedSpots.push([x, z]);
      return { x, z };
    }
  }
  const x = (decorRng() * 2 - 1) * 4.3;
  const z = (decorRng() * 2 - 1) * 2.3;
  usedSpots.push([x, z]);
  return { x, z };
}

function placeDecoration(id) {
  const obj = buildDecoration(id);
  if (!obj) return;
  if (id === 'cave') {
    obj.position.x = CAVE_POS.x;
    obj.position.z = CAVE_POS.z;
  } else if (id === 'castle') {
    obj.position.x = CASTLE_POS.x;
    obj.position.z = CASTLE_POS.z;
  } else if (id === 'filter') {
    obj.position.x = FILTER_POS.x;
    obj.position.z = FILTER_POS.z;
  } else {
    const spot = randomDecorSpot();
    obj.position.x = spot.x;
    obj.position.z = spot.z;
  }
  tank.decorGroup.add(obj);
}

function applyDecor() {
  for (const [id, count] of Object.entries(state.decor.counts)) {
    for (let i = 0; i < count; i++) placeDecoration(id);
  }
  if (state.decor.sandColor === 'pink') {
    tank.setSandColor(DECOR_ITEMS.sandPink.sandColor);
  }
}

// Khôi phục từ bản lưu nếu có, không thì bắt đầu mới
const saved = loadSave();
if (saved) {
  state.coins = saved.coins;
  state.nameCounter = saved.nameCounter || 0;
  state.decor = saved.decor;
  state.dayNight = saved.dayNight;
  state.water = saved.water;
  for (const f of saved.fishes) {
    addFish(f.species, f.name || SPECIES[f.species].label, {
      growth: f.growth, hunger: f.hunger, eaten: f.eaten,
      gender: f.gender, bornAt: f.bornAt, // cá v3 chưa có 2 trường này — Fish tự xử lý
    });
  }
  for (const c of saved.creatures) {
    addCreature(c.type, c.name || CREATURE_TYPES[c.type].label, { bornAt: c.bornAt });
  }
  if (saved.migratedFrom) {
    // Ghi sang khóa v5 và xóa các bản cũ để không di trú lại lần sau
    saveGame();
    try {
      localStorage.removeItem(SAVE_KEY_V4);
      localStorage.removeItem(SAVE_KEY_V3);
      localStorage.removeItem(SAVE_KEY_V2);
    } catch { /* bỏ qua */ }
  }
} else {
  for (const [species, name] of STARTERS) addFish(species, name);
  saveGame();
}
applyDecor();

// ---------- Cửa hàng: mua cá con ----------
function buyFish(speciesKey) {
  const spec = SPECIES[speciesKey];
  if (!spec || state.coins < spec.price) return;
  state.coins -= spec.price;
  // Cá mới mua là cá con: nhỏ (growth 0.5), hơi đói một chút, giới tính ngẫu nhiên
  const fish = addFish(speciesKey, nextFishName(), { growth: GROWTH_JUVENILE, hunger: 0.7, eaten: 0 });
  ui.showToast('🐠 Đã mua ' + spec.label + ' "' + fish.name + '" — ' + fish.genderLabel);
  ui.updateHUD(state);
  saveGame();
}
ui.buildShop(buyFish);

// ---------- Cửa hàng: mua tép / ốc ----------
function buyCreature(typeKey) {
  const spec = CREATURE_TYPES[typeKey];
  if (!spec || state.coins < spec.price) return;
  if (state.creatures.length >= CREATURE_CAP) {
    ui.showToast('🦐 Hồ đã đủ ' + CREATURE_CAP + ' con tép + ốc rồi!');
    return;
  }
  state.coins -= spec.price;
  const c = addCreature(typeKey, nextFishName());
  ui.showToast('🦐 Đã thêm ' + spec.label + ' "' + c.name + '" vào hồ!');
  ui.updateHUD(state);
  saveGame();
}
ui.buildLifeShop(buyCreature);

// ---------- Cửa hàng: mua trang trí ----------
function buyDecor(id) {
  const item = DECOR_ITEMS[id];
  if (!item || state.coins < item.price) return;

  // Vi sinh xử lý nước: mua là DÙNG NGAY — bổ sung vi khuẩn có lợi, NH3 giảm
  // mạnh tức thì (không đặt mô hình vào hồ, mua lại được nhiều lần)
  if (id === 'bacteria') {
    state.coins -= item.price;
    state.water.nh3 = Math.max(0, state.water.nh3 * 0.4);
    state.water.clarity = Math.min(1, state.water.clarity + 0.08);
    ui.showToast('🧫 Đã bổ sung vi sinh — vi khuẩn có lợi đang xử lý NH₃ trong nước!');
    ui.updateHUD(state);
    saveGame();
    return;
  }

  if (id === 'sandPink') {
    if (state.decor.sandColor === 'pink') return; // đã có
    state.coins -= item.price;
    state.decor.sandColor = 'pink';
    tank.setSandColor(item.sandColor);
  } else {
    const count = state.decor.counts[id] || 0;
    const maxed = item.unique ? count >= 1 : count >= item.cap;
    if (maxed) return;
    state.coins -= item.price;
    state.decor.counts[id] = count + 1;
    placeDecoration(id);
    if (id === 'filter') {
      ui.showToast('🔧 Đã lắp máy lọc nước — NH₃ sẽ được phân hủy nhanh hơn hẳn!');
    }
  }
  ui.updateHUD(state);
  saveGame();
}
ui.buildDecorShop(buyDecor);
ui.updateHUD(state);

// ---------- Bán cá / sinh vật đang chọn ----------
function sellSelected() {
  if (state.selectedCreature) {
    const c = state.selectedCreature;
    state.coins += c.sellPrice();
    scene.remove(c.group);
    state.creatures = state.creatures.filter((x) => x !== c);
    state.selectedCreature = null;
    ui.hideFishInfo();
    ui.updateHUD(state);
    saveGame();
    return;
  }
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
  if (!window.confirm('Chơi lại từ đầu? Toàn bộ cá, tép ốc, xu và trang trí hiện tại sẽ bị xóa.')) return;
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_KEY_V4);
    localStorage.removeItem(SAVE_KEY_V3);
    localStorage.removeItem(SAVE_KEY_V2);
  } catch { /* bỏ qua */ }
  window.location.reload();
});

// ---------- Ngày / đêm ----------
ui.setDayNightLabel(state.dayNight);
ui.onDayNight(() => {
  state.dayNight =
    state.dayNight === 'day' ? 'night' :
    state.dayNight === 'night' ? 'auto' : 'day';
  ui.setDayNightLabel(state.dayNight);
  saveGame();
});

const DAY_BG = new THREE.Color(0x0a3d5c);
const NIGHT_BG = new THREE.Color(0x020d1c);
const DAY_AMB = new THREE.Color(0xbfe3ff);
const NIGHT_AMB = new THREE.Color(0x5f7fb8);
const DAY_SUN = new THREE.Color(0xffffff);
const NIGHT_SUN = new THREE.Color(0x8fb0ff);
const DAY_WATER = new THREE.Color(0x3d9bc4);
const NIGHT_WATER = new THREE.Color(0x123c5c);
const WATER_GREEN = new THREE.Color(0x5f9e57); // nước ngả xanh khi NH3 cao
// 1 = ngày, 0 = đêm; khởi tạo theo lựa chọn đã lưu để không bị "nháy" khi mở game
let dayFactor = state.dayNight === 'night' ? 0 : 1;

function applyDayNight(f) {
  scene.background.copy(NIGHT_BG).lerp(DAY_BG, f);
  scene.fog.color.copy(scene.background);
  ambient.color.copy(NIGHT_AMB).lerp(DAY_AMB, f);
  ambient.intensity = THREE.MathUtils.lerp(0.22, 0.7, f);
  sun.color.copy(NIGHT_SUN).lerp(DAY_SUN, f);
  sun.intensity = THREE.MathUtils.lerp(0.3, 1.6, f);
  fill.intensity = THREE.MathUtils.lerp(3, 12, f);
  tank.waterMat.color.copy(NIGHT_WATER).lerp(DAY_WATER, f);
}
applyDayNight(dayFactor);

// ---------- Sinh sản ----------
// Hiệu ứng trái tim bay lên khi có cá con chào đời
const heartTexture = (() => {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.font = '48px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('💗', 32, 34);
  return new THREE.CanvasTexture(c);
})();
const hearts = [];

function spawnHearts(pos) {
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.SpriteMaterial({ map: heartTexture, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.scale.setScalar(0.35 + Math.random() * 0.25);
    s.position.set(
      pos.x + (Math.random() - 0.5) * 0.8,
      pos.y + Math.random() * 0.3,
      pos.z + (Math.random() - 0.5) * 0.8
    );
    scene.add(s);
    hearts.push({ s, life: 0, max: 1.4 + Math.random() * 0.4 });
  }
}

function updateHearts(dt) {
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.life += dt;
    h.s.position.y += dt * 0.7;
    h.s.material.opacity = Math.max(0, 1 - h.life / h.max);
    if (h.life >= h.max) {
      scene.remove(h.s);
      h.s.material.dispose();
      hearts.splice(i, 1);
    }
  }
}

// Cặp cá đủ điều kiện sinh: CÙNG LOÀI, gồm 1 ĐỰC + 1 CÁI, cả hai đều trưởng
// thành (growth ≥ 1.0) và no đủ (hunger ≥ 0.6). Trả về [đực, cái] hoặc null.
function breedablePair(speciesKey) {
  const fed = state.fishes.filter(
    (f) => f.speciesKey === speciesKey && f.growth >= GROWTH_ADULT && f.hunger >= 0.6
  );
  const male = fed.find((f) => f.gender === 'male');
  const female = fed.find((f) => f.gender === 'female');
  return male && female ? [male, female] : null;
}

let lastCapNoteAt = -Infinity;

function checkBreeding(now) {
  if (state.fishes.length >= POP_CAP) {
    // Hồ đầy: nhắc người chơi (tối đa 30 giây 1 lần) nếu vẫn có cặp đủ điều kiện
    const anyPair = Object.keys(SPECIES).some((k) => breedablePair(k));
    if (anyPair && now - lastCapNoteAt > 30) {
      lastCapNoteAt = now;
      ui.showToast('🐠 Hồ đã đầy (' + POP_CAP + ' con) — bán bớt cá để cá sinh sản tiếp nhé!');
    }
    return;
  }

  for (const key of Object.keys(SPECIES)) {
    if (now < (state.breedReadyAt[key] || 0)) continue;
    const pair = breedablePair(key);
    if (!pair) continue;
    if (Math.random() >= BREED_CHANCE) continue;

    state.breedReadyAt[key] = now + BREED_COOLDOWN_SEC;
    // Cá con: giới tính ngẫu nhiên, tuổi tính từ hôm nay (bornAt mặc định = now)
    const baby = addFish(key, nextFishName(), { growth: GROWTH_BABY, hunger: 0.85, eaten: 0 });
    const mid = pair[0].group.position.clone()
      .add(pair[1].group.position)
      .multiplyScalar(0.5);
    spawnHearts(mid);
    ui.showToast('🐣 ' + SPECIES[key].label + ' vừa sinh cá con "' + baby.name + '" (' + baby.genderLabel + ')!');
    ui.updateHUD(state);
    saveGame();
    break; // mỗi lần kiểm tra tối đa 1 ca sinh
  }
}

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

    // Viên nằm đáy quá lâu thì tan — và làm ô nhiễm nước: thức ăn thừa phân
    // hủy sinh NH3, nước đục đi (đúng cơ chế hồ cá ngoài đời)
    if (p.restTime > 12) {
      if (p.targetFish) p.targetFish.foodTarget = null;
      state.water.nh3 = Math.min(1, state.water.nh3 + 0.05);
      state.water.clarity = Math.max(0.25, state.water.clarity - 0.03);
      scene.remove(p.mesh);
      state.pellets.splice(i, 1);
    }
  }
}

// ---------- Chất lượng nước (v5): chu trình nitơ rút gọn ----------
// Ngoài đời: chất thải cá + thức ăn thừa → NH3 (độc) → vi khuẩn có lợi chuyển
// NH3 → NO2 → NO3. Trong game: NH3 tăng chậm từ chất thải và tăng nhanh khi
// cho ăn thừa; vi sinh nền + máy lọc phân hủy NH3 dần; thay nước cắt NH3 ngay.
function hasFilter() {
  return (state.decor.counts.filter || 0) > 0;
}

let lastWaterWarnAt = -Infinity;

function updateWaterQuality(dt, elapsed) {
  const w = state.water;
  // Chất thải của cá sinh NH3 rất chậm, tỉ lệ theo số cá
  w.nh3 += dt * 0.0011 * (state.fishes.length / 6);
  // Phân hủy NH3: nền vi sinh tự nhiên + máy lọc (mạnh) + tép/ốc phụ một chút
  const decay = (hasFilter() ? 0.016 : 0.0035)
    + Math.min(0.004, state.creatures.length * 0.0006);
  w.nh3 = THREE.MathUtils.clamp(w.nh3 - decay * dt, 0, 1);
  // Độ trong hồi phục dần (lọc mạnh hồi nhanh; tép/ốc dọn đáy giúp thêm);
  // NH3 càng cao nước càng đục
  const clarityGain = (hasFilter() ? 0.02 : 0.006)
    + Math.min(0.008, state.creatures.length * 0.0015);
  w.clarity = THREE.MathUtils.clamp(
    w.clarity + clarityGain * dt - w.nh3 * 0.004 * dt, 0.25, 1
  );
  // Cảnh báo khi NH3 ở mức nguy hiểm (tối đa 45 giây 1 lần)
  if (w.nh3 >= NH3_DANGER && elapsed - lastWaterWarnAt > 45) {
    lastWaterWarnAt = elapsed;
    ui.showToast('⚠️ NH₃ đang ở mức NGUY HIỂM — cá lờ đờ và đói nhanh! Hãy thay nước 30%, lắp máy lọc hoặc dùng vi sinh.');
  }
}

// Nút "Thay nước 30%": miễn phí, hồi chiêu 60 giây — NH3 giảm mạnh, nước trong lại
ui.onWaterChange(() => {
  const now = Date.now();
  const remain = WATER_CHANGE_COOLDOWN_SEC
    - Math.floor((now - state.water.waterChangeAt) / 1000);
  if (state.water.waterChangeAt && remain > 0) {
    ui.showToast('⏳ Vừa thay nước rồi — chờ ' + remain + ' giây nữa mới thay tiếp nhé!');
    return;
  }
  state.water.waterChangeAt = now;
  state.water.nh3 *= 0.45;
  state.water.clarity = Math.min(1, state.water.clarity + 0.35);
  ui.showToast('💧 Đã thay 30% nước — NH₃ giảm mạnh, nước trong trở lại!');
  ui.updateWater(state);
  saveGame();
});

// ---------- Chọn cá / sinh vật bằng click ----------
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

  const groups = [
    ...state.fishes.map((f) => f.group),
    ...state.creatures.map((c) => c.group),
  ];
  const hits = raycaster.intersectObjects(groups, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj && !obj.userData.fish && !obj.userData.creature) obj = obj.parent;
    if (obj && obj.userData.fish) {
      state.selected = obj.userData.fish;
      state.selectedCreature = null;
      ui.showFishInfo(state.selected);
      return;
    }
    if (obj && obj.userData.creature) {
      state.selectedCreature = obj.userData.creature;
      state.selected = null;
      ui.showCreatureInfo(state.selectedCreature);
      return;
    }
  }
  state.selected = null;
  state.selectedCreature = null;
  ui.hideFishInfo();
});

// ---------- Vòng lặp chính ----------
const clock = new THREE.Clock();
let saveTimer = 0;
let infoTimer = 0;
let breedTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Ngữ cảnh đàn/hành vi cho cá: dữ kiện boids của neon (vị trí + hướng bơi),
  // vị trí các betta đực, và hệ số từ chất lượng nước (NH3 cao → cá bơi lờ đờ
  // theo speedFactor và đói nhanh hơn theo hungerDecayMult)
  const neonList = state.fishes.filter((f) => f.speciesKey === 'neon');
  const nh3 = state.water.nh3;
  const ctx = {
    neonData: neonList.map((f) => ({ pos: f.group.position, dir: f.headingVec })),
    bettaMalePositions: state.fishes
      .filter((f) => f.speciesKey === 'betta' && f.gender === 'male')
      .map((f) => f.group.position),
    speedFactor: nh3 >= NH3_DANGER ? 0.6 : nh3 >= NH3_HIGH ? 0.85 : 1,
    hungerDecayMult: nh3 >= NH3_DANGER ? 1.8 : nh3 >= NH3_HIGH ? 1.3 : 1,
  };

  updateWaterQuality(dt, elapsed);
  tank.update(dt, elapsed, dayFactor);

  for (const fish of state.fishes) fish.update(dt, elapsed, ctx);
  for (const c of state.creatures) c.update(dt, elapsed);
  updatePellets(dt);
  updateHearts(dt);

  // Ngày/đêm: tiến dần về mức đích (tự động thì đích dao động theo chu kỳ)
  const desired =
    state.dayNight === 'day' ? 1 :
    state.dayNight === 'night' ? 0 :
    0.5 + 0.5 * Math.cos((elapsed / DAY_CYCLE_SEC) * Math.PI * 2);
  dayFactor += (desired - dayFactor) * Math.min(1, dt * 2);
  applyDayNight(dayFactor);

  // Chất lượng nước thể hiện lên hình: NH3 cao → nước ngả xanh; độ trong thấp
  // → nước đục hơn (opacity tăng) và tầm nhìn xa ngắn lại (sương mù dày hơn)
  tank.waterMat.color.lerp(WATER_GREEN, state.water.nh3 * 0.45);
  tank.waterMat.opacity = 0.12 + (1 - state.water.clarity) * 0.3;
  scene.fog.near = THREE.MathUtils.lerp(15, 25, state.water.clarity);
  scene.fog.far = THREE.MathUtils.lerp(32, 60, state.water.clarity);

  // Kiểm tra sinh sản định kỳ
  breedTimer += dt;
  if (breedTimer > BREED_CHECK_SEC) {
    breedTimer = 0;
    checkBreeding(elapsed);
  }

  controls.update();
  renderer.render(scene, camera);

  // Lưu định kỳ (growth/hunger thay đổi liên tục theo thời gian)
  saveTimer += dt;
  if (saveTimer > 5) {
    saveTimer = 0;
    saveGame();
  }

  // Bảng thông tin đang mở thì cập nhật theo thời gian thực + chỉ số nước
  infoTimer += dt;
  if (infoTimer > 0.5) {
    infoTimer = 0;
    ui.updateWater(state);
    if (state.selected) ui.showFishInfo(state.selected);
    else if (state.selectedCreature) ui.showCreatureInfo(state.selectedCreature);
  }
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
