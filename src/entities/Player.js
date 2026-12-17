import * as THREE from 'three';
import { loadGLB } from '../assets/assetLoader.js';

export class Player {
  constructor(scene, position, color, team, number, isGoalkeeper = false) {
    this.team = team;
    this.number = number;
    this.isGoalkeeper = isGoalkeeper;
    this.controlled = false;
    this.group = new THREE.Group();
    this.group.position.set(...position);
    this.group.rotation.y = team === 'lime' ? Math.PI / 2 : -Math.PI / 2;
    this.velocity = new THREE.Vector3();
    this.basePosition = this.group.position.clone();
    this.skillTime = 0;
    this.tackleTime = 0;
    this.skillType = 0;
    this.animTime = 0;
    this.createModel(color);
    this.installUploadedModel();
    scene.add(this.group);
  }

  createModel(color) {
    const skinTones = [0x6f4232, 0x9a694d, 0xb98260, 0x50372f];
    const skin = new THREE.MeshStandardMaterial({ color: skinTones[this.number % skinTones.length], roughness: 0.72 });
    const kit = new THREE.MeshStandardMaterial({ color, roughness: 0.48 });
    const trim = new THREE.MeshStandardMaterial({ color: this.team === 'lime' ? 0x17131f : 0xf1edf8, roughness: .55 });
    const shorts = new THREE.MeshStandardMaterial({ color: this.team === 'lime' ? 0x17131f : 0x252033, roughness: .7 });
    const boot = new THREE.MeshStandardMaterial({ color: this.team === 'lime' ? 0xdfff62 : 0xb89aff, roughness:.38, metalness:.12 });

    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(.38, .66, 5, 10), kit);
    this.torso.scale.set(1, 1, .78);
    this.torso.position.y = 1.32;
    this.torso.castShadow = true;
    this.group.add(this.torso);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(.31, .035, 6, 16), trim);
    collar.position.y = 1.76;
    collar.rotation.x = Math.PI / 2;
    this.group.add(collar);

    const head = new THREE.Mesh(new THREE.SphereGeometry(.29, 16, 12), skin);
    head.position.y = 2.12;
    head.scale.set(.92, 1.08, .92);
    head.castShadow = true;
    this.group.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(.295, 12, 8, 0, Math.PI * 2, 0, Math.PI * .48),
      new THREE.MeshStandardMaterial({ color: 0x17131f, roughness:.85 })
    );
    hair.position.y = 2.22;
    hair.castShadow = true;
    this.group.add(hair);

    this.leftLeg = this.createLimb(.14, .62, shorts);
    this.rightLeg = this.createLimb(.14, .62, shorts);
    this.leftLeg.position.set(-.23, .38, 0);
    this.rightLeg.position.set(.23, .38, 0);
    this.group.add(this.leftLeg, this.rightLeg);

    this.leftArm = this.createLimb(.105, .58, kit);
    this.rightArm = this.createLimb(.105, .58, kit);
    this.leftArm.position.set(-.52, 1.32, 0);
    this.rightArm.position.set(.52, 1.32, 0);
    this.group.add(this.leftArm, this.rightArm);

    const numberCanvas = document.createElement('canvas');
    numberCanvas.width = numberCanvas.height = 128;
    const context = numberCanvas.getContext('2d');
    context.fillStyle = this.team === 'lime' ? '#17131f' : '#f1edf8';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '900 82px Arial';
    context.fillText(String(this.number + 7), 64, 68);
    const numberTexture = new THREE.CanvasTexture(numberCanvas);
    const jerseyMark = new THREE.Mesh(
      new THREE.PlaneGeometry(.38, .38),
      new THREE.MeshBasicMaterial({ map: numberTexture, transparent: true })
    );
    jerseyMark.position.set(0, 1.38, .335);
    this.group.add(jerseyMark);

    for (const side of [-1, 1]) {
      const bootMesh = new THREE.Mesh(new THREE.BoxGeometry(.28, .16, .48), boot);
      bootMesh.position.set(side * .23, .09, .11);
      bootMesh.castShadow = true;
      this.group.add(bootMesh);
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(.48, .54, 16),
      new THREE.MeshBasicMaterial({ color: this.team === 'lime' ? 0xc7ff3d : 0x8f6cff, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .025;
    ring.visible = false;
    this.selectionRing = ring;
    this.group.add(ring);
  }

  createLimb(radius, length, material) {
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 3, 6), material);
    limb.castShadow = true;
    return limb;
  }

  installUploadedModel() {
    loadGLB('/models/low-poly-soccer-player.glb').then(({ scene }) => {
      scene.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(scene);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      scene.scale.setScalar(2.25 / Math.max(size.y, size.x, size.z));
      scene.position.set(-center.x * scene.scale.x, -bounds.min.y * scene.scale.y, -center.z * scene.scale.z);
      scene.traverse((item) => {
        if (item.isMesh) {
          item.castShadow = true;
          item.receiveShadow = true;
        }
      });
      this.group.add(scene);
      for (const child of [...this.group.children]) {
        if (child !== scene && child !== this.selectionRing) child.visible = false;
      }
    }).catch((error) => {
      console.warn('Uploaded player model unavailable; keeping procedural fallback.', error);
    });
  }

  reset(x, y, z) {
    this.group.position.set(x, y, z);
    this.basePosition.copy(this.group.position);
    this.velocity.set(0, 0, 0);
  }

  move(inputX, inputY, yaw, sprinting, dt) {
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const direction = forward.multiplyScalar(inputY).add(right.multiplyScalar(inputX));
    if (direction.lengthSq() > 1) direction.normalize();
    const speed = sprinting ? 7.4 : 5.1;
    this.velocity.lerp(direction.multiplyScalar(speed), 1 - Math.exp(-9 * dt));
    this.group.position.addScaledVector(this.velocity, dt);
    this.constrain();
    if (direction.lengthSq() > .01) this.group.rotation.y = Math.atan2(this.velocity.x, this.velocity.z);
  }

  moveToward(target, speed, dt) {
    const direction = target.clone().sub(this.group.position);
    direction.y = 0;
    if (direction.length() > .15) {
      direction.normalize();
      this.velocity.lerp(direction.multiplyScalar(speed), 1 - Math.exp(-6 * dt));
      this.group.position.addScaledVector(this.velocity, dt);
      this.group.rotation.y = Math.atan2(direction.x, direction.z);
    } else {
      this.velocity.multiplyScalar(.82);
    }
    this.constrain();
  }

  constrain() {
    const inGoalOpening = Math.abs(this.group.position.z) < 3.25;
    const minX = inGoalOpening ? -12.55 : -12.2;
    const maxX = inGoalOpening ? 12.55 : 12.2;
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, minX, maxX);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -7.2, 7.2);
  }

  skill() {
    this.skillTime = 1.15;
    this.skillType = (this.skillType + 1) % 3;
  }

  tackle() {
    this.tackleTime = .55;
  }

  update(dt) {
    this.selectionRing.visible = this.controlled;
    this.animTime += dt * (this.velocity.length() > 1 ? 8 : 3);
    const moving = this.velocity.length();
    if (this.tackleTime > 0) {
      this.tackleTime -= dt;
      const phase = 1 - this.tackleTime / .55;
      this.torso.rotation.x = THREE.MathUtils.lerp(0, .85, Math.sin(phase * Math.PI));
      this.leftLeg.rotation.x = -Math.sin(phase * Math.PI) * 1.1;
      this.rightLeg.rotation.x = Math.sin(phase * Math.PI) * .7;
    } else if (this.skillTime > 0) {
      this.skillTime -= dt;
      const phase = 1 - this.skillTime / 1.15;
      this.group.rotation.y += (this.skillType === 0 ? 1 : this.skillType === 1 ? -1 : 1) * dt * 5;
      this.torso.rotation.z = Math.sin(phase * Math.PI * 2) * .18;
      this.leftLeg.rotation.x = Math.sin(phase * Math.PI * 4) * .5;
      this.rightLeg.rotation.x = -Math.sin(phase * Math.PI * 4) * .5;
    } else {
      this.torso.rotation.z = THREE.MathUtils.lerp(this.torso.rotation.z, 0, .15);
      const swing = Math.sin(this.animTime) * Math.min(moving * .15, .82);
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * .65;
      this.rightArm.rotation.x = swing * .65;
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, moving > 1 ? .04 : 0, .12);
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, moving > 1 ? Math.abs(Math.sin(this.animTime)) * .025 : 0, .22);
    }
  }
}
