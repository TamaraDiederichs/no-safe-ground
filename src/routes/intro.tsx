import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/intro")({
  component: Intro,
  head: () => ({
    meta: [
      { title: "Prolog — No Safe Ground" },
      { name: "description", content: "Historisches Intro zur Reise durch fünf Akte." },
    ],
  }),
});

type Beat = {
  at: number;         // ms from start
  eyebrow?: string;
  line: string;
  scene: "street" | "home" | "shop" | "family" | "workshop" | "children"
       | "posters" | "military" | "empty" | "fade";
  /** Cinematic camera intent for the beat: dolly-in, pan, static hold, pull-back. */
  cam?: "dolly-in" | "pan-right" | "pan-left" | "hold" | "pull-back";
};

const BEATS: Beat[] = [
  { at: 600,   eyebrow: "Europa · frühe 1930er Jahre", line: "Eine Straße wie viele. Ein Morgen wie viele.", scene: "street",   cam: "dolly-in" },
  { at: 5200,  line: "Bäcker öffnen ihre Läden. Zeitungen werden ausgetragen.",                         scene: "shop",     cam: "pan-right" },
  { at: 9800,  line: "Kinder laufen zur Schule. Ihre Stimmen hallen durch die Höfe.",                   scene: "children", cam: "pan-left" },
  { at: 14400, line: "In den Wohnungen: Frühstück, Radio, das gewohnte Rauschen des Alltags.",         scene: "family",   cam: "hold" },
  { at: 19000, eyebrow: "1933", line: "Die Nationalsozialisten kommen in Deutschland an die Macht.",   scene: "home",     cam: "dolly-in" },
  { at: 23800, line: "Plakate erscheinen. Worte werden härter. Blicke werden vorsichtiger.",          scene: "posters",  cam: "hold" },
  { at: 28600, line: "Uniformen füllen die Straßen. Fenster bleiben geschlossen.",                    scene: "military", cam: "pan-right" },
  { at: 33400, line: "Millionen Menschen verlieren nach und nach ihre Rechte und ihre Freiheit.",      scene: "workshop", cam: "hold" },
  { at: 38000, line: "Manche Straßen werden still. Manche Wohnungen werden leer.",                    scene: "empty",    cam: "pull-back" },
  { at: 42400, eyebrow: "Diese Geschichte ist fiktiv,", line: "aber sie ist inspiriert von dem, was viele in dieser Zeit erlebt haben.", scene: "fade", cam: "hold" },
];
const TOTAL = 48000;

function Intro() {
  const navigate = useNavigate();
  const [idx, setIdx] = useState(-1);
  const [fadingOut, setFadingOut] = useState(false);
  const audioRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    const timers: number[] = [];
    BEATS.forEach((b, i) => {
      timers.push(window.setTimeout(() => setIdx(i), b.at));
    });
    timers.push(window.setTimeout(() => setFadingOut(true), TOTAL - 1500));
    timers.push(window.setTimeout(() => navigate({ to: "/story-prolog" }), TOTAL));

    // Somber piano + strings pad (procedural)
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 3);

      // string pad — two detuned sines
      const pad = (freq: number, det: number) => {
        const o = ctx.createOscillator();
        o.type = "sine"; o.frequency.value = freq; o.detune.value = det;
        const g = ctx.createGain(); g.gain.value = 0.18;
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
        o.connect(f).connect(g).connect(master);
        o.start();
        // slow swell LFO
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
        const lfoG = ctx.createGain(); lfoG.gain.value = 0.06;
        lfo.connect(lfoG).connect(g.gain);
        lfo.start();
        return () => { try { o.stop(); lfo.stop(); } catch { /* */ } };
      };
      const stops = [pad(130.81, -6), pad(196.00, +4), pad(261.63, -8)]; // C3, G3, C4

      // solo piano notes on beats
      const pluck = (freq: number, at: number, dur = 3.2) => {
        const t = ctx.currentTime + at;
        const o = ctx.createOscillator();
        o.type = "triangle"; o.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.24, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(master);
        o.start(t); o.stop(t + dur + 0.1);
      };
      // Adagio motif — A minor -> F -> C -> G
      [0, 5, 10, 15, 20, 25, 30, 35, 40, 45].forEach((s, i) => {
        const notes = [440, 523.25, 349.23, 392, 329.63, 440, 261.63];
        pluck(notes[i % notes.length], s);
        pluck(notes[(i + 2) % notes.length] / 2, s + 1.5, 2.2);
      });

      audioRef.current = {
        stop: () => {
          try {
            master.gain.cancelScheduledValues(ctx.currentTime);
            master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.9);
          } catch { /* */ }
          stops.forEach((s) => s());
          window.setTimeout(() => { try { ctx.close(); } catch { /* */ } }, 1200);
        },
      };
    } catch { /* audio may be blocked until user gesture */ }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      audioRef.current?.stop();
    };
  }, [navigate]);

  const beat = idx >= 0 ? BEATS[idx] : null;
  const scene = beat?.scene ?? "street";
  const cam = beat?.cam ?? "hold";

  return (
    <div
      className="fixed inset-0 z-[70] bg-black text-amber-50 select-none cursor-pointer overflow-hidden"
      onClick={() => { audioRef.current?.stop(); navigate({ to: "/story-prolog" }); }}
      role="dialog" aria-label="Historisches Intro"
    >
      {/* Scene layer — CSS gradients simulating everyday scenes, with camera intent */}
      <div
        key={`scene-${idx}`}
        aria-hidden
        className="absolute inset-0 transition-opacity duration-[1800ms]"
        style={{
          opacity: fadingOut ? 0 : 0.92,
          background: sceneBg(scene),
          animation: `introCam_${cam.replace("-", "_")} 6.5s ease-in-out both`,
          transformOrigin: "50% 55%",
        }}
      />
      {/* Ken-Burns drift */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ animation: "introDrift 26s ease-in-out infinite alternate" }}
      >
        <div className="absolute inset-0" style={{ background: sceneVignette(scene) }} />
      </div>
      {/* Silhouette layer — subtle shapes suggesting figures/architecture per scene */}
      <div
        key={`silh-${idx}`}
        aria-hidden
        className="absolute inset-0 opacity-70"
        style={{
          background: sceneSilhouettes(scene),
          animation: `introCam_${cam.replace("-", "_")} 6.5s ease-in-out both`,
          mixBlendMode: "multiply",
        }}
      />
      {/* Film grain */}
      <div
        aria-hidden
        className="absolute inset-0 mix-blend-overlay opacity-20 pointer-events-none"
        style={{
          backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
      {/* Cinematic letterbox */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[10vh] bg-black" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[10vh] bg-black" />

      {/* Historical text */}
      <div className="absolute inset-x-0 bottom-[18vh] flex flex-col items-center px-6 text-center">
        {beat && (
          <div key={idx} className="animate-fade-in max-w-2xl">
            {beat.eyebrow && (
              <div className="mb-3 text-[10px] uppercase tracking-[0.5em] text-amber-100/60">
                {beat.eyebrow}
              </div>
            )}
            <p className="font-serif text-2xl md:text-3xl leading-relaxed text-balance text-amber-50/95">
              {beat.line}
            </p>
          </div>
        )}
      </div>

      <div className="absolute bottom-4 right-6 text-[10px] uppercase tracking-[0.35em] text-white/45">
        Klick · überspringen
      </div>

      <style>{`
        @keyframes introDrift {
          0%   { transform: translate(-1.5%, -1%) scale(1.05); }
          100% { transform: translate(1.5%, 1.5%) scale(1.12); }
        }
        @keyframes introCam_dolly_in {
          0%   { transform: scale(1.02) translate(0,0); filter: blur(6px); opacity: 0; }
          20%  { opacity: 1; filter: blur(0); }
          100% { transform: scale(1.14) translate(0,-1%); filter: blur(0); opacity: 1; }
        }
        @keyframes introCam_pan_right {
          0%   { transform: scale(1.10) translateX(-3%); opacity: 0; }
          15%  { opacity: 1; }
          100% { transform: scale(1.10) translateX(2%); opacity: 1; }
        }
        @keyframes introCam_pan_left {
          0%   { transform: scale(1.10) translateX(3%); opacity: 0; }
          15%  { opacity: 1; }
          100% { transform: scale(1.10) translateX(-2%); opacity: 1; }
        }
        @keyframes introCam_hold {
          0%   { transform: scale(1.05); opacity: 0; }
          20%  { opacity: 1; }
          100% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes introCam_pull_back {
          0%   { transform: scale(1.20); opacity: 0; }
          20%  { opacity: 1; }
          100% { transform: scale(1.02); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function sceneBg(s: Beat["scene"]): string {
  switch (s) {
    case "street":   return "radial-gradient(ellipse at 40% 60%, #4a3a25 0%, #1a140d 60%, #000 100%)";
    case "home":     return "radial-gradient(ellipse at 55% 45%, #543a20 0%, #1c1208 55%, #000 100%)";
    case "shop":     return "radial-gradient(ellipse at 50% 55%, #4d3115 0%, #1a0f05 60%, #000 100%)";
    case "family":   return "radial-gradient(ellipse at 50% 50%, #5a3d22 0%, #1e1408 60%, #000 100%)";
    case "workshop": return "radial-gradient(ellipse at 45% 55%, #3d2c18 0%, #14100a 55%, #000 100%)";
    case "children": return "radial-gradient(ellipse at 50% 60%, #5c4425 0%, #1a1208 60%, #000 100%)";
    case "posters":  return "radial-gradient(ellipse at 50% 50%, #3a1a10 0%, #14060a 55%, #000 100%)";
    case "military": return "radial-gradient(ellipse at 50% 55%, #2a2418 0%, #0e0b06 60%, #000 100%)";
    case "empty":    return "radial-gradient(ellipse at 50% 55%, #1a160f 0%, #06050a 60%, #000 100%)";
    case "fade":     return "radial-gradient(ellipse at 50% 50%, #2a2015 0%, #000 70%)";
  }
}
function sceneVignette(_s: Beat["scene"]): string {
  return "radial-gradient(circle at 50% 50%, transparent 30%, rgba(0,0,0,0.75) 95%)";
}

/** Layered CSS shapes suggesting buildings / figures / posters per scene. */
function sceneSilhouettes(s: Beat["scene"]): string {
  const rooftops =
    "linear-gradient(180deg, transparent 55%, #000 55%, #000 62%, transparent 62%)," +
    "linear-gradient(90deg, transparent 8%, #0a0906 8%, #0a0906 22%, transparent 22%, transparent 38%, #0a0906 38%, #0a0906 55%, transparent 55%, transparent 70%, #0a0906 70%, #0a0906 90%, transparent 90%)";
  const windows =
    "radial-gradient(circle at 18% 42%, rgba(255,210,140,0.35) 0 4px, transparent 5px)," +
    "radial-gradient(circle at 46% 40%, rgba(255,210,140,0.28) 0 4px, transparent 5px)," +
    "radial-gradient(circle at 74% 44%, rgba(255,210,140,0.32) 0 4px, transparent 5px)";
  const figures =
    "radial-gradient(ellipse 30px 90px at 35% 78%, #000 60%, transparent 65%)," +
    "radial-gradient(ellipse 26px 70px at 55% 82%, #000 60%, transparent 65%)," +
    "radial-gradient(ellipse 18px 50px at 70% 85%, #000 60%, transparent 65%)";
  const smallFigures =
    "radial-gradient(ellipse 14px 40px at 30% 84%, #000 60%, transparent 65%)," +
    "radial-gradient(ellipse 12px 34px at 42% 86%, #000 60%, transparent 65%)," +
    "radial-gradient(ellipse 12px 34px at 58% 86%, #000 60%, transparent 65%)," +
    "radial-gradient(ellipse 14px 40px at 70% 84%, #000 60%, transparent 65%)";
  const banners =
    "linear-gradient(180deg, transparent 20%, rgba(120,20,20,0.55) 22%, rgba(120,20,20,0.55) 42%, transparent 44%)";
  switch (s) {
    case "street":   return `${figures}, ${windows}, ${rooftops}`;
    case "shop":     return `${windows}, ${rooftops}`;
    case "children": return `${smallFigures}, ${rooftops}`;
    case "family":   return `radial-gradient(ellipse 260px 160px at 50% 55%, rgba(255,210,140,0.15), transparent 70%), ${windows}`;
    case "home":     return `${windows}, ${rooftops}`;
    case "posters":  return `${banners}, ${rooftops}`;
    case "military": return `${figures}, ${rooftops}`;
    case "workshop": return `radial-gradient(ellipse 300px 180px at 45% 60%, rgba(255,180,90,0.18), transparent 70%)`;
    case "empty":    return `${rooftops}`;
    case "fade":     return "linear-gradient(180deg, transparent, rgba(0,0,0,0.7))";
  }
}
