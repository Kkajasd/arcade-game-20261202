// All sound is synthesised with WebAudio oscillators — no audio files, no network.
// The context is created lazily on the first player gesture, so a silent page load
// never asks the browser for sound. Every effect is a short envelope over one or two
// tones; nothing here loops, and nothing here is music.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  /** One tone: frequency slides from `from` to `to` over `seconds`, then stops. */
  function tone(from, to, seconds, type, volume, delay = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, from), start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    /** Call from any player gesture so later effects may sound. */
    unlock() {
      ensure();
    },
    /** A spark collected: the pitch climbs with the combo, so a chain sings upward. */
    spark(combo) {
      const base = 520 * Math.pow(1.059463, Math.min(combo, 12));
      tone(base, base * 1.5, 0.12, 'sine', 0.16);
      tone(base * 2, base * 2.4, 0.08, 'triangle', 0.06);
    },
    /** A sunburst: a bright two-note chime. */
    sunburst() {
      tone(660, 990, 0.22, 'sine', 0.18);
      tone(990, 1320, 0.26, 'sine', 0.12, 0.07);
    },
    /** A heart picked up: a warm low swell. */
    heart() {
      tone(392, 523, 0.3, 'sine', 0.16);
    },
    /** A shard shatters under a dash: a bright crack. */
    shatter() {
      tone(1800, 500, 0.09, 'square', 0.07);
      tone(900, 300, 0.14, 'triangle', 0.1);
    },
    /** The ember is hit: a low thud and a falling tone. */
    hit() {
      tone(220, 55, 0.35, 'sawtooth', 0.2);
      tone(110, 40, 0.4, 'square', 0.1, 0.02);
    },
    /** A dash: a short airy whoosh upward. */
    dash() {
      tone(300, 900, 0.16, 'sine', 0.1);
    },
    /** A new wave: a two-note horn. */
    wave() {
      tone(330, 330, 0.14, 'triangle', 0.12);
      tone(440, 440, 0.2, 'triangle', 0.12, 0.12);
    },
    /** Game over: three descending notes. */
    over() {
      tone(392, 392, 0.22, 'triangle', 0.14);
      tone(311, 311, 0.22, 'triangle', 0.14, 0.2);
      tone(233, 220, 0.5, 'triangle', 0.14, 0.4);
    },
    setMuted(value) {
      muted = value;
    },
  };
}
