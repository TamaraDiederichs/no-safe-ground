// Shared cinematic engine helpers for the 3D acts.
// Centralizes post-processing, head motion, persistent game state,
// and musical cues so each act file only needs ~10 extra lines.

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FilmPass } from "three/examples/jsm/postprocessing/FilmPass.js";

// ─────────────────────────────────────────────────────────────────────────────
// Post-processing: Bloom + Film grain + Vignette, per-act preset
// ─────────────────────────────────────────────────────────────────────────────
export type AktPreset = "akt1" | "akt2" | "akt3" | "akt4" | "akt5";

type PresetCfg = {
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  grain: number;
  vignetteDarkness: number;
  vignetteOffset: number;
  tint: [number, number, number]; // multiplicative tint applied in vignette pass
};

const PRESETS: Record<AktPreset, PresetCfg> = {
  akt1: { bloomStrength: 0.55, bloomRadius: 0.7, bloomThreshold: 0.82, grain: 0.12, vignetteDarkness: 0.27, vignetteOffset: 1.28, tint: [1.38, 1.31, 1.2] },
  akt2: { bloomStrength: 0.4,  bloomRadius: 0.55, bloomThreshold: 0.9, grain: 0.18, vignetteDarkness: 0.33, vignetteOffset: 1.22, tint: [1.28, 1.3, 1.36] },
  akt3: { bloomStrength: 0.3,  bloomRadius: 0.5, bloomThreshold: 0.95, grain: 0.22, vignetteDarkness: 0.35, vignetteOffset: 1.2,  tint: [1.34, 1.28, 1.2] },
  akt4: { bloomStrength: 0.45, bloomRadius: 0.6, bloomThreshold: 0.85, grain: 0.16, vignetteDarkness: 0.28, vignetteOffset: 1.28, tint: [1.36, 1.29, 1.2] },
  akt5: { bloomStrength: 0.6,  bloomRadius: 0.8, bloomThreshold: 0.78, grain: 0.1,  vignetteDarkness: 0.22, vignetteOffset: 1.32, tint: [1.34, 1.34, 1.36] },
};

const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    offset: { value: 1.0 },
    darkness: { value: 1.1 },
    tint: { value: new THREE.Vector3(1, 1, 1) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float darkness;
    uniform vec3 tint;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - 0.5) * vec2(offset);
      float vig = smoothstep(0.8, 0.2, dot(uv, uv) * darkness);
      vec3 rgb = tex.rgb * tint * mix(0.85, 1.0, vig);
      gl_FragColor = vec4(rgb, tex.a);
    }
  `,
};

export type AktComposer = {
  composer: EffectComposer;
  setSize: (w: number, h: number) => void;
  render: (dt: number) => void;
  dispose: () => void;
};

export function createComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  preset: AktPreset,
  width: number,
  height: number,
): AktComposer {
  const cfg = PRESETS[preset];
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);

  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), cfg.bloomStrength, cfg.bloomRadius, cfg.bloomThreshold);
  composer.addPass(bloom);

  const film = new FilmPass(cfg.grain, false);
  composer.addPass(film);

  const vignette = new ShaderPass(VignetteShader);
  vignette.uniforms.darkness.value = cfg.vignetteDarkness;
  vignette.uniforms.offset.value = cfg.vignetteOffset;
  vignette.uniforms.tint.value = new THREE.Vector3(...cfg.tint);
  vignette.renderToScreen = true;
  composer.addPass(vignette);

  return {
    composer,
    setSize: (w, h) => {
      composer.setSize(w, h);
      bloom.setSize(w, h);
    },
    render: (dt) => composer.render(dt),
    dispose: () => {
      composer.dispose();
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Camera head motion: damped idle sway + subtle walking bob harmonics
// ─────────────────────────────────────────────────────────────────────────────
export type HeadMotion = {
  apply: (yaw: THREE.Object3D, pitch: THREE.Object3D, dt: number, walking: number, t: number) => void;
};

export type InteractionCandidate = {
  kind: string;
  label: string | null;
  object: THREE.Object3D;
};

export function createHeadMotion(intensity = 1): HeadMotion {
  // Persistent low-frequency drift so the camera never sits perfectly still.
  let driftX = 0;
  let driftY = 0;
  let driftZ = 0;
  const phaseA = Math.random() * Math.PI * 2;
  const phaseB = Math.random() * Math.PI * 2;
  return {
    apply(_yaw, pitch, dt, walking, t) {
      const time = t * 0.001;
      // smooth pseudo-Perlin via summed sinusoids
      const tx = Math.sin(time * 0.31 + phaseA) * 0.6 + Math.sin(time * 0.13 + phaseB) * 0.4;
      const ty = Math.cos(time * 0.27 + phaseB) * 0.5 + Math.sin(time * 0.09) * 0.5;
      const tz = Math.sin(time * 0.18 + phaseA * 0.5) * 0.5;
      // exponential smoothing
      const k = 1 - Math.exp(-dt * 2.5);
      driftX += (tx - driftX) * k;
      driftY += (ty - driftY) * k;
      driftZ += (tz - driftZ) * k;
      const idle = 1 - walking * 0.65;
      const ampPitch = 0.0042 * intensity * idle;
      const ampRoll = 0.006 * intensity * idle;
      pitch.rotation.x += driftY * ampPitch;
      pitch.rotation.z = driftZ * ampRoll + Math.sin(time * 0.7) * 0.003 * walking;
      // subtle horizontal head-turn drift (additive yaw nudge)
      pitch.rotation.y = driftX * 0.0035 * intensity * idle;
    },
  };
}

export function findFocusedInteraction(
  camera: THREE.Camera,
  candidates: InteractionCandidate[],
  maxDistance = 4.1,
): InteractionCandidate | null {
  const camPos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  camera.getWorldPosition(camPos);
  camera.getWorldDirection(dir);

  const ray = new THREE.Raycaster(camPos, dir, 0.05, maxDistance);
  const hits = ray.intersectObjects(candidates.map((candidate) => candidate.object), true);
  if (hits.length > 0) {
    let o: THREE.Object3D | null = hits[0].object;
    while (o && !o.userData.kind) o = o.parent;
    if (o?.userData.kind) {
      return {
        kind: o.userData.kind as string,
        label: (o.userData.label as string) ?? null,
        object: o,
      };
    }
  }

  let best: { score: number; candidate: InteractionCandidate } | null = null;
  for (const candidate of candidates) {
    const worldPos = new THREE.Vector3();
    candidate.object.getWorldPosition(worldPos);
    const to = worldPos.sub(camPos);
    const distance = to.length();
    if (distance > maxDistance || distance < 0.05) continue;
    to.normalize();
    const alignment = dir.dot(to);
    if (alignment < 0.93) continue;
    const score = alignment * 2 - distance * 0.22;
    if (!best || score > best.score) best = { score, candidate };
  }

  return best?.candidate ?? null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Persistent cross-act game state in localStorage
// ─────────────────────────────────────────────────────────────────────────────
const STORAGE_KEY = "nsg.gamestate.v1";

export type CrossActState = {
  akt1?: Record<string, unknown>;
  akt2?: Record<string, unknown>;
  akt3?: Record<string, unknown>;
  akt4?: Record<string, unknown>;
  akt5?: Record<string, unknown>;
};

export function loadCrossActState(): CrossActState {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as CrossActState;
  } catch {
    return {};
  }
}

export function saveActState(akt: AktPreset, state: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    const all = loadCrossActState();
    all[akt] = state;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* ignore quota / privacy errors */
  }
}

export function loadActState<T extends Record<string, unknown>>(akt: AktPreset): T | null {
  const all = loadCrossActState();
  return (all[akt] as T) ?? null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Musical cue: single solo-instrument note triggered at decision moments
// ─────────────────────────────────────────────────────────────────────────────
type CuePreset = {
  freqs: number[]; // overtones blended together
  attack: number;
  release: number;
  peakGain: number;
  type: OscillatorType;
  filterHz: number;
};

const CUE_PRESETS: Record<AktPreset, CuePreset> = {
  // Akt I — warm cello D2 + harmonics
  akt1: { freqs: [73.42, 146.83, 220.0], attack: 1.2, release: 4.5, peakGain: 0.09, type: "sine", filterHz: 900 },
  // Akt II — dissonant minor 2nd (A2 + Bb2)
  akt2: { freqs: [110, 116.54, 220], attack: 0.4, release: 6.0, peakGain: 0.07, type: "sawtooth", filterHz: 600 },
  // Akt III — hollow open fifth, ash piano (C2 + G2)
  akt3: { freqs: [65.41, 98.0, 196.0], attack: 0.05, release: 7.0, peakGain: 0.075, type: "triangle", filterHz: 720 },
  // Akt IV — major add9 warmth (F2 + C3 + G3)
  akt4: { freqs: [87.31, 130.81, 196.0], attack: 1.6, release: 5.5, peakGain: 0.08, type: "sine", filterHz: 1100 },
  // Akt V — rising perfect 4th aspirational (D3 + G3 + D4)
  akt5: { freqs: [146.83, 196.0, 293.66], attack: 0.9, release: 6.5, peakGain: 0.09, type: "sine", filterHz: 1400 },
};

export function playMusicalCue(audioCtx: AudioContext, akt: AktPreset, masterGain?: GainNode): void {
  const cfg = CUE_PRESETS[akt];
  const now = audioCtx.currentTime;
  const out = audioCtx.createGain();
  out.gain.value = 0;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cfg.filterHz;
  filter.Q.value = 0.7;
  out.connect(filter);
  filter.connect(masterGain ?? audioCtx.destination);

  cfg.freqs.forEach((f, i) => {
    const osc = audioCtx.createOscillator();
    osc.type = cfg.type;
    osc.frequency.value = f;
    // slight detune per partial for life
    osc.detune.value = (i - 1) * 4;
    const partialGain = audioCtx.createGain();
    partialGain.gain.value = 1 / (i + 1);
    osc.connect(partialGain);
    partialGain.connect(out);
    osc.start(now);
    osc.stop(now + cfg.attack + cfg.release + 0.5);
  });

  // ADSR envelope
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(cfg.peakGain, now + cfg.attack);
  out.gain.exponentialRampToValueAtTime(0.0001, now + cfg.attack + cfg.release);

  // Slow LFO on filter for breath
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.3;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = cfg.filterHz * 0.15;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start(now);
  lfo.stop(now + cfg.attack + cfg.release + 0.5);
}

// ─────────────────────────────────────────────────────────────────────────────
// Ambient OGG loader (fallback-friendly — caller already runs procedural drone)
// ─────────────────────────────────────────────────────────────────────────────
export type AmbientLoop = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  stop: () => void;
};

export async function loadAmbientLoop(
  audioCtx: AudioContext,
  url: string,
  targetGain = 0.18,
  destination?: AudioNode,
): Promise<AmbientLoop | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const audioBuf = await audioCtx.decodeAudioData(buf);
    const src = audioCtx.createBufferSource();
    src.buffer = audioBuf;
    src.loop = true;
    const g = audioCtx.createGain();
    g.gain.value = 0;
    src.connect(g);
    g.connect(destination ?? audioCtx.destination);
    src.start();
    g.gain.linearRampToValueAtTime(targetGain, audioCtx.currentTime + 3.0);
    return {
      source: src,
      gain: g,
      stop: () => {
        try {
          g.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.5);
          src.stop(audioCtx.currentTime + 1.6);
        } catch {
          /* ignore */
        }
      },
    };
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// First-Person Rig — visible arms, hand, flashlight body + real SpotLight,
// and lower-body legs/feet visible when the player looks down.
// Parented to the camera's pitch object so it moves naturally with the head.
// ─────────────────────────────────────────────────────────────────────────────
export type FirstPersonRig = {
  group: THREE.Group;
  setFlashlight: (on: boolean) => void;
  update: (dt: number, walking: number, t: number) => void;
  dispose: () => void;
};

export function createFirstPersonRig(
  pitchObject: THREE.Object3D,
  opts: { skin?: number; sleeve?: number; flashlightColor?: number } = {},
): FirstPersonRig {
  const skinColor = opts.skin ?? 0xb98a6e;
  const sleeveColor = opts.sleeve ?? 0x231d17;
  const lightColor = opts.flashlightColor ?? 0xfff1c8;

  const group = new THREE.Group();
  group.name = "fp-rig";
  // Render rig on top so it never z-fights with world geometry close to face.
  group.renderOrder = 999;
  pitchObject.add(group);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.85, metalness: 0.02 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.95, metalness: 0.0 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.4, metalness: 0.8 });
  const lensOff = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.5, metalness: 0.3 });
  const lensOn = new THREE.MeshStandardMaterial({
    color: lightColor,
    emissive: lightColor,
    emissiveIntensity: 2.8,
    roughness: 0.3,
    metalness: 0.1,
  });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x2a241d, roughness: 0.95 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x140e0a, roughness: 0.9 });

  // ── Right arm holding flashlight ───────────────────────────────────────
  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, -0.32, -0.55);
  rightArm.rotation.set(-0.35, -0.12, 0.05);
  group.add(rightArm);

  const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.36, 14), sleeveMat);
  sleeveR.rotation.x = Math.PI / 2;
  sleeveR.position.z = 0.0;
  rightArm.add(sleeveR);

  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), skinMat);
  handR.scale.set(1.0, 0.85, 1.35);
  handR.position.set(0.0, -0.01, -0.22);
  rightArm.add(handR);

  // Flashlight body
  const flashlight = new THREE.Group();
  flashlight.position.set(0.0, -0.005, -0.32);
  rightArm.add(flashlight);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 18), metalMat);
  body.rotation.x = Math.PI / 2;
  flashlight.add(body);
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.05, 20), metalMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.z = -0.11;
  flashlight.add(bezel);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 20), lensOff);
  lens.position.z = -0.136;
  lens.rotation.y = Math.PI;
  flashlight.add(lens);

  // ── Left arm (relaxed at side / occasionally visible) ─────────────────
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.3, -0.42, -0.45);
  leftArm.rotation.set(-0.15, 0.18, -0.08);
  group.add(leftArm);
  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.38, 14), sleeveMat);
  sleeveL.rotation.x = Math.PI / 2;
  leftArm.add(sleeveL);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), skinMat);
  handL.scale.set(1.0, 0.85, 1.3);
  handL.position.set(0.0, -0.01, -0.22);
  leftArm.add(handL);

  // ── Lower body: torso bottom + legs + feet, visible when looking down ──
  const lower = new THREE.Group();
  lower.position.set(0, -1.05, -0.05);
  group.add(lower);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 0.26), sleeveMat);
  torso.position.y = 0.5;
  lower.add(torso);

  const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.7, 12);
  const legL = new THREE.Mesh(legGeo, trouserMat);
  legL.position.set(-0.11, 0.0, 0.0);
  lower.add(legL);
  const legR = new THREE.Mesh(legGeo, trouserMat);
  legR.position.set(0.11, 0.0, 0.0);
  lower.add(legR);

  const shoeGeo = new THREE.BoxGeometry(0.13, 0.07, 0.22);
  const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
  shoeL.position.set(-0.11, -0.38, 0.05);
  lower.add(shoeL);
  const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
  shoeR.position.set(0.11, -0.38, 0.05);
  lower.add(shoeR);

  // ── Real SpotLight (the flashlight beam) ───────────────────────────────
  const spot = new THREE.SpotLight(lightColor, 0, 20, Math.PI / 4.6, 0.72, 1.1);
  spot.position.set(0.0, 0.0, -0.15);
  spot.target.position.set(0, 0, -2);
  flashlight.add(spot);
  flashlight.add(spot.target);
  // soft fill so the very near area isn't pitch-black even with light off
  const fill = new THREE.PointLight(0xffeccb, 0.18, 2.5, 2.0);
  fill.position.set(0, 0.05, -0.1);
  group.add(fill);

  let toggleKick = 0;
  let toggleAudioCtx: AudioContext | null = null;
  const playToggleClick = (enabled: boolean) => {
    if (typeof window === "undefined") return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      toggleAudioCtx ??= new Ctx();
    } catch {
      return;
    }
    const ctx = toggleAudioCtx;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(enabled ? 980 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(enabled ? 640 : 460, now + 0.055);
    filter.type = "highpass";
    filter.frequency.value = 420;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  };

  // ── Flashlight on/off state, synced via window event + localStorage ────
  const readStored = () => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem("nsg.flashlight") !== "0";
  };
  let on = readStored();
  const applyOn = (v: boolean) => {
    const changed = on !== v;
    on = v;
    spot.intensity = v ? 7.25 : 0;
    lens.material = v ? lensOn : lensOff;
    fill.intensity = v ? 0.42 : 0.2;
    if (changed) {
      toggleKick = 1;
      playToggleClick(v);
    }
  };
  applyOn(on);

  const onEvt = (e: Event) => {
    const ce = e as CustomEvent<{ on: boolean }>;
    if (ce.detail && typeof ce.detail.on === "boolean") applyOn(ce.detail.on);
    else applyOn(readStored());
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "f" || e.key === "F" || e.key === "t" || e.key === "T") {
      const next = !on;
      try { window.localStorage.setItem("nsg.flashlight", next ? "1" : "0"); } catch { /* ignore */ }
      applyOn(next);
      window.dispatchEvent(new CustomEvent("nsg:flashlight", { detail: { on: next } }));
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("nsg:flashlight", onEvt as EventListener);
    window.addEventListener("keydown", onKey);
  }

  // ── Per-frame animation: breathing, sway, walking arm/leg bob ─────────
  let walkPhase = 0;
  let smoothWalk = 0;
  const update = (dt: number, walking: number, t: number) => {
    smoothWalk += (walking - smoothWalk) * Math.min(1, dt * 6);
    walkPhase += dt * (6 + walking * 4);
    toggleKick = Math.max(0, toggleKick - dt * 3.4);
    const time = t * 0.001;
    const breathe = Math.sin(time * 1.1) * 0.012;
    const sway = Math.sin(time * 0.7) * 0.006;
    const kick = Math.sin((1 - toggleKick) * Math.PI) * 0.08 * toggleKick;

    // right arm: subtle aim sway + walking bob
    rightArm.position.y = -0.32 + breathe + Math.sin(walkPhase) * 0.012 * smoothWalk - kick * 0.18;
    rightArm.position.x = 0.28 + sway + Math.cos(walkPhase) * 0.008 * smoothWalk;
    rightArm.rotation.x = -0.35 + Math.sin(walkPhase * 0.5) * 0.04 * smoothWalk - kick;
    rightArm.rotation.z = 0.05 + sway * 0.4 + kick * 0.26;

    // left arm counter-swing
    leftArm.position.y = -0.42 + breathe * 0.8 - Math.sin(walkPhase) * 0.014 * smoothWalk;
    leftArm.rotation.x = -0.15 - Math.sin(walkPhase) * 0.18 * smoothWalk;

    // legs: pendulum swing while walking; subtle weight shift while idle
    legL.rotation.x = Math.sin(walkPhase) * 0.55 * smoothWalk;
    legR.rotation.x = -Math.sin(walkPhase) * 0.55 * smoothWalk;
    shoeL.position.y = -0.38 + Math.max(0, Math.sin(walkPhase)) * 0.06 * smoothWalk;
    shoeR.position.y = -0.38 + Math.max(0, -Math.sin(walkPhase)) * 0.06 * smoothWalk;

    // lower torso bob with the head
    lower.position.y = -1.05 + Math.sin(walkPhase * 2) * 0.018 * smoothWalk + breathe * 0.6;
  };

  return {
    group,
    setFlashlight: applyOn,
    update,
    dispose: () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("nsg:flashlight", onEvt as EventListener);
        window.removeEventListener("keydown", onKey);
      }
      pitchObject.remove(group);
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (mat) Array.isArray(mat) ? mat.forEach((mm) => mm.dispose()) : mat.dispose();
      });
    },
  };
}