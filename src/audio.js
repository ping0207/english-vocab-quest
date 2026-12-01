// Web Audio API 電玩緊張背景音樂（BGM）與闖關音效合成器
// 免外部音檔、零延遲，支援隨時靜音切換與英文單字語音朗讀

(function () {
  class ArcadeAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.bgmPlaying = false;
      this.bgmTimer = null;
      this.step = 0;
      this.tempoBpm = 146; // 緊張刺激的闖關節奏
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    toggleMute() {
      this.enabled = !this.enabled;
      if (!this.enabled) {
        this.stopBgm();
      }
      return this.enabled;
    }

    playTone(freq, duration, type = "square", volume = 0.08, slideTo = null) {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playNoise(duration = 0.05, volume = 0.04) {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 1800;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start();
    }

    startBgm(stageIndex = 1, speedMode = "slow") {
      this.stopBgm();
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      this.bgmPlaying = true;
      this.step = 0;
      const baseBpm = speedMode === "slow" ? 114 : speedMode === "normal" ? 128 : 144;
      const bpm = baseBpm + (stageIndex - 1) * 4;
      const stepMs = (60 / bpm / 4) * 1000; // 16分音符驅動感

      // A小調緊張闖關低音線與琶音
      const bassPattern = [
        110, 0, 110, 110, 130.81, 0, 146.83, 0,
        164.81, 0, 164.81, 146.83, 130.81, 0, 123.47, 98
      ];
      const leadPattern = [
        440, 523.25, 659.25, 523.25, 493.88, 587.33, 698.46, 587.33,
        523.25, 659.25, 783.99, 659.25, 493.88, 587.33, 659.25, 783.99
      ];

      this.bgmTimer = setInterval(() => {
        if (!this.enabled || !this.bgmPlaying) return;
        const idx = this.step % 16;

        // 緊湊低音脈衝
        if (bassPattern[idx] > 0) {
          this.playTone(bassPattern[idx], 0.11, "sawtooth", 0.045);
        }
        // 電玩高音緊張琶音
        if (idx % 2 === 0 || idx === 15) {
          this.playTone(leadPattern[idx], 0.09, "triangle", 0.035);
        }
        // 鼓點節拍（Hi-hat / Snare 感）
        if (idx % 4 === 2) {
          this.playNoise(0.035, 0.025);
        } else if (idx % 4 === 0) {
          this.playTone(75, 0.07, "sine", 0.06, 38);
        }

        this.step++;
      }, stepMs);
    }

    stopBgm() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }

    playCorrect() {
      this.playTone(587.33, 0.09, "square", 0.09);
      setTimeout(() => this.playTone(880, 0.16, "square", 0.09), 75);
    }

    playWrong() {
      this.playTone(220, 0.14, "sawtooth", 0.09, 130);
      setTimeout(() => this.playTone(155, 0.2, "sawtooth", 0.09, 95), 110);
    }

    playAction() {
      this.playTone(420, 0.06, "triangle", 0.07, 680);
    }

    playFanfare(stars) {
      this.stopBgm();
      if (!this.enabled) return;
      if (stars >= 6) {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.18, "square", 0.08), i * 110);
        });
      } else {
        const notes = [392.0, 349.23, 329.63];
        notes.forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.18, "triangle", 0.07), i * 130);
        });
      }
    }

    speakEnglish(word) {
      if (!("speechSynthesis" in window)) return;
      // 移除括號補充說明方便自然發音，例如 "pencil case (pencil box)" -> "pencil case"
      const clean = word.replace(/\s*\([^)]*\)/g, "").replace(/\.\.\./g, "").trim();
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = "en-US";
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    }
  }

  window.arcadeAudio = new ArcadeAudio();
})();
