/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * 100% Copyright-free, procedural Web Audio API synthesizer.
 * All melodies, chords, and sound effects are generated programmatically in real time.
 */

// Note frequency map for procedural synthesis
const NOTES: Record<string, number> = {
  'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
  'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
  'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77,
  'C6': 1046.50, 'D6': 1174.66, 'E6': 1318.51
};

// Cute, playful procedural melody sequence (note, duration in sixteenth notes)
const BGM_SEQUENCE: Array<{ melody: string | null; bass: string | null; harmony?: string | null }> = [
  // Measure 1 (C Major)
  { melody: 'E5', bass: 'C3', harmony: 'G4' },
  { melody: null, bass: null },
  { melody: 'G5', bass: 'G3', harmony: null },
  { melody: null, bass: null },
  { melody: 'A5', bass: 'E3', harmony: 'C5' },
  { melody: null, bass: null },
  { melody: 'G5', bass: 'G3', harmony: null },
  { melody: null, bass: null },

  // Measure 2 (F -> G)
  { melody: 'E5', bass: 'F3', harmony: 'A4' },
  { melody: null, bass: null },
  { melody: 'D5', bass: 'A3', harmony: null },
  { melody: null, bass: null },
  { melody: 'C5', bass: 'G3', harmony: 'B4' },
  { melody: null, bass: null },
  { melody: 'D5', bass: 'D3', harmony: null },
  { melody: null, bass: null },

  // Measure 3 (E -> A minor)
  { melody: 'E5', bass: 'C3', harmony: 'G4' },
  { melody: 'G5', bass: null },
  { melody: 'C6', bass: 'E3', harmony: 'E5' },
  { melody: null, bass: null },
  { melody: 'B5', bass: 'A3', harmony: 'C5' },
  { melody: null, bass: null },
  { melody: 'A5', bass: 'E3', harmony: null },
  { melody: null, bass: null },

  // Measure 4 (G -> C resolution)
  { melody: 'G5', bass: 'G3', harmony: 'D5' },
  { melody: 'E5', bass: null },
  { melody: 'D5', bass: 'F3', harmony: 'B4' },
  { melody: 'E5', bass: null },
  { melody: 'C5', bass: 'C3', harmony: 'G4' },
  { melody: null, bass: null },
  { melody: null, bass: 'G3' },
  { melody: null, bass: null },
];

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private currentStep = 0;
  private timerId: number | null = null;
  private masterGain: GainNode | null = null;

  private initContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  // Play a single soft bell / music box tone
  private playTone(freq: number, duration: number, volume: number, waveType: OscillatorType = 'sine', timeOffset = 0) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + timeOffset;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);

    // Warm bell/music box envelope
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  // Start background music loop
  startBgm() {
    if (this.isPlaying) return;
    const ctx = this.initContext();
    this.isPlaying = true;
    this.currentStep = 0;

    const stepIntervalMs = 135; // ~111 BPM 16th note rhythm

    const tick = () => {
      if (!this.isPlaying || !this.ctx) return;

      const stepData = BGM_SEQUENCE[this.currentStep % BGM_SEQUENCE.length];
      
      // Melody (soft sine / music box)
      if (stepData.melody && NOTES[stepData.melody]) {
        this.playTone(NOTES[stepData.melody], 0.28, 0.12, 'sine');
        // Gentle overtone for sparkle
        this.playTone(NOTES[stepData.melody] * 2, 0.15, 0.02, 'triangle');
      }

      // Harmony (light middle chime)
      if (stepData.harmony && NOTES[stepData.harmony]) {
        this.playTone(NOTES[stepData.harmony], 0.22, 0.04, 'sine');
      }

      // Bass (warm acoustic pluck)
      if (stepData.bass && NOTES[stepData.bass]) {
        this.playTone(NOTES[stepData.bass], 0.35, 0.08, 'triangle');
      }

      this.currentStep = (this.currentStep + 1) % BGM_SEQUENCE.length;
    };

    // Trigger first beat immediately
    tick();
    this.timerId = window.setInterval(tick, stepIntervalMs);
  }

  // Stop background music
  stopBgm() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  // Procedural Sound Effects
  playSe(type: 'choice' | 'win' | 'lose' | 'draw') {
    const ctx = this.initContext();
    const now = ctx.currentTime;

    switch (type) {
      case 'choice': {
        // Cute pop/sparkle sound
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.08);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      }
      case 'win': {
        // Cute victory fanfare: C5 -> E5 -> G5 -> C6 arpeggio with sparkle
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.09);
          gain.gain.setValueAtTime(0.001, now + i * 0.09);
          gain.gain.linearRampToValueAtTime(0.18, now + i * 0.09 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.09);
          osc.stop(now + i * 0.09 + 0.4);
        });
        break;
      }
      case 'lose': {
        // Gentle "poyo" sad drop (not harsh, cute sad melody)
        const notes = [440, 392, 349.23, 293.66];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.1);
          gain.gain.setValueAtTime(0.12, now + i * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.1);
          osc.stop(now + i * 0.1 + 0.22);
        });
        break;
      }
      case 'draw': {
        // Gentle bounce tone
        [523.25, 523.25].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.12);
          gain.gain.setValueAtTime(0.12, now + i * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.12);
          osc.stop(now + i * 0.12 + 0.16);
        });
        break;
      }
    }
  }
}

export const audioEngine = new ProceduralAudioEngine();
