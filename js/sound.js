// MasaOyun — Mature Acoustic Wood, Felt & Playing-Card Audio Engine
// Uses filtered noise bursts & deep woody resonance (zero childish toy beeps!)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.unlocked = false;
    this._bindMobileUnlock();
  }

  _bindMobileUnlock() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const onGesture = () => {
      this.unlock();
    };
    ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
      window.addEventListener(evt, onGesture, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.ctx && this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  unlock() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (_) {}

    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      try {
        const silent = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch (_) {}
    }
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
  }

  _withRunningContext(fn) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'running') {
      fn();
    } else {
      this.ctx.resume().then(() => {
        if (this.enabled && this.ctx && this.ctx.state === 'running') fn();
      }).catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.playPop();
    }
    return this.enabled;
  }

  vibrate(pattern) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }

  _noiseBurst({ filterType = 'bandpass', freq = 1400, q = 1.4, duration = 0.05, volume = 0.16, delay = 0, freqEnd = null }) {
    this._withRunningContext(() => {
      if (!this.noiseBuffer) return;
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, now);
      if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
      filter.Q.setValueAtTime(q, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      src.start(now);
      src.stop(now + duration + 0.02);
    });
  }

  _thump({ freqStart = 120, freqEnd = 42, duration = 0.11, volume = 0.28, delay = 0, type = 'sine' }) {
    this._withRunningContext(() => {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }

  // Subtle, mature wooden click for UI buttons
  playPop() {
    this._thump({ freqStart: 190, freqEnd: 85, duration: 0.045, volume: 0.14 });
    this._noiseBurst({ filterType: 'bandpass', freq: 1100, q: 2.2, duration: 0.022, volume: 0.07 });
    this.vibrate(8);
  }

  // Crisp playing-card slide across felt (Sakin mode / deal)
  playFlip() {
    this._noiseBurst({ filterType: 'bandpass', freq: 2200, freqEnd: 950, q: 1.1, duration: 0.065, volume: 0.15 });
    this._thump({ freqStart: 130, freqEnd: 65, duration: 0.04, volume: 0.08, delay: 0.01 });
    this.vibrate(10);
  }

  // Authentic cardboard flick for staggered dealing (tık-tık-tık)
  playCardDealTick(step = 0) {
    const f = 1900 + (step % 4) * 140;
    this._noiseBurst({ filterType: 'bandpass', freq: f, freqEnd: 850, q: 1.3, duration: 0.048, volume: 0.15 });
    this._thump({ freqStart: 155, freqEnd: 72, duration: 0.038, volume: 0.11, delay: 0.006 });
    this.vibrate(8);
  }

  // Deep, punchy heavy wooden cafe table "TAK!" slam
  playCardSlam() {
    this._thump({ freqStart: 135, freqEnd: 38, duration: 0.13, volume: 0.36 });
    this._thump({ freqStart: 240, freqEnd: 78, duration: 0.065, volume: 0.2, type: 'triangle' });
    this._noiseBurst({ filterType: 'bandpass', freq: 720, freqEnd: 260, q: 0.9, duration: 0.055, volume: 0.28 });
    this.vibrate(34);
  }

  // Extra-heavy table-rattling face-down Pişti slam ("TAAAK!")
  playHeavySlam() {
    this._thump({ freqStart: 115, freqEnd: 32, duration: 0.19, volume: 0.44 });
    this._thump({ freqStart: 210, freqEnd: 55, duration: 0.09, volume: 0.24, type: 'triangle' });
    this._noiseBurst({ filterType: 'lowpass', freq: 950, freqEnd: 220, q: 0.8, duration: 0.085, volume: 0.34 });
    this.vibrate([50, 25, 45]);
  }

  // Realistic Vale (Joker) sliding under the deck & sweeping cards across felt
  playJokerSweep() {
    // Soft under-slide swoosh
    this._noiseBurst({ filterType: 'bandpass', freq: 1200, freqEnd: 2600, q: 0.9, duration: 0.16, volume: 0.16, delay: 0 });
    // Card-stack gather riffle
    this._noiseBurst({ filterType: 'bandpass', freq: 1800, freqEnd: 700, q: 1.2, duration: 0.14, volume: 0.18, delay: 0.16 });
    // Solid gather thump on own side
    this._thump({ freqStart: 125, freqEnd: 46, duration: 0.12, volume: 0.26, delay: 0.32 });
    this.vibrate([15, 25, 32]);
  }

  // Clean mature card flip + deep resonant chord for Pişti reveal
  playPistiFlipReveal() {
    this._noiseBurst({ filterType: 'bandpass', freq: 2400, freqEnd: 1100, q: 1.1, duration: 0.07, volume: 0.18, delay: 0 });
    this._thump({ freqStart: 164.81, freqEnd: 164.81, duration: 0.28, volume: 0.16, delay: 0.06, type: 'triangle' });
    this._thump({ freqStart: 246.94, freqEnd: 246.94, duration: 0.34, volume: 0.15, delay: 0.12, type: 'triangle' });
    this._thump({ freqStart: 329.63, freqEnd: 329.63, duration: 0.4, volume: 0.14, delay: 0.18, type: 'triangle' });
    this.vibrate([25, 30, 50]);
  }

  // Crisp realistic palm/card slap ("ŞAAAK!") for Partner Ring Slap & High Five
  playPalmSlap() {
    this._noiseBurst({ filterType: 'bandpass', freq: 1450, freqEnd: 420, q: 0.7, duration: 0.09, volume: 0.38 });
    this._thump({ freqStart: 165, freqEnd: 48, duration: 0.12, volume: 0.38 });
    this._thump({ freqStart: 310, freqEnd: 95, duration: 0.05, volume: 0.22, type: 'triangle' });
    this.vibrate([45, 20, 35]);
  }

  // Hollow wooden cafe table double-knock ("tık-tık!")
  playTableDoubleKnock() {
    this._thump({ freqStart: 185, freqEnd: 68, duration: 0.08, volume: 0.32, delay: 0 });
    this._noiseBurst({ filterType: 'bandpass', freq: 920, q: 1.8, duration: 0.032, volume: 0.18, delay: 0 });
    this._thump({ freqStart: 195, freqEnd: 72, duration: 0.09, volume: 0.35, delay: 0.16 });
    this._noiseBurst({ filterType: 'bandpass', freq: 980, q: 1.8, duration: 0.035, volume: 0.2, delay: 0.16 });
    this.vibrate([22, 65, 28]);
  }

  // Clean card gather / positive feedback (mature, understated)
  playSuccess() {
    this._noiseBurst({ filterType: 'bandpass', freq: 1650, freqEnd: 900, q: 1.2, duration: 0.075, volume: 0.14 });
    this._thump({ freqStart: 220, freqEnd: 220, duration: 0.14, volume: 0.12, delay: 0.02, type: 'triangle' });
    this._thump({ freqStart: 293.66, freqEnd: 293.66, duration: 0.18, volume: 0.12, delay: 0.08, type: 'triangle' });
    this.vibrate(18);
  }

  // Subtle muted dull knock for pass / cancel
  playPass() {
    this._thump({ freqStart: 145, freqEnd: 75, duration: 0.07, volume: 0.15 });
    this.vibrate(12);
  }

  // Low dull buzzer-thud for Tabu / wrong
  playTabu() {
    this._thump({ freqStart: 110, freqEnd: 62, duration: 0.18, volume: 0.22, type: 'sawtooth' });
    this._thump({ freqStart: 88, freqEnd: 52, duration: 0.22, volume: 0.22, delay: 0.06, type: 'triangle' });
    this.vibrate([30, 30, 40]);
  }

  // Crisp subtle mechanical clock tick
  playTick() {
    this._noiseBurst({ filterType: 'highpass', freq: 2400, q: 1.5, duration: 0.018, volume: 0.09 });
  }

  // Warm mature match-end resonance
  playFanfare() {
    [196.0, 246.94, 293.66, 392.0].forEach((n, idx) => {
      this._thump({ freqStart: n, freqEnd: n, duration: 0.32, volume: 0.13, delay: idx * 0.085, type: 'triangle' });
    });
    this.vibrate([20, 30, 35]);
  }

  // Deep suspense heartbeat for Imposter reveal
  playSuspenseBeat() {
    this._thump({ freqStart: 82, freqEnd: 44, duration: 0.2, volume: 0.28 });
    this._thump({ freqStart: 68, freqEnd: 38, duration: 0.24, volume: 0.2, delay: 0.15 });
    this.vibrate([40, 60, 40]);
  }

  playDramaticReveal() {
    this._thump({ freqStart: 95, freqEnd: 36, duration: 0.42, volume: 0.32, type: 'sawtooth' });
    this._thump({ freqStart: 196, freqEnd: 185, duration: 0.36, volume: 0.16, delay: 0.06, type: 'triangle' });
    this.vibrate([60, 40, 85]);
  }
}

export const sound = new SoundEngine();

export function burstConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#C59A3B', '#E86A4A', '#398A6C', '#FFFDF8', '#8E1B2B'];
  const pieces = Array.from({ length: 44 }, () => ({
    x: canvas.width * (0.25 + Math.random() * 0.5),
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 10,
    vy: -Math.random() * 10 - 4,
    size: 5 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.22,
    life: 1,
  }));

  let frame = 0;
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.rot += p.vrot;
      p.life -= 0.016;
      if (p.life > 0 && p.y < canvas.height + 30) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }
    frame++;
    if (alive && frame < 130) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(step);
}
