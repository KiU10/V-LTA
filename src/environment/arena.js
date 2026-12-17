import * as THREE from 'three';

function createConcreteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#49474a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    const shade = 68 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgba(${shade},${shade},${shade + 2},${0.025 + Math.random() * .04})`;
    const size = 1 + Math.random() * 5;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, size, size);
  }

  ctx.strokeStyle = 'rgba(24,24,27,.44)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 5; j++) {
      x += (Math.random() - .5) * 70;
      y += (Math.random() - .5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(19,18,20,.12)';
  ctx.beginPath();
  ctx.ellipse(390, 330, 85, 24, -.35, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createArenaSurface(scene) {
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 16),
    new THREE.MeshStandardMaterial({ map: createConcreteTexture(), color: 0x77747a, roughness: .92, metalness: .02 })
  );
  surface.rotation.x = -Math.PI / 2;
  surface.receiveShadow = true;
  scene.add(surface);

  const expansionMaterial = new THREE.LineBasicMaterial({ color: 0x25242a, transparent: true, opacity: .34 });
  for (let x = -10; x <= 10; x += 4) {
    const points = [new THREE.Vector3(x, .006, -8), new THREE.Vector3(x, .006, 8)];
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), expansionMaterial));
  }
  for (let z = -6; z <= 6; z += 4) {
    const points = [new THREE.Vector3(-13, .006, z), new THREE.Vector3(13, .006, z)];
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), expansionMaterial));
  }
}

export function createCourtMarkings(scene) {
  const lineMaterial = new THREE.MeshStandardMaterial({
    color: 0xeeeae0, roughness: .7, transparent: true, opacity: .92
  });
  const limePaint = new THREE.MeshBasicMaterial({
    color: 0xc7ff3d, transparent: true, opacity: .075, depthWrite: false
  });
  const line = (width, depth, x, z) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), lineMaterial);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, .018, z);
    scene.add(mesh);
  };

  line(.12, 15.6, -12.8, 0);
  line(.12, 15.6, 12.8, 0);
  line(25.6, .12, 0, -7.8);
  line(25.6, .12, 0, 7.8);
  line(.12, 15.6, 0, 0);

  const center = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.56, 48), lineMaterial);
  center.rotation.x = -Math.PI / 2;
  center.position.y = .019;
  scene.add(center);

  for (const side of [-1, 1]) {
    line(3.8, .12, side * 10.9, -3.8);
    line(3.8, .12, side * 10.9, 3.8);
    line(.12, 7.6, side * 12.8, 0);
    line(.12, 7.6, side * 9, 0);

    const penalty = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 7.6), limePaint);
    penalty.rotation.x = -Math.PI / 2;
    penalty.position.set(side * 10.9, .02, 0);
    scene.add(penalty);
  }
}
