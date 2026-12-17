import * as THREE from 'three';

export function createArenaLighting(scene) {
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x29282d, roughness: .45, metalness: .75 });
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe6b0, emissive: 0xffc36a, emissiveIntensity: 2.2, roughness: .25
  });

  for (const x of [-11.2, 11.2]) {
    for (const z of [-6.9, 6.9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.065, .11, 7.2, 10), poleMaterial);
      pole.position.set(x, 3.6, z);
      scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.25, .08, .08), poleMaterial);
      arm.position.set(x > 0 ? x - .45 : x + .45, 7.05, z);
      scene.add(arm);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.55, .22, 1.05), lampMaterial);
      lamp.position.set(x > 0 ? x - .9 : x + .9, 6.95, z);
      lamp.rotation.z = x > 0 ? -.12 : .12;
      scene.add(lamp);

      const light = new THREE.PointLight(0xffc978, 9, 13, 2);
      light.position.set(lamp.position.x, 6.72, z);
      scene.add(light);
    }
  }
}
