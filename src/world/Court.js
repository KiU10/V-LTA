import * as THREE from 'three';
import { createArenaSurface, createCourtMarkings } from '../environment/arena.js';
import { createBuildings } from '../environment/buildings.js';
import { createProps } from '../environment/props.js';
import { createCageFence } from '../environment/fences.js';
import { createArenaLighting } from '../environment/lighting.js';
import { ASSET_LIMITATIONS } from '../assets/assetLoader.js';

export class Court {
  constructor(scene, physics, rapier) {
    this.scene = scene;
    this.physics = physics;
    this.rapier = rapier;
    this.createCourt();
  }

  createCourt() {
    createArenaSurface(this.scene);
    createCourtMarkings(this.scene);

    const floorBody = this.physics.createRigidBody(this.rapier.RigidBodyDesc.fixed());
    this.physics.createCollider(this.rapier.ColliderDesc.cuboid(13, .15, 8).setTranslation(0, -.15, 0), floorBody);

    this.createWalls();
    this.createGoals();
    createArenaLighting(this.scene);
    createBuildings(this.scene);
    createProps(this.scene);
    this.assetLimitations = ASSET_LIMITATIONS;
  }

  createWalls() {
    createCageFence(this.scene);

    for (const side of [-1, 1]) {
      const wallBody = this.physics.createRigidBody(this.rapier.RigidBodyDesc.fixed());
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.12, 2.25, 2.4).setTranslation(side * 13.15, 2.25, -5.6), wallBody);
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.12, 2.25, 2.4).setTranslation(side * 13.15, 2.25, 5.6), wallBody);
    }

    for (const side of [-1, 1]) {
      const wallBody = this.physics.createRigidBody(this.rapier.RigidBodyDesc.fixed());
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(13, 2.25, .12).setTranslation(0, 2.25, side * 8.12), wallBody);
    }
  }

  createGoals() {
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0xf7f5ea, roughness: .25, metalness: .62 });
    const netMaterial = new THREE.LineBasicMaterial({ color: 0xd8deda, transparent: true, opacity: .72 });
    for (const side of [-1, 1]) {
      const x = side * 13;
      const postA = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, 2.55, 14), postMaterial);
      const postB = postA.clone();
      postA.position.set(x, 1.275, -2.8);
      postB.position.set(x, 1.275, 2.8);
      postA.castShadow = postB.castShadow = true;
      this.scene.add(postA, postB);
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, 5.6, 14), postMaterial);
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(x, 2.55, 0);
      crossbar.castShadow = true;
      this.scene.add(crossbar);

      const netDepth = 1.35;
      // The goal net extends behind the goal line, outside the court.
      const backX = x + side * netDepth;
      const points = [];
      for (let z = -2.8; z <= 2.8 + .001; z += .35) {
        points.push(new THREE.Vector3(x, .02, z), new THREE.Vector3(backX, .02, z));
        points.push(new THREE.Vector3(x, 2.55, z), new THREE.Vector3(backX, 2.55, z));
      }
      for (let y = .35; y <= 2.55; y += .35) {
        points.push(new THREE.Vector3(backX, y, -2.8), new THREE.Vector3(backX, y, 2.8));
        points.push(new THREE.Vector3(x, y, -2.8), new THREE.Vector3(x, y, 2.8));
      }
      for (const z of [-2.8, 2.8]) {
        points.push(new THREE.Vector3(x, .02, z), new THREE.Vector3(backX, .02, z));
        points.push(new THREE.Vector3(x, 2.55, z), new THREE.Vector3(backX, 2.55, z));
      }
      const netGeometry = new THREE.BufferGeometry().setFromPoints(points);
      this.scene.add(new THREE.LineSegments(netGeometry, netMaterial));

      const goalBody = this.physics.createRigidBody(this.rapier.RigidBodyDesc.fixed());
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.075, 1.275, .075).setTranslation(x, 1.275, -2.8), goalBody);
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.075, 1.275, .075).setTranslation(x, 1.275, 2.8), goalBody);
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.075, .075, 2.8).setTranslation(x, 2.55, 0), goalBody);
    }
  }
}
