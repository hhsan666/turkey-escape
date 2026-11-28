// A little country-fair band played live by a step sequencer: a plucked banjo melody on the G major pentatonic,
// an upright-jug bass and a washboard shuffle. Calm on patrol, a nervous minor turn when Clem is suspicious, and
// twice as busy when he gives chase. Notes are scheduled a short way ahead of the audio clock.

const G_PENTA = [196, 220, 247, 294, 330, 392, 440, 494, 587, 659];
const TUNES = {
  calm: { bpm: 108, melody: [5, -1, 7, 5, 4, -1, 3, 4, 5, 7, 8, 7, 5, -1, 4, 3], bass: [0, 0, 3, 3] },
  tense: { bpm: 126, melody: [4, 3, 4, -1, 2, 3, 2, -1, 4, 5, 4, 3, 2, -1, 1, -1], bass: [1, 1, 0, 0] },
  chase: { bpm: 168, melody: [5, 7, 8, 7, 5, 4, 5, 7, 8, 9, 8, 7, 5, 4, 3, 4], bass: [0, 3, 1, 4] },
  menu: { bpm: 100, melody: [3, 5, 7, 5, 8, 7, 5, -1, 4, 5, 3, 2, 3, -1, -1, -1], bass: [0, 3, 0, 4] },
};

export function createMusic(ac, out) {
  const bus = ac.createGain();
  bus.gain.value = 0.32;
  bus.connect(out);
  let mood = 'menu';
  let step = 0;
  let nextTime = ac.currentTime + 0.1;

  function pluck(freq, t, vol, bright) {
    const osc = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq * 1.01, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright, t);
    filter.frequency.exponentialRampToValueAtTime(400, t + 0.25);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  function jug(freq, t, len) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq / 2, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(t);
    osc.stop(t + len + 0.05);
  }

  function scrape(t, vol) {
    const len = 0.05;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate);
    const data = buffer.getChannelData(0);
    let s = 99991 + Math.floor(t * 1000);
    for (let i = 0; i < data.length; i += 1) {
      s = (s * 1664525 + 1013904223) >>> 0;
      data[i] = ((s / 4294967296) * 2 - 1) * (1 - i / data.length);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3500;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(t);
  }

  return {
    setMood(next) {
      if (TUNES[next] && next !== mood) {
        mood = next;
        step = step - (step % 4);
      }
    },
    update() {
      const tune = TUNES[mood];
      const stepLen = 60 / tune.bpm / 2;
      if (nextTime < ac.currentTime - 0.5) nextTime = ac.currentTime + 0.05;
      while (nextTime < ac.currentTime + 0.18) {
        const i = step % 16;
        const note = tune.melody[i];
        if (note >= 0) pluck(G_PENTA[note], nextTime, mood === 'chase' ? 0.16 : 0.13, mood === 'chase' ? 4200 : 2800);
        if (i % 4 === 0) jug(G_PENTA[tune.bass[(i / 4) % 4]], nextTime, stepLen * 1.8);
        if (i % 2 === 1 || mood === 'chase') scrape(nextTime, mood === 'chase' ? 0.12 : 0.07);
        step += 1;
        nextTime += stepLen;
      }
    },
  };
}
