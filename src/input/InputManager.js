export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.lookDelta = { x: 0, y: 0 };
    this.shootHeld = false;
    this.shootPower = 0;
    this.actions = { pass: false, skill: false, switch: false, tackle: false, shootRelease: false };
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;
    this.setupDesktop();
    this.setupTouch();
  }

  setupDesktop() {
    window.addEventListener('keydown', (event) => {
      this.keys.add(event.code);
      if (!event.repeat) {
        if (event.code === 'KeyE') this.actions.pass = true;
        if (event.code === 'KeyQ') this.actions.skill = true;
        if (event.code === 'KeyF') this.actions.switch = true;
        if (event.code === 'KeyC') this.actions.tackle = true;
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    this.canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      if (document.pointerLockElement !== this.canvas) {
        this.canvas.requestPointerLock?.();
      }
      this.shootHeld = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0 && this.shootHeld) {
        this.shootHeld = false;
        this.actions.shootRelease = true;
      }
    });
    window.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement === this.canvas) {
        this.lookDelta.x += event.movementX;
        this.lookDelta.y += event.movementY;
      }
    });
  }

  setupTouch() {
    const joy = document.querySelector('.joystick');
    const stick = document.querySelector('.stick');
    if (!joy || !stick) return;
    const updateJoy = (event) => {
      const touch = [...event.changedTouches].find((item) => item.target === joy || joy.contains(item.target));
      if (!touch) return;
      const rect = joy.getBoundingClientRect();
      let x = (touch.clientX - (rect.left + rect.width / 2)) / 42;
      let y = (touch.clientY - (rect.top + rect.height / 2)) / 42;
      const length = Math.hypot(x, y);
      if (length > 1) { x /= length; y /= length; }
      this.touchMove.x = x;
      this.touchMove.y = y;
      stick.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    };
    joy.addEventListener('touchstart', updateJoy, { passive: true });
    joy.addEventListener('touchmove', updateJoy, { passive: true });
    joy.addEventListener('touchend', () => {
      this.touchMove.x = 0; this.touchMove.y = 0;
      stick.style.transform = '';
    });
    joy.addEventListener('touchcancel', () => {
      this.touchMove.x = 0; this.touchMove.y = 0;
      stick.style.transform = '';
    });

    const bindButton = (selector, action) => {
      const button = document.querySelector(selector);
      if (!button) return;
      button.addEventListener('touchstart', (event) => {
        event.preventDefault();
        button.classList.add('pressed');
        if (action === 'shoot') this.shootHeld = true;
        else this.actions[action] = true;
      }, { passive: false });
      button.addEventListener('touchend', () => {
        button.classList.remove('pressed');
        if (action === 'shoot' && this.shootHeld) {
          this.shootHeld = false;
          this.actions.shootRelease = true;
        }
      });
      button.addEventListener('touchcancel', () => {
        button.classList.remove('pressed');
        if (action === 'shoot' && this.shootHeld) {
          this.shootHeld = false;
          this.actions.shootRelease = true;
        }
      });
    };
    bindButton('.touch-btn.pass', 'pass');
    bindButton('.touch-btn.skill', 'skill');
    bindButton('.touch-btn.switch', 'switch');
    bindButton('.touch-btn.tackle', 'tackle');
    bindButton('.touch-btn.shoot', 'shoot');

    const sprint = document.querySelector('.touch-btn.sprint');
    const setSprint = (value) => { this.touchSprint = value; sprint.classList.toggle('pressed', value); };
    sprint?.addEventListener('touchstart', (event) => { event.preventDefault(); setSprint(true); }, { passive: false });
    sprint?.addEventListener('touchend', () => setSprint(false));
    sprint?.addEventListener('touchcancel', () => setSprint(false));

    const lookArea = document.querySelector('.look-area');
    let lookTouch = null;
    let lookX = 0;
    let lookY = 0;
    lookArea?.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      lookTouch = touch.identifier;
      lookX = touch.clientX;
      lookY = touch.clientY;
    }, { passive: true });
    lookArea?.addEventListener('touchmove', (event) => {
      const touch = [...event.changedTouches].find((item) => item.identifier === lookTouch);
      if (!touch) return;
      this.lookDelta.x += (touch.clientX - lookX) * 1.35;
      this.lookDelta.y += (touch.clientY - lookY) * 1.35;
      lookX = touch.clientX;
      lookY = touch.clientY;
    }, { passive: true });
  }

  consumeActions() {
    const actions = { ...this.actions };
    this.actions.pass = false;
    this.actions.skill = false;
    this.actions.switch = false;
    this.actions.tackle = false;
    this.actions.shootRelease = false;
    return actions;
  }

  consumeLook() {
    const result = { ...this.lookDelta };
    this.lookDelta.x = 0;
    this.lookDelta.y = 0;
    return result;
  }

  update(dt) {
    if (this.shootHeld) this.shootPower = Math.min(1, this.shootPower + dt * 0.75);
    else if (!this.actions.shootRelease) this.shootPower = Math.max(0, this.shootPower - dt * 1.8);
  }

  resetShoot() {
    this.shootPower = 0;
  }

  isSprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;
  }

  getMovement() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('KeyD')) x += 1;
    if (this.keys.has('KeyW')) y += 1;
    if (this.keys.has('KeyS')) y -= 1;
    x += this.touchMove.x;
    y -= this.touchMove.y;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    return { x, y };
  }
}
