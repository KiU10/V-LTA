import * as THREE from 'three';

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
    this.skillType = 0;
    this.animTime = 0;
    this.createModel(color);
    scene.add(this.group);
  }

  createModel(color) {
    const skin = new THREE.MeshStandardMaterial({ color: 0x8d5b45, roughness: 0.75 });
    const kit = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x17131f, roughness: 0.8 });

    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(.42, .72, 4, 8), kit);
    this.torso.position.y = 1.25;
    this.torso.castShadow = true;
    this.group.add(this.torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), skin);
    head.position.y = 2.05;
    head.castShadow = true;
    this.group.add(head);

    this.leftLeg = this.createLimb(.15, .78, dark);
    this.rightLeg = this.createLimb(.15, .78, dark);
    this.leftLeg.position.set(-.22, .42, 0);
    this.rightLeg.position.set(.22, .42, 0);
    this.group.add(this.leftLeg, this.rightLeg);

    this.leftArm = this.createLimb(.11, .65, skin);
    this.rightArm = this.createLimb(.11, .65, skin);
    this.leftArm.position.set(-.58, 1.35, 0);
    this.rightArm.position.set(.58, 1.35, 0);
    this.group.add(this.leftArm, this.rightArm);

    const jerseyMark = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .02, 12), dark);
    jerseyMark.position.set(0, 1.42, .43);
    jerseyMark.rotation.x = Math.PI / 2;
    this.group.add(jerseyMark);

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
    const speed = sprinting ? 6.2 : 4.1;
    this.velocity.lerp(direction.multiplyScalar(speed), 1 - Math.exp(-12 * dt));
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
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -12.2, 12.2);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -7.2, 7.2);
  }

  skill() {
    this.skillTime = 1.15;
    this.skillType = (this.skillType + 1) % 3;
  }

  update(dt) {
    this.selectionRing.visible = this.controlled;
    this.animTime += dt * (this.velocity.length() > 1 ? 8 : 3);
    const moving = this.velocity.length();
    if (this.skillTime > 0) {
      this.skillTime -= dt;
      const phase = 1 - this.skillTime / 1.15;
      this.group.rotation.y += (this.skillType === 0 ? 1 : this.skillType === 1 ? -1 : 1) * dt * 5;
      this.torso.rotation.z = Math.sin(phase * Math.PI * 2) * .18;
      this.leftLeg.rotation.x = Math.sin(phase * Math.PI * 4) * .5;
      this.rightLeg.rotation.x = -Math.sin(phase * Math.PI * 4) * .5;
    } else {
      this.torso.rotation.z = THREE.MathUtils.lerp(this.torso.rotation.z, 0, .15);
      const swing = Math.sin(this.animTime) * Math.min(moving * .12, .75);
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * .65;
      this.rightArm.rotation.x = swing * .65;
    }
  }
}
