// Every sound is synthesised with Web Audio (no sound files): Tom's gobble, hops and dashes, corn blips, the alarm
// sting when Clem spots you, the whoosh and thunk of a thrown carving knife, the oven's rumble and roar, near-miss
// sparkles that climb with the combo, the sad trombone of a catch and the fanfares. It starts on the first key or
// click (browsers require a gesture) and M mutes it.

import { createMusic } from './music.js';

export function createSound() {
  let ac = null;
  let master = null;
  let sfx = null;
  let noiseBuffer = null;
  let muted = false;
  let music = null;

  function unlock() {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.75;
      master.connect(ac.destination);
      sfx = ac.createGain();
      sfx.gain.value = 0.9;
      sfx.connect(master);
      noiseBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let seed = 1234567;
      for (let i = 0; i < data.length; i += 1) {
        seed = (seed * 1103515245 + 12345) >>> 0;
        data[i] = (seed / 4294967296) * 2 - 1;
      }
      music = createMusic(ac, master);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone({ freq, freq2 = freq, type = 'square', dur = 0.12, vol = 0.2, attack = 0.004, delay = 0, filter = 0 }) {
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (filter) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filter;
      osc.connect(f);
      node = f;
    }
    node.connect(gain);
    gain.connect(sfx);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise({ dur = 0.2, vol = 0.2, type = 'lowpass', f0 = 1000, f1 = f0, q = 0.8, delay = 0 }) {
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f0, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfx);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
  }

  const arpeggio = (notes, step, type = 'triangle', vol = 0.14) => notes.forEach((f, i) => tone({ freq: f, type, dur: step * 2.2, vol, delay: i * step }));

  function gobble() {
    for (let i = 0; i < 7; i += 1) {
      const f = 360 + Math.sin(i * 1.9) * 70 + (i % 2) * 60;
      tone({ freq: f, freq2: f * 0.8, type: 'sawtooth', dur: 0.06, vol: 0.12, delay: i * 0.055, filter: 1400 });
    }
  }

  const SOUNDS = {
    hop: () => tone({ freq: 380, freq2: 760, type: 'triangle', dur: 0.14, vol: 0.16 }),
    land: () => noise({ dur: 0.06, vol: 0.12, f0: 700 }),
    dash: () => noise({ dur: 0.22, vol: 0.18, type: 'bandpass', f0: 500, f1: 2600, q: 1.5 }),
    corn: () => tone({ freq: 1046, freq2: 1318, type: 'square', dur: 0.05, vol: 0.05 }),
    goal: () => arpeggio([523, 659, 784, 1046], 0.07, 'square', 0.1),
    powerup: () => arpeggio([392, 523, 659, 784, 988], 0.05, 'triangle', 0.14),
    spotted: () => {
      tone({ freq: 311, type: 'sawtooth', dur: 0.12, vol: 0.18, filter: 2000 });
      tone({ freq: 466, type: 'sawtooth', dur: 0.3, vol: 0.2, delay: 0.12, filter: 2000 });
    },
    suspicious: () => tone({ freq: 620, freq2: 760, type: 'sine', dur: 0.2, vol: 0.12 }),
    lost: () => tone({ freq: 500, freq2: 340, type: 'sine', dur: 0.3, vol: 0.1 }),
    aim: () => tone({ freq: 2600, freq2: 3200, type: 'sine', dur: 0.18, vol: 0.05 }),
    throw: () => noise({ dur: 0.28, vol: 0.22, type: 'bandpass', f0: 3200, f1: 700, q: 2 }),
    rackKnife: () => {
      tone({ freq: 2400, freq2: 1800, type: 'sine', dur: 0.12, vol: 0.06 });
      noise({ dur: 0.18, vol: 0.12, type: 'highpass', f0: 2500 });
    },
    thunk: () => {
      tone({ freq: 150, freq2: 60, type: 'triangle', dur: 0.12, vol: 0.28 });
      tone({ freq: 1700, type: 'sine', dur: 0.3, vol: 0.04 });
    },
    nearMiss: () => arpeggio([784, 988, 1175], 0.045, 'triangle', 0.12),
    combo: (e) => tone({ freq: 440 * 2 ** ((e?.mult ?? 1) / 6), freq2: 880 * 2 ** ((e?.mult ?? 1) / 6), type: 'square', dur: 0.12, vol: 0.07 }),
    ovenWarn: () => noise({ dur: 0.6, vol: 0.1, f0: 260 }),
    ovenBlast: () => noise({ dur: 1, vol: 0.3, f0: 1800, f1: 300 }),
    hit: () => {
      noise({ dur: 0.14, vol: 0.28, f0: 2400 });
      gobble();
    },
    caught: () => {
      [392, 370, 349, 294].forEach((f, i) => tone({ freq: f, freq2: f * 0.97, type: 'sawtooth', dur: i === 3 ? 0.7 : 0.26, vol: 0.16, delay: i * 0.28, filter: 1200 }));
    },
    lunge: () => noise({ dur: 0.18, vol: 0.16, type: 'bandpass', f0: 900, f1: 300 }),
    slip: () => tone({ freq: 1100, freq2: 180, type: 'sine', dur: 0.6, vol: 0.14 }),
    distracted: () => tone({ freq: 700, freq2: 900, type: 'triangle', dur: 0.2, vol: 0.1 }),
    flushed: () => tone({ freq: 220, freq2: 440, type: 'square', dur: 0.2, vol: 0.12 }),
    decoyLand: () => noise({ dur: 0.2, vol: 0.14, type: 'bandpass', f0: 1500, q: 3 }),
    hide: () => noise({ dur: 0.15, vol: 0.08, type: 'bandpass', f0: 3000, q: 1 }),
    sneak: () => arpeggio([659, 880], 0.08, 'sine', 0.12),
    exitOpen: () => arpeggio([392, 494, 587, 784], 0.09, 'triangle', 0.16),
    enraged: () => {
      tone({ freq: 880, type: 'sine', dur: 1.2, vol: 0.16 });
      tone({ freq: 1320, type: 'sine', dur: 1, vol: 0.08, delay: 0.02 });
    },
    stageClear: () => arpeggio([523, 659, 784, 1046, 784, 1046], 0.1, 'square', 0.1),
    escaped: () => arpeggio([392, 494, 587, 784, 988, 1175, 1568], 0.11, 'square', 0.11),
    select: () => tone({ freq: 660, freq2: 880, type: 'square', dur: 0.06, vol: 0.06 }),
    gobble,
  };

  return {
    unlock,
    play(name, event) {
      if (!ac || muted) return;
      const fn = SOUNDS[name];
      if (fn) fn(event);
    },
    /** Play the cue for each world event of a step. */
    onEvents(events) {
      for (const e of events) if (SOUNDS[e.type]) this.play(e.type, e);
    },
    setMood(mood) {
      if (music) music.setMood(mood);
    },
    update() {
      if (music && !muted) music.update();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.75;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
