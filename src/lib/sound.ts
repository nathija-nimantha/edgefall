"use client";

// Tiny synthesized sound kit (no audio files): stone-on-stone clicks and a soft chime.

import { getSettings } from "./settings";

export type SoundName = "select" | "move" | "push" | "eject" | "win" | "lose" | "notify";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function knock(ac: AudioContext, at: number, freq: number, gain: number, decay: number) {
  // Filtered noise burst + short sine body = a glassy "clack".
  const len = Math.floor(ac.sampleRate * 0.05);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const noise = ac.createBufferSource();
  noise.buffer = buffer;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq * 2.2;
  bp.Q.value = 4;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(gain * 0.9, at);
  ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
  noise.connect(bp).connect(ng).connect(ac.destination);
  noise.start(at);

  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.7, at + decay);
  const og = ac.createGain();
  og.gain.setValueAtTime(gain * 0.5, at);
  og.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(og).connect(ac.destination);
  osc.start(at);
  osc.stop(at + decay + 0.02);
}

function tone(ac: AudioContext, at: number, freq: number, gain: number, dur: number) {
  const osc = ac.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

export function play(name: SoundName) {
  if (!getSettings().sound) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + 0.005;
  switch (name) {
    case "select":
      knock(ac, t, 1800, 0.12, 0.04);
      break;
    case "move":
      knock(ac, t, 900, 0.22, 0.08);
      break;
    case "push":
      knock(ac, t, 700, 0.3, 0.1);
      knock(ac, t + 0.07, 820, 0.22, 0.08);
      break;
    case "eject":
      knock(ac, t, 650, 0.3, 0.1);
      knock(ac, t + 0.18, 300, 0.35, 0.25);
      break;
    case "win":
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ac, t + i * 0.11, f, 0.12, 0.6));
      break;
    case "lose":
      [392, 329.63, 261.63].forEach((f, i) => tone(ac, t + i * 0.16, f, 0.1, 0.7));
      break;
    case "notify":
      tone(ac, t, 880, 0.08, 0.25);
      tone(ac, t + 0.12, 1174.66, 0.08, 0.3);
      break;
  }
}

export function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore */
    }
  }
}
