import * as THREE from 'three';

export class CameraSystem {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.yaw = -Math.PI / 2;
    this.pitch = 0;
    this.skillState = { active: false, time: 0, duration: 1.15 };
    this.shake = 0;
  }

  impact(amount = .05) {
    this.shake = Math.max(this.shake, amount);
  }

  skill(player) {
    this.skillState.active = true;
    this.skillState.time = 0;
  }

  update(dt, player, ball, look) {
    this.yaw -= look.x * .0022;
    this.pitch -= look.y * .0022;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -.55, .65);

    if (this.skillState.active) {
      this.skillState.time += dt;
      const phase = THREE.MathUtils.clamp(this.skillState.time / this.skillState.duration, 0, 1);
      const start = player.group.position.clone();
      const backward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).multiplyScalar(-2.8);
      const side = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(1.4);
      const thirdPosition = start.clone().add(backward).add(side).add(new THREE.Vector3(0, 2.35, 0));
      const firstPosition = start.clone().add(new THREE.Vector3(0, 1.72, 0));
      let desired;
      let fov;
      if (phase < .22) {
        const t = THREE.MathUtils.smoothstep(phase / .22, 0, 1);
        desired = firstPosition.lerp(thirdPosition, t);
        fov = THREE.MathUtils.lerp(74, 58, t);
      } else if (phase < .78) {
        desired = thirdPosition;
        fov = 58;
      } else {
        const t = THREE.MathUtils.smoothstep((phase - .78) / .22, 0, 1);
        desired = thirdPosition.lerp(firstPosition, t);
        fov = THREE.MathUtils.lerp(58, 74, t);
      }
      this.camera.position.lerp(desired, 1 - Math.exp(-14 * dt));
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, fov, .2);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(start.clone().add(new THREE.Vector3(0, 1.1, 0)));
      if (phase >= 1) this.skillState.active = false;
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const eye = player.group.position.clone()
        .add(new THREE.Vector3(0, 3.05, 0))
        .addScaledVector(forward, -5.8);
      eye.y += this.pitch * 2.2;
      if (this.shake > 0) {
        eye.x += (Math.random() - .5) * this.shake;
        eye.y += (Math.random() - .5) * this.shake;
        this.shake *= Math.exp(-12 * dt);
      }
      this.camera.position.lerp(eye, 1 - Math.exp(-18 * dt));
      const target = player.group.position.clone()
        .add(new THREE.Vector3(0, 1.45, 0))
        .addScaledVector(forward, 2.2);
      if (ball?.position) {
        const ballPosition = ball.position();
        const ballLead = ballPosition.clone().lerp(player.group.position, .35);
        target.lerp(ballLead.add(new THREE.Vector3(0, .75, 0)), .22);
      }
      target.y += this.pitch * 1.4;
      this.camera.lookAt(target);
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 74, .15);
      this.camera.updateProjectionMatrix();
    }
  }
}
