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

function makePlant(x, z, h) {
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

function makeRock(x, z, s) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(s, 0),
    new THREE.MeshStandardMaterial({ color: 0x7d8590, roughness: 1, flatShading: true })
  );
  rock.position.set(x, 0.25 + s * 0.4, z);
  rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  return rock;
}

// Tạo toàn bộ bể cá: kính, nước, cát, cây, đá, bong bóng.
// Trả về { group, update(dt) } — gọi update mỗi frame để bong bóng bay lên.
export function createTank(scene) {
  const group = new THREE.Group();

  // --- Nước (khối trong mờ xanh nhạt) ---
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(TANK.width, TANK.height, TANK.depth),
    new THREE.MeshPhysicalMaterial({
      color: 0x3d9bc4,
      transparent: true,
      opacity: 0.12,
      roughness: 0.15,
      side: THREE.BackSide,
      depthWrite: false,
    })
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
  const sand = new THREE.Mesh(
    new THREE.BoxGeometry(TANK.width, 0.5, TANK.depth),
    new THREE.MeshStandardMaterial({ color: 0xe0c98f, roughness: 1 })
  );
  sand.position.y = 0.25;
  group.add(sand);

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

  return { group, update };
}
