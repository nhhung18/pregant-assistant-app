export type AudioTrackType = 'music_box' | 'piano_lullaby' | 'rain_nature' | 'womb_white_noise' | 'podcast_talk';

class OfflineAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private intervalId: number | null = null;
  private noiseNode: AudioNode | null = null;
  private masterGain: GainNode | null = null;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public start(type: AudioTrackType) {
    this.stop();
    this.initContext();
    if (!this.ctx) return;

    this.isPlaying = true;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    if (type === 'music_box' || type === 'piano_lullaby' || type === 'podcast_talk') {
      const notes =
        type === 'music_box'
          ? [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25]
          : type === 'piano_lullaby'
          ? [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66]
          : [349.23, 440.0, 523.25, 440.0, 392.0, 493.88, 587.33, 493.88];

      let step = 0;
      const playNote = () => {
        if (!this.isPlaying || !this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();

        osc.type = type === 'music_box' ? 'sine' : 'triangle';
        const freq = notes[step % notes.length];
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.35, now + 0.08);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

        osc.connect(noteGain);
        noteGain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 1.45);
        step++;
      };

      playNote();
      this.intervalId = window.setInterval(playNote, type === 'music_box' ? 750 : 1100);
    } else {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.8;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = buffer;
      whiteNoise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(type === 'rain_nature' ? 680 : 380, this.ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(this.masterGain);
      whiteNoise.start();
      this.noiseNode = whiteNoise;
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.noiseNode) {
      try {
        (this.noiseNode as AudioBufferSourceNode).stop();
      } catch {
        // ignore
      }
      this.noiseNode.disconnect();
      this.noiseNode = null;
    }
  }
}

export const audioEngine = new OfflineAudioEngine();
