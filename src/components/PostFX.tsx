import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";

/**
 * Global cinematic post-processing overlay.
 * Adds vignette, subtle film grain, warm color grading and light bloom haze.
 * Automatically disables itself on the GDD sidebar routes (like "/") so
 * documentation pages stay legible; enables on story / play / cinematic routes.
 */

const CINEMATIC_PREFIXES = [
  "/spielen", "/intro", "/epilog", "/uebergang",
  "/story", "/kapitel", "/reflexion", "/erinnerungen",
];

/** Per-act cinematic color grade. Never darkens interiors — only tints. */
function gradeFor(pathname: string): { warm: string; cool: string; lift: string } {
  if (pathname.startsWith("/spielen3d-akt5") || pathname.startsWith("/epilog"))
    return { warm: "rgba(255,220,170,0.07)", cool: "transparent", lift: "rgba(255,235,205,0.05)" };
  if (pathname.startsWith("/spielen3d-akt4"))
    return { warm: "rgba(220,215,205,0.04)", cool: "rgba(140,150,170,0.05)", lift: "rgba(230,230,235,0.04)" };
  if (pathname.startsWith("/spielen3d-akt3"))
    return { warm: "transparent", cool: "rgba(130,145,170,0.08)", lift: "rgba(210,215,225,0.04)" };
  if (pathname.startsWith("/spielen3d-akt2"))
    return { warm: "rgba(200,180,150,0.03)", cool: "rgba(110,130,160,0.06)", lift: "rgba(220,220,225,0.04)" };
  // akt1 / prolog / intro — warmer & vibrant
  return { warm: "rgba(255,205,140,0.09)", cool: "transparent", lift: "rgba(255,235,200,0.06)" };
}

export function PostFX() {
  const router = useRouter();
  const pathname = router.state.location.pathname;
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(CINEMATIC_PREFIXES.some((p) => pathname.startsWith(p)));
  }, [pathname]);

  if (!active) return null;
  const grade = gradeFor(pathname);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[45]">
      {/* Color grade + gentle vignette (LIFTED — never darker) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            `radial-gradient(ellipse at 50% 45%, ${grade.warm} 0%, transparent 55%),` +
            `radial-gradient(ellipse at 50% 55%, ${grade.cool} 0%, transparent 60%),` +
            "radial-gradient(circle at 50% 55%, transparent 60%, rgba(0,0,0,0.32) 100%)",
          mixBlendMode: "multiply",
        }}
      />
      {/* Ambient lift + soft bloom haze — brightens midtones */}
      <div
        className="absolute inset-0"
        style={{
          background:
            `radial-gradient(ellipse at 50% 45%, ${grade.lift}, transparent 65%)`,
          mixBlendMode: "screen",
        }}
      />
      {/* Film grain */}
      <div
        className="absolute inset-0 opacity-[0.09] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
          animation: "postfxGrain 1.4s steps(3) infinite",
        }}
      />
      {/* Scanline-free subtle horizontal darkening at edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, transparent 12%, transparent 88%, rgba(0,0,0,0.35) 100%)",
        }}
      />
      <style>{`
        @keyframes postfxGrain {
          0%   { transform: translate(0,0); }
          33%  { transform: translate(-1%, 1%); }
          66%  { transform: translate(1%, -1%); }
          100% { transform: translate(0,0); }
        }
      `}</style>
    </div>
  );
}

export default PostFX;