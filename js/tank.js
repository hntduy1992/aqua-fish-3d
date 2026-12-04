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

// Danh mục trang trí bán ở cửa hàng (tab "Trang trí").
// unique = chỉ mua 1 lần; không unique = mua nhiều lần, tối đa `cap` cái.
export const DECOR_ITEMS = {
  plant:   { label: 'Cây thủy sinh', price: 20, cap: 10 },
  rock:    { label: 'Tảng đá lớn',   price: 25, cap: 10 },
  cave:    { label: 'Hang đá',       price: 40, unique: true },
  castle:  { label: 'Lâu đài mini',  price: 80, unique: true },
  sandPink:{ label: 'Nền cát hồng',  price: 50, unique: true, sandColor: 0xf0b7c8 },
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

// Dựng một món trang trí theo id trong DECOR_ITEMS (trừ 'sandPink' — món đó
// chỉ đổi màu cát, không có mô hình). Trả về Group đặt tại gốc; người gọi gán
// position.x / position.z rồi thêm vào decorGroup của bể.
export function buildDecoration(id) {
  switch (id) {
    case 'plant': return makePlant(0, 0, 1.0 + Math.random() * 0.5);
    case 'rock': return makeRock(0, 0, 0.8);
    case 'cave': return makeCave();
    case 'castle': return makeCastle();
    default: return null;
  }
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

  scene.add(group);

  function update(dt, elapsed) {
    for (const b of bubbles) {
      b.position.y += b.userData.speed * dt;
      b.position.x += Math.sin(elapsed * 2 + b.position.z * 3) * 0.08 * dt;
      if (b.position.y > TANK.height - 0.2) {
        b.position.y = 0.55;
        b.position.x = (Math.random() - 0.5) * (TANK.width - 1.5);
      }
    }
  }

  function setSandColor(hex) {
    sandMat.color.set(hex);
  }

  return { group, update, decorGroup, sandMat, waterMat, setSandColor };
}
