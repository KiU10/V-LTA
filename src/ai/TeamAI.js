import * as THREE from 'three';

export class TeamAI {
  constructor(game) {
    this.game = game;
    this.shotCooldown = new WeakMap();
    this.saveCooldown = new WeakMap();
    this.carrierTime = new WeakMap();
    this.passCooldown = new WeakMap();
  }

  update(dt) {
    for (const teamName of ['lime', 'iris']) {
      const team = this.game.teams[teamName];
      for (const player of team.players) {
        if (player.controlled && teamName === 'lime') continue;
        this.updatePlayer(player, dt);
      }
    }
  }

  updatePlayer(player, dt) {
    if (this.shotCooldown) {
      const cooldown = this.shotCooldown.get(player) || 0;
      if (cooldown > 0) this.shotCooldown.set(player, Math.max(0, cooldown - dt));
    }
    if (player.isGoalkeeper) {
      const saveCooldown = this.saveCooldown.get(player) || 0;
      if (saveCooldown > 0) this.saveCooldown.set(player, Math.max(0, saveCooldown - dt));
    }
    const passCooldown = this.passCooldown.get(player) || 0;
    if (passCooldown > 0) this.passCooldown.set(player, Math.max(0, passCooldown - dt));
    const ballPosition = this.game.ball.position();
    const team = this.game.teams[player.team];
    const opponentName = player.team === 'lime' ? 'iris' : 'lime';
    const opponents = this.game.teams[opponentName].players;
    const teammates = team.players;
    const owner = this.game.ball.owner;

    if (player.isGoalkeeper) {
      this.updateGoalkeeper(player, ballPosition, dt);
      return;
    }

    if (owner === player) {
      this.updateCarrier(player, opponents, teammates, dt);
    } else if (owner && owner.team === player.team) {
      this.updateSupport(player, owner, ballPosition, dt);
    } else {
      this.updateDefender(player, ballPosition, owner, opponents, dt);
    }
  }

  updateCarrier(player, opponents, teammates, dt) {
    const attackDirection = player.team === 'lime' ? 1 : -1;
    const goal = new THREE.Vector3(13 * attackDirection, .4, 0);
    if (player.team === 'iris') goal.x = -13;
    let closest = opponents[0];
    let closestDistance = Infinity;
    for (const opponent of opponents) {
      const distance = opponent.group.position.distanceTo(player.group.position);
      if (distance < closestDistance) {
        closest = opponent;
        closestDistance = distance;
      }
    }

    const trappedTime = this.carrierTime.get(player) || 0;
    this.carrierTime.set(player, trappedTime + dt);

    const passCooldown = this.passCooldown.get(player) || 0;
    if (closestDistance < 1.35 && passCooldown <= 0 && (Math.random() < .035 || trappedTime > 1.5)) {
      const passTarget = teammates
        .filter((item) => item !== player && !item.isGoalkeeper)
        .sort((a, b) => a.group.position.distanceTo(goal) - b.group.position.distanceTo(goal))[0];
      if (passTarget) {
        this.game.ball.pass(player, passTarget, 0);
        this.carrierTime.set(player, 0);
        this.passCooldown.set(player, 1.8);
      }
      return;
    }

    const shotDistance = Math.abs(goal.x - player.group.position.x);
    if (shotDistance > 8.5) this.carrierTime.set(player, 0);
    if (shotDistance < 9.5) {
      const aimZ = THREE.MathUtils.clamp(
        player.group.position.z + Math.sin(performance.now() * .0017 + player.number) * 1.35,
        -2.1,
        2.1
      );
      goal.z = aimZ;
      const cooldown = this.shotCooldown.get(player) || 0;
      const laneClear = closestDistance > 1.4;
      if (!laneClear && passCooldown <= 0) {
        const passTarget = teammates
          .filter((item) => item !== player && !item.isGoalkeeper)
          .sort((a, b) => a.group.position.distanceTo(goal) - b.group.position.distanceTo(goal))[0];
        if (passTarget) {
          this.game.ball.pass(player, passTarget, 0);
          this.passCooldown.set(player, 1.8);
          this.carrierTime.set(player, 0);
          return;
        }
      }
      if (shotDistance < 8.8 && cooldown <= 0) {
        this.game.ball.aiKick(player, goal, 13);
        this.shotCooldown.set(player, 1.25);
        this.carrierTime.set(player, 0);
      } else {
        const moveTarget = goal.clone();
        moveTarget.x -= attackDirection * 2.8;
        moveTarget.z = THREE.MathUtils.clamp(player.group.position.z * .45 + aimZ * .55, -2.2, 2.2);
        player.moveToward(moveTarget, 4.6, dt);
      }
    } else {
      const target = goal.clone();
      target.z += Math.sin(performance.now() * .0011 + player.number) * 2.0;
      target.x -= attackDirection * 2.1;
      player.moveToward(target, 4.6, dt);
    }
  }

  updateSupport(player, owner, ballPosition, dt) {
    const attackDirection = player.team === 'lime' ? 1 : -1;
    const target = owner.group.position.clone();
    target.x += -attackDirection * (2.2 + player.number);
    target.z += ((player.number % 2 ? 1 : -1) * (3.2 + player.number * .25));
    target.x = THREE.MathUtils.clamp(target.x, -11.5, 11.5);
    target.z = THREE.MathUtils.clamp(target.z, -6.5, 6.5);
    player.moveToward(target, 3.5, dt);
  }

  updateDefender(player, ballPosition, owner, opponents, dt) {
    if (owner) {
      const defenseTarget = owner.group.position.clone();
      defenseTarget.x += player.team === 'lime' ? -1.2 : 1.2;
      const distance = player.group.position.distanceTo(defenseTarget);
      if (distance < 2.5) {
        player.moveToward(defenseTarget, 4.1, dt);
      } else {
        this.markSpace(player, ballPosition, dt);
      }
    } else {
      this.pressBall(player, ballPosition, dt);
    }
  }

  pressBall(player, ballPosition, dt) {
    const teamMatePressers = this.game.teams[player.team].players
      .filter((item) => !item.isGoalkeeper)
      .sort((a, b) => a.group.position.distanceTo(ballPosition) - b.group.position.distanceTo(ballPosition));
    if (!this.game.ball.owner && player.group.position.distanceTo(ballPosition) < 1.05) {
      this.game.ball.owner = player;
      return;
    }
    if (teamMatePressers[0] === player) {
      player.moveToward(ballPosition, 4.5, dt);
    } else {
      this.markSpace(player, ballPosition, dt);
    }
  }

  markSpace(player, ballPosition, dt) {
    const goalX = player.team === 'lime' ? -13 : 13;
    const target = new THREE.Vector3(
      THREE.MathUtils.lerp(ballPosition.x, goalX, .45),
      0,
      THREE.MathUtils.lerp(ballPosition.z, 0, .55) + (player.number % 2 ? 2 : -2)
    );
    target.x = THREE.MathUtils.clamp(target.x, -11.5, 11.5);
    target.z = THREE.MathUtils.clamp(target.z, -6.5, 6.5);
    player.moveToward(target, 3.2, dt);
  }

  updateGoalkeeper(player, ballPosition, dt) {
    const goalX = player.team === 'lime' ? -12.2 : 12.2;
    const target = new THREE.Vector3(
      THREE.MathUtils.lerp(goalX, ballPosition.x, .18),
      0,
      THREE.MathUtils.clamp(ballPosition.z * .55, -2.5, 2.5)
    );
    player.moveToward(target, 3.8, dt);

    const distance = player.group.position.distanceTo(ballPosition);
    if (this.game.ball.body) {
      const velocity = this.game.ball.body.linvel();
      const shotSpeed = Math.hypot(velocity.x, velocity.z);
      const saveCooldown = this.saveCooldown.get(player) || 0;
      const attackingOwnGoal = player.team === 'lime'
        ? velocity.x < -2
        : velocity.x > 2;
      if (distance < 1.8 && shotSpeed > 4.5 && attackingOwnGoal && saveCooldown <= 0) {
        const direction = player.team === 'lime' ? 1 : -1;
        this.game.ball.owner = null;
        this.game.ball.body.setLinvel({
          x: direction * 7,
          y: 2.2,
          z: THREE.MathUtils.clamp(-ballPosition.z * .8, -4, 4)
        }, true);
        this.saveCooldown.set(player, 1.4);
        this.game.hud.showStatus('SAVE');
        this.game.cameraSystem.impact(.12);
        return;
      }
    }
    if (distance < 1.25 && this.game.ball.owner === null) {
      const oppositeGoal = player.team === 'lime'
        ? new THREE.Vector3(10, .5, 0)
        : new THREE.Vector3(-10, .5, 0);
      this.game.ball.owner = player;
      setTimeout(() => {
        if (this.game.ball.owner === player) this.game.ball.aiKick(player, oppositeGoal, 9);
      }, 300);
    }
  }
}
