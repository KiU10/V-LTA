import * as THREE from 'three';

export class Court {
  constructor(scene, physics, rapier) {
    this.scene = scene;
    this.physics = physics;
    this.rapier = rapier;
    this.createCourt();
  }

  createCourt() {
    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 16),
      new THREE.MeshStandardMaterial({ color: 0x37343a, roughness: .92 })
    );
    surface.rotation.x = -Math.PI / 2;
    surface.receiveShadow = true;
    this.scene.add(surface);

    const seamMaterial = new THREE.LineBasicMaterial({ color: 0x25232a, transparent:true, opacity:.32 });
    for (let x = -10; x <= 10; x += 4) {
      const points = [new THREE.Vector3(x, .003, -8), new THREE.Vector3(x, .003, 8)];
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), seamMaterial));
    }
    for (let z = -6; z <= 6; z += 4) {
      const points = [new THREE.Vector3(-13, .003, z), new THREE.Vector3(13, .003, z)];
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), seamMaterial));
    }

    const floorBody = this.physics.createRigidBody(this.rapier.RigidBodyDesc.fixed());
    this.physics.createCollider(this.rapier.ColliderDesc.cuboid(13, .15, 8).setTranslation(0, -.15, 0), floorBody);

    this.createMarkings();
    this.createWalls();
    this.createGoals();
    this.createFloodlights();
    this.createBuildings();
  }

  createMarkings() {
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xe9e3dc });
    const line = (width, depth, x, z) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), lineMaterial);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, .012, z);
      this.scene.add(mesh);
    };
    line(.12, 16, -12.8, 0);
    line(.12, 16, 12.8, 0);
    line(26, .12, 0, -7.8);
    line(26, .12, 0, 7.8);
    line(.12, 15.6, 0, 0);

    const center = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.62, 32),
      new THREE.MeshBasicMaterial({ color: 0xe9e3dc, side: THREE.DoubleSide })
    );
    center.rotation.x = -Math.PI / 2;
    center.position.y = .014;
    this.scene.add(center);

    for (const side of [-1, 1]) {
      const penalty = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 7.6),
        new THREE.MeshBasicMaterial({ color: 0xc7ff3d, transparent: true, opacity: .06, side: THREE.DoubleSide })
      );
      penalty.rotation.x = -Math.PI / 2;
      penalty.position.set(side * 10.9, .015, 0);
      this.scene.add(penalty);
    }
  }

  createWalls() {
    const cageMaterial = new THREE.MeshStandardMaterial({
      color: 0x1d2022, roughness: .35, metalness: .75
    });
    const rail = (w, h, d, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cageMaterial);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return mesh;
    };
    rail(26, .12, .12, 0, 4.5, -8);
    rail(26, .12, .12, 0, 4.5, 8);
    rail(.12, .12, 16, -13, 4.5, 0);
    rail(.12, .12, 16, 13, 4.5, 0);
    rail(.12, 4.5, .12, -13, 2.25, -8);
    rail(.12, 4.5, .12, -13, 2.25, 8);
    rail(.12, 4.5, .12, 13, 2.25, -8);
    rail(.12, 4.5, .12, 13, 2.25, 8);

    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 4.5, 26, 9),
      new THREE.MeshBasicMaterial({ color: 0x6d7475, wireframe: true, transparent: true, opacity: .32 })
    );
    net.position.set(0, 2.25, -8);
    this.scene.add(net);
    const netBack = net.clone();
    netBack.position.z = 8;
    this.scene.add(netBack);

    for (const x of [-13, -6.5, 0, 6.5, 13]) {
      rail(.09, 4.5, .09, x, 2.25, -8);
      rail(.09, 4.5, .09, x, 2.25, 8);
    }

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
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0xf3f0df, roughness: .3, metalness: .5 });
    for (const side of [-1, 1]) {
      const x = side * 13;
      const postA = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 2.8, 12), postMaterial);
      const postB = postA.clone();
      postA.position.set(x, 1.4, -3);
      postB.position.set(x, 1.4, 3);
      postA.castShadow = postB.castShadow = true;
      this.scene.add(postA, postB);
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 6, 12), postMaterial);
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(x, 2.8, 0);
      crossbar.castShadow = true;
      this.scene.add(crossbar);

      const net = new THREE.Mesh(
        new THREE.PlaneGeometry(1.8, 2.8, 5, 8),
        new THREE.MeshBasicMaterial({ color: 0xbfc6c5, wireframe: true, transparent: true, opacity: .45, side: THREE.DoubleSide })
      );
      net.position.set(x - side * .9, 1.4, 0);
      net.rotation.y = Math.PI / 2;
      this.scene.add(net);

      const goalBody = this.physics.createRigidBody(this.rapier.RigidBodyDesc.fixed());
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.1, 1.4, .1).setTranslation(x, 1.4, -3), goalBody);
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.1, 1.4, .1).setTranslation(x, 1.4, 3), goalBody);
      this.physics.createCollider(this.rapier.ColliderDesc.cuboid(.1, .1, 3).setTranslation(x, 2.8, 0), goalBody);
    }
  }

  createFloodlights() {
    const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x25252b, roughness:.5, metalness:.7 });
    const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xeee4ff, emissive: 0xaaa1ff, emissiveIntensity: 1.2 });
    for (const x of [-11, 11]) {
      for (const z of [-6.8, 6.8]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, 7, 8), poleMaterial);
        pole.position.set(x, 3.5, z);
        this.scene.add(pole);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, .25, .45), lampMaterial);
        lamp.position.set(x, 7, z);
        this.scene.add(lamp);
        const light = new THREE.PointLight(0xded5ff, 10, 14, 2);
        light.position.set(x, 6.8, z);
        this.scene.add(light);
      }
    }
  }

  createBuildings() {
    const colors = [0x25212b, 0x31263a, 0x1e2630, 0x302c22];
    for (let i = 0; i < 12; i++) {
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(3 + (i % 3), 5 + (i % 4) * 2, 3),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: .9 })
      );
      const side = i % 2 ? 1 : -1;
      building.position.set((i - 5.5) * 4, building.geometry.parameters.height / 2 - 1, side * 16);
      this.scene.add(building);
    }

    const graffiti = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 2),
      new THREE.MeshBasicMaterial({ color: 0x8f6cff, transparent: true, opacity: .52 })
    );
    graffiti.position.set(0, 3, -8.06);
    this.scene.add(graffiti);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const context = signCanvas.getContext('2d');
    context.fillStyle = '#17131f';
    context.fillRect(0, 0, 512, 128);
    context.fillStyle = '#c7ff3d';
    context.font = 'italic 900 78px Arial';
    context.fillText('VØLTA', 36, 92);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 1.25),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas), side: THREE.DoubleSide })
    );
    sign.position.set(0, 5.15, 8.05);
    sign.rotation.y = Math.PI;
    this.scene.add(sign);

    const benchMaterial = new THREE.MeshStandardMaterial({ color:0x433b32, roughness:.82 });
    for (const z of [-6.6, 6.6]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, .16, .55), benchMaterial);
      bench.position.set(-9.8, .55, z);
      bench.castShadow = true;
      this.scene.add(bench);
      for (const x of [-11, -8.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(.12, .5, .12), benchMaterial);
        leg.position.set(x, .25, z);
        this.scene.add(leg);
      }
    }

    const crateMaterial = new THREE.MeshStandardMaterial({ color:0x5a3d2d, roughness:.9 });
    for (const [x,z] of [[10.8,-6.9],[11.7,6.9]]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.8), crateMaterial);
      crate.position.set(x,.4,z);
      crate.rotation.y = x * .08;
      crate.castShadow = true;
      this.scene.add(crate);
    }
  }
}
