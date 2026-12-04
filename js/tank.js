import * as THREE from 'three';

// Kích thước bể (đơn vị Three.js)
export const TANK = {
  width: 10,   // trục X
  height: 6,   // trục Y
  depth: 6,    // trục Z
};

// Vùng nước cá được bơi bên trong (chừa mép kính + đáy cát)
export const SWIM_BOUNDS = {
  x: TANK.width / 2 - 0.6,
  yMin: 0.7,
  yMax: TANK.height - 0.6,
  z: TANK.depth / 2 - 0.6,
};

// Danh mục trang trí + thiết bị bán ở cửa hàng (tab "Trang trí").
// unique = chỉ mua 1 lần; không unique = mua nhiều lần, tối đa `cap` cái;
// consumable = mua là dùng ngay (không đặt vào hồ, mua lại được nhiều lần).
export const DECOR_ITEMS = {
  plant:   { label: 'Cây thủy sinh', price: 20, cap: 10 },
  rock:    { label: 'Tảng đá lớn',   price: 25, cap: 10 },
  cave:    { label: 'Hang đá',       price: 40, unique: true },
  castle:  { label: 'Lâu đài mini',  price: 80, unique: true },
  sandPink:{ label: 'Nền cát hồng',  price: 50, unique: true, sandColor: 0xf0b7c8 },
  filter:  { label: 'Máy lọc nước',  price: 120, unique: true },
  bacteria:{ label: 'Vi sinh xử lý nước', price: 30, consumable: true },
};

// Màu cát mặc định (khi chưa mua "Nền cát hồng")
export const SAND_DEFAULT = 0xe0c98f;

export function makePlant(x, z, h) {
  const plant = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3cb371, roughness: 0.8 });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, h, 6), stemMat);
  stem.position.y = h / 2;
  plant.add(stem);

  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, h * 0.55, 6), leafMat);
    const angle = (i / 4) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.14, h * 0.75, Math.sin(angle) * 0.14);
    leaf.rotation.z = Math.cos(angle) * 0.35;
    leaf.rotation.x = -Math.sin(angle) * 0.35;
    plant.add(leaf);
  }

  plant.position.set(x, 0.25, z);
  return plant;
}

export function makeRock(x, z, s) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(s, 0),
    new THREE.MeshStandardMaterial({ color: 0x7d8590, roughness: 1, flatShading: true })
  );
  rock.position.set(x, 0.25 + s * 0.4, z);
  rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  return rock;
}

// Hang đá: vòm torus nửa vòng + vòm cầu bịt phía sau, dựng tại gốc tọa độ
// (người gọi tự đặt position.x / position.z).
function makeCave() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: 1, flatShading: true });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.3, 10, 18, Math.PI), mat);
  arch.position.y = 0.25;
  g.add(arch);

  const back = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 10), mat);
  back.scale.set(1, 0.85, 0.7);
  back.position.set(0, 0.25, -0.35);
  g.add(back);

  const top = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), mat);
  top.position.set(0.3, 1.12, -0.1);
  g.add(top);

  return g;
}

// Lâu đài mini: thân hộp + 2 tháp trụ với mái nón, dựng tại gốc tọa độ.
function makeCastle() {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9b380, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc4506e, roughness: 0.7 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.95), wallMat);
  base.position.y = 0.25 + 0.425;
  g.add(base);

  for (const sx of [-0.5, 0.5]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 1.25, 10), wallMat);
    tower.position.set(sx, 0.25 + 0.625, 0);
    g.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 10), roofMat);
    roof.position.set(sx, 0.25 + 1.25 + 0.25, 0);
    g.add(roof);
  }

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.5, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 1 })
  );
  door.position.set(0, 0.5, 0.5);
  g.add(door);

  return g;
}

// Máy lọc nước: hộp lọc + ống, dựng tại gốc tọa độ (main.js đặt ở góc bể).
function makeFilter() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x2f3b46, roughness: 0.6 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x3d9bc4, roughness: 0.5 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.4), mat);
  box.position.y = 1.2;
  g.add(box);

  const band = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.18, 0.42), accent);
  band.position.y = 1.55;
  g.add(band);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 8), mat);
  tube.position.set(0.38, 1.7, 0);
  g.add(tube);

  return g;
}

// Dựng một món trang trí theo id trong DECOR_ITEMS (trừ 'sandPink' — món đó
// chỉ đổi màu cát, và 'bacteria' — vật phẩm dùng ngay, không có mô hình).
// Trả về Group đặt tại gốc; người gọi gán position.x / position.z rồi thêm
// vào decorGroup của bể.
export function buildDecoration(id) {
  switch (id) {
    case 'plant': return makePlant(0, 0, 1.0 + Math.random() * 0.5);
    case 'rock': return makeRock(0, 0, 0.8);
    case 'cave': return makeCave();
    case 'castle': return makeCastle();
    case 'filter': return makeFilter();
    default: return null;
  }
}

// Họa tiết "vệt nắng" (caustics) vẽ bằng canvas: nhiều đốm sáng mềm chồng nhau
// + vài vòng cung sáng — đủ gợi cảm giác nắng xuyên nước loang trên cát khi
// được cộng sáng (additive) và trượt offset liên tục. Không dùng shader.
function makeCausticsTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 6 + Math.random() * 22;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.20)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.05)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,0.10)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    g.beginPath();
    g.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 16,
      Math.random() * 3, Math.random() * 2 + 0.5);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Họa tiết tia nắng: dải sáng dọc, mạnh ở trên và mờ dần xuống dưới.
function makeRayTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  // Làm mềm 2 mép trái/phải
  const side = g.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, 'rgba(0,0,0,1)');
  side.addColorStop(0.25, 'rgba(0,0,0,0)');
  side.addColorStop(0.75, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = side;
  g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

// Tạo toàn bộ bể cá: kính, nước, cát, cây, đá, bong bóng.
// Trả về { group, update(dt), decorGroup, sandMat, waterMat, setSandColor } —
// gọi update mỗi frame để bong bóng bay lên; decorGroup là nơi main.js thêm
// các món trang trí người chơi mua.
export function createTank(scene) {
  const group = new THREE.Group();

  // --- Nước (khối trong mờ xanh nhạt) ---
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x3d9bc4,
    transparent: true,
    opacity: 0.12,
    roughness: 0.15,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(TANK.width, TANK.height, TANK.depth),
    waterMat
  );
  water.position.y = TANK.height / 2;
  group.add(water);

  // --- Kính (chỉ vẽ khung cạnh cho nhẹ) ---
  const glassGeo = new THREE.BoxGeometry(TANK.width, TANK.height, TANK.depth);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(glassGeo),
    new THREE.LineBasicMaterial({ color: 0xbfe8ff })
  );
  edges.position.y = TANK.height / 2;
  group.add(edges);

  // Mặt kính rất mờ để có cảm giác "bể"
  const glass = new THREE.Mesh(
    glassGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xcfeeff,
      transparent: true,
      opacity: 0.05,
      roughness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glass.position.y = TANK.height / 2;
  group.add(glass);

  // --- Đáy cát ---
  const sandMat = new THREE.MeshStandardMaterial({ color: SAND_DEFAULT, roughness: 1 });
  const sand = new THREE.Mesh(
    new THREE.BoxGeometry(TANK.width, 0.5, TANK.depth),
    sandMat
  );
  sand.position.y = 0.25;
  group.add(sand);

  // --- Vệt nắng (caustics) trên mặt cát: 2 lớp họa tiết cộng sáng trượt
  // ngược chiều nhau ở tốc độ khác nhau → mặt cát loang loáng như nắng thật ---
  const causticsTexA = makeCausticsTexture();
  causticsTexA.repeat.set(2, 1.2);
  const causticsTexB = causticsTexA.clone();
  causticsTexB.needsUpdate = true;
  causticsTexB.repeat.set(1.4, 2);
  const causticsMatA = new THREE.MeshBasicMaterial({
    map: causticsTexA, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const causticsMatB = new THREE.MeshBasicMaterial({
    map: causticsTexB, transparent: true, opacity: 0.10,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (const [mat, y] of [[causticsMatA, 0.52], [causticsMatB, 0.54]]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(TANK.width, TANK.depth), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y;
    group.add(plane);
  }

  // --- Nhóm chứa trang trí người chơi mua (cây/đá thêm, hang, lâu đài) ---
  const decorGroup = new THREE.Group();
  group.add(decorGroup);

  // --- Trang trí: cây thủy sinh + đá ---
  const decorPositions = [
    [-4.0, -2.2], [-3.4, 2.3], [3.8, -2.3], [4.2, 2.0], [0.5, -2.5], [-1.5, 2.4],
  ];
  decorPositions.forEach(([x, z], i) => group.add(makePlant(x, z, 1.1 + (i % 3) * 0.35)));
  group.add(makeRock(-2.4, -1.2, 0.55));
  group.add(makeRock(2.6, 1.4, 0.7));
  group.add(makeRock(1.2, -0.8, 0.4));
  group.add(makeRock(-0.8, 0.9, 0.45));

  // --- Bong bóng bay lên ---
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1,
  });
  const bubbles = [];
  for (let i = 0; i < 24; i++) {
    const r = 0.04 + Math.random() * 0.07;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bubbleMat);
    b.position.set(
      (Math.random() - 0.5) * (TANK.width - 1.5),
      Math.random() * TANK.height,
      (Math.random() - 0.5) * (TANK.depth - 1.5)
    );
    b.userData.speed = 0.5 + Math.random() * 0.8;
    bubbles.push(b);
    group.add(b);
  }

  // --- Tia nắng xuyên nước: vài mặt phẳng nghiêng mờ từ mặt nước xuống ---
  const rayTex = makeRayTexture();
  const rays = [];
  for (let i = 0; i < 3; i++) {
    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex, transparent: true, opacity: 0.07,
      blending: THREE.AdditiveBlending, depthWrite: false,
      side: THREE.DoubleSide, color: 0xbfe8ff,
    });
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(1.3 + i * 0.4, TANK.height * 0.95), rayMat);
    ray.position.set(-3 + i * 3, TANK.height / 2 + 0.2, -1 + i * 0.8);
    ray.rotation.z = 0.28;
    ray.rotation.y = 0.3 + i * 0.25;
    rays.push({ mesh: ray, baseOpacity: 0.05 + i * 0.015, phase: i * 1.7 });
    group.add(ray);
  }

  // --- Hạt li ti lơ lửng trong cột nước (bụi nước/plankton rất nhỏ) ---
  const PARTICLE_COUNT = 130;
  const particlePos = new Float32Array(PARTICLE_COUNT * 3);
  const particleBase = new Float32Array(PARTICLE_COUNT * 3);
  const particleSeed = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particleBase[i * 3] = (Math.random() - 0.5) * (TANK.width - 1);
    particleBase[i * 3 + 1] = 0.7 + Math.random() * (TANK.height - 1.1);
    particleBase[i * 3 + 2] = (Math.random() - 0.5) * (TANK.depth - 1);
    particleSeed[i] = Math.random() * Math.PI * 2;
  }
  particlePos.set(particleBase);
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
  const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({
    color: 0xdff4ff, size: 0.045, transparent: true, opacity: 0.45,
    depthWrite: false, sizeAttenuation: true,
  }));
  group.add(particles);

  // --- Đá sủi + cột bong bóng ở góc bể ---
  const AIR_STONE_POS = { x: 4.35, z: -2.35 };
  const airStone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 1 })
  );
  airStone.position.set(AIR_STONE_POS.x, 0.56, AIR_STONE_POS.z);
  group.add(airStone);
  const columnBubbles = [];
  for (let i = 0; i < 16; i++) {
    const r = 0.03 + Math.random() * 0.03;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), bubbleMat);
    b.position.set(
      AIR_STONE_POS.x + (Math.random() - 0.5) * 0.24,
      0.62 + Math.random() * (TANK.height - 0.9),
      AIR_STONE_POS.z + (Math.random() - 0.5) * 0.24
    );
    b.userData.speed = 1.6 + Math.random() * 0.9;
    columnBubbles.push(b);
    group.add(b);
  }

  scene.add(group);

  // dayFactor: 1 = ngày, 0 = đêm (vệt nắng/tia nắng yếu dần khi trời tối)
  function update(dt, elapsed, dayFactor = 1) {
    for (const b of bubbles) {
      b.position.y += b.userData.speed * dt;
      b.position.x += Math.sin(elapsed * 2 + b.position.z * 3) * 0.08 * dt;
      if (b.position.y > TANK.height - 0.2) {
        b.position.y = 0.55;
        b.position.x = (Math.random() - 0.5) * (TANK.width - 1.5);
      }
    }

    // Cột bong bóng từ đá sủi: bốc nhanh thành dòng hẹp, lên tới mặt nước thì
    // quay lại chân đá sủi
    for (const b of columnBubbles) {
      b.position.y += b.userData.speed * dt;
      b.position.x += Math.sin(elapsed * 6 + b.position.y * 2.5) * 0.1 * dt;
      if (b.position.y > TANK.height - 0.25) {
        b.position.y = 0.62;
        b.position.x = AIR_STONE_POS.x + (Math.random() - 0.5) * 0.24;
        b.position.z = AIR_STONE_POS.z + (Math.random() - 0.5) * 0.24;
      }
    }

    // Vệt nắng: 2 lớp trượt ngược chiều + độ sáng theo ngày/đêm
    causticsTexA.offset.set(elapsed * 0.008, elapsed * 0.005);
    causticsTexB.offset.set(-elapsed * 0.006, elapsed * 0.009);
    const causticsLevel = 0.2 + 0.8 * dayFactor;
    causticsMatA.opacity = 0.16 * causticsLevel;
    causticsMatB.opacity = 0.10 * causticsLevel;

    // Tia nắng: nhấp nháy rất nhẹ, gần như tắt vào ban đêm
    for (const r of rays) {
      r.mesh.material.opacity =
        r.baseOpacity * (0.8 + 0.2 * Math.sin(elapsed * 0.7 + r.phase)) * (0.12 + 0.88 * dayFactor);
    }

    // Hạt lơ lửng: trôi rất chậm quanh vị trí gốc
    const arr = particleGeo.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr[i * 3] = particleBase[i * 3] + Math.sin(elapsed * 0.11 + particleSeed[i] * 2) * 0.2;
      arr[i * 3 + 1] = particleBase[i * 3 + 1] + Math.sin(elapsed * 0.3 + particleSeed[i]) * 0.15;
      arr[i * 3 + 2] = particleBase[i * 3 + 2] + Math.cos(elapsed * 0.09 + particleSeed[i]) * 0.2;
    }
    particleGeo.attributes.position.needsUpdate = true;
  }

  function setSandColor(hex) {
    sandMat.color.set(hex);
  }

  return { group, update, decorGroup, sandMat, waterMat, setSandColor };
}
