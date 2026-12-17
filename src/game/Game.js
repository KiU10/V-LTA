import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Court } from '../world/Court.js';
import { Player } from '../entities/Player.js';
import { Ball } from '../entities/Ball.js';
import { TeamAI } from '../ai/TeamAI.js';
import { CameraSystem } from '../camera/CameraSystem.js';
import { InputManager } from '../input/InputManager.js';
import { HUD } from '../ui/HUD.js';
import { AudioManager } from '../audio/AudioManager.js';

export class Game {
  constructor(canvas, hudRoot) {
    this.canvas = canvas;
    this.hud = new HUD(hudRoot);
    this.clock = new THREE.Clock();
    this.running = false;
    this.paused = true;
    this.started = false;
    this.elapsed = 0;
    this.matchSeconds = 180;
    this.score = { lime: 0, iris: 0 };
    this.goalLock = false;
    this.audio = new AudioManager();
  }

  async initialize() {
    await RAPIER.init();
    this.rapier = RAPIER;
    this.physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x17131f);
    this.scene.fog = new THREE.Fog(0x17131f, 24, 48);
    this.camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.05, 120);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.input = new InputManager(this.canvas);
    this.court = new Court(this.scene, this.physics, this.rapier);
    this.createLights();
    this.createTeams();
    this.ball = new Ball(this.scene, this.physics, this.rapier);
    this.ball.initialize();
    this.ai = new TeamAI(this);
    this.cameraSystem = new CameraSystem(this.camera, this.scene);
    this.controlled = this.teams.lime.players[0];
    this.controlled.controlled = true;
    this.bindUI();
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && this.started) {
        if (this.paused) this.resume();
        else this.pause();
      }
    });
    this.resize();
  }

  createLights() {
    this.scene.add(new THREE.HemisphereLight(0xbdaaff, 0x17120f, 1.4));
    const key = new THREE.DirectionalLight(0xfff1d2, 2.2);
    key.position.set(-8, 18, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -18;
    key.shadow.camera.right = 18;
    key.shadow.camera.top = 18;
    key.shadow.camera.bottom = -18;
    this.scene.add(key);
  }

  createTeams() {
    this.teams = {
      lime: { name: 'LIME', color: 0xc7ff3d, players: [], side: -1 },
      iris: { name: 'IRIS', color: 0x8f6cff, players: [], side: 1 }
    };
    const limePositions = [[-8, 0, -4], [-5, 0, 4], [-10, 0, 2], [-12, 0, 0]];
    const irisPositions = [[8, 0, 4], [5, 0, -4], [10, 0, -2], [12, 0, 0]];
    limePositions.forEach((position, index) => {
      this.teams.lime.players.push(new Player(this.scene, position, this.teams.lime.color, 'lime', index, index === 3));
    });
    irisPositions.forEach((position, index) => {
      this.teams.iris.players.push(new Player(this.scene, position, this.teams.iris.color, 'iris', index, index === 3));
    });
  }

  bindUI() {
    this.hud.onStart(() => this.beginMatch());
    this.hud.onResume(() => this.resume());
    this.hud.onRestart(() => this.restartMatch());
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  start() {
    this.running = true;
    this.hud.showStart();
    this.animate();
  }

  beginMatch() {
    this.audio.unlock();
    this.started = true;
    this.paused = false;
    this.elapsed = 0;
    this.matchSeconds = 180;
    this.resetPositions();
    this.ball.attach(this.controlled);
    this.hud.hideOverlay();
    this.hud.updateScore(this.score);
  }

  restartMatch() {
    this.score.lime = 0;
    this.score.iris = 0;
    this.resetPositions();
    this.beginMatch();
  }

  pause() {
    if (!this.running || this.elapsed >= this.matchSeconds) return;
    this.paused = true;
    this.hud.showPause();
  }

  resume() {
    this.paused = false;
    this.hud.hideOverlay();
  }

  resetPositions() {
    const limePositions = [[-8, 0, -4], [-5, 0, 4], [-10, 0, 2], [-12, 0, 0]];
    const irisPositions = [[8, 0, 4], [5, 0, -4], [10, 0, -2], [12, 0, 0]];
    this.teams.lime.players.forEach((player, i) => player.reset(...limePositions[i]));
    this.teams.iris.players.forEach((player, i) => player.reset(...irisPositions[i]));
    this.ball.reset();
  }

  scoreGoal(team) {
    if (this.goalLock) return;
    this.goalLock = true;
    this.score[team]++;
    this.hud.updateScore(this.score);
    this.hud.showStatus(team === 'lime' ? 'LIME GOAL' : 'IRIS GOAL');
    this.hud.showGoal(team);
    this.audio.goal();
    this.cameraSystem.impact(.18);
    setTimeout(() => {
      this.resetPositions();
      this.hud.showStatus('');
      this.goalLock = false;
      this.audio = new AudioManager();
    }, 1800);
  }

  endMatch() {
    this.paused = true;
    const lime = this.score.lime;
    const iris = this.score.iris;
    const winner = lime === iris ? 'DRAW' : lime > iris ? 'LIME WIN' : 'IRIS WIN';
    this.hud.showEnd(winner, lime, iris);
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.033);
    if (!this.paused) this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  update(dt) {
    this.elapsed += dt;
    const remaining = Math.max(0, this.matchSeconds - this.elapsed);
    this.hud.updateClock(Math.ceil(remaining));
    if (remaining <= 0) {
      this.endMatch();
      return;
    }

    this.input.update(dt);
    this.hud.updatePower(this.input.shootHeld ? this.input.shootPower : 0);
    this.updateActions();
    this.updateControlledPlayer(dt);
    this.ai.update(dt);
    [...this.teams.lime.players, ...this.teams.iris.players].forEach((player) => player.update(dt));
    this.ball.update(dt);
    this.checkPossession();
    this.checkGoals();
    this.physics.step();
    this.cameraSystem.update(dt, this.controlled, this.ball, this.input.consumeLook());
  }

  updateActions() {
    const actions = this.input.consumeActions();
    if (actions.pass) this.passBall();
    if (actions.skill) this.performSkill();
    if (actions.switch) this.switchPlayer();
    if (actions.tackle) this.tackle();
    if (actions.shootRelease) this.shootBall();
  }

  updateControlledPlayer(dt) {
    if (this.controlled.team !== 'lime') return;
    const movement = this.input.getMovement();
    const sprinting = this.input.isSprint();
    this.controlled.move(movement.x, movement.y, this.cameraSystem.yaw, sprinting, dt);
  }

  passBall() {
    const player = this.controlled;
    if (this.ball.owner !== player) {
      this.hud.showStatus('WIN POSSESSION');
      return;
    }
    const teammates = this.teams[player.team].players.filter((item) => item !== player && !item.isGoalkeeper);
    if (!teammates.length) return;
    teammates.sort((a, b) => {
      const forward = player.team === 'lime' ? 1 : -1;
      const aScore = a.group.position.x * forward - a.group.position.distanceTo(player.group.position) * .12;
      const bScore = b.group.position.x * forward - b.group.position.distanceTo(player.group.position) * .12;
      return bScore - aScore;
    });
    this.ball.pass(player, teammates[0], this.cameraSystem.yaw);
    this.audio.pass();
    this.hud.showStatus('PASS');
  }

  shootBall() {
    if (this.ball.owner !== this.controlled) {
      this.hud.showStatus('NO POSSESSION');
      this.input.resetShoot();
      return;
    }
    this.ball.shoot(this.controlled, this.cameraSystem.yaw, this.input.shootPower);
    this.audio.kick(this.input.shootPower);
    this.hud.showStatus(this.input.shootPower > .7 ? 'POWER SHOT' : 'SHOT');
    this.input.resetShoot();
  }

  performSkill() {
    this.controlled.skill();
    this.cameraSystem.skill(this.controlled);
  }

  tackle() {
    if (this.ball.owner === this.controlled) {
      this.hud.showStatus('STAY ON THE BALL');
      return;
    }
    const opponents = this.teams[this.controlled.team === 'lime' ? 'iris' : 'lime'].players;
    const target = opponents.find((player) =>
      player.group.position.distanceTo(this.controlled.group.position) < 1.55 &&
      this.ball.owner === player
    );
    this.controlled.tackle();
    if (target) {
      this.ball.owner = this.controlled;
      this.audio.tackle();
      this.hud.showStatus('TACKLE WON');
      this.cameraSystem.impact(.08);
    } else {
      this.hud.showStatus('TACKLE');
    }
  }

  switchPlayer() {
    const teammates = this.teams.lime.players.filter((player) => !player.isGoalkeeper);
    teammates.sort((a, b) =>
      a.group.position.distanceTo(this.ball.position()) -
      b.group.position.distanceTo(this.ball.position())
    );
    const next = teammates.find((player) => player !== this.controlled) || this.controlled;
    this.controlled.controlled = false;
    this.controlled = next;
    next.controlled = true;
    this.hud.showStatus(`PLAYER ${next.number + 1}`);
  }

  checkPossession() {
    if (!this.ball.owner && this.ball.releaseGrace <= 0) {
      const candidates = [...this.teams.lime.players, ...this.teams.iris.players];
      let nearest = null;
      let nearestDistance = 1.05;
      for (const player of candidates) {
        const distance = player.group.position.distanceTo(this.ball.position());
        if (distance < nearestDistance) {
          nearest = player;
          nearestDistance = distance;
        }
      }
      if (nearest) this.ball.owner = nearest;
    }
    for (const player of [...this.teams.lime.players, ...this.teams.iris.players]) {
      if (this.ball.owner !== player) continue;
      const distance = player.group.position.distanceTo(this.ball.position());
      if (distance > 1.7) this.ball.owner = null;
      const tackleDistance = 1.15;
      for (const other of [...this.teams.lime.players, ...this.teams.iris.players]) {
        if (other.team === player.team) continue;
        if (other.group.position.distanceTo(player.group.position) < tackleDistance && this.ball.owner === player) {
          if (Math.random() < 0.008) this.ball.owner = other;
        }
      }
    }
  }

  checkGoals() {
    const position = this.ball.position();
    if (position.y > 3.2 || Math.abs(position.z) > 3.2) return;
    if (position.x < -13.25) this.scoreGoal('iris');
    if (position.x > 13.25) this.scoreGoal('lime');
  }
}
