import * as THREE from 'three';

// Định nghĩa các loài cá: màu thân, màu đuôi, cỡ gốc, tốc độ, giá mua (xu),
// tên khoa học (Latin) và mô tả sinh học ngắn (sự thật theo FishBase và tài liệu
// thủy sinh phổ biến — xem mục "Nguồn tham khảo" trong README).
// Giá bán = giá mua × hệ số tăng trưởng (growth) — cá càng lớn bán càng được giá.
//
// Tham số theo giới tính: cá ĐỰC màu rực/bão hòa hơn, đuôi to hơn (tailMale);
// cá CÁI màu nhạt hơn, thân tròn hơn, đuôi nhỏ hơn (tailFemale). Betta chênh lệch
// mạnh nhất (đực đuôi xòe lớn, cái đuôi ngắn) — đúng với cá xiêm ngoài đời.
export const SPECIES = {
  guppy:   { label: 'Cá bảy màu (Guppy)', latin: 'Poecilia reticulata',
             body: 0xff7f2a, fin: 0xffb347, size: 0.65, speed: 1.5, price: 15,
             tailMale: 1.5, tailFemale: 0.8,
             desc: 'Quê ở vùng Caribe và bắc Nam Mỹ. Dài ~3–6 cm, hiền lành. Là cá đẻ con: cá con sinh ra đã bơi được ngay; con đực nhỏ và sặc sỡ hơn con cái.' },
  goldfish:{ label: 'Cá vàng', latin: 'Carassius auratus',
             body: 0xffc21c, fin: 0xffdf6b, size: 0.95, speed: 1.0, price: 25,
             tailMale: 1.25, tailFemale: 0.85,
             desc: 'Thuần hóa từ cá diếc ở Trung Quốc hơn 1.000 năm trước. Có thể dài 20–30 cm, sống rất thọ, hiền và ăn tạp; lớn nhanh và thải nhiều nên cần hồ rộng.' },
  koi:     { label: 'Cá Koi', latin: 'Cyprinus carpio',
             body: 0xf5f2ea, fin: 0xe8e2d4, size: 1.25, speed: 0.8, patch: 0xd43a2a, price: 60,
             tailMale: 1.2, tailFemale: 0.9,
             desc: 'Dòng cá chép cảnh thuần hóa nổi tiếng ở Niigata, Nhật Bản. Nuôi ao có thể dài 60–90 cm, sống thọ vài chục năm, thân thiện và có thể quen người cho ăn.' },
  betta:   { label: 'Cá Betta (Xiêm)', latin: 'Betta splendens',
             body: 0x2a6fd4, fin: 0x5aa2ff, size: 0.85, speed: 0.9, price: 40,
             tailMale: 1.9, tailFemale: 0.55,
             desc: 'Quê ở ruộng lúa và vùng nước nông Thái Lan, Campuchia, Việt Nam. Dài ~6–7 cm. Con đực xây tổ bọt trên mặt nước để ấp trứng và rất hung dữ với con đực khác nên thường phải nuôi riêng.' },
  neon:    { label: 'Cá Neon', latin: 'Paracheirodon innesi',
             body: 0x2a7fd4, fin: 0xd43a2a, size: 0.35, speed: 1.8, price: 10,
             patch: 0xd43a2a, patchPos: [-0.32, -0.14, 0], patchScale: [1.0, 0.6, 0.55],
             tailMale: 1.15, tailFemale: 0.85, swimY: [2.3, 3.9],
             desc: 'Sống ở các suối nước đen vùng Amazon (Peru, Colombia, Brazil). Chỉ dài ~3–4 cm, rất hiền và sống theo đàn — nên nuôi theo nhóm từ 6 con trở lên, cá sẽ đỡ nhát và bơi thành đàn đẹp.' },
  angel:   { label: 'Cá Thần Tiên', latin: 'Pterophyllum scalare',
             body: 0xd9dce1, fin: 0x9aa0a8, size: 0.9, speed: 0.8, price: 45,
             bodyScale: [1.05, 1.2, 0.26], tailMale: 1.25, tailFemale: 0.9,
             desc: 'Thuộc họ Cichlid, quê ở lưu vực Amazon. Thân dẹp, cao ~15 cm (tính cả vây có thể ~25 cm), tính bán lãnh thổ; cặp đực–cái tự chọn bạn đời, đẻ trứng trên lá hoặc đá và cùng nhau canh trứng.' },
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

const DAY_MS = 24 * 60 * 60 * 1000;

const _dir = new THREE.Vector3();
const _target = new THREE.Vector3();
const _away = new THREE.Vector3();

function randomPoint(bounds) {
  return new THREE.Vector3(
    (Math.random() - 0.5) * 2 * bounds.x,
    bounds.yMin + Math.random() * (bounds.yMax - bounds.yMin),
    (Math.random() - 0.5) * 2 * bounds.z
  );
}

// Giới tính ngẫu nhiên 50/50 (dùng khi mua cá hoặc cá con chào đời)
export function randomGender() {
  return Math.random() < 0.5 ? 'male' : 'female';
}

export class Fish {
  // opts: { growth, hunger, eaten, gender, bornAt } — dùng khi khôi phục cá đã lưu;
  // thiếu gender thì gán ngẫu nhiên, thiếu bornAt thì tính là mới sinh hôm nay.
  constructor(speciesKey, name, bounds, opts = {}) {
    const spec = SPECIES[speciesKey];
    if (!spec) throw new Error('Loài cá không hợp lệ: ' + speciesKey);

    this.speciesKey = speciesKey;
    this.speciesLabel = spec.label;
    this.latin = spec.latin;
    this.desc = spec.desc;
    this.name = name;
    // Một số loài bơi ở tầng nước riêng (neon bơi tầng giữa)
    this.bounds = spec.swimY
      ? { ...bounds, yMin: spec.swimY[0], yMax: spec.swimY[1] }
      : bounds;
    this.baseSize = spec.size;
    this.price = spec.price;
    this.growth = opts.growth ?? GROWTH_ADULT;  // hệ số kích thước hiện tại
    this.hunger = opts.hunger ?? 0.85;          // 1 = no, 0 = rất đói
    this.eaten = opts.eaten ?? 0;
    this.gender = (opts.gender === 'male' || opts.gender === 'female')
      ? opts.gender : randomGender();           // 'male' = Đực, 'female' = Cái
    this.bornAt = typeof opts.bornAt === 'number' ? opts.bornAt : Date.now();
    this.speed = spec.speed;
    this.foodTarget = null;   // viên thức ăn đang nhắm tới (do main.js gán)

    this.group = new THREE.Group();
    this.group.userData.fish = this;

    const male = this.gender === 'male';
    // Đực: màu bão hòa/rực hơn. Cái: màu nhạt hơn.
    const bodyColor = new THREE.Color(spec.body);
    const finColor = new THREE.Color(spec.fin);
    if (male) {
      bodyColor.offsetHSL(0, 0.18, 0.02);
      finColor.offsetHSL(0, 0.18, 0.02);
    } else {
      bodyColor.offsetHSL(0, -0.18, 0.07);
      finColor.offsetHSL(0, -0.18, 0.07);
    }
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.55 });
    const finMat = new THREE.MeshStandardMaterial({
      color: finColor, roughness: 0.6, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
    });

    // Thân: cầu dẹt kéo dài (loài có bodyScale riêng thì dùng — thần tiên thân cao, dẹp)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), bodyMat);
    const bs = spec.bodyScale || [1.45, 0.82, 0.5];
    // Cái thân tròn hơn (bụng bầu), đực thon hơn một chút
    body.scale.set(bs[0], bs[1] * (male ? 0.97 : 1.12), bs[2] * (male ? 1 : 1.18));
    this.group.add(body);

    // Đốm màu cho Koi (đỏ trên lưng) và Neon (đỏ ở nửa thân sau phía dưới)
    if (spec.patch) {
      const patch = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 12, 10),
        new THREE.MeshStandardMaterial({ color: spec.patch, roughness: 0.6 })
      );
      const pp = spec.patchPos || [0.18, 0.3, 0];
      const ps = spec.patchScale || [1.2, 0.5, 0.7];
      patch.scale.set(ps[0], ps[1], ps[2]);
      patch.position.set(pp[0], pp[1], pp[2]);
      this.group.add(patch);
    }

    // Đuôi: nón dẹt, gắn vào nhóm riêng để vẫy (xoay quanh trục Y).
    // Kích thước đuôi theo giới tính: đực to/xòe hơn, cái nhỏ hơn (betta chênh mạnh nhất).
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(-0.68, 0, 0);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 8), finMat);
    tail.rotation.z = Math.PI / 2;       // chóp hướng về sau
    const tailFactor = male ? (spec.tailMale ?? 1.3) : (spec.tailFemale ?? 0.8);
    tail.scale.set(tailFactor, tailFactor, 0.22); // dẹt theo chiều ngang thân
    tail.position.x = -0.4;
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
    this.group.position.copy(randomPoint(this.bounds));
    this.wanderTarget = randomPoint(this.bounds);
    this.phase = Math.random() * Math.PI * 2; // lệch pha vẫy đuôi / nhấp nhô
  }

  get size() {
    return this.baseSize * this.growth;
  }

  // Nhãn giới tính hiển thị: '♂ Đực' / '♀ Cái'
  get genderLabel() {
    return this.gender === 'male' ? '♂ Đực' : '♀ Cái';
  }

  // Tuổi tính theo NGÀY kể từ lúc sinh/mua (bornAt) — dùng thời gian thực nên
  // vẫn tăng tiếp trong lúc tắt game.
  get ageDays() {
    return Math.max(0, Math.floor((Date.now() - this.bornAt) / DAY_MS));
  }

  get ageText() {
    return this.ageDays === 0 ? 'Mới hôm nay' : this.ageDays + ' ngày';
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
      gender: this.gender,
      bornAt: this.bornAt,
    };
  }

  // ctx (từ main.js): { neonCount, neonCentroid, bettaMalePositions } — dữ kiện
  // đàn để mô phỏng hành vi theo sinh học: neon bơi theo đàn, betta đực giữ khoảng cách.
  update(dt, elapsed, ctx = null) {
    const pos = this.group.position;

    // Lớn dần theo thời gian cho tới mức trưởng thành
    if (this.growth < GROWTH_ADULT) {
      this.growth = Math.min(GROWTH_ADULT, this.growth + GROWTH_PER_SEC * dt);
      this.group.scale.setScalar(this.size);
    }

    // Đói dần theo thời gian (nhẹ nhàng — cá không chết đói)
    this.hunger = Math.max(0, this.hunger - HUNGER_DECAY_PER_SEC * dt);

    // Chọn đích: ưu tiên thức ăn nếu được gán, không thì bơi lang thang
    if (this.foodTarget) {
      _target.copy(this.foodTarget.position);
    } else {
      _target.copy(this.wanderTarget);
      // Neon là cá sống theo đàn: khi có từ 3 con neon trở lên, điểm đích được
      // kéo về phía tâm đàn để chúng bơi quây quần lỏng lẻo với nhau.
      if (this.speciesKey === 'neon' && ctx && ctx.neonCount >= 3 && ctx.neonCentroid) {
        _target.lerp(ctx.neonCentroid, 0.45);
      }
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

    // Betta đực có tính lãnh thổ: giữ khoảng cách với betta đực khác
    if (this.speciesKey === 'betta' && this.gender === 'male' && ctx && ctx.bettaMalePositions) {
      for (const other of ctx.bettaMalePositions) {
        if (other === pos) continue;
        const d = pos.distanceTo(other);
        if (d > 0.001 && d < 1.7) {
          _away.copy(pos).sub(other).normalize();
          pos.addScaledVector(_away, (1.7 - d) * dt * 2);
        }
      }
    }

    // Kẹp trong vùng nước an toàn
    pos.x = THREE.MathUtils.clamp(pos.x, -this.bounds.x, this.bounds.x);
    pos.y = THREE.MathUtils.clamp(pos.y, this.bounds.yMin, this.bounds.yMax);
    pos.z = THREE.MathUtils.clamp(pos.z, -this.bounds.z, this.bounds.z);

    // Vẫy đuôi: nhanh hơn khi đang đuổi theo thức ăn
    const wagSpeed = this.foodTarget ? 14 : 8;
    this.tailPivot.rotation.y = Math.sin(elapsed * wagSpeed + this.phase) * 0.45;
  }
}
