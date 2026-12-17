import * as THREE from 'three';

function createChainLinkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(190,198,196,.82)';
  ctx.lineWidth = 2;
  for (let i = -256; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCageFence(scene) {
  const railMaterial = new THREE.MeshStandardMaterial({
    color: 0x25272a, roughness: .34, metalness: .82
  });
  const rail = (width, height, depth, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), railMaterial);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  rail(26.4, .12, .12, 0, 4.5, -8);
  rail(26.4, .12, .12, 0, 4.5, 8);
  rail(.12, .12, 16.4, -13, 4.5, 0);
  rail(.12, .12, 16.4, 13, 4.5, 0);

  for (const x of [-13, -6.5, 0, 6.5, 13]) {
    rail(.09, 4.5, .09, x, 2.25, -8);
    rail(.09, 4.5, .09, x, 2.25, 8);
  }
  for (const z of [-8, -4, 0, 4, 8]) {
    rail(.09, 4.5, .09, -13, 2.25, z);
    rail(.09, 4.5, .09, 13, 2.25, z);
  }

  rail(.16, 4.5, .16, -13, 2.25, -8);
  rail(.16, 4.5, .16, -13, 2.25, 8);
  rail(.16, 4.5, .16, 13, 2.25, -8);
  rail(.16, 4.5, .16, 13, 2.25, 8);

  const chainTexture = createChainLinkTexture();
  const fenceMaterial = new THREE.MeshStandardMaterial({
    map: chainTexture,
    alphaMap: chainTexture,
    transparent: true,
    opacity: .65,
    side: THREE.DoubleSide,
    color: 0x87918f,
    roughness: .5,
    metalness: .4,
    depthWrite: false
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.5), fenceMaterial);
  back.position.set(0, 2.25, -7.94);
  scene.add(back);
  const front = back.clone();
  front.position.z = 7.94;
  front.rotation.y = Math.PI;
  scene.add(front);

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), fenceMaterial);
    wall.position.set(side * 12.94, 2.25, 0);
    wall.rotation.y = side * Math.PI / 2;
    scene.add(wall);
  }
}
