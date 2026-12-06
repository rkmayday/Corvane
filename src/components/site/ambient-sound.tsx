"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const KEY = "corvane:sound";

/** Fired by FrostTransition when the ice starts to freeze over the page. */
export const FROST_EVENT = "corvane:frost";

/**
 * Optional sound, after igloo.inc: arctic wind and ice, synthesised with Web Audio (no audio files). Off by default
 * and only ever started by a click (browsers require a gesture anyway); the choice is remembered.
 *
 * - Wind: looping noise through a band-pass filter whose frequency and level drift on slow LFOs, so it gusts.
 * - Ice: on each page transition, a short train of high, crackling noise ticks as the frost spreads.
 */
export function AmbientSound() {
  const [on, setOn] = React.useState(false);
  const audio = React.useRef<{ ctx: AudioContext; master: GainNode; noise: AudioBuffer } | null>(null);

  const ensure = React.useCallback(() => {
    if (audio.current) return audio.current;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Two seconds of brown-ish noise, looped.
    const len = ctx.sampleRate * 2;
    const noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }

    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 420;
    band.Q.value = 0.7;
    const gust = ctx.createGain();
    gust.gain.value = 0.55;
    src.connect(band).connect(gust).connect(master);

    // Slow LFOs: the filter sweeps (howl) and the level breathes (gusts).
    const lfo = (freq: number, depth: number, target: AudioParam) => {
      const o = ctx.createOscillator();
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = depth;
      o.connect(g).connect(target);
      o.start();
    };
    lfo(0.07, 260, band.frequency);
    lfo(0.11, 0.3, gust.gain);
    lfo(0.023, 0.15, gust.gain);
    src.start();

    audio.current = { ctx, master, noise };
    return audio.current;
  }, []);

  const crackle = React.useCallback(() => {
    const a = audio.current;
    if (!a || a.ctx.state !== "running") return;
    const { ctx, master, noise } = a;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.value = 0;
    hp.connect(g).connect(master);
    const t = ctx.currentTime;
    // 14 ticks spread over ~0.6 s, quieter as the front reaches the edges.
    for (let i = 0; i < 14; i++) {
      const at = t + i * 0.04 + Math.random() * 0.03;
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.connect(hp);
      s.start(at, Math.random() * 1.8, 0.03);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.9 * (1 - i / 16), at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
    }
    setTimeout(() => hp.disconnect(), 1200);
  }, []);

  const set = React.useCallback(
    (next: boolean) => {
      setOn(next);
      try {
        localStorage.setItem(KEY, next ? "1" : "0");
      } catch {}
      if (!next && !audio.current) return;
      const a = ensure();
      const t = a.ctx.currentTime;
      a.master.gain.cancelScheduledValues(t);
      a.master.gain.setValueAtTime(a.master.gain.value, t);
      if (next) {
        void a.ctx.resume();
        a.master.gain.linearRampToValueAtTime(0.22, t + 1.6);
      } else {
        a.master.gain.linearRampToValueAtTime(0, t + 0.6);
        setTimeout(() => void a.ctx.suspend(), 700);
      }
    },
    [ensure],
  );

  // Remembered "on": resume on the first gesture of the visit (autoplay rules).
  React.useEffect(() => {
    let wanted = false;
    try {
      wanted = localStorage.getItem(KEY) === "1";
    } catch {}
    if (!wanted) return;
    setOn(true);
    const start = () => set(true);
    window.addEventListener("pointerdown", start, { once: true });
    return () => window.removeEventListener("pointerdown", start);
  }, [set]);

  React.useEffect(() => {
    window.addEventListener(FROST_EVENT, crackle);
    return () => window.removeEventListener(FROST_EVENT, crackle);
  }, [crackle]);

  React.useEffect(() => () => void audio.current?.ctx.close(), []);

  return (
    <button
      type="button"
      onClick={() => set(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-full border border-white/10 bg-[#04060b]/50 px-3 py-2.5 sm:bottom-5 sm:left-5 sm:px-3.5 sm:py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/70 backdrop-blur-md transition-colors hover:text-[#f3efe6]"
    >
      <span aria-hidden className="flex h-3 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("w-[2px] rounded-full bg-current", on ? "sound-bar" : "h-[3px]")}
            style={on ? { animationDelay: `${i * 0.13}s` } : undefined}
          />
        ))}
      </span>
      <span className="hidden sm:inline">Sound: {on ? "On" : "Off"}</span>
    </button>
  );
}
