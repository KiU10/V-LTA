import * as THREE from 'three';

export function createProps(scene) {
  const benchWood = new THREE.MeshStandardMaterial({ color: 0x5a4938, roughness: .76 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: .36, metalness: .7 });

  for (const z of [-6.65, 6.65]) {
    const bench = new THREE.Group();
    bench.position.set(-9.8, 0, z);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.2, .14, .58), benchWood);
    seat.position.y = .48;
    bench.add(seat);
    for (const x of [-1.25, 1.25]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(.12, .45, .12), metal);
      leg.position.set(x, .23, 0);
      bench.add(leg);
    }
    bench.traverse((item) => { if (item.isMesh) item.castShadow = true; });
    scene.add(bench);
  }

  const binMaterial = new THREE.MeshStandardMaterial({ color: 0x385349, roughness: .55, metalness: .28 });
  for (const [x, z] of [[10.7, -6.8], [11.6, 6.8], [-10.8, 8.9]]) {
    const bin = new THREE.Group();
    bin.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.34, .38, .95, 12), binMaterial);
    body.position.y = .48;
    bin.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(.39, .39, .08, 12), metal);
    lid.position.y = .98;
    bin.add(lid);
    bin.traverse((item) => { if (item.isMesh) item.castShadow = true; });
    scene.add(bin);
  }

  const barrierMaterial = new THREE.MeshStandardMaterial({ color: 0xd1c8ac, roughness: .82 });
  for (const [x, z, rotation] of [[9.8, -8.9, .08], [-9.8, 8.9, -.08]]) {
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(2.6, .65, .22), barrierMaterial);
    barrier.position.set(x, .32, z);
    barrier.rotation.y = rotation;
    barrier.castShadow = true;
    scene.add(barrier);

    for (const offset of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(.18, .28, .7), metal);
      foot.position.set(x + offset * 1.05, .14, z);
      foot.rotation.y = rotation;
      scene.add(foot);
    }
  }

  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0x4f3b2d, roughness: .88 });
  for (const [x, z] of [[10.9, -5.8], [11.8, 5.8]]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(.75, .75, .75), crateMaterial);
    crate.position.set(x, .375, z);
    crate.rotation.y = x * .08;
    crate.castShadow = true;
    scene.add(crate);
  }
}
