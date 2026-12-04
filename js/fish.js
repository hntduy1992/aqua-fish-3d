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
const _target2 = new THREE.Vector3();
const _coh = new THREE.Vector3();
const _ali = new THREE.Vector3();
const _sep = new THREE.Vector3();
const _qYaw = new THREE.Quaternion();
const _qPitch = new THREE.Quaternion();
const _AXIS_Y = new THREE.Vector3(0, 1, 0);
const _AXIS_Z = new THREE.Vector3(0, 0, 1);

// Boids rút gọn cho đàn neon (từ v5): bám về tâm đàn (cohesion) + bơi cùng
// hướng với hàng xóm (alignment) + giữ khoảng cách, tránh va nhau (separation).
// `data` là [{ pos, dir }] của mọi con neon trong hồ (kể cả chính nó — tự bỏ qua).
// Điểm đích lang thang `target` được kéo/chỉnh theo 3 lực trên.
function applyNeonBoids(self, data, target) {
  const pos = self.group.position;
  _coh.set(0, 0, 0);
  _ali.set(0, 0, 0);
  _sep.set(0, 0, 0);
  let n = 0;
  for (const o of data) {
    if (o.pos === pos) continue;
    const d = pos.distanceTo(o.pos);
    if (d > 3.4) continue;
    n++;
    _coh.add(o.pos);
    _ali.add(o.dir);
    if (d > 0.0001 && d < 0.55) {
      _sep.addScaledVector(_away.copy(pos).sub(o.pos).normalize(), 0.55 - d);
    }
  }
  if (!n) return;
  _coh.divideScalar(n);
  target.lerp(_coh, 0.35); // bám đàn
  _ali.divideScalar(n);
  if (_ali.lengthSq() > 0.001) {
    _ali.normalize();
    _target2.copy(pos).addScaledVector(_ali, 1.4);
    target.lerp(_target2, 0.25); // cùng hướng
  }
  target.addScaledVector(_sep, 1.6); // giữ khoảng cách
}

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
    // Nhóm thân bên trong: dùng cho uốn thân (yaw lệch pha với đuôi) và
    // nghiêng người khi cua (banking, xoay quanh trục thân) — nhóm ngoài chỉ
    // lo vị trí + hướng bơi tổng thể.
    this.body = new THREE.Group();
    this.group.add(this.body);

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
    this.body.add(body);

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
      this.body.add(patch);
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
    this.body.add(this.tailPivot);

    // Vây lưng nhỏ
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), finMat);
    dorsal.scale.set(1, 1, 0.25);
    dorsal.position.set(-0.05, 0.42, 0);
    this.body.add(dorsal);

    // Mắt hai bên
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), eyeMat);
      eye.position.set(0.48, 0.1, side * 0.24);
      this.body.add(eye);
    }

    this.group.scale.setScalar(this.size);

    // Trạng thái bơi
    this.group.position.copy(randomPoint(this.bounds));
    this.wanderTarget = randomPoint(this.bounds);
    this.phase = Math.random() * Math.PI * 2; // lệch pha vẫy đuôi / nhấp nhô
    // Chuyển động v5: hướng bơi (yaw/pitch), nghiêng người khi cua (roll),
    // tốc độ hiện tại (tăng/giảm tốc mượt) và pha vẫy đuôi tích lũy theo tốc độ
    this.yaw = Math.random() * Math.PI * 2;
    this.pitch = 0;
    this.roll = 0;
    this.turnRate = 0;
    this.currentSpeed = 0;
    this.swimPhase = Math.random() * Math.PI * 2;
    this.headingVec = new THREE.Vector3(1, 0, 0); // hướng bơi hiện tại (cho boids)
    this.group.quaternion.setFromAxisAngle(_AXIS_Y, this.yaw);
    // Hành vi theo loài: xòe vây dọa đối thủ (betta đực) + sục đáy (cá vàng)
    this.flareTime = 0;
    this.flareCooldown = 0;
    this.flareVis = 1;
    this.flareRivalPos = null;
    this.siftDive = false;
    this.siftHold = 0;
    this.siftCooldown = 8 + Math.random() * 18;
    this.siftPoint = new THREE.Vector3();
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

  // ctx (từ main.js): { neonData, bettaMalePositions, speedFactor, hungerDecayMult }
  // — neonData: [{ pos, dir }] của mọi con neon (cho boids); bettaMalePositions:
  // vị trí các betta đực (lãnh thổ + xòe vây dọa); speedFactor / hungerDecayMult
  // đến từ hệ chất lượng nước (NH3 cao → cá lờ đờ, đói nhanh hơn).
  update(dt, elapsed, ctx = null) {
    const pos = this.group.position;

    // Lớn dần theo thời gian cho tới mức trưởng thành
    if (this.growth < GROWTH_ADULT) {
      this.growth = Math.min(GROWTH_ADULT, this.growth + GROWTH_PER_SEC * dt);
      this.group.scale.setScalar(this.size);
    }

    // Đói dần theo thời gian (nhẹ nhàng — cá không chết đói)
    const hungerMult = ctx && ctx.hungerDecayMult ? ctx.hungerDecayMult : 1;
    this.hunger = Math.max(0, this.hunger - HUNGER_DECAY_PER_SEC * hungerMult * dt);

    // Bộ đếm cho hành vi theo loài
    this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    if (this.flareTime > 0) this.flareTime = Math.max(0, this.flareTime - dt);
    this.siftCooldown = Math.max(0, this.siftCooldown - dt);
    if (this.siftHold > 0) this.siftHold = Math.max(0, this.siftHold - dt);

    // ----- Chọn đích đến và tốc độ mong muốn -----
    let desired = this.speed;
    let pitchExtra = 0; // cúi đầu thêm khi sục đáy

    if (this.foodTarget) {
      // Nhắm đúng vị trí HIỆN TẠI của viên thức ăn — kể cả độ cao khi viên còn
      // đang chìm từ mặt nước: cá đói ngoi lên tầng trên đớp mồi trước khi viên
      // chạm đáy, thay vì chỉ chờ mồi rơi xuống ngang tầm.
      _target.copy(this.foodTarget.position);
      desired = this.speed * 1.6;
    } else if (this.siftHold > 0) {
      // Cá vàng đang sục đáy: đứng yên tại chỗ, cúi đầu xuống cát tìm ăn
      _target.copy(pos);
      desired = 0;
      pitchExtra = -0.5;
    } else if (this.siftDive) {
      // Cá vàng đang lặn xuống điểm sục đáy
      _target.copy(this.siftPoint);
      desired = this.speed * 0.9;
      if (pos.distanceTo(_target) < 0.4) {
        this.siftDive = false;
        this.siftHold = 0.9;
      }
    } else if (this.flareTime > 0 && this.flareRivalPos) {
      // Betta đực đang xòe vây dọa đối thủ: gần như đứng yên, quay mặt về phía địch
      _target.copy(this.flareRivalPos);
      desired = 0.1;
    } else {
      _target.copy(this.wanderTarget);
      // Neon bơi theo đàn kiểu boids khi có từ 3 con neon trở lên
      if (this.speciesKey === 'neon' && ctx && ctx.neonData && ctx.neonData.length >= 3) {
        applyNeonBoids(this, ctx.neonData, _target);
      }
      if (pos.distanceTo(_target) < 0.6) {
        this.wanderTarget = randomPoint(this.bounds);
        // Cá vàng thỉnh thoảng lặn xuống sục cát tìm ăn (đúng tập tính ngoài đời:
        // cá vàng là loài ăn tạp chuyên sục đáy kiếm mồi)
        if (this.speciesKey === 'goldfish' && this.siftCooldown <= 0 && Math.random() < 0.35) {
          this.siftDive = true;
          this.siftCooldown = 18 + Math.random() * 22;
          this.siftPoint.set(pos.x, this.bounds.yMin + 0.05, pos.z);
        }
      }
    }

    // Betta đực: gặp betta đực khác ở gần → xòe vây dọa ~1 giây (chỉ trình
    // diễn); còn lại vẫn giữ khoảng cách lãnh thổ như v4.
    if (this.speciesKey === 'betta' && this.gender === 'male' && ctx && ctx.bettaMalePositions) {
      for (const other of ctx.bettaMalePositions) {
        if (other === pos) continue;
        const d = pos.distanceTo(other);
        if (d <= 0.001) continue;
        if (d < 1.25 && this.flareTime <= 0 && this.flareCooldown <= 0 && !this.foodTarget) {
          this.flareTime = 1.0;
          this.flareCooldown = 6;
          this.flareRivalPos = other;
        }
        if (this.flareTime <= 0 && d < 1.7) {
          _away.copy(pos).sub(other).normalize();
          pos.addScaledVector(_away, (1.7 - d) * dt * 2);
        }
      }
    }

    // ----- Hướng bơi: yaw/pitch tiến dần, cua có giới hạn tốc độ góc -----
    _dir.copy(_target).sub(pos);
    const dist = _dir.length();
    if (dist > 0.05) {
      _dir.normalize();
      const desiredYaw = Math.atan2(-_dir.z, _dir.x);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const step = THREE.MathUtils.clamp(diff, -2.8 * dt, 2.8 * dt);
      this.yaw += step;
      const instTurn = dt > 0 ? step / dt : 0;
      this.turnRate += (instTurn - this.turnRate) * Math.min(1, dt * 6);
      const desiredPitch = Math.asin(THREE.MathUtils.clamp(_dir.y, -1, 1)) * 0.75 + pitchExtra;
      this.pitch += (desiredPitch - this.pitch) * Math.min(1, dt * 5);
    } else {
      this.turnRate += (0 - this.turnRate) * Math.min(1, dt * 6);
      this.pitch += (pitchExtra - this.pitch) * Math.min(1, dt * 5);
    }

    // Nghiêng người khi cua (banking): cua càng gấp, thân nghiêng càng nhiều
    const desiredRoll = THREE.MathUtils.clamp(-this.turnRate * 0.3, -0.6, 0.6);
    this.roll += (desiredRoll - this.roll) * Math.min(1, dt * 5);

    _qYaw.setFromAxisAngle(_AXIS_Y, this.yaw);
    _qPitch.setFromAxisAngle(_AXIS_Z, this.pitch);
    this.group.quaternion.copy(_qYaw).multiply(_qPitch);

    // Vector hướng bơi hiện tại (đàn neon khác dùng cho lực "cùng hướng")
    this.headingVec.set(
      Math.cos(this.pitch) * Math.cos(this.yaw),
      Math.sin(this.pitch),
      -Math.cos(this.pitch) * Math.sin(this.yaw)
    );

    // ----- Tốc độ: tăng/giảm tốc mượt theo tốc độ mong muốn, không dừng đột ngột -----
    const hungerFactor = this.isHungry && !this.foodTarget ? HUNGER_SLOW_FACTOR : 1;
    const waterFactor = ctx && ctx.speedFactor ? ctx.speedFactor : 1;
    desired *= hungerFactor * waterFactor;
    const ease = desired > this.currentSpeed ? 1.8 : 2.6;
    this.currentSpeed += (desired - this.currentSpeed) * Math.min(1, dt * ease);
    if (dist > 0.001 && this.currentSpeed > 0.001) {
      pos.addScaledVector(this.headingVec, Math.min(dist, this.currentSpeed * dt));
    }

    // Nhấp nhô nhẹ
    pos.y += Math.sin(elapsed * 2 + this.phase) * 0.05 * dt;

    // Kẹp trong vùng nước an toàn
    pos.x = THREE.MathUtils.clamp(pos.x, -this.bounds.x, this.bounds.x);
    pos.y = THREE.MathUtils.clamp(pos.y, this.bounds.yMin, this.bounds.yMax);
    pos.z = THREE.MathUtils.clamp(pos.z, -this.bounds.z, this.bounds.z);

    // ----- Uốn thân + vẫy đuôi: nhịp vẫy tỉ lệ với tốc độ bơi thật -----
    const speedRatio = THREE.MathUtils.clamp(this.currentSpeed / (this.speed * 1.6), 0, 1);
    this.swimPhase += dt * (5 + speedRatio * 9);
    this.tailPivot.rotation.y = Math.sin(this.swimPhase) * (0.28 + speedRatio * 0.3);
    // Thân uốn sóng lệch pha so với đuôi (sóng truyền dọc thân) + banking
    this.body.rotation.y = Math.sin(this.swimPhase - 0.7) * 0.1 * (0.35 + speedRatio);
    this.body.rotation.x = this.roll;
    // Xòe vây dọa (betta đực): cụm đuôi phồng to dần rồi thu lại mượt
    const flareTarget = this.flareTime > 0 ? 1.45 : 1;
    this.flareVis += (flareTarget - this.flareVis) * Math.min(1, dt * 8);
    this.tailPivot.scale.setScalar(this.flareVis);
  }
}
