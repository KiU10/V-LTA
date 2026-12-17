import * as THREE from 'three';

function createFacadeTexture(baseColor, windowColor, accentColor, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 1024);

  ctx.fillStyle = 'rgba(20,18,24,.16)';
  for (let y = 0; y < 1024; y += 64) ctx.fillRect(0, y, 512, 4);
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 4, 1024);

  for (let floor = 1; floor < 8; floor++) {
    for (let column = 0; column < 4; column++) {
      const x = 45 + column * 118;
      const y = 70 + floor * 112;
      const lit = ((column + floor + seed) % 5) === 0;
      ctx.fillStyle = lit ? accentColor : windowColor;
      ctx.fillRect(x, y, 72, 82);
      ctx.fillStyle = 'rgba(12,11,16,.55)';
      ctx.fillRect(x + 34, y, 4, 82);
      ctx.fillRect(x, y + 39, 72, 4);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.fillRect(x - 6, y + 82, 84, 7);
    }
  }

  ctx.fillStyle = 'rgba(20,18,22,.38)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect((i * 79 + seed * 31) % 512, (i * 113 + seed * 17) % 1024, 2 + i % 5, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createPosterTexture(label, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8d1c1';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#17131f';
  ctx.fillRect(16, 16, 480, 224);
  ctx.fillStyle = color;
  ctx.font = 'italic 900 76px Arial';
  ctx.fillText(label, 42, 150);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, 464, 208);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createBuildings(scene) {
  const facadeColors = [
    ['#65564a', '#26303a', '#d4bc72'],
    ['#8a7467', '#202631', '#a5bd69'],
    ['#514c54', '#171a22', '#c0a16f'],
    ['#6d6861', '#252330', '#bda5ff']
  ];

  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const x = (-2.5 + (i % 4) * 7.2) * 1.15;
    const width = 5.4 + (i % 3) * .7;
    const height = 8 + (i % 4) * 2;
    const facade = facadeColors[i % facadeColors.length];
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 4.2),
      new THREE.MeshStandardMaterial({
        map: createFacadeTexture(facade[0], facade[1], facade[2], i),
        roughness: .88,
        metalness: .02
      })
    );
    building.position.set(x, height / 2 - 1.4, side * 17);
    building.receiveShadow = true;
    scene.add(building);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width + .25, .24, 4.45),
      new THREE.MeshStandardMaterial({ color: 0x29272c, roughness: .82 })
    );
    roof.position.set(x, height - 1.28, side * 17);
    scene.add(roof);
  }

  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const ctx = signCanvas.getContext('2d');
  ctx.fillStyle = '#17131f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#c7ff3d';
  ctx.font = 'italic 900 78px Arial';
  ctx.fillText('VØLTA', 36, 92);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.3),
    new THREE.MeshBasicMaterial({ map: signTexture, side: THREE.DoubleSide })
  );
  sign.position.set(0, 5.4, 14.55);
  sign.rotation.y = Math.PI;
  scene.add(sign);

  const graffiti = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 2.1),
    new THREE.MeshBasicMaterial({ map: createPosterTexture('URBAN 4X4', '#8f6cff'), transparent: true })
  );
  graffiti.position.set(-7.2, 3.4, -14.55);
  scene.add(graffiti);

  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.2),
    new THREE.MeshBasicMaterial({ map: createPosterTexture('PLAY', '#c7ff3d'), side: THREE.DoubleSide })
  );
  poster.position.set(7.5, 3.1, 14.55);
  poster.rotation.y = Math.PI;
  scene.add(poster);
}
