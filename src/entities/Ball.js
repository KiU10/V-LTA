import * as THREE from 'three';
import { loadGLB } from '../assets/assetLoader.js';

export class Ball {
  constructor(scene, physics, rapier) {
    this.scene = scene;
    this.physics = physics;
    this.rapier = rapier;
    this.owner = null;
    this.airTime = 0;
    this.releaseGrace = 0;
    this.stuckTime = 0;
    const texture = this.createFootballTexture();
    this.mesh = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(.34, 32, 24),
      new THREE.MeshStandardMaterial({ map: texture, roughness: .32, metalness: .02 })
    );
    shell.castShadow = true;
    shell.receiveShadow = true;
    this.mesh.add(shell);
    const seams = new THREE.Mesh(
      new THREE.IcosahedronGeometry(.345, 2),
      new THREE.MeshBasicMaterial({ color: 0x17131f, wireframe: true, transparent: true, opacity: .12 })
    );
    this.mesh.add(seams);
    this.trail = new THREE.Mesh(
      new THREE.SphereGeometry(.38, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xc7ff3d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    this.mesh.add(this.trail);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
    this.installUploadedModel();
  }

  installUploadedModel() {
    loadGLB('/models/dirty-soccer-ball.glb').then(({ scene }) => {
      scene.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(scene);
      const size = bounds.getSize(new THREE.Vector3());
      const scale = .68 / Math.max(size.x, size.y, size.z);
      scene.scale.setScalar(scale);
      scene.position.set(0, 0, 0);
      scene.traverse((item) => {
        if (item.isMesh) {
          item.castShadow = true;
          item.receiveShadow = true;
        }
      });
      this.mesh.children[0].visible = false;
      if (this.mesh.children[1]) this.mesh.children[1].visible = false;
      this.mesh.add(scene);
    }).catch((error) => {
      console.warn('Uploaded football model unavailable; keeping procedural fallback.', error);
    });
  }

  createFootballTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const context = canvas.getContext('2d');
    context.fillStyle = '#f4f1df';
    context.fillRect(0, 0, 512, 512);
    context.fillStyle = '#20202a';
    const pentagon = (cx, cy, radius) => {
      context.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + i * Math.PI * 2 / 5;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        i === 0 ? context.moveTo(x, y) : context.lineTo(x, y);
      }
      context.closePath();
      context.fill();
    };
    [[256,256,54],[75,75,42],[437,75,42],[75,437,42],[437,437,42],[256,20,34],[256,492,34],[20,256,34],[492,256,34]]
      .forEach(([x,y,r]) => pentagon(x,y,r));
    context.strokeStyle = '#a9a79d';
    context.globalAlpha = .42;
    context.lineWidth = 3;
    for (let i = 0; i < 512; i += 64) {
      context.beginPath();
      context.moveTo(i, 0);
      context.lineTo(i + 100, 512);
      context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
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
    this.stuckTime = 0;
    if (this.body) {
      this.body.setTranslation({ x: 0, y: .34, z: 0 }, true);
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    } else {
      this.mesh.position.set(0, .34, 0);
    }
  }

  attach(owner) {
    this.owner = owner;
    this.releaseGrace = 0;
    const forward = new THREE.Vector3(
      Math.sin(owner.group.rotation.y),
      0,
      Math.cos(owner.group.rotation.y)
    );
    const position = owner.group.position.clone().add(forward.multiplyScalar(.88));
    position.y = .34;
    if (this.body) {
      this.body.setTranslation({ x: position.x, y: position.y, z: position.z }, true);
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    } else {
      this.mesh.position.copy(position);
    }
  }

  update(dt) {
    this.releaseGrace = Math.max(0, this.releaseGrace - dt);
    if (this.body) {
      const p = this.body.translation();
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z) ||
          p.y < -1 || p.y > 12 || Math.abs(p.x) > 16 || Math.abs(p.z) > 10) {
        this.reset();
        return;
      }
    }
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
      const rotation = this.body.rotation();
      this.mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      const velocity = this.body.linvel();
      const speed = Math.hypot(velocity.x, velocity.z);
      if (!this.owner && speed < .18 && p.y < .5) {
        this.stuckTime += dt;
        if (this.stuckTime > 7) this.reset();
      } else {
        this.stuckTime = Math.max(0, this.stuckTime - dt);
      }
      this.trail.material.opacity = THREE.MathUtils.lerp(
        this.trail.material.opacity,
        this.owner ? 0 : THREE.MathUtils.clamp(speed / 28, 0, .28),
        .12
      );
    }
  }

  release() {
    this.owner = null;
    this.releaseGrace = .45;
  }

  pass(from, to, yaw) {
    this.owner = null;
    this.releaseGrace = .55;
    const target = to.group.position.clone();
    target.y = .45;
    const fromPosition = from.group.position.clone();
    const direction = target.sub(fromPosition);
    direction.y = Math.min(.8, direction.length() * .06);
    direction.normalize();
    const speed = 9;
    this.applyImpulse(direction.multiplyScalar(speed), 1);
  }

  shoot(from, yaw, power) {
    this.owner = null;
    this.releaseGrace = .55;
    const direction = new THREE.Vector3(-Math.sin(yaw), .18 + power * .18, -Math.cos(yaw));
    direction.normalize();
    this.applyImpulse(direction.multiplyScalar(10 + power * 12), 1);
  }

  aiKick(from, target, power = 8) {
    this.owner = null;
    this.releaseGrace = .55;
    const origin = from.group.position.clone();
    const direction = target.clone().sub(origin);
    direction.y = .5;
    direction.normalize();
    this.applyImpulse(direction.multiplyScalar(power), .8);
  }

  applyImpulse(direction, verticalScale = 1) {
    if (!this.body) return;
    const speedScale = Math.hypot(direction.x, direction.z) || 1;
    const normalizedX = direction.x / speedScale;
    const normalizedZ = direction.z / speedScale;
    this.body.setLinvel({
      x: direction.x * verticalScale,
      y: THREE.MathUtils.clamp(direction.y * 3.5 + 1.2, 1.2, 5),
      z: direction.z * verticalScale
    }, true);
    this.body.setAngvel({
      x: normalizedZ * 10,
      y: normalizedX * 1.8,
      z: -normalizedX * 10
    }, true);
  }
}
