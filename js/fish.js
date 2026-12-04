import * as THREE from 'three';

// Định nghĩa các loài cá: màu thân, màu đuôi, cỡ gốc, tốc độ, giá mua (xu).
// Giá bán = giá mua × hệ số tăng trưởng (growth) — cá càng lớn bán càng được giá.
export const SPECIES = {
  guppy:   { label: 'Cá bảy màu (Guppy)', body: 0xff7f2a, fin: 0xffb347, size: 0.65, speed: 1.5, price: 15 },
  goldfish:{ label: 'Cá vàng',            body: 0xffc21c, fin: 0xffdf6b, size: 0.95, speed: 1.0, price: 25 },
  koi:     { label: 'Cá Koi',             body: 0xf5f2ea, fin: 0xe8e2d4, size: 1.25, speed: 0.8, patch: 0xd43a2a, price: 60 },
  betta:   { label: 'Cá Betta (Xiêm)',     body: 0x2a6fd4, fin: 0x5aa2ff, size: 0.85, speed: 0.9, price: 40 },
};

// Hệ số tăng trưởng (growth): 0.5 = cá con mới mua, 1.0 = trưởng thành, tối đa 1.5 khi ăn nhiều.
export const GROWTH_JUVENILE = 0.5;
export const GROWTH_BABY = 0.35; // cá con mới sinh từ sinh sản (nhỏ hơn cá con mua ở cửa hàng)
export const GROWTH_ADULT = 1.0;
export const GROWTH_MAX = 1.5;
// Tốc độ lớn theo thời gian (chỉ tới mức trưởng thành; lớn thêm nhờ ăn)
const GROWTH_PER_SEC = 0.004;
// Đói dần theo thời gian: từ no (1) về 0 trong khoảng 300 giây chơi
const HUNGER_DECAY_PER_SEC = 1 / 300;
// Dưới ngưỡng này cá coi là đói và bơi chậm lại
const HUNGER_SLOW_THRESHOLD = 0.3;
const HUNGER_SLOW_FACTOR = 0.55;

const _dir = new THREE.Vector3();
const _target = new THREE.Vector3();

function randomPoint(bounds) {
  return new THREE.Vector3(
    (Math.random() - 0.5) * 2 * bounds.x,
    bounds.yMin + Math.random() * (bounds.yMax - bounds.yMin),
    (Math.random() - 0.5) * 2 * bounds.z
  );
}

export class Fish {
  // opts: { growth, hunger, eaten } — dùng khi khôi phục cá đã lưu; mặc định là cá trưởng thành.
  constructor(speciesKey, name, bounds, opts = {}) {
    const spec = SPECIES[speciesKey];
    if (!spec) throw new Error('Loài cá không hợp lệ: ' + speciesKey);

    this.speciesKey = speciesKey;
    this.speciesLabel = spec.label;
    this.name = name;
    this.bounds = bounds;
    this.baseSize = spec.size;
    this.price = spec.price;
    this.growth = opts.growth ?? GROWTH_ADULT;  // hệ số kích thước hiện tại
    this.hunger = opts.hunger ?? 0.85;          // 1 = no, 0 = rất đói
    this.eaten = opts.eaten ?? 0;
    this.speed = spec.speed;
    this.foodTarget = null;   // viên thức ăn đang nhắm tới (do main.js gán)

    this.group = new THREE.Group();
    this.group.userData.fish = this;

    const bodyMat = new THREE.MeshStandardMaterial({ color: spec.body, roughness: 0.55 });
    const finMat = new THREE.MeshStandardMaterial({
      color: spec.fin, roughness: 0.6, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
    });

    // Thân: cầu dẹt kéo dài
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), bodyMat);
    body.scale.set(1.45, 0.82, 0.5);
    this.group.add(body);

    // Đốm đỏ cho Koi (gần đúng họa tiết)
    if (spec.patch) {
      const patch = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 12, 10),
        new THREE.MeshStandardMaterial({ color: spec.patch, roughness: 0.6 })
      );
      patch.scale.set(1.2, 0.5, 0.7);
      patch.position.set(0.18, 0.3, 0);
      this.group.add(patch);
    }

    // Đuôi: nón dẹt, gắn vào nhóm riêng để vẫy (xoay quanh trục Y)
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(-0.68, 0, 0);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 8), finMat);
    tail.rotation.z = Math.PI / 2;       // chóp hướng về sau
    tail.scale.set(1, 1, 0.22);          // dẹt theo chiều ngang thân
    tail.position.x = -0.4;
    if (speciesKey === 'betta') tail.scale.set(1.35, 1.35, 0.22); // betta đuôi to
    this.tailPivot.add(tail);
    this.group.add(this.tailPivot);

    // Vây lưng nhỏ
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), finMat);
    dorsal.scale.set(1, 1, 0.25);
    dorsal.position.set(-0.05, 0.42, 0);
    this.group.add(dorsal);

    // Mắt hai bên
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), eyeMat);
      eye.position.set(0.48, 0.1, side * 0.24);
      this.group.add(eye);
    }

    this.group.scale.setScalar(this.size);

    // Trạng thái bơi
    this.group.position.copy(randomPoint(bounds));
    this.wanderTarget = randomPoint(bounds);
    this.phase = Math.random() * Math.PI * 2; // lệch pha vẫy đuôi / nhấp nhô
  }

  get size() {
    return this.baseSize * this.growth;
  }

  // Giai đoạn lớn, hiển thị ở bảng thông tin
  get stage() {
    if (this.growth < 0.75) return 'Cá con';
    if (this.growth < GROWTH_ADULT) return 'Đang lớn';
    return 'Trưởng thành';
  }

  get isHungry() {
    return this.hunger < HUNGER_SLOW_THRESHOLD;
  }

  // Giá bán hiện tại: giá gốc của loài × hệ số tăng trưởng
  sellPrice() {
    return Math.max(1, Math.round(this.price * this.growth));
  }

  grow(amount) {
    // Lớn nhẹ sau mỗi viên ăn, giới hạn tối đa GROWTH_MAX; ăn cũng làm cá no lại
    this.growth = Math.min(GROWTH_MAX, this.growth + amount);
    this.group.scale.setScalar(this.size);
    this.eaten += 1;
    this.hunger = Math.min(1, this.hunger + 0.35);
  }

  // Dữ liệu cần lưu vào localStorage
  serialize() {
    return {
      species: this.speciesKey,
      name: this.name,
      growth: this.growth,
      hunger: this.hunger,
      eaten: this.eaten,
    };
  }

  update(dt, elapsed) {
    const pos = this.group.position;

    // Lớn dần theo thời gian cho tới mức trưởng thành
    if (this.growth < GROWTH_ADULT) {
      this.growth = Math.min(GROWTH_ADULT, this.growth + GROWTH_PER_SEC * dt);
      this.group.scale.setScalar(this.size);
    }

    // Đói dần theo thời gian (nhẹ nhàng — cá không chết đói ở v2)
    this.hunger = Math.max(0, this.hunger - HUNGER_DECAY_PER_SEC * dt);

    // Chọn đích: ưu tiên thức ăn nếu được gán, không thì bơi lang thang
    if (this.foodTarget) {
      _target.copy(this.foodTarget.position);
    } else {
      _target.copy(this.wanderTarget);
      if (pos.distanceTo(_target) < 0.6) {
        this.wanderTarget = randomPoint(this.bounds);
      }
    }

    // Lái mượt về phía đích
    _dir.copy(_target).sub(pos);
    const dist = _dir.length();
    if (dist > 0.001) {
      _dir.normalize();
      // Thân cá mô hình hướng theo +X; Matrix4.lookAt cho -Z hướng về đích,
      // nên xoay thêm -90° quanh Y để đầu cá (+X) hướng về đích.
      const look = new THREE.Matrix4().lookAt(new THREE.Vector3(), _dir, new THREE.Vector3(0, 1, 0));
      const targetQuat = new THREE.Quaternion().setFromRotationMatrix(look);
      const fix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
      targetQuat.multiply(fix);
      this.group.quaternion.slerp(targetQuat, Math.min(1, dt * 3));
    }

    // Cá đói bơi chậm lại (trừ khi đang lao tới thức ăn thì vẫn cố nhanh)
    const hungerFactor = this.isHungry && !this.foodTarget ? HUNGER_SLOW_FACTOR : 1;
    const speedNow = (this.foodTarget ? this.speed * 1.6 : this.speed) * hungerFactor;
    pos.addScaledVector(_dir, Math.min(dist, speedNow * dt));

    // Nhấp nhô nhẹ
    pos.y += Math.sin(elapsed * 2 + this.phase) * 0.06 * dt;

    // Kẹp trong vùng nước an toàn
    pos.x = THREE.MathUtils.clamp(pos.x, -this.bounds.x, this.bounds.x);
    pos.y = THREE.MathUtils.clamp(pos.y, this.bounds.yMin, this.bounds.yMax);
    pos.z = THREE.MathUtils.clamp(pos.z, -this.bounds.z, this.bounds.z);

    // Vẫy đuôi: nhanh hơn khi đang đuổi theo thức ăn
    const wagSpeed = this.foodTarget ? 14 : 8;
    this.tailPivot.rotation.y = Math.sin(elapsed * wagSpeed + this.phase) * 0.45;
  }
}
