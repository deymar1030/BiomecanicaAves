/**
 * Servicio de animación
 */

export class AnimationController {
  constructor() {
    this.currentTime = 0;
    this.isPlaying = false;
    this.animationId = null;
    this.lastTimestamp = 0;
    this.speed = 1.0;
    this.maxTime = 1;
    this.onUpdate = null;
  }

  play() {
    if (this.isPlaying) return;
    if (this.currentTime >= this.maxTime) {
      this.currentTime = 0;
    }
    this.isPlaying = true;
    this.lastTimestamp = 0;
    this.animationId = requestAnimationFrame((t) => this._animate(t));
  }

  pause() {
    this.isPlaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  reset() {
    this.pause();
    this.currentTime = 0;
    this._triggerUpdate();
  }

  setTime(time) {
    this.pause();
    this.currentTime = Math.max(0, Math.min(time, this.maxTime));
    this._triggerUpdate();
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  setMaxTime(maxTime) {
    this.maxTime = maxTime;
    if (this.currentTime > this.maxTime) {
      this.currentTime = this.maxTime;
    }
  }

  _animate(timestamp) {
    if (!this.isPlaying) return;

    if (this.lastTimestamp === 0) {
      this.lastTimestamp = timestamp;
      this.animationId = requestAnimationFrame((t) => this._animate(t));
      return;
    }

    const delta = Math.min(100, timestamp - this.lastTimestamp);
    this.currentTime += (delta * this.speed) / 1000;

    if (this.currentTime >= this.maxTime) {
      this.currentTime = this.maxTime;
      this.pause();
    }

    this._triggerUpdate();
    this.lastTimestamp = timestamp;
    this.animationId = requestAnimationFrame((t) => this._animate(t));
  }

  _triggerUpdate() {
    if (this.onUpdate) {
      this.onUpdate(this.currentTime);
    }
  }

  getProgress() {
    return this.maxTime > 0 ? (this.currentTime / this.maxTime) * 100 : 0;
  }
}
