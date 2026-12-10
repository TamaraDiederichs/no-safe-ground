import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";

/**
 * Procedural, route-aware ambience + adaptive music bed.
 * All audio is generated with WebAudio (no external assets), so it works
 * offline and adds zero network cost. Different routes get different
 * "soundscapes" (wind, distant voices, rain, room tone, memorial hush).
 *
 * Music is intentionally sparse — a slow piano/cello motif fades in on
 * narrative routes and out on gameplay/menu routes.
 *
 * Respects `nsg:cutscene-start` / `nsg:cutscene-end` so the ambience
 * ducks under cinematics, then returns.
 */

type SceneKind =
  | "silent" // menus / GDD pages
  | "workshop" // Akt 1 — warm room tone, wood, distant street
  | "courtyard" // Akt 2 — wind, distant sirens
  | "aftermath" // Akt 3 — cold wind, paper, silence
  | "memorial" // Akt 4 — low room-tone hush, drip
  | "legacy" // Akt 5 — rain, distant train
  | "intro" // Intro / prolog — soft street
  | "reflect"; // reflexion / epilog / kapitel — warm hush

function classify(pathname: string): SceneKind {
  if (pathname.startsWith("/spielen3d-akt5")) return "legacy";
  if (pathname.startsWith("/spielen3d-akt4")) return "memorial";
  if (pathname.startsWith("/spielen3d-akt3")) return "aftermath";
  if (pathname.startsWith("/spielen3d-akt2")) return "courtyard";
  if (pathname.startsWith("/spielen3d")) return "workshop";
  if (pathname.startsWith("/intro") || pathname.startsWith("/story-prolog")) return "intro";
  if (
    pathname.startsWith("/reflexion") ||
    pathname.startsWith("/epilog") ||
    pathname.startsWith("/erinnerungen") ||
    pathname.startsWith("/kapitel")
  ) return "reflect";
  return "silent";
}

type Live = {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  stops: Array<() => void>;
};

export function AmbienceManager() {
  const router = useRouter();
  const pathname = router.state.location.pathname;
  const liveRef = useRef<Live | null>(null);
  const duckedRef = useRef(false);

  useEffect(() => {
    const scene = classify(pathname);

    // Silence: tear down.
    if (scene === "silent") { teardown(liveRef.current); liveRef.current = null; return; }

    // Need a user gesture to start audio — set up a one-shot listener.
    const start = () => {
      if (liveRef.current) return;
      try { liveRef.current = buildScene(scene); } catch { /* ignore */ }
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
    // Try immediately (works if AudioContext was already unlocked earlier).
    try { liveRef.current = buildScene(scene); } catch {
      window.addEventListener("pointerdown", start, { once: true });
      window.addEventListener("keydown", start, { once: true });
    }

    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      teardown(liveRef.current);
      liveRef.current = null;
    };
  }, [pathname]);

  // Duck under cutscenes so their audio comes through cleanly.
  useEffect(() => {
    const duck = () => {
      const live = liveRef.current; if (!live) return;
      duckedRef.current = true;
      const t = live.ctx.currentTime;
      live.master.gain.cancelScheduledValues(t);
      live.master.gain.linearRampToValueAtTime(0.05, t + 0.4);
    };
    const restore = () => {
      const live = liveRef.current; if (!live || !duckedRef.current) return;
      duckedRef.current = false;
      const t = live.ctx.currentTime;
      live.master.gain.cancelScheduledValues(t);
      live.master.gain.linearRampToValueAtTime(0.32, t + 1.2);
    };
    window.addEventListener("nsg:cutscene-start", duck);
    window.addEventListener("nsg:cutscene-end", restore);
    return () => {
      window.removeEventListener("nsg:cutscene-start", duck);
      window.removeEventListener("nsg:cutscene-end", restore);
    };
  }, []);

  return null;
}

function teardown(live: Live | null) {
  if (!live) return;
  try {
    const t = live.ctx.currentTime;
    live.master.gain.cancelScheduledValues(t);
    live.master.gain.linearRampToValueAtTime(0, t + 0.6);
  } catch { /* ignore */ }
  live.stops.forEach((s) => { try { s(); } catch { /* ignore */ } });
  window.setTimeout(() => { try { live.ctx.close(); } catch { /* ignore */ } }, 800);
}

function buildScene(scene: SceneKind): Live {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctor();
  const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.6);

  const music = ctx.createGain(); music.gain.value = 0; music.connect(master);

  const stops: Array<() => void> = [];

  // ── Base wind/noise bed (filtered pink-ish noise) ─────────────────────
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.55;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf; noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "lowpass";
  noiseFilter.Q.value = 0.5;
  const noiseGain = ctx.createGain();

  switch (scene) {
    case "workshop":  noiseFilter.frequency.value = 520;  noiseGain.gain.value = 0.14; break;
    case "courtyard": noiseFilter.frequency.value = 780;  noiseGain.gain.value = 0.22; break;
    case "aftermath": noiseFilter.frequency.value = 380;  noiseGain.gain.value = 0.18; break;
    case "memorial":  noiseFilter.frequency.value = 260;  noiseGain.gain.value = 0.10; break;
    case "legacy":    noiseFilter.frequency.value = 1800; noiseGain.gain.value = 0.24; break; // rain
    case "intro":     noiseFilter.frequency.value = 620;  noiseGain.gain.value = 0.16; break;
    case "reflect":   noiseFilter.frequency.value = 300;  noiseGain.gain.value = 0.08; break;
    default:          noiseFilter.frequency.value = 400;  noiseGain.gain.value = 0.08;
  }
  noise.connect(noiseFilter).connect(noiseGain).connect(master);
  noise.start();
  stops.push(() => { try { noise.stop(); } catch { /* */ } });

  // ── Distant church bell / clock chime cluster (workshop, intro) ──────
  if (scene === "workshop" || scene === "intro" || scene === "reflect") {
    const bell = () => {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = 220 + Math.random() * 40;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 3.3);
    };
    const id = window.setInterval(bell, 14000 + Math.random() * 8000);
    stops.push(() => window.clearInterval(id));
  }

  // ── Footstep taps in the distance (courtyard, aftermath) ─────────────
  if (scene === "courtyard" || scene === "aftermath") {
    const step = () => {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = "triangle";
      o.frequency.value = 140 + Math.random() * 80;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.04, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.2);
    };
    const id = window.setInterval(step, 900 + Math.random() * 1400);
    stops.push(() => window.clearInterval(id));
  }

  // ── Distant siren (courtyard only, occasional) ───────────────────────
  if (scene === "courtyard") {
    const siren = () => {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = 580;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.3;
      const lfoG = ctx.createGain(); lfoG.gain.value = 80;
      lfo.connect(lfoG).connect(o.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.025, t + 1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 8);
      o.connect(g).connect(master);
      o.start(t); lfo.start(t);
      o.stop(t + 8.2); lfo.stop(t + 8.2);
    };
    const id = window.setInterval(siren, 26000 + Math.random() * 20000);
    stops.push(() => window.clearInterval(id));
  }

  // ── Water drip (memorial) ────────────────────────────────────────────
  if (scene === "memorial") {
    const drip = () => {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = 900 + Math.random() * 300;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.04, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.3);
    };
    const id = window.setInterval(drip, 3600 + Math.random() * 3000);
    stops.push(() => window.clearInterval(id));
  }

  // ── Distant train horn (legacy) ──────────────────────────────────────
  if (scene === "legacy") {
    const train = () => {
      const t = ctx.currentTime;
      const o1 = ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 165;
      const o2 = ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = 220;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500;
      o1.connect(f); o2.connect(f); f.connect(g).connect(master);
      o1.start(t); o2.start(t); o1.stop(t + 4.2); o2.stop(t + 4.2);
    };
    const id = window.setInterval(train, 32000 + Math.random() * 20000);
    stops.push(() => window.clearInterval(id));
  }

  // ── Adaptive music bed — slow piano/cello pad on narrative routes ────
  const wantsMusic = scene === "intro" || scene === "reflect" || scene === "memorial";
  if (wantsMusic) {
    music.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 8);
    // cello-ish drone (two detuned sines)
    const drone = (freq: number, det: number, gain: number) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq; o.detune.value = det;
      const g = ctx.createGain(); g.gain.value = gain;
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 800;
      o.connect(f).connect(g).connect(music);
      // slow swell
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
      const lfoG = ctx.createGain(); lfoG.gain.value = gain * 0.4;
      lfo.connect(lfoG).connect(g.gain);
      o.start(); lfo.start();
      stops.push(() => { try { o.stop(); lfo.stop(); } catch { /* */ } });
    };
    drone(130.81, -6, 0.22); // C3
    drone(196.0, +4, 0.16);  // G3

    // Sparse piano motif every ~9s
    const notes = [523.25, 392.0, 349.23, 440.0, 329.63, 261.63];
    let step = 0;
    const pluck = () => {
      const t = ctx.currentTime;
      const f = notes[step % notes.length]; step++;
      const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
      o.connect(g).connect(music);
      o.start(t); o.stop(t + 3.6);
    };
    const id = window.setInterval(pluck, 9000);
    stops.push(() => window.clearInterval(id));
  }

  return { ctx, master, music, stops };
}

export default AmbienceManager;