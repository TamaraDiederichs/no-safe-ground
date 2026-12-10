import { useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { shouldPlayOpening, type Cutscene, type CutsceneAmbience, type Shot } from "@/lib/cutscene";

/**
 * Global cutscene overlay.
 *  - Listens for `nsg:cutscene` CustomEvents (detail: Cutscene).
 *  - Auto-fires an opening cutscene when the player enters a 3D act route
 *    or the prolog (once per session per act).
 *  - Locks input while active: swallows WASD / space / mouse-lock keys on
 *    the capture phase and releases pointer-lock so the camera stops moving.
 *  - ESC skips. Sequence ends automatically after 5–10s and dispatches
 *    `nsg:cutscene-end` so gameplay code can react.
 *  - Never mutates gameplay state (no localStorage writes to game data).
 */

const KEYS_TO_SWALLOW = new Set([
  "w","a","s","d","W","A","S","D",
  "ArrowUp","ArrowDown","ArrowLeft","ArrowRight",
  " ","Shift","Control","e","E","f","F","t","T",
]);

type Phase = "in" | "play" | "out" | null;

export function CutsceneOverlay() {
  const router = useRouter();
  const pathname = router.state.location.pathname;

  const [cs, setCs] = useState<Cutscene | null>(null);
  const [phase, setPhase] = useState<Phase>(null);
  const [shotIdx, setShotIdx] = useState(0);
  const endTimerRef = useRef<number[]>([]);
  const audioRef = useRef<{ ctx: AudioContext; stop: () => void } | null>(null);

  // ── Auto-trigger opening cutscene on route entry ─────────────────────
  useEffect(() => {
    const opening = shouldPlayOpening(pathname);
    if (opening) {
      // Small delay so the scene mounts first (avoid black flash).
      const id = window.setTimeout(() => start(opening), 400);
      return () => window.clearTimeout(id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // ── Listen for ad-hoc triggers from anywhere ────────────────────────
  useEffect(() => {
    const onCue = (e: Event) => {
      const ce = e as CustomEvent<Cutscene>;
      if (ce.detail) start(ce.detail);
    };
    window.addEventListener("nsg:cutscene", onCue as EventListener);
    return () => window.removeEventListener("nsg:cutscene", onCue as EventListener);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Input lock while active (capture phase) ─────────────────────────
  useEffect(() => {
    if (!cs) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { finish(); return; }
      if (KEYS_TO_SWALLOW.has(e.key)) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    };
    const swallowMouse = (e: MouseEvent) => {
      // Prevent re-entering pointer-lock via canvas click.
      const t = e.target as HTMLElement | null;
      if (t?.tagName === "CANVAS") {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    window.addEventListener("mousedown", swallowMouse, true);
    window.addEventListener("click", swallowMouse, true);
    try { document.exitPointerLock?.(); } catch { /* ignore */ }
    // Tell the rest of the app to pause (opt-in listener).
    try { window.dispatchEvent(new CustomEvent("nsg:cutscene-start", { detail: cs })); } catch { /* ignore */ }
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      window.removeEventListener("mousedown", swallowMouse, true);
      window.removeEventListener("click", swallowMouse, true);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cs]);

  function clearTimers() {
    endTimerRef.current.forEach((id) => window.clearTimeout(id));
    endTimerRef.current = [];
  }

  function start(next: Cutscene) {
    clearTimers();
    stopAudio();
    setCs(next);
    setPhase("in");
    setShotIdx(0);
    startAudio(next.ambience);
    // Shot sequence: schedule crossfades between shots.
    const shots = next.shots;
    if (shots && shots.length > 0) {
      endTimerRef.current.push(window.setTimeout(() => setPhase("play"), 700));
      let t = 700;
      shots.forEach((sh, i) => {
        t += sh.duration;
        if (i < shots.length - 1) {
          const nextI = i + 1;
          endTimerRef.current.push(window.setTimeout(() => setShotIdx(nextI), t - 500));
        }
      });
      endTimerRef.current.push(window.setTimeout(() => setPhase("out"), t - 400));
      endTimerRef.current.push(window.setTimeout(() => finish(), t + 500));
    } else {
      // Legacy single-shot fallback.
      endTimerRef.current.push(window.setTimeout(() => setPhase("play"), 900));
      endTimerRef.current.push(window.setTimeout(() => setPhase("out"), Math.max(2000, next.duration - 1000)));
      endTimerRef.current.push(window.setTimeout(() => finish(), next.duration));
    }
  }

  function finish() {
    clearTimers();
    stopAudio();
    setPhase("out");
    // Let the fade-out CSS finish before we unmount.
    window.setTimeout(() => {
      setCs(null);
      setPhase(null);
      setShotIdx(0);
      try { window.dispatchEvent(new CustomEvent("nsg:cutscene-end")); } catch { /* ignore */ }
    }, 450);
  }

  function startAudio(kind: CutsceneAmbience) {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      master.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.8);

      const nodes: Array<{ stop: () => void }> = [];
      const now = ctx.currentTime;

      // Base wind — filtered noise
      const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf; noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.value = kind === "silence" ? 320 : kind === "rain" ? 2200 : 700;
      noiseFilter.Q.value = 0.6;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value = kind === "silence" ? 0.08 : kind === "rain" ? 0.28 : kind === "raid" ? 0.22 : 0.16;
      noise.connect(noiseFilter).connect(noiseGain).connect(master);
      noise.start(now);
      nodes.push({ stop: () => { try { noise.stop(); } catch { /* ignore */ } } });

      // Layered cues per ambience
      if (kind === "raid") {
        // Distant siren — slow FM sine
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = 620;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.35;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 90;
        lfo.connect(lfoGain).connect(osc.frequency);
        const g = ctx.createGain();
        g.gain.value = 0.04;
        osc.connect(g).connect(master);
        osc.start(now); lfo.start(now);
        nodes.push({ stop: () => { try { osc.stop(); lfo.stop(); } catch { /* ignore */ } } });
      }
      if (kind === "silence") {
        // Heartbeat — low sine thumps
        const beat = () => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.frequency.value = 55;
          osc.type = "sine";
          osc.connect(g).connect(master);
          const t = ctx.currentTime;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.22, t + 0.05);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
          osc.start(t); osc.stop(t + 0.5);
        };
        const id = window.setInterval(beat, 1200);
        nodes.push({ stop: () => window.clearInterval(id) });
      }
      if (kind === "wind" || kind === "memorial") {
        // Slow bell / room-tone drone
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = kind === "memorial" ? 110 : 82;
        const g = ctx.createGain();
        g.gain.value = 0.05;
        osc.connect(g).connect(master);
        osc.start(now);
        nodes.push({ stop: () => { try { osc.stop(); } catch { /* ignore */ } } });
      }
      if (kind === "street") {
        // Sparse distant footstep taps
        const tap = () => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.frequency.value = 180 + Math.random() * 60;
          osc.type = "triangle";
          osc.connect(g).connect(master);
          const t = ctx.currentTime;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          osc.start(t); osc.stop(t + 0.15);
        };
        const id = window.setInterval(tap, 700 + Math.random() * 400);
        nodes.push({ stop: () => window.clearInterval(id) });
      }

      const stop = () => {
        try {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
        } catch { /* ignore */ }
        nodes.forEach((n) => n.stop());
        window.setTimeout(() => { try { ctx.close(); } catch { /* ignore */ } }, 500);
      };
      audioRef.current = { ctx, stop };
    } catch {
      audioRef.current = null;
    }
  }

  function stopAudio() {
    audioRef.current?.stop();
    audioRef.current = null;
  }

  useEffect(() => () => { clearTimers(); stopAudio(); }, []);

  if (!cs) return null;

  const currentShot: Shot | undefined = cs.shots?.[shotIdx];
  const opacity = phase === "in" ? 0 : phase === "out" ? 0 : 1;
  const barSize = phase === "in" || phase === "out" ? "0vh" : "12vh";
  const captionShift = phase === "play" ? "translateY(0)" : "translateY(10px)";
  const shotVignette = currentShot?.vignette ?? cs.vignette ?? 0;
  const shotFog = currentShot?.fog ?? cs.fog ?? 0;
  const vignetteAlpha = Math.min(0.55, 0.32 + shotVignette);
  const dofBlur = phase === "play" ? "0px" : "8px";
  const camAnim = camAnimation(currentShot?.cam ?? "hold");
  const shotTint = currentShot?.tint ?? cs.tint;

  return (
    <div
      className="fixed inset-0 z-[60] select-none"
      role="dialog"
      aria-label="Zwischensequenz"
      style={{
        pointerEvents: "auto",
        cursor: "default",
      }}
      onClick={finish}
    >
      {/* Letterbox bars */}
      <div
        aria-hidden
        className="absolute left-0 right-0 top-0 bg-black"
        style={{ height: barSize, transition: "height 700ms ease" }}
      />
      <div
        aria-hidden
        className="absolute left-0 right-0 bottom-0 bg-black"
        style={{ height: barSize, transition: "height 700ms ease" }}
      />

      {/* Colour wash — crossfaded per shot */}
      <div
        key={`wash-${shotIdx}`}
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 55%, ${shotTint} 0%, transparent 68%),
                       radial-gradient(circle at 50% 50%, transparent 32%, rgba(0,0,0,${vignetteAlpha}) 95%)`,
          transition: "opacity 900ms ease",
          opacity,
          filter: `blur(${dofBlur})`,
          animation: "cutsceneWashFade 900ms ease both",
        }}
      />

      {/* In-engine subject silhouette layer — the actual "shot" */}
      {currentShot && (
        <div
          key={`shot-${shotIdx}`}
          aria-hidden
          className="absolute inset-0 overflow-hidden"
          style={{
            opacity,
            transition: "opacity 900ms ease",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              animation: `${camAnim} ${Math.max(3, currentShot.duration / 1000)}s ease-in-out both`,
              transformOrigin: "50% 60%",
              willChange: "transform",
            }}
          >
            <ShotComposition shot={currentShot} />
          </div>
          {shotFog > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(to top, rgba(220,215,205,${shotFog * 0.55}) 0%, transparent 55%)`,
                mixBlendMode: "screen",
              }}
            />
          )}
        </div>
      )}

      {/* Film grain */}
      <div
        aria-hidden
        className="absolute inset-0 mix-blend-overlay pointer-events-none"
        style={{
          opacity: opacity ? 0.12 : 0,
          transition: "opacity 700ms ease",
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>\")",
        }}
      />

      {/* Caption block */}
      <div
        key={`cap-${shotIdx}`}
        className="absolute inset-x-0 flex flex-col items-center px-6 text-center"
        style={{
          bottom: "16vh",
          opacity,
          transform: captionShift,
          transition: "opacity 800ms ease, transform 1200ms ease",
          animation: "cutsceneCaptionIn 900ms ease both",
        }}
      >
        {(currentShot?.eyebrow ?? (shotIdx === 0 ? cs.eyebrow : undefined)) && (
          <div className="mb-3 text-[10px] uppercase tracking-[0.5em] text-amber-100/60">
            {currentShot?.eyebrow ?? cs.eyebrow}
          </div>
        )}
        {shotIdx === 0 && !currentShot?.caption && (
          <h2 className="font-serif text-3xl md:text-5xl text-amber-50/95 mb-4 text-balance">
            {cs.title}
          </h2>
        )}
        {(currentShot?.caption ?? (shotIdx === 0 ? cs.caption : undefined)) && (
          <p className="font-serif italic text-base md:text-lg text-amber-100/80 max-w-2xl text-balance leading-relaxed">
            „{currentShot?.caption ?? cs.caption}"
          </p>
        )}
      </div>

      {/* Shot progress ticks */}
      {cs.shots && cs.shots.length > 1 && (
        <div className="absolute top-[13vh] left-1/2 -translate-x-1/2 flex gap-2" style={{ opacity }}>
          {cs.shots.map((_, i) => (
            <span key={i} className="block h-[2px] w-6"
              style={{ background: i <= shotIdx ? "rgba(240,220,180,0.8)" : "rgba(240,220,180,0.2)", transition: "background 500ms" }} />
          ))}
        </div>
      )}

      {/* Skip hint */}
      <div
        className="absolute bottom-4 right-6 text-[10px] uppercase tracking-[0.35em] text-white/45"
        style={{ opacity: phase === "play" ? 1 : 0, transition: "opacity 600ms ease" }}
      >
        ESC · überspringen
      </div>

      <style>{`
        @keyframes cutsceneWashFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes cutsceneCaptionIn { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes camDollyIn   { from { transform: scale(1.02) } to { transform: scale(1.14) } }
        @keyframes camDollyOut  { from { transform: scale(1.14) } to { transform: scale(1.02) } }
        @keyframes camPushIn    { from { transform: scale(1.04) translateY(0) } to { transform: scale(1.22) translateY(-1%) } }
        @keyframes camPullBack  { from { transform: scale(1.18) } to { transform: scale(1.02) } }
        @keyframes camPanLeft   { from { transform: scale(1.10) translateX(3%) } to { transform: scale(1.10) translateX(-3%) } }
        @keyframes camPanRight  { from { transform: scale(1.10) translateX(-3%) } to { transform: scale(1.10) translateX(3%) } }
        @keyframes camCraneUp   { from { transform: scale(1.10) translateY(3%) } to { transform: scale(1.14) translateY(-2%) } }
        @keyframes camCraneDown { from { transform: scale(1.14) translateY(-2%) } to { transform: scale(1.10) translateY(3%) } }
        @keyframes camRack      { from { filter: blur(6px) } 50% { filter: blur(0px) } to { filter: blur(0px) } }
        @keyframes camHold      { from { transform: scale(1.06) } to { transform: scale(1.09) } }
      `}</style>
    </div>
  );
}

function camAnimation(cam: Shot["cam"]): string {
  switch (cam) {
    case "dolly-in":  return "camDollyIn";
    case "dolly-out": return "camDollyOut";
    case "push-in":   return "camPushIn";
    case "pull-back": return "camPullBack";
    case "pan-left":  return "camPanLeft";
    case "pan-right": return "camPanRight";
    case "crane-up":  return "camCraneUp";
    case "crane-down":return "camCraneDown";
    case "rack-focus":return "camRack";
    case "hold":
    default:          return "camHold";
  }
}

// Renders one shot as a stack of layered silhouettes/environments over
// the live game view. Purely CSS/SVG — no external assets.
function ShotComposition({ shot }: { shot: Shot }) {
  const s = shot.subject;
  return (
    <div className="absolute inset-0">
      {/* sky/ground gradient — anchors the shot to a world */}
      <div
        className="absolute inset-0"
        style={{
          background:
            s === "ruins" || s === "street" || s === "courtyard" || s === "rooftops" || s === "field"
              ? "linear-gradient(to bottom, rgba(60,55,50,0.55) 0%, rgba(30,28,25,0.35) 55%, rgba(15,13,10,0.55) 100%)"
              : "linear-gradient(to bottom, rgba(30,28,25,0.35) 0%, rgba(15,13,10,0.55) 100%)",
        }}
      />
      {/* Subject silhouettes */}
      {(s === "rooftops" || s === "courtyard" || s === "ruins") && (
        <svg className="absolute inset-x-0 bottom-[18%] w-full h-[45%]" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden>
          <path d="M0,400 L0,260 L80,260 L100,220 L180,220 L200,180 L280,180 L300,240 L380,240 L400,200 L500,200 L520,240 L620,240 L640,170 L740,170 L760,230 L860,230 L880,190 L980,190 L1000,240 L1100,240 L1120,210 L1200,210 L1200,400 Z"
            fill="rgba(10,8,6,0.85)" />
          {s === "ruins" && (
            <path d="M120,260 L140,300 L160,260 M420,200 L440,270 L460,200 M780,230 L800,300 L820,230"
              stroke="rgba(30,25,20,0.9)" strokeWidth="6" fill="none" />
          )}
        </svg>
      )}
      {(s === "street") && (
        <svg className="absolute inset-x-0 bottom-0 w-full h-[55%]" viewBox="0 0 1200 500" preserveAspectRatio="none" aria-hidden>
          <polygon points="0,500 0,340 320,340 340,220 540,220 560,340 660,340 680,180 900,180 920,340 1200,340 1200,500" fill="rgba(12,10,8,0.9)" />
          <rect x="150" y="380" width="14" height="60" fill="rgba(220,200,160,0.15)" />
          <rect x="720" y="360" width="14" height="80" fill="rgba(220,200,160,0.15)" />
        </svg>
      )}
      {(s === "field") && (
        <svg className="absolute inset-x-0 bottom-0 w-full h-[35%]" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden>
          <path d="M0,300 L0,180 Q300,140 600,170 T1200,150 L1200,300 Z" fill="rgba(20,18,14,0.85)" />
        </svg>
      )}
      {(s === "family" || s === "figure" || s === "worker" || s === "soldier" || s === "child") && (
        <svg className={`absolute ${s === "child" ? "bottom-[18%] left-1/2 -translate-x-1/2 w-[22%]" : "bottom-[16%] left-1/2 -translate-x-1/2 w-[38%]"} h-[55%]`} viewBox="0 0 300 500" preserveAspectRatio="xMidYMax meet" aria-hidden>
          {s === "family" ? (
            <>
              <ellipse cx="90" cy="150" rx="26" ry="30" fill="rgba(10,8,6,0.9)" />
              <path d="M60,180 L60,420 L120,420 L120,180 Z" fill="rgba(10,8,6,0.9)" />
              <ellipse cx="200" cy="170" rx="24" ry="28" fill="rgba(10,8,6,0.9)" />
              <path d="M175,195 L175,420 L225,420 L225,195 Z" fill="rgba(10,8,6,0.9)" />
              <ellipse cx="150" cy="250" rx="14" ry="16" fill="rgba(10,8,6,0.9)" />
              <path d="M135,266 L135,420 L165,420 L165,266 Z" fill="rgba(10,8,6,0.9)" />
            </>
          ) : s === "soldier" ? (
            <>
              <path d="M110,90 L190,90 L200,140 L100,140 Z" fill="rgba(10,8,6,0.92)" />
              <ellipse cx="150" cy="150" rx="30" ry="32" fill="rgba(10,8,6,0.92)" />
              <path d="M110,185 L110,440 L190,440 L190,185 Z" fill="rgba(10,8,6,0.92)" />
              <rect x="196" y="210" width="8" height="180" fill="rgba(10,8,6,0.92)" />
            </>
          ) : (
            <>
              <ellipse cx="150" cy="150" rx="30" ry="34" fill="rgba(8,6,4,0.92)" />
              <path d="M110,185 L110,440 L190,440 L190,185 Z" fill="rgba(8,6,4,0.92)" />
            </>
          )}
        </svg>
      )}
      {(s === "window") && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-[46%] h-[62%] border-[6px] border-[rgba(10,8,6,0.9)]"
            style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(230,200,140,0.35), rgba(180,150,90,0.15) 60%, rgba(20,15,10,0.6))" }}>
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
              <div className="border-r-[3px] border-b-[3px] border-[rgba(10,8,6,0.9)]" />
              <div className="border-b-[3px] border-[rgba(10,8,6,0.9)]" />
              <div className="border-r-[3px] border-[rgba(10,8,6,0.9)]" />
              <div />
            </div>
          </div>
        </div>
      )}
      {(s === "door") && (
        <div className="absolute inset-0 flex items-end justify-center">
          <div className="w-[26%] h-[74%] mb-[10%] rounded-t-[6px] border-[5px] border-[rgba(10,8,6,0.9)]"
            style={{ background: "linear-gradient(to bottom, rgba(70,50,30,0.75), rgba(30,22,15,0.85))" }}>
            <div className="w-[8px] h-[8px] rounded-full bg-[rgba(230,200,150,0.7)] mx-auto mt-[60%]" />
          </div>
        </div>
      )}
      {(s === "suitcase") && (
        <div className="absolute inset-x-0 bottom-[26%] flex justify-center">
          <div className="w-[34%] h-[16vh] rounded-[6px] border-[4px] border-[rgba(10,8,6,0.9)]"
            style={{ background: "linear-gradient(to bottom, rgba(90,60,35,0.9), rgba(40,25,15,0.95))" }}>
            <div className="w-[30%] h-[10px] bg-[rgba(10,8,6,0.9)] mx-auto mt-[-6px] rounded" />
          </div>
        </div>
      )}
      {(s === "candle") && (
        <div className="absolute inset-x-0 bottom-[24%] flex justify-center">
          <div className="relative w-[6%] h-[18vh]"
            style={{ background: "linear-gradient(to bottom, rgba(240,220,180,0.9), rgba(210,180,130,0.9))" }}>
            <div className="absolute -top-[14px] left-1/2 -translate-x-1/2 w-[10px] h-[16px] rounded-full"
              style={{ background: "radial-gradient(circle, rgba(255,220,140,0.95), rgba(255,150,60,0.2))", filter: "blur(1px)" }} />
          </div>
        </div>
      )}
      {(s === "letter" || s === "photo" || s === "toy") && (
        <div className="absolute inset-x-0 bottom-[26%] flex justify-center">
          <div className="w-[30%] h-[22vh] rotate-[-3deg]"
            style={{
              background: s === "photo"
                ? "linear-gradient(135deg, rgba(220,205,175,0.9), rgba(140,120,95,0.9))"
                : s === "toy"
                ? "radial-gradient(ellipse at 50% 40%, rgba(160,110,80,0.9), rgba(60,40,25,0.9))"
                : "linear-gradient(to bottom, rgba(240,225,195,0.92), rgba(200,180,140,0.9))",
              boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
              border: "3px solid rgba(20,15,10,0.5)",
            }} />
        </div>
      )}
      {(s === "chair") && (
        <div className="absolute inset-x-0 bottom-[22%] flex justify-center">
          <div className="relative w-[22%] h-[26vh] rotate-[-14deg]">
            <div className="absolute inset-x-0 top-0 h-[40%] border-[5px] border-[rgba(10,8,6,0.9)]" />
            <div className="absolute inset-x-0 top-[40%] h-[8%] bg-[rgba(10,8,6,0.9)]" />
            <div className="absolute left-[10%] top-[48%] w-[8px] h-[52%] bg-[rgba(10,8,6,0.9)]" />
            <div className="absolute right-[10%] top-[48%] w-[8px] h-[52%] bg-[rgba(10,8,6,0.9)]" />
          </div>
        </div>
      )}
      {(s === "table") && (
        <div className="absolute inset-x-0 bottom-[24%] flex justify-center">
          <div className="relative w-[50%] h-[16vh]">
            <div className="absolute inset-x-0 top-0 h-[20%] bg-[rgba(10,8,6,0.9)]" />
            <div className="absolute left-[10%] top-[20%] w-[8px] h-[80%] bg-[rgba(10,8,6,0.9)]" />
            <div className="absolute right-[10%] top-[20%] w-[8px] h-[80%] bg-[rgba(10,8,6,0.9)]" />
          </div>
        </div>
      )}
      {(s === "memorial-stone") && (
        <div className="absolute inset-x-0 bottom-[18%] flex justify-center gap-3">
          {[0,1,2,3,4].map((i) => (
            <div key={i} className="w-[10%] h-[22vh] rounded-t-[10px]"
              style={{
                background: "linear-gradient(to bottom, rgba(150,145,135,0.85), rgba(60,58,54,0.9))",
                boxShadow: "inset 0 -20px 30px rgba(0,0,0,0.4)",
                transform: `translateY(${i % 2 ? 4 : 0}px)`,
              }} />
          ))}
        </div>
      )}
    </div>
  );
}

export default CutsceneOverlay;