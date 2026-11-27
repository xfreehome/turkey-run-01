// Sound, synthesized with WebAudio: no audio files, nothing fetched.
// A gobble, a jump blip, corn chimes, a hit thud, a caught sting and a win
// fanfare, plus a soft farm ambience. M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let ambienceTimer = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, when = 0, low = 400) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone(320, 0.14, 'sine', 0.16, 0, 640);
    },
    land() {
      noise(0.08, 0.10, 0, 300);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.14);
      tone(1320, 0.12, 'sine', 0.10, 0.07);
    },
    gold() {
      tone(660, 0.1, 'triangle', 0.16);
      tone(880, 0.1, 'triangle', 0.16, 0.08);
      tone(1320, 0.18, 'triangle', 0.16, 0.16);
    },
    hit() {
      noise(0.22, 0.22, 0, 500);
      tone(140, 0.22, 'sawtooth', 0.14, 0, 70);
    },
    burst() {
      noise(0.3, 0.10, 0, 1200);
      tone(440, 0.25, 'sine', 0.10, 0, 880);
    },
    gobble() {
      const notes = [420, 380, 460, 340, 500];
      notes.forEach((f, i) => tone(f, 0.09, 'square', 0.07, i * 0.09, f * 0.8));
    },
    caught() {
      tone(392, 0.22, 'sawtooth', 0.16, 0, 370);
      tone(311, 0.22, 'sawtooth', 0.16, 0.2, 290);
      tone(233, 0.5, 'sawtooth', 0.16, 0.4, 110);
    },
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.13));
      tone(1319, 0.4, 'triangle', 0.14, 0.55);
    },
    stage() {
      tone(587, 0.12, 'triangle', 0.12);
      tone(880, 0.16, 'triangle', 0.12, 0.1);
    },
    startAmbience() {
      if (ambienceTimer) return;
      ambienceTimer = setInterval(() => {
        if (muted) return;
        if (Math.random() < 0.5) tone(1200 + Math.random() * 800, 0.3, 'sine', 0.02, 0, 900);
      }, 2600);
    },
    stopAmbience() {
      if (ambienceTimer) {
        clearInterval(ambienceTimer);
        ambienceTimer = null;
      }
    },
  };
}
