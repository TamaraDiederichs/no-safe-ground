import { useEffect, useState } from "react";
import { useRouter, Link } from "@tanstack/react-router";
import { grantAktMemories, CATEGORY_LABEL, type MemoryObject } from "@/lib/memory-archive";

// Ephemeral pickup toast + auto-grant per-act memories at chapter open.
// Listens to global events and the current route; never touches gameplay.

const ROUTE_TO_AKT: Record<string, MemoryObject["akt"]> = {
  "/spielen3d": "akt1",
  "/spielen3d-akt2": "akt2",
  "/spielen3d-akt3": "akt3",
  "/spielen3d-akt4": "akt4",
  "/spielen3d-akt5": "akt5",
};

export function MemoryPickup() {
  const router = useRouter();
  const pathname = router.state.location.pathname;
  const [toast, setToast] = useState<MemoryObject | null>(null);

  // Auto-grant when player enters an act route (staggered, once per route entry)
  useEffect(() => {
    const akt = ROUTE_TO_AKT[pathname];
    if (!akt) return;
    const key = `nsg.memory.granted.${akt}`;
    if (typeof window === "undefined" || window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
    // Grant staggered so multiple toasts don't overlap.
    let i = 0;
    const timers: number[] = [];
    const start = () => {
      const added = grantAktMemories(akt);
      added.forEach((m) => {
        timers.push(window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent("nsg:memory-collected", { detail: m }));
        }, 8000 + i * 6000));
        i++;
      });
    };
    // Delay to let opening cutscene play first.
    timers.push(window.setTimeout(start, 9000));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [pathname]);

  useEffect(() => {
    const onCol = (e: Event) => {
      const ce = e as CustomEvent<MemoryObject>;
      if (!ce.detail) return;
      setToast(ce.detail);
      // gentle chime
      try {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctor();
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = 880;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 1.3);
        window.setTimeout(() => { try { ctx.close(); } catch { /* */ } }, 1600);
      } catch { /* */ }
      window.setTimeout(() => setToast((cur) => (cur?.id === ce.detail.id ? null : cur)), 5500);
    };
    window.addEventListener("nsg:memory-collected", onCol as EventListener);
    return () => window.removeEventListener("nsg:memory-collected", onCol as EventListener);
  }, []);

  if (!toast) return null;
  return (
    <div className="fixed top-16 right-4 z-[55] max-w-xs animate-fade-in">
      <Link to="/erinnerungen"
        className="block p-4 bg-gradient-to-br from-amber-950/95 to-stone-950/95 border border-amber-200/40 shadow-2xl hover:border-amber-200/70 transition">
        <div className="text-[9px] uppercase tracking-[0.4em] text-amber-200/70 mb-1">Erinnerung bewahrt</div>
        <div className="font-serif text-amber-50 leading-snug">{toast.title}</div>
        <div className="text-[10px] uppercase tracking-[0.25em] text-amber-100/60 mt-2">
          {CATEGORY_LABEL[toast.category]} · Archiv öffnen →
        </div>
      </Link>
    </div>
  );
}

export default MemoryPickup;
