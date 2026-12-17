export class HUD {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div class="hud">
        <div class="scoreboard">
          <div class="team-score lime-score">0</div>
          <div class="clock">03:00</div>
          <div class="team-score iris-score">0</div>
        </div>
        <div class="player-card"><small>PLAYER</small><strong id="player-name">10 · ORBIT</strong></div>
        <div class="power-wrap"><div class="power"></div></div>
        <div class="status"></div>
        <div class="overlay" id="start-overlay">
          <div class="panel">
            <div class="brand">TOUCH<span>LINE</span></div>
            <div class="tagline">Cage football · 4 vs 4</div>
            <div class="team-presentation"><b>LIME</b><span>VS</span><b>IRIS</b></div>
            <button class="primary" id="start-button">Kick off</button>
          </div>
        </div>
        <div class="overlay hidden" id="pause-overlay">
          <div class="panel">
            <div class="brand">PAUSED</div>
            <button class="primary" id="resume-button">Resume</button>
            <button class="primary secondary" id="restart-button">Restart match</button>
          </div>
        </div>
        <div class="overlay hidden" id="end-overlay">
          <div class="panel">
            <div class="brand" id="winner">FULL TIME</div>
            <div class="tagline" id="final-score">0 — 0</div>
            <button class="primary" id="play-again-button">Play again</button>
          </div>
        </div>
        <div class="touch-controls">
          <div class="look-area"></div>
          <div class="joystick"><div class="stick"></div></div>
          <div class="touch-actions">
            <button class="touch-btn pass">PASS</button>
            <button class="touch-btn shoot">SHOOT</button>
            <button class="touch-btn skill">SKILL</button>
            <button class="touch-btn switch">SWITCH</button>
            <button class="touch-btn tackle">TACKLE</button>
            <button class="touch-btn sprint">SPRINT</button>
          </div>
        </div>
      </div>
    `;
    this.startOverlay = root.querySelector('#start-overlay');
    this.pauseOverlay = root.querySelector('#pause-overlay');
    this.endOverlay = root.querySelector('#end-overlay');
  }

  onStart(callback) {
    document.querySelector('#start-button')?.addEventListener('click', callback);
  }

  onResume(callback) {
    document.querySelector('#resume-button')?.addEventListener('click', callback);
  }

  onRestart(callback) {
    document.querySelector('#restart-button')?.addEventListener('click', callback);
    document.querySelector('#play-again-button')?.addEventListener('click', callback);
  }

  showStart() {
    this.startOverlay.classList.remove('hidden');
  }

  hideOverlay() {
    this.startOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.endOverlay.classList.add('hidden');
  }

  showPause() {
    this.pauseOverlay.classList.remove('hidden');
  }

  showEnd(winner, lime, iris) {
    document.querySelector('#winner').textContent = winner;
    document.querySelector('#final-score').textContent = `${lime} — ${iris}`;
    this.endOverlay.classList.remove('hidden');
  }

  updateScore(score) {
    document.querySelector('.lime-score').textContent = score.lime;
    document.querySelector('.iris-score').textContent = score.iris;
  }

  updateClock(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    document.querySelector('.clock').textContent = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  showStatus(text) {
    const status = document.querySelector('.status');
    status.textContent = text;
    clearTimeout(this.statusTimeout);
    if (text) this.statusTimeout = setTimeout(() => { status.textContent = ''; }, 900);
  }

  showGoal(team) {
    if (!document.querySelector('.goal-flash')) {
      const flash = document.createElement('div');
      flash.className = 'goal-flash';
      this.root.querySelector('.hud').appendChild(flash);
    }
    const flash = document.querySelector('.goal-flash');
    flash.textContent = 'GOAL';
    flash.dataset.team = team;
    flash.classList.remove('active');
    void flash.offsetWidth;
    flash.classList.add('active');
  }

  updatePower(power) {
    const wrap = document.querySelector('.power-wrap');
    wrap.classList.toggle('active', power > 0);
    document.querySelector('.power').style.width = `${power * 100}%`;
  }
}
