import { useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";

/**
 * Overlay rendered above the 3D canvas on /spielen3d* routes.
 *  - Visible hand + flashlight in the lower right ("body presence")
 *  - Flashlight cone (radial gradient) that follows the cursor
 *  - Subtle breathing / head-bob transform on the hand
 *  - F or T toggles the flashlight; persists in localStorage
 *  - Global ambient lift so dark scenes never softlock the player
 */
export function FirstPersonOverlay() {
  const router = useRouter();
  const path = router.state.location.pathname;
  const active =
    path.startsWith("/spielen3d") ||
    path.startsWith("/uebergang") ||
    path.startsWith("/story-prolog");
  // The 3D acts render a real first-person rig + SpotLight in the scene,
  // so the CSS hand/cone would double up. Hide visuals there and only keep
  // the HUD + ambient lift; transitions/prolog keep the full overlay.
  const has3DRig = path.startsWith("/spielen3d");

  const [on, setOn] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem("nsg.flashlight") !== "0";
  });
  const [hint, setHint] = useState(true);
  const pos = useRef({ x: 0.5, y: 0.55 });
  const coneRef = useRef<HTMLDivElement | null>(null);
  const handRef = useRef<HTMLDivElement | null>(null);

  // Keyboard toggle
  useEffect(() => {
    if (!active) return;
    if (has3DRig) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F" || e.key === "t" || e.key === "T") {
        setOn((v) => {
          const next = !v;
          try { window.localStorage.setItem("nsg.flashlight", next ? "1" : "0"); } catch { /* ignore */ }
          try { window.dispatchEvent(new CustomEvent("nsg:flashlight", { detail: { on: next } })); } catch { /* ignore */ }
          return next;
        });
        setHint(false);
      }
    };
    window.addEventListener("keydown", onKey);
    const onExt = (e: Event) => {
      const ce = e as CustomEvent<{ on: boolean }>;
      if (ce.detail && typeof ce.detail.on === "boolean") setOn(ce.detail.on);
    };
    window.addEventListener("nsg:flashlight", onExt as EventListener);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("nsg:flashlight", onExt as EventListener);
    };
  }, [active, has3DRig]);

  // Auto-hide the hint after a few seconds
  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => setHint(false), 6000);
    return () => window.clearTimeout(id);
  }, [active]);

  // Mouse tracking + breathing animation via rAF
  useEffect(() => {
    if (!active) return;
    const onMove = (e: PointerEvent) => {
      pos.current.x = e.clientX / window.innerWidth;
      pos.current.y = e.clientY / window.innerHeight;
    };
    window.addEventListener("pointermove", onMove);
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      const breathe = Math.sin(t * 1.1) * 0.6 + Math.sin(t * 0.37) * 0.4;
      const sway = Math.cos(t * 0.7) * 1.2;
      if (coneRef.current) {
        const cx = pos.current.x * 100;
        const cy = pos.current.y * 100;
        coneRef.current.style.background = on
          ? `radial-gradient(circle at ${cx}% ${cy}%, rgba(255,243,210,0.55) 0%, rgba(255,235,180,0.32) 8%, rgba(255,220,150,0.18) 16%, rgba(0,0,0,0) 34%), radial-gradient(circle at 50% 60%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.35) 75%, rgba(0,0,0,0.6) 100%)`
          : `radial-gradient(circle at 50% 60%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.45) 80%, rgba(0,0,0,0.7) 100%)`;
      }
      if (handRef.current) {
        const tx = (pos.current.x - 0.5) * -18 + sway;
        const ty = (pos.current.y - 0.5) * -10 + breathe * 2;
        handRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${(pos.current.x - 0.5) * -4}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [active, on]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      {/* ambient lift — keeps interactables visible in dark scenes */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, rgba(255,235,200,0.05) 0%, rgba(0,0,0,0) 60%)",
          mixBlendMode: "screen",
        }}
      />
      {/* flashlight cone (CSS fallback — hidden when a real 3D SpotLight is active) */}
      {!has3DRig && (
        <div ref={coneRef} aria-hidden className="absolute inset-0 transition-[background] duration-150" style={{ mixBlendMode: on ? "screen" : "multiply" }} />
      )}

      {/* visible hand + flashlight (CSS fallback for routes without a 3D rig) */}
      {!has3DRig && (
      <div
        ref={handRef}
        aria-hidden
        className="absolute"
        style={{
          right: "-2vw",
          bottom: "-6vh",
          width: "44vmin",
          height: "44vmin",
          willChange: "transform",
          filter: on ? "drop-shadow(0 -6px 18px rgba(255,225,170,0.45))" : "drop-shadow(0 4px 10px rgba(0,0,0,0.7))",
        }}
      >
        <svg viewBox="0 0 400 400" width="100%" height="100%">
          <defs>
            <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#c89478" />
              <stop offset="0.6" stopColor="#8c5a44" />
              <stop offset="1" stopColor="#3b2418" />
            </linearGradient>
            <linearGradient id="sleeve" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#1a1612" />
              <stop offset="1" stopColor="#3a322a" />
            </linearGradient>
            <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#6b6055" />
              <stop offset="0.5" stopColor="#cfc6b8" />
              <stop offset="1" stopColor="#3a342c" />
            </linearGradient>
            <radialGradient id="lens" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={on ? "#fff6d8" : "#2a2620"} />
              <stop offset="0.6" stopColor={on ? "#ffd98a" : "#1a1612"} />
              <stop offset="1" stopColor="#0a0806" />
            </radialGradient>
          </defs>
          {/* sleeve / forearm */}
          <path d="M380 400 L380 240 Q300 250 230 290 Q170 325 120 400 Z" fill="url(#sleeve)" />
          {/* wrist shadow */}
          <path d="M260 300 Q300 280 360 270 L370 300 Q310 310 260 330 Z" fill="rgba(0,0,0,0.35)" />
          {/* hand / fist around flashlight body */}
          <path d="M180 250 Q210 220 260 215 L300 215 Q335 218 340 250 L340 295 Q335 320 300 322 L240 322 Q200 318 180 295 Z" fill="url(#skin)" />
          {/* knuckle highlights */}
          <path d="M210 240 Q235 232 270 232" stroke="rgba(0,0,0,0.25)" strokeWidth="2" fill="none" />
          <path d="M210 260 Q240 252 280 252" stroke="rgba(255,220,190,0.2)" strokeWidth="1.5" fill="none" />
          {/* thumb */}
          <path d="M335 245 Q360 250 362 270 Q360 285 340 285 Z" fill="url(#skin)" />
          {/* flashlight body */}
          <rect x="40" y="240" width="180" height="60" rx="10" fill="url(#metal)" />
          <rect x="40" y="240" width="180" height="14" rx="6" fill="rgba(255,255,255,0.08)" />
          <rect x="60" y="252" width="140" height="4" fill="rgba(0,0,0,0.4)" />
          {/* bezel */}
          <rect x="20" y="232" width="36" height="76" rx="6" fill="url(#metal)" />
          {/* lens */}
          <ellipse cx="32" cy="270" rx="14" ry="32" fill="url(#lens)" />
          {on && (
            <ellipse cx="22" cy="270" rx="6" ry="20" fill="rgba(255,250,220,0.85)" />
          )}
        </svg>
      </div>
      )}

      {/* HUD: flashlight status + hint */}
      <div className="absolute bottom-4 left-4 select-none">
        <div
          className={`rounded-md border px-3 py-1.5 text-[10px] uppercase tracking-[0.25em] backdrop-blur ${
            on
              ? "border-amber-300/40 bg-amber-100/10 text-amber-100"
              : "border-white/15 bg-black/40 text-white/70"
          }`}
        >
          <span className="mr-2">●</span>
          Taschenlampe: {on ? "AN" : "AUS"} <span className="ml-2 opacity-60">[F / T]</span>
        </div>
        {hint && (
          <div className="mt-2 max-w-[14rem] rounded-md border border-white/15 bg-black/55 px-3 py-2 text-[10px] leading-relaxed text-white/80 backdrop-blur">
            Drücke <kbd className="rounded bg-white/10 px-1">F</kbd> oder{" "}
            <kbd className="rounded bg-white/10 px-1">T</kbd>, um die Taschenlampe zu schalten.
            Bewege die Maus, um den Lichtkegel zu richten.
          </div>
        )}
      </div>
    </div>
  );
}

export default FirstPersonOverlay;