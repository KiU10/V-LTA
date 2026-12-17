import * as THREE from 'three';

export class Ball {
  constructor(scene, physics, rapier) {
    this.scene = scene;
    this.physics = physics;
    this.rapier = rapier;
    this.owner = null;
    this.airTime = 0;
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(.34, 18, 12),
      new THREE.MeshStandardMaterial({ color: 0xf3eedf, roughness: .45, metalness: .05 })
    );
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  createPhysics() {
    const desc = this.rapier.RigidBodyDesc.dynamic()
      .setTranslation(0, .34, 0)
      .setLinearDamping(.18)
      .setAngularDamping(.12)
      .setCanSleep(false);
    this.body = this.physics.createRigidBody(desc);
    const collider = this.rapier.ColliderDesc.ball(.34)
      .setFriction(.72)
      .setRestitution(.62)
      .setActiveEvents(this.rapier.ActiveEvents.COLLISION_EVENTS);
    this.physics.createCollider(collider, this.body);
  }

  initialize() {
    this.createPhysics();
  }

  position() {
    if (this.body) {
      const p = this.body.translation();
      return new THREE.Vector3(p.x, p.y, p.z);
    }
    return this.mesh.position;
  }

  reset() {
    this.owner = null;
    if (this.body) {
      this.body.setTranslation({ x: 0, y: .34, z: 0 }, true);
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    } else {
      this.mesh.position.set(0, .34, 0);
    }
  }

  update(dt) {
    if (this.owner) {
      const forward = new THREE.Vector3(Math.sin(this.owner.group.rotation.y), 0, Math.cos(this.owner.group.rotation.y));
      const target = this.owner.group.position.clone().add(forward.multiplyScalar(.88));
      target.y = .34;
      if (this.body) {
        const p = this.body.translation();
        this.body.setLinvel({
          x: (target.x - p.x) * 12,
          y: (target.y - p.y) * 12,
          z: (target.z - p.z) * 12
        }, true);
      } else {
        this.mesh.position.lerp(target, 0.45);
      }
    }
    if (this.body) {
      const p = this.body.translation();
      this.mesh.position.set(p.x, p.y, p.z);
      this.mesh.rotation.x += this.body.linvel().z * dt * .35;
      this.mesh.rotation.z -= this.body.linvel().x * dt * .35;
    }
  }

  release() {
    this.owner = null;
  }

  pass(from, to, yaw) {
    this.owner = null;
    const target = to.group.position.clone();
    target.y = .45;
    const fromPosition = from.group.position.clone();
    const direction = target.sub(fromPosition);
    direction.y = Math.min(.8, direction.length() * .06);
    direction.normalize();
    const speed = 9;
    this.applyImpulse(direction.multiplyScalar(speed), .8);
  }

  shoot(from, yaw, power) {
    this.owner = null;
    const direction = new THREE.Vector3(-Math.sin(yaw), .18 + power * .18, -Math.cos(yaw));
    direction.normalize();
    this.applyImpulse(direction.multiplyScalar(10 + power * 12), 1);
  }

  aiKick(from, target, power = 8) {
    this.owner = null;
    const origin = from.group.position.clone();
    const direction = target.clone().sub(origin);
    direction.y = .5;
    direction.normalize();
    this.applyImpulse(direction.multiplyScalar(power), .8);
  }

  applyImpulse(direction, verticalScale = 1) {
    if (!this.body) return;
    const velocity = this.body.linvel();
    this.body.setLinvel({
      x: direction.x * verticalScale,
      y: direction.y * 8,
      z: direction.z * verticalScale
    }, true);
  }
}
