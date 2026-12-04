import * as THREE from 'three';
import { TANK } from './tank.js';

// Sinh vật đáy: tép cảnh và ốc — bò chậm trên nền cát, không ăn viên thức ăn,
// không sinh sản ở v4, bán lại đúng giá gốc. Mô tả sinh học theo FishBase và
// tài liệu thủy sinh phổ biến (xem "Nguồn tham khảo" trong README).
export const CREATURE_TYPES = {
  shrimp: { label: 'Tép Anh Đào', latin: 'Neocaridina davidi', price: 12, speed: 0.28,
            desc: 'Tép nước ngọt thuần hóa từ tép hoang ở Đài Loan và Đông Á. Dài ~2–3 cm, chuyên ăn tảo và vụn thức ăn; rất nhạy với đồng (copper) trong thuốc trị bệnh cá nên hồ có tép phải tránh thuốc chứa đồng.' },
  snail:  { label: 'Ốc Nerita', latin: 'Vittina spp.', price: 8, speed: 0.09,
            desc: 'Ốc sống ở vùng nước ngọt–lợ Đông Nam Á. Vỏ ~2–3 cm, là "máy dọn tảo" nổi tiếng trên kính và đá; trứng của chúng chỉ nở được ở nước lợ nên không sinh sôi bùng phát trong hồ nước ngọt.' },
};

// Mặt trên của lớp cát (khớp với bể trong tank.js: hộp cát cao 0.5, tâm y = 0.25)
const FLOOR_Y = 0.5;
// Vùng bò trên đáy (chừa mép kính)
const FLOOR_BOUNDS = { x: TANK.width / 2 - 0.6, z: TANK.depth / 2 - 0.6 };

const DAY_MS = 24 * 60 * 60 * 1000;

function randomFloorPoint() {
  return new THREE.Vector3(
    (Math.random() - 0.5) * 2 * FLOOR_BOUNDS.x,
    FLOOR_Y,
    (Math.random() - 0.5) * 2 * FLOOR_BOUNDS.z
  );
}

function makeShrimp() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xe2483a, roughness: 0.6 });

  // Thân cong: một đoạn torus nằm trong mặt phẳng đứng dọc theo hướng bò (+X)
  const body = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 8, 14, Math.PI * 0.9), mat);
  body.position.y = 0.1;
  body.rotation.z = Math.PI * 0.55;
  g.add(body);

  // Đầu: cầu nhỏ ở đầu trước
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat);
  head.position.set(0.14, 0.09, 0);
  g.add(head);

  // Râu: 2 trụ mảnh chĩa về trước
  const legMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.7 });
  for (const side of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), legMat);
    ant.position.set(0.26, 0.13, side * 0.04);
    ant.rotation.z = -1.1;
    ant.rotation.y = side * 0.35;
    g.add(ant);
  }

  // Quạt đuôi: nón dẹt ở cuối thân
  const fan = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 6), mat);
  fan.scale.set(1, 1, 0.4);
  fan.rotation.z = Math.PI / 2;
  fan.position.set(-0.16, 0.08, 0);
  g.add(fan);

  return g;
}

function makeSnail() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9a8f7a, roughness: 0.9 });
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x7a5a2e, roughness: 0.7 });

  // Thân mềm bò dưới đất
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.15), bodyMat);
  body.position.y = 0.04;
  g.add(body);

  // Đầu + 2 xúc tu nhỏ
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.11), bodyMat);
  head.position.set(0.2, 0.06, 0);
  g.add(head);
  for (const side of [-1, 1]) {
    const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 4), bodyMat);
    tent.position.set(0.24, 0.14, side * 0.035);
    tent.rotation.z = -0.4;
    g.add(tent);
  }

  // Vỏ: cầu dẹt + một vòng nhỏ phía trên gợi hình xoắn ốc + vành sọc ngang
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), shellMat);
  shell.scale.set(1, 0.9, 1);
  shell.position.set(-0.03, 0.2, 0);
  g.add(shell);
  const swirl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), shellMat);
  swirl.position.set(-0.05, 0.33, 0);
  g.add(swirl);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.155, 0.022, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0x3d2c14, roughness: 0.7 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.set(-0.03, 0.2, 0);
  g.add(band);

  return g;
}

export class Crawler {
  // opts: { bornAt } — khôi phục từ bản lưu; thiếu thì tính là mới hôm nay.
  constructor(typeKey, name, opts = {}) {
    const spec = CREATURE_TYPES[typeKey];
    if (!spec) throw new Error('Loại sinh vật không hợp lệ: ' + typeKey);

    this.typeKey = typeKey;
    this.typeLabel = spec.label;
    this.latin = spec.latin;
    this.desc = spec.desc;
    this.name = name;
    this.price = spec.price;
    this.speed = spec.speed;
    this.bornAt = typeof opts.bornAt === 'number' ? opts.bornAt : Date.now();

    this.group = new THREE.Group();
    this.group.userData.creature = this;
    this.group.add(typeKey === 'shrimp' ? makeShrimp() : makeSnail());
    this.group.position.copy(randomFloorPoint());
    this.target = randomFloorPoint();
    this.phase = Math.random() * Math.PI * 2;
    // Giật mình (chỉ tép): thỉnh thoảng bơi giật lùi thật nhanh một đoạn ngắn
    this.dartTime = 0;
    this.dartCooldown = 3 + Math.random() * 6;
  }

  get ageDays() {
    return Math.max(0, Math.floor((Date.now() - this.bornAt) / DAY_MS));
  }

  get ageText() {
    return this.ageDays === 0 ? 'Mới hôm nay' : this.ageDays + ' ngày';
  }

  // Bán lại đúng giá gốc
  sellPrice() {
    return this.price;
  }

  serialize() {
    return { type: this.typeKey, name: this.name, bornAt: this.bornAt };
  }

  update(dt, elapsed) {
    const pos = this.group.position;

    // Tép giật mình: gập bụng bơi GIẬT LÙI thật nhanh (đúng phản xạ thoát thân
    // của tép ngoài đời) — di chuyển ngược hướng mặt trong ~0,26 giây.
    if (this.typeKey === 'shrimp') {
      this.dartCooldown -= dt;
      if (this.dartTime > 0) {
        this.dartTime -= dt;
        pos.x += -Math.cos(this.group.rotation.y) * 2.4 * dt;
        pos.z += Math.sin(this.group.rotation.y) * 2.4 * dt;
        pos.x = THREE.MathUtils.clamp(pos.x, -FLOOR_BOUNDS.x, FLOOR_BOUNDS.x);
        pos.z = THREE.MathUtils.clamp(pos.z, -FLOOR_BOUNDS.z, FLOOR_BOUNDS.z);
        return;
      }
      if (this.dartCooldown <= 0) {
        this.dartTime = 0.26;
        this.dartCooldown = 4 + Math.random() * 7;
      }
    }

    const dx = this.target.x - pos.x;
    const dz = this.target.z - pos.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.15) {
      this.target = randomFloorPoint();
      return;
    }

    // Xoay mượt về hướng bò (mô hình hướng theo +X)
    const targetRot = Math.atan2(-dz, dx);
    let diff = targetRot - this.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.group.rotation.y += diff * Math.min(1, dt * 3);

    pos.x += Math.cos(this.group.rotation.y) * this.speed * dt;
    pos.z -= Math.sin(this.group.rotation.y) * this.speed * dt;

    // Tép nhấp nhô nhẹ khi bò; ốc trườn đều sát đáy
    pos.y = FLOOR_Y + (this.typeKey === 'shrimp'
      ? Math.abs(Math.sin(elapsed * 6 + this.phase)) * 0.03
      : 0);

    pos.x = THREE.MathUtils.clamp(pos.x, -FLOOR_BOUNDS.x, FLOOR_BOUNDS.x);
    pos.z = THREE.MathUtils.clamp(pos.z, -FLOOR_BOUNDS.z, FLOOR_BOUNDS.z);
  }
}
