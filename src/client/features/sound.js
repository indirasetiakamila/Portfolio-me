// Sound effects, made on the spot with the Web Audio API. No audio files.

/* short sounds made on the spot, only after a visitor taps something */
export let audioContext;
export function withAudio(f) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume();
    f(audioContext, audioContext.currentTime);
  } catch {}
}

export function playTone(f0, f1, d, v = 0.2, type = 'sine', at = 0) {
  return withAudio((c, t) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t + at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + d);
    g.gain.setValueAtTime(v, t + at);
    g.gain.exponentialRampToValueAtTime(0.001, t + at + d);
    o.connect(g).connect(c.destination);
    o.start(t + at);
    o.stop(t + at + d);
  });
}

export function playNoise(d, f0, f1, v = 0.18, q = 0.8) {
  return withAudio((c, t) => {
    const n = (c.sampleRate * d) | 0;
    const b = c.createBuffer(1, n, c.sampleRate);
    const a = b.getChannelData(0);
    for (let i = 0; i < n; i++) {
      a[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource();
    const l = c.createBiquadFilter();
    const g = c.createGain();
    s.buffer = b;
    l.type = 'bandpass';
    l.Q.value = q;
    l.frequency.setValueAtTime(f0, t);
    l.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v, t + d * 0.12);
    g.gain.setValueAtTime(v, t + d * 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(l).connect(g).connect(c.destination);
    s.start(t);
  });
}
