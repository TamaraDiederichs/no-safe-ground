import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  createComposer,
  createHeadMotion,
  playMusicalCue,
  saveActState,
  createFirstPersonRig,
  findFocusedInteraction,
} from "@/lib/akt-engine";

export const Route = createFileRoute("/spielen3d")({
  head: () => ({
    meta: [
      { title: "Asche und Papier — Akt I" },
      {
        name: "description",
        content:
          "Ein cinematischer First-Person Vertical Slice durch Akt I: Werkstatt, Abschied, Wald, Waisenhaus.",
      },
    ],
  }),
  component: Game,
});

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type ChapterId = "werkstatt" | "zimmer" | "wald" | "waisenhaus";

type Choice = { label: string; value: string };
type DialogState = {
  id: string;
  lines: string[];
  choices?: Choice[];
} | null;

type GameState = {
  // 1.1 Werkstatt
  vaterErinnerung: boolean; // saw the father memory
  // 1.4 Zimmer
  packed: Set<string>; // {"foto","brief","mantel","bär"}
  // 1.7 Wald
  weg: "lichtung" | "fluss" | null;
  // 1.12 Waisenhaus
  vertraut: boolean | null;
};

const CHAPTERS: ChapterId[] = ["werkstatt", "zimmer", "wald", "waisenhaus"];

const CHAPTER_TITLES: Record<ChapterId, { eyebrow: string; title: string; sub: string }> = {
  werkstatt: {
    eyebrow: "Akt I · Szene 1.1",
    title: "Die Werkstatt",
    sub: "Lodz, 1939. Tuch, Kreide, das Summen der Nähmaschine. Noch ist die Welt klein und ganz.",
  },
  zimmer: {
    eyebrow: "Akt I · Szene 1.4",
    title: "Was nehme ich mit?",
    sub: "Ein Koffer. Ein Kinderzimmer. Vier Dinge dürfen mit. Alles andere bleibt zurück.",
  },
  wald: {
    eyebrow: "Akt I · Szene 1.7",
    title: "Der Wald",
    sub: "Nasses Laub. Atem im Mondlicht. Hinter dir nichts mehr — vor dir zwei Wege.",
  },
  waisenhaus: {
    eyebrow: "Akt I · Szene 1.12",
    title: "Das Waisenhaus",
    sub: "Eine Tür im Regen. Eine Frau im weißen Habit. Die Frage, ob du ihr glauben darfst.",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [chapter, setChapter] = useState<ChapterId>("werkstatt");
  const [chapterIntro, setChapterIntro] = useState(true);
  const [locked, setLocked] = useState(false);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const [epilogue, setEpilogue] = useState<{ title: string; body: string } | null>(null);

  // refs that mirror state for the render loop
  const promptKindRef = useRef<string | null>(null);
  const dialogOpenRef = useRef(false);
  const stateRef = useRef<GameState>({
    vaterErinnerung: false,
    packed: new Set(),
    weg: null,
    vertraut: null,
  });
  const cueCtxRef = useRef<AudioContext | null>(null);
  const getCueCtx = () => {
    if (typeof window === "undefined") return null;
    if (!cueCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      try {
        cueCtxRef.current = new Ctx();
      } catch {
        return null;
      }
    }
    return cueCtxRef.current;
  };
  const persistState = () => {
    const s = stateRef.current;
    saveActState("akt1", {
      vaterErinnerung: s.vaterErinnerung,
      packed: Array.from(s.packed),
      weg: s.weg,
      vertraut: s.vertraut,
    });
  };

  const flashWhisper = (text: string, ms = 4500) => {
    setWhisper(text);
    window.setTimeout(() => {
      setWhisper((w) => (w === text ? null : w));
    }, ms);
  };

  const openDialog = (d: NonNullable<DialogState>) => {
    dialogOpenRef.current = true;
    document.exitPointerLock();
    setDialog(d);
  };

  const closeDialog = () => {
    dialogOpenRef.current = false;
    setDialog(null);
  };

  const advanceChapter = () => {
    const idx = CHAPTERS.indexOf(chapter);
    if (idx < 0) return;
    if (idx >= CHAPTERS.length - 1) {
      finishGame();
      return;
    }
    setTransitioning(true);
    window.setTimeout(() => {
      setChapter(CHAPTERS[idx + 1]);
      setChapterIntro(true);
      setTransitioning(false);
    }, 1600);
  };

  const finishGame = () => {
    const s = stateRef.current;
    const tookFoto = s.packed.has("foto");
    const tookBrief = s.packed.has("brief");
    const helena = s.vertraut;
    let body = "";
    if (helena === true) {
      body = tookFoto
        ? "Du gehst hinein. In der Tasche das Foto deiner Eltern unter genau dieser Laterne. Du wirst es Schwester Helena zeigen, irgendwann. Vielleicht morgen."
        : "Du gehst hinein. Es gibt nichts, was du noch herzeigen könntest — nur dich selbst. Das wird, für den Moment, genug sein müssen.";
    } else if (helena === false) {
      body = "Du drehst dich um, bevor sich die Tür ganz öffnet. Der Regen schluckt deine Schritte. In einer Woche, in einem Jahr, wirst du nicht mehr wissen, warum du gerannt bist — nur dass du gerannt bist.";
    } else {
      body = "Du bleibst im Regen stehen. Manche Türen öffnet man später. Manche nie.";
    }
    if (tookBrief) {
      body += " Den Brief des Vaters trägst du noch immer bei dir. Er ist, wofür du am Leben bleibst.";
    }
    setEpilogue({
      title: "Ende von Akt I — Asche und Papier",
      body,
    });
  };

  // ───────────────────────────────────────────────────────────────────────────
  // Three.js scene per chapter
  // ───────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!started) return;
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 2.01;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      66,
      mount.clientWidth / mount.clientHeight,
      0.05,
      180,
    );

    // Player rig
    const yawObject = new THREE.Object3D();
    const pitchObject = new THREE.Object3D();
    pitchObject.add(camera);
    yawObject.add(pitchObject);
    scene.add(yawObject);

    const composer = createComposer(
      renderer,
      scene,
      camera,
      "akt1",
      mount.clientWidth,
      mount.clientHeight,
    );
    const headMotion = createHeadMotion(1.0);
    const rig = createFirstPersonRig(pitchObject);

    // Build chapter geometry
    const built = buildChapter(chapter, scene, stateRef.current);
    yawObject.position.copy(built.spawn);
    yawObject.rotation.y = built.spawnYaw;

    // Audio
    const audio = createAudio(chapter);

    // Controls
    let mouseDX = 0;
    let mouseDY = 0;
    const keys: Record<string, boolean> = {};

    const tryInteract = () => {
      const k = promptKindRef.current;
      if (!k || dialogOpenRef.current) return;
      const handler = built.interactables.find((i) => i.kind === k);
      if (!handler) return;
      const d = handler.onInteract(stateRef.current);
      if (d) openDialog(d);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === "KeyE" || e.code === "Space") tryInteract();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== renderer.domElement) return;
      mouseDX += e.movementX;
      mouseDY += e.movementY;
    };
    document.addEventListener("mousemove", onMouseMove);

    const requestLock = () => {
      if (!dialogOpenRef.current && !chapterIntroRef.current)
        renderer.domElement.requestPointerLock();
    };
    renderer.domElement.addEventListener("click", requestLock);
    const onLockChange = () => {
      setLocked(document.pointerLockElement === renderer.domElement);
    };
    document.addEventListener("pointerlockchange", onLockChange);

    audio.start();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      composer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let bobT = 0;
    let smoothBob = 0;
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    let raf = 0;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);

      // smooth mouse
      const smooth = 0.2;
      const dx = mouseDX * smooth;
      const dy = mouseDY * smooth;
      mouseDX -= dx;
      mouseDY -= dy;
      yawObject.rotation.y -= dx * 0.0022;
      pitchObject.rotation.x -= dy * 0.0022;
      pitchObject.rotation.x = Math.max(
        -Math.PI / 2 + 0.1,
        Math.min(Math.PI / 2 - 0.1, pitchObject.rotation.x),
      );

      // movement
      const sprint = keys["ShiftLeft"] || keys["ShiftRight"];
      const speed = (sprint ? 3.4 : 2.1) * dt;
      forward.set(0, 0, -1).applyQuaternion(yawObject.quaternion);
      right.set(1, 0, 0).applyQuaternion(yawObject.quaternion);
      const move = new THREE.Vector3();
      if (keys["KeyW"] || keys["ArrowUp"]) move.add(forward);
      if (keys["KeyS"] || keys["ArrowDown"]) move.sub(forward);
      if (keys["KeyD"] || keys["ArrowRight"]) move.add(right);
      if (keys["KeyA"] || keys["ArrowLeft"]) move.sub(right);
      let walking = 0;
      if (move.lengthSq() > 0 && !dialogOpenRef.current) {
        move.y = 0;
        move.normalize().multiplyScalar(speed);
        const nx = yawObject.position.x + move.x;
        const nz = yawObject.position.z + move.z;
        const b = built.bounds;
        yawObject.position.x = Math.max(b.minX, Math.min(b.maxX, nx));
        yawObject.position.z = Math.max(b.minZ, Math.min(b.maxZ, nz));
        bobT += dt * (sprint ? 11 : 8);
        walking = 1;
      }

      smoothBob += (walking - smoothBob) * 0.15;
      const bobY = Math.sin(bobT) * 0.035 * smoothBob;
      const bobX = Math.cos(bobT * 0.5) * 0.025 * smoothBob;
      yawObject.position.y = built.eyeHeight + bobY;
      pitchObject.position.x = bobX;
      pitchObject.rotation.z = Math.sin(performance.now() * 0.0007) * 0.005;

      // chapter-specific tick (lights, particles)
      built.tick(dt, performance.now());

      // raycast for interactions
      if (!dialogOpenRef.current) {
        const focused = findFocusedInteraction(
          camera,
          built.interactables.map((i) => ({ kind: i.kind, label: i.object.userData.label as string | null, object: i.object })),
          4.25,
        );
        const foundKind = focused?.kind ?? null;
        const foundLabel = focused?.label ?? null;
        if (foundKind !== promptKindRef.current) {
          promptKindRef.current = foundKind;
          setPromptText(foundLabel);
        }

        // exit trigger
        const exit = built.exitTrigger;
        if (exit) {
          const dist = yawObject.position.distanceTo(exit.position);
          if (dist < exit.radius && exit.ready(stateRef.current)) {
            exit.position.set(9999, 9999, 9999); // disable
            window.setTimeout(() => advanceChapterRef.current?.(), 400);
          }
        }
      }

      headMotion.apply(yawObject, pitchObject, dt, walking, performance.now());
      rig.update(dt, walking, performance.now());
      composer.render(dt);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onLockChange);
      renderer.domElement.removeEventListener("click", requestLock);
      audio.stop();
      rig.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
          else mat.dispose();
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, chapter]);

  // refs to allow loop to call latest handlers
  const advanceChapterRef = useRef<(() => void) | null>(null);
  advanceChapterRef.current = advanceChapter;
  const chapterIntroRef = useRef(chapterIntro);
  chapterIntroRef.current = chapterIntro;

  const onChoose = (value: string) => {
    if (!dialog) return;
    const s = stateRef.current;
    const id = dialog.id;
    const ctx = getCueCtx();
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      playMusicalCue(ctx, "akt1");
    }

    if (id === "vater") {
      s.vaterErinnerung = true;
      flashWhisper(
        value === "bleiben"
          ? "Du bleibst noch einen Moment bei ihm."
          : "Du nickst und gehst weiter — der Werkstattgeruch bleibt.",
        4200,
      );
    } else if (id.startsWith("pack:")) {
      const item = id.slice(5);
      if (value === "ja") s.packed.add(item);
      else s.packed.delete(item);
      flashWhisper(
        value === "ja" ? "Du legst es in den Koffer." : "Du legst es zurück.",
        3500,
      );
    } else if (id === "wald") {
      s.weg = value as "lichtung" | "fluss";
    } else if (id === "helena") {
      s.vertraut = value === "vertrauen";
    }
    persistState();
    closeDialog();
  };

  const continueChapter = () => {
    setChapterIntro(false);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  const meta = CHAPTER_TITLES[chapter];

  return (
    <div className="fixed inset-0 z-50 bg-black text-foreground">
      <div ref={mountRef} className="absolute inset-0" />

      {/* Cinematic overlays */}
      {started && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[6vh] bg-gradient-to-b from-black to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[8vh] bg-gradient-to-t from-black to-transparent" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow: "inset 0 0 220px 60px rgba(0,0,0,0.75)",
              background:
                "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.32) 100%)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.6) 0.5px, transparent 0.6px)",
              backgroundSize: "3px 3px",
            }}
          />
        </>
      )}

      {/* Start screen */}
      {!started && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/95">
          <div className="max-w-xl px-6 text-center space-y-7">
            <div className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground">
              Vertical Slice · Akt I · Vier Szenen
            </div>
            <h1 className="font-serif text-5xl tracking-tight">Asche und Papier</h1>
            <p className="text-sm text-muted-foreground leading-relaxed italic">
              Eine cinematische First-Person-Erzählung, frei nach Erinnerungen
              jüdischer Überlebender. Vier kleine Räume, die zusammen ein
              Kapitel bilden — und jede deiner Entscheidungen trägt sich in den
              nächsten Raum hinein.
            </p>
            <div className="text-[11px] text-muted-foreground/70 space-y-1 tracking-wide">
              <div>WASD / Pfeiltasten — gehen · Shift — schneller</div>
              <div>Maus — umsehen · E oder Leertaste — interagieren</div>
              <div>Esc — Maus freigeben</div>
            </div>
            <button
              onClick={() => setStarted(true)}
              className="px-7 py-3 border border-foreground/40 hover:bg-foreground hover:text-background transition text-xs tracking-[0.3em] uppercase"
            >
              Beginnen
            </button>
          </div>
        </div>
      )}

      {/* Chapter intro card */}
      {started && chapterIntro && !transitioning && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 backdrop-blur-sm animate-in fade-in duration-1000">
          <div className="max-w-xl px-6 text-center space-y-7">
            <div className="text-[10px] uppercase tracking-[0.5em] text-accent">
              {meta.eyebrow}
            </div>
            <h2 className="font-serif text-4xl md:text-5xl tracking-tight">
              {meta.title}
            </h2>
            <p className="font-serif italic text-base md:text-lg text-white/75 text-balance leading-relaxed">
              {meta.sub}
            </p>
            <button
              onClick={continueChapter}
              className="px-6 py-2.5 border border-foreground/35 hover:bg-foreground hover:text-background transition text-[11px] tracking-[0.35em] uppercase"
            >
              Eintreten
            </button>
          </div>
        </div>
      )}

      {/* Click to play hint */}
      {started && !chapterIntro && !locked && !dialog && !epilogue && !transitioning && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
          <div className="text-[11px] uppercase tracking-[0.4em] text-foreground/85 animate-pulse">
            Klicken, um zu spielen
          </div>
        </div>
      )}

      {/* Reticle */}
      {locked && !dialog && !chapterIntro && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div
            className={`rounded-full transition-all duration-300 ${
              promptText ? "w-2 h-2 bg-white/95" : "w-1 h-1 bg-white/45"
            }`}
          />
        </div>
      )}

      {/* Interaction prompt */}
      {locked && promptText && !dialog && (
        <div className="absolute bottom-[14vh] left-0 right-0 flex justify-center pointer-events-none">
          <div className="rounded-md border border-white/20 bg-black/45 px-4 py-2 text-[11px] tracking-[0.12em] uppercase text-white/90 flex items-center gap-3 shadow-[0_0_24px_rgba(0,0,0,0.35)] backdrop-blur-sm">
            <span className="border border-white/40 px-2 py-0.5 rounded-sm">E</span>
            <span>E drücken · {promptText}</span>
          </div>
        </div>
      )}

      {/* Chapter label (subtle, top-left) */}
      {started && !chapterIntro && !epilogue && (
        <div className="absolute top-6 left-6 pointer-events-none text-[10px] tracking-[0.4em] uppercase text-white/45">
          {meta.eyebrow} · {meta.title}
        </div>
      )}

      {/* Whisper */}
      {whisper && !dialog && (
        <div className="absolute top-[14vh] left-0 right-0 flex justify-center pointer-events-none">
          <div className="font-serif italic text-base md:text-lg text-white/75 animate-in fade-in duration-1000 text-balance text-center max-w-md px-6">
            {whisper}
          </div>
        </div>
      )}

      {/* Transition fade */}
      {transitioning && (
        <div className="absolute inset-0 bg-black animate-in fade-in duration-700 flex items-center justify-center">
          <div className="text-[10px] uppercase tracking-[0.5em] text-white/35 animate-pulse">
            … die Welt wird kleiner …
          </div>
        </div>
      )}

      {/* Dialog */}
      {dialog && <DialogPanel dialog={dialog} onChoose={onChoose} onClose={closeDialog} />}

      {/* Epilogue */}
      {epilogue && (
        <div className="absolute inset-0 bg-black/95 flex items-center justify-center px-6 animate-in fade-in duration-1000">
          <div className="max-w-2xl space-y-7 text-center">
            <div className="text-[10px] uppercase tracking-[0.45em] text-muted-foreground">
              {epilogue.title}
            </div>
            <p className="font-serif text-xl md:text-2xl leading-relaxed italic text-balance text-white/90">
              {epilogue.body}
            </p>
            <div className="pt-4 flex gap-3 justify-center">
              <a
                href="/uebergang/akt2"
                className="px-6 py-2.5 border border-amber-200/50 bg-amber-100/5 hover:bg-amber-100/15 transition text-[11px] tracking-[0.3em] uppercase text-amber-100"
              >
                Weiter zu Akt II →
              </a>
              <a
                href="/"
                className="px-6 py-2.5 border border-foreground/30 hover:bg-foreground/10 transition text-[11px] tracking-[0.3em] uppercase"
              >
                Verlassen
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Dialog panel
// ─────────────────────────────────────────────────────────────────────────────
function DialogPanel({
  dialog,
  onChoose,
  onClose,
}: {
  dialog: NonNullable<DialogState>;
  onChoose: (v: string) => void;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(1);
  const advance = () => {
    if (shown < dialog.lines.length) setShown(shown + 1);
    else if (!dialog.choices) onClose();
  };
  const allShown = shown >= dialog.lines.length;
  return (
    <div
      className="absolute inset-0 flex items-end md:items-center justify-center px-6 pb-[12vh] md:pb-0 bg-black/55 backdrop-blur-[2px] cursor-pointer"
      onClick={advance}
    >
      <div className="max-w-2xl w-full space-y-5 animate-in fade-in duration-700">
        <div className="space-y-3">
          {dialog.lines.slice(0, shown).map((line, i) => (
            <p
              key={i}
              className="font-serif text-lg md:text-xl leading-relaxed text-white/90 text-balance animate-in fade-in slide-in-from-bottom-2 duration-700"
            >
              {line}
            </p>
          ))}
        </div>
        {!allShown && (
          <div className="text-[10px] tracking-[0.4em] uppercase text-white/40 text-center">
            Klicken für mehr
          </div>
        )}
        {allShown && dialog.choices && (
          <div
            className="grid grid-cols-1 gap-2 pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            {dialog.choices.map((c) => (
              <button
                key={c.value}
                onClick={() => onChoose(c.value)}
                className="px-5 py-4 border border-white/25 hover:border-white/70 hover:bg-white/5 transition text-sm text-left text-white/90 font-serif italic"
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        {allShown && !dialog.choices && (
          <div className="text-center pt-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="px-6 py-2 border border-white/25 hover:bg-white/5 transition text-[11px] tracking-[0.3em] uppercase text-white/80"
            >
              Weiter
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chapter builders
// ─────────────────────────────────────────────────────────────────────────────
type Interactable = {
  kind: string;
  object: THREE.Object3D;
  onInteract: (s: GameState) => DialogState;
};

type Built = {
  spawn: THREE.Vector3;
  spawnYaw: number;
  eyeHeight: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  interactables: Interactable[];
  exitTrigger?: { position: THREE.Vector3; radius: number; ready: (s: GameState) => boolean };
  tick: (dt: number, t: number) => void;
};

function buildChapter(id: ChapterId, scene: THREE.Scene, state: GameState): Built {
  if (id === "werkstatt") return buildWerkstatt(scene);
  if (id === "zimmer") return buildZimmer(scene, state);
  if (id === "wald") return buildWald(scene);
  return buildWaisenhaus(scene);
}

// ── 1.1 Werkstatt — warm, intimate tailor's workshop ────────────────────────
function buildWerkstatt(scene: THREE.Scene): Built {
  scene.background = new THREE.Color(0x1a1208);
  scene.fog = new THREE.FogExp2(0x1a1208, 0.06);

  scene.add(new THREE.AmbientLight(0xffd9a8, 0.74));
  scene.add(new THREE.HemisphereLight(0xffc488, 0x1a0a04, 0.94));

  // Warm window light (afternoon sun through dust)
  const sun = new THREE.DirectionalLight(0xffc070, 1.4);
  sun.position.set(6, 5, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  // Hanging lamp
  const lamp = new THREE.PointLight(0xffb060, 4, 10, 1.6);
  lamp.position.set(0, 2.4, 0);
  lamp.castShadow = true;
  scene.add(lamp);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffe0a0,
      emissive: 0xffb060,
      emissiveIntensity: 5,
    }),
  );
  bulb.position.copy(lamp.position);
  scene.add(bulb);

  // Floor — wooden planks
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: 0x3a2410, roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  // plank stripes
  for (let i = -5; i <= 5; i++) {
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.005, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1d1208, roughness: 1 }),
    );
    s.position.set(0, 0.008, i * 1.0);
    scene.add(s);
  }

  // Walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6a5238, roughness: 0.95 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  mkWall(12, 5, 0.3, 0, 2.5, -6); // back
  mkWall(0.3, 5, 12, -6, 2.5, 0); // left
  mkWall(0.3, 5, 12, 6, 2.5, 0); // right
  mkWall(12, 5, 0.3, 0, 2.5, 6); // front (with door)
  // ceiling
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 1 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 5;
  scene.add(ceil);

  // Window on right wall (warm light)
  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.8),
    new THREE.MeshStandardMaterial({
      color: 0xffe0b0,
      emissive: 0xffc070,
      emissiveIntensity: 1.8,
    }),
  );
  windowGlow.rotation.y = -Math.PI / 2;
  windowGlow.position.set(5.85, 2.5, 1);
  scene.add(windowGlow);
  const winBars = new THREE.MeshStandardMaterial({ color: 0x2a1808 });
  [
    [0.04, 1.8, 0.05],
    [2.4, 0.04, 0.05],
  ].forEach(([w, h, d]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), winBars);
    b.rotation.y = -Math.PI / 2;
    b.position.set(5.84, 2.5, 1);
    scene.add(b);
  });

  // Sewing table
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x3a2410, roughness: 0.8 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.0), tableMat);
  table.position.set(-2, 0.9, -3);
  table.castShadow = true;
  table.receiveShadow = true;
  scene.add(table);
  [
    [-3.0, 0.45, -3.4],
    [-1.0, 0.45, -3.4],
    [-3.0, 0.45, -2.6],
    [-1.0, 0.45, -2.6],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), tableMat);
    leg.position.set(x, y, z);
    scene.add(leg);
  });

  // Sewing machine (interactable: father memory)
  const machine = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.2, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x14110c, metalness: 0.6, roughness: 0.3 }),
  );
  base.position.y = 0.1;
  machine.add(base);
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.18, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x14110c, metalness: 0.7, roughness: 0.3 }),
  );
  arm.position.set(0, 0.32, 0);
  machine.add(arm);
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.04, 18),
    new THREE.MeshStandardMaterial({ color: 0x806040, metalness: 0.9, roughness: 0.2 }),
  );
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0.3, 0.32, 0);
  machine.add(wheel);
  machine.position.set(-2.2, 0.94, -3);
  machine.userData.kind = "vater";
  machine.userData.label = "Die Nähmaschine berühren";
  machine.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      (o as THREE.Mesh & { userData: { kind?: string } }).userData.kind = "vater";
    }
  });
  scene.add(machine);

  // Fabric bolts on shelves
  const bolts = new THREE.Group();
  const boltColors = [0x6a2020, 0x2a3a55, 0x4a4020, 0x2a2a2a, 0x553050];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.18, 0.4),
      new THREE.MeshStandardMaterial({ color: boltColors[i], roughness: 0.95 }),
    );
    b.position.set(0, 1.4 + i * 0.22, -5.7);
    b.rotation.y = (Math.random() - 0.5) * 0.05;
    b.castShadow = true;
    bolts.add(b);
  }
  scene.add(bolts);

  // Tailor's mannequin (silhouette of father's presence)
  const mannequin = new THREE.Group();
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 0.7, 12),
    new THREE.MeshStandardMaterial({ color: 0xc0a880, roughness: 0.9 }),
  );
  torso.position.y = 1.1;
  mannequin.add(torso);
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x14110c }),
  );
  stand.position.y = 0.4;
  mannequin.add(stand);
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.05, 18),
    new THREE.MeshStandardMaterial({ color: 0x14110c }),
  );
  foot.position.y = 0.025;
  mannequin.add(foot);
  mannequin.position.set(2.5, 0, -2);
  mannequin.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  scene.add(mannequin);

  // Door (exit trigger)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.7 }),
  );
  door.position.set(0, 1.1, 5.85);
  scene.add(door);
  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xb89060, metalness: 0.9 }),
  );
  doorKnob.position.set(0.45, 1.1, 5.81);
  scene.add(doorKnob);

  // Threshold marker (subtle warm glow)
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xffd090, transparent: true, opacity: 0.15 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 4.8);
  scene.add(threshold);

  // Dust motes in light
  const dustCount = 400;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 10;
    dustPos[i * 3 + 1] = Math.random() * 4;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffd090,
      size: 0.018,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  return {
    spawn: new THREE.Vector3(2, 1.65, 3.5),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -5.5, maxX: 5.5, minZ: -5.5, maxZ: 5.5 },
    interactables: [
      {
        kind: "vater",
        object: machine,
        onInteract: () => ({
          id: "vater",
          lines: [
            "Die Nähmaschine ist warm. Eben hat er noch hier gesessen.",
            "Ein angefangener Mantel — schwerer Wollstoff, schwarz, mit Kreidestrichen.",
            '"Ein Mantel sollte halten", hat er immer gesagt. "Egal, wohin du gehst."',
          ],
          choices: [
            { label: "Einen Moment hierbleiben", value: "bleiben" },
            { label: "Weitergehen — die Tür wartet", value: "gehen" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, 4.8),
      radius: 1.2,
      ready: () => true,
    },
    tick: (_dt, t) => {
      lamp.intensity = 3.8 + Math.sin(t * 0.003) * 0.2;
      // dust drift
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = arr.getY(i);
        y += 0.0004 + Math.sin((t + i * 17) * 0.001) * 0.0002;
        if (y > 4) y = 0;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;
    },
  };
}

// ── 1.4 Zimmer — child's bedroom, packing the suitcase ──────────────────────
function buildZimmer(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x121a26);
  scene.fog = new THREE.FogExp2(0x121a26, 0.07);

  scene.add(new THREE.AmbientLight(0x8090b0, 0.85));
  scene.add(new THREE.HemisphereLight(0x6080a0, 0x100806, 0.94));

  // Cool moonlight from window
  const moon = new THREE.DirectionalLight(0xc0d0f0, 1.0);
  moon.position.set(-5, 6, 3);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  scene.add(moon);

  // Single warm bedside lamp
  const lamp = new THREE.PointLight(0xffb070, 3.5, 6, 1.6);
  lamp.position.set(2, 1.0, -2);
  lamp.castShadow = true;
  scene.add(lamp);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffd0a0,
      emissive: 0xffa060,
      emissiveIntensity: 4,
    }),
  );
  lampBulb.position.copy(lamp.position);
  scene.add(lampBulb);

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ color: 0x2a2014, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls — faded blue wallpaper
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a4860, roughness: 0.95 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  mkWall(10, 4, 0.3, 0, 2, -5);
  mkWall(0.3, 4, 10, -5, 2, 0);
  mkWall(0.3, 4, 10, 5, 2, 0);
  mkWall(10, 4, 0.3, 0, 2, 5);

  // Window (moon light)
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 1.4),
    new THREE.MeshStandardMaterial({
      color: 0xb0c8e8,
      emissive: 0x90b0d8,
      emissiveIntensity: 1.5,
    }),
  );
  win.position.set(-4.85, 2.2, 0);
  win.rotation.y = Math.PI / 2;
  scene.add(win);

  // Bed
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.8 });
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.4, 1.1), bedMat);
  bedFrame.position.set(-3, 0.3, -3);
  bedFrame.castShadow = true;
  bedFrame.receiveShadow = true;
  scene.add(bedFrame);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.18, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xe0d0b0, roughness: 0.9 }),
  );
  mattress.position.set(-3, 0.55, -3);
  mattress.castShadow = true;
  scene.add(mattress);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.12, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf0e0c0, roughness: 0.95 }),
  );
  pillow.position.set(-3.5, 0.7, -3.2);
  scene.add(pillow);

  // Open suitcase on the floor (the centerpiece)
  const caseGroup = new THREE.Group();
  const caseBottom = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.18, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x4a2814, roughness: 0.7 }),
  );
  caseBottom.position.y = 0.09;
  caseGroup.add(caseBottom);
  const caseLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.04, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x4a2814, roughness: 0.7 }),
  );
  caseLid.position.set(0, 0.32, -0.45);
  caseLid.rotation.x = -1.2;
  caseGroup.add(caseLid);
  const caseLining = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x8a6040, roughness: 1 }),
  );
  caseLining.rotation.x = -Math.PI / 2;
  caseLining.position.set(0, 0.18, 0);
  caseGroup.add(caseLining);
  caseGroup.position.set(0, 0, -1.5);
  caseGroup.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  scene.add(caseGroup);

  // Items on bed / table — interactable
  const items: Interactable[] = [];

  const mkItem = (
    kind: string,
    label: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    promptLines: string[],
    packLines: string[],
  ): Interactable => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.userData.kind = kind;
    mesh.userData.label = label;
    scene.add(mesh);
    return {
      kind,
      object: mesh,
      onInteract: (s) => {
        const has = s.packed.has(kind);
        return {
          id: `pack:${kind}`,
          lines: has ? [`${promptLines[0]}`, "Du hast es bereits eingepackt."] : promptLines,
          choices: has
            ? [
                { label: "Wieder herausnehmen", value: "nein" },
                { label: "Drinnen lassen", value: "abbrechen" },
              ]
            : [
                { label: packLines[0], value: "ja" },
                { label: packLines[1], value: "nein" },
              ],
        };
      },
    };
  };

  items.push(
    mkItem(
      "foto",
      "Das Familienfoto",
      new THREE.PlaneGeometry(0.16, 0.22),
      new THREE.MeshStandardMaterial({
        color: 0xd8c8a8,
        emissive: 0x201810,
        emissiveIntensity: 0.4,
        side: THREE.DoubleSide,
      }),
      [-3, 0.81, -2.7],
      [
        "Ein Foto vom letzten Sommer. Mutter, Vater, du — vor der Werkstatt.",
        "Dein Vater hat die Hand auf deine Schulter gelegt. Du wolltest gerade weglaufen.",
      ],
      ["In den Koffer legen", "Hier liegen lassen — es ist zerbrechlich"],
    ),
    mkItem(
      "brief",
      "Vaters Brief",
      new THREE.PlaneGeometry(0.18, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xe0d4b8,
        side: THREE.DoubleSide,
      }),
      [2, 1.05, -2.2],
      [
        "Ein Briefumschlag, mit Vaters Handschrift adressiert: 'Für später.'",
        "Du weißt nicht, wann 'später' ist. Vielleicht weiß er es auch nicht.",
      ],
      ["Den Brief mitnehmen", "Liegen lassen — du willst nicht wissen, was drin steht"],
    ),
    mkItem(
      "mantel",
      "Vaters Mantel",
      new THREE.BoxGeometry(0.5, 0.7, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.95 }),
      [3, 1.2, -4.6],
      [
        "Der schwarze Wollmantel. Zu groß für dich — noch.",
        "Er riecht nach Werkstatt: Tuch, Tabak, ein wenig Kreide.",
      ],
      ["Den Mantel mitnehmen", "Hängen lassen — er ist zu schwer"],
    ),
    mkItem(
      "bär",
      "Der Stoffbär",
      new THREE.SphereGeometry(0.13, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x8a6040, roughness: 1 }),
      [-2.6, 0.78, -2.7],
      [
        "Dein Bär. Ein Auge fehlt seit dem letzten Winter.",
        "Mutter wollte ihn nähen — sie ist nicht mehr dazugekommen.",
      ],
      ["Den Bären einpacken", "Ihn auf dem Bett zurücklassen"],
    ),
  );

  // Cupboard (decoration)
  const cup = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.8, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.9 }),
  );
  cup.position.set(3.4, 0.9, -4.6);
  cup.castShadow = true;
  scene.add(cup);

  // Bedside table
  const bst = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.7, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.9 }),
  );
  bst.position.set(2, 0.35, -2);
  bst.castShadow = true;
  scene.add(bst);

  // Door (exit) — front, only opens when at least 1 item packed
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.7 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.08), doorMat);
  door.position.set(0, 1.1, 4.85);
  scene.add(door);

  // Threshold marker
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xffaa70, transparent: true, opacity: 0.18 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 3.8);
  scene.add(threshold);

  return {
    spawn: new THREE.Vector3(0, 1.55, 1.5),
    spawnYaw: Math.PI,
    eyeHeight: 1.55,
    bounds: { minX: -4.5, maxX: 4.5, minZ: -4.5, maxZ: 4.5 },
    interactables: items,
    exitTrigger: {
      position: new THREE.Vector3(0, 1.55, 3.8),
      radius: 1.0,
      ready: (s) => s.packed.size > 0,
    },
    tick: (_dt, t) => {
      lamp.intensity = 3.3 + Math.sin(t * 0.003) * 0.3;
      // visually update items (subtle elevation) so player sees what's packed
      items.forEach((it) => {
        const m = it.object as THREE.Mesh;
        const packed = state.packed.has(it.kind);
        m.visible = !packed;
      });
    },
  };
}

// ── 1.7 Wald — dark forest, two paths ───────────────────────────────────────
function buildWald(scene: THREE.Scene): Built {
  scene.background = new THREE.Color(0x070a0e);
  scene.fog = new THREE.FogExp2(0x070a0e, 0.06);

  scene.add(new THREE.AmbientLight(0x4060a0, 0.76));
  scene.add(new THREE.HemisphereLight(0x8aa0cc, 0x040404, 0.96));

  // Cold moonlight
  const moon = new THREE.DirectionalLight(0xb0c8f0, 0.9);
  moon.position.set(-10, 18, -6);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -20;
  moon.shadow.camera.right = 20;
  moon.shadow.camera.top = 20;
  moon.shadow.camera.bottom = -20;
  scene.add(moon);

  // Forest floor — uneven dark moss
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x0e1410, roughness: 1 }),
  );
  const fpos = floor.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fpos.count; i++) {
    fpos.setZ(i, (Math.random() - 0.5) * 0.15);
  }
  fpos.needsUpdate = true;
  floor.geometry.computeVertexNormals();
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 1 });
  const treePositions: [number, number][] = [];
  for (let i = 0; i < 90; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 4 + Math.random() * 22;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    // keep clear corridor straight ahead
    if (Math.abs(x) < 1.6 && z < -2) continue;
    treePositions.push([x, z]);
  }
  treePositions.forEach(([x, z]) => {
    const h = 5 + Math.random() * 4;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15 + Math.random() * 0.15, 0.25, h, 7),
      trunkMat,
    );
    trunk.position.set(x, h / 2, z);
    trunk.rotation.y = Math.random() * Math.PI;
    trunk.castShadow = true;
    scene.add(trunk);
  });

  // Two distant lights — the two paths (player choice)
  // Left: warm flicker (lichtung — clearing with fire)
  const fireLight = new THREE.PointLight(0xff7030, 4, 18, 1.6);
  fireLight.position.set(-6, 1, -10);
  scene.add(fireLight);
  const fireGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xff8040 }),
  );
  fireGlow.position.copy(fireLight.position);
  scene.add(fireGlow);

  // Right: cold blue (fluss — river / moonlight on water)
  const riverLight = new THREE.PointLight(0x80a0d0, 2.5, 18, 1.6);
  riverLight.position.set(6, 0.5, -10);
  scene.add(riverLight);
  const riverShimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 1.5),
    new THREE.MeshBasicMaterial({
      color: 0x6090c0,
      transparent: true,
      opacity: 0.4,
    }),
  );
  riverShimmer.rotation.x = -Math.PI / 2;
  riverShimmer.position.set(6, 0.05, -10);
  scene.add(riverShimmer);

  // Decision marker (a fork — fallen log) interactable in middle
  const log = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 1 }),
  );
  log.rotation.z = Math.PI / 2;
  log.position.set(0, 0.25, -5);
  log.castShadow = true;
  log.userData.kind = "wald";
  log.userData.label = "Hier stehen bleiben — entscheiden";
  scene.add(log);

  // Mist particles
  const mistCount = 600;
  const mistPos = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    mistPos[i * 3] = (Math.random() - 0.5) * 40;
    mistPos[i * 3 + 1] = Math.random() * 1.5;
    mistPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute("position", new THREE.BufferAttribute(mistPos, 3));
  const mist = new THREE.Points(
    mistGeo,
    new THREE.PointsMaterial({
      color: 0x6080a0,
      size: 0.08,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  scene.add(mist);

  return {
    spawn: new THREE.Vector3(0, 1.65, 4),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -14, maxX: 14, minZ: -12, maxZ: 6 },
    interactables: [
      {
        kind: "wald",
        object: log,
        onInteract: () => ({
          id: "wald",
          lines: [
            "Du bleibst stehen. Vor dir verzweigt sich der Pfad.",
            "Links flackert ein Feuer durch die Stämme. Stimmen, vielleicht. Wärme — vielleicht.",
            "Rechts glitzert etwas zwischen den Bäumen. Ein Fluss. Wasser, das nicht fragt, wer du bist.",
          ],
          choices: [
            { label: "Dem Feuer folgen — den Stimmen entgegen", value: "lichtung" },
            { label: "Dem Fluss folgen — allein bleiben", value: "fluss" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, -5),
      radius: 1.5,
      ready: (s) => s.weg !== null,
    },
    tick: (_dt, t) => {
      fireLight.intensity = 3.5 + Math.sin(t * 0.008) * 0.6 + Math.random() * 0.4;
      riverLight.intensity = 2.3 + Math.sin(t * 0.002) * 0.3;
      const sm = riverShimmer.material as THREE.MeshBasicMaterial;
      sm.opacity = 0.35 + Math.sin(t * 0.003) * 0.1;
      const mp = mistGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < mistCount; i++) {
        mp.setX(i, mp.getX(i) + Math.sin((t + i) * 0.0005) * 0.002);
      }
      mp.needsUpdate = true;
    },
  };
}

// ── 1.12 Waisenhaus — door in the rain ──────────────────────────────────────
function buildWaisenhaus(scene: THREE.Scene): Built {
  scene.background = new THREE.Color(0x0a0e16);
  scene.fog = new THREE.FogExp2(0x0a0e16, 0.05);

  scene.add(new THREE.AmbientLight(0x6080a0, 0.64));
  scene.add(new THREE.HemisphereLight(0x90a8c4, 0x100806, 0.84));

  const moon = new THREE.DirectionalLight(0xb0c8e8, 0.7);
  moon.position.set(-12, 20, -4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  scene.add(moon);

  // Ground — wet stone
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      roughness: 0.4,
      metalness: 0.5,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Puddles
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x0a0e14,
    roughness: 0.05,
    metalness: 0.95,
  });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(1 + Math.random(), 0.7 + Math.random()),
      puddleMat,
    );
    p.rotation.x = -Math.PI / 2;
    p.position.set((Math.random() - 0.5) * 10, 0.04, (Math.random() - 0.5) * 8);
    scene.add(p);
  }

  // Building facade
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.95 });
  const facade = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 0.6), wallMat);
  facade.position.set(0, 4, -6);
  facade.castShadow = true;
  facade.receiveShadow = true;
  scene.add(facade);

  // Cross above door
  const crossMat = new THREE.MeshStandardMaterial({ color: 0x6a5030, roughness: 0.7 });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), crossMat);
  crossV.position.set(0, 5.5, -5.65);
  scene.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.08), crossMat);
  crossH.position.set(0, 5.6, -5.65);
  scene.add(crossH);

  // Lit windows (warm)
  const windowsLit: { mesh: THREE.Mesh; phase: number }[] = [];
  const positions: [number, number][] = [
    [-4, 3],
    [-4, 5.5],
    [4, 3],
    [4, 5.5],
  ];
  positions.forEach(([x, y]) => {
    const w = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 1.3),
      new THREE.MeshStandardMaterial({
        color: 0x4a2c10,
        emissive: 0xffb070,
        emissiveIntensity: 1.6,
      }),
    );
    w.position.set(x, y, -5.69);
    scene.add(w);
    windowsLit.push({ mesh: w, phase: Math.random() * 6 });
  });

  // The door (interactable: meet Helena)
  const doorGroup = new THREE.Group();
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.6, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.6 }),
  );
  doorGroup.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xb89060, metalness: 0.9, roughness: 0.3 }),
  );
  knob.position.set(0.55, 0, 0.07);
  doorGroup.add(knob);
  doorGroup.position.set(0, 1.3, -5.65);
  doorGroup.userData.kind = "helena";
  doorGroup.userData.label = "An die Tür klopfen";
  doorGroup.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      (o as THREE.Mesh).userData.kind = "helena";
    }
  });
  scene.add(doorGroup);

  // Door warm glow
  const doorGlow = new THREE.PointLight(0xffc080, 1.2, 8, 1.6);
  doorGlow.position.set(0, 1.5, -5.2);
  scene.add(doorGlow);

  // Lamp above door
  const lampLight = new THREE.PointLight(0xffb070, 3, 10, 1.6);
  lampLight.position.set(0, 3.2, -5.2);
  scene.add(lampLight);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffd0a0,
      emissive: 0xffa060,
      emissiveIntensity: 4,
    }),
  );
  lampBulb.position.copy(lampLight.position);
  scene.add(lampBulb);

  // Rain
  const rainCount = 1500;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 30;
    const y = Math.random() * 14 + 1;
    const z = (Math.random() - 0.5) * 30;
    rainPos[i * 6] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x + 0.02;
    rainPos[i * 6 + 4] = y - 0.4;
    rainPos[i * 6 + 5] = z;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xa8b6cc, transparent: true, opacity: 0.35 }),
  );
  scene.add(rain);

  return {
    spawn: new THREE.Vector3(0, 1.65, 4),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -8, maxX: 8, minZ: -4.5, maxZ: 6 },
    interactables: [
      {
        kind: "helena",
        object: doorGroup,
        onInteract: (s) => {
          const lines = ["Du klopfst. Drei Mal. Leise.", "Die Tür öffnet sich einen Spalt — warmes Licht fällt auf den nassen Stein."];
          if (s.packed.has("foto")) {
            lines.push(
              "Eine Frau in weißem Habit. Sie sieht nicht auf deine Hände, sondern auf das, was du an die Brust drückst.",
              '"Komm rein, Kind. Die Bilder kann ich später sehen. Erst trinkst du etwas Warmes."',
            );
          } else if (s.packed.has("brief")) {
            lines.push(
              "Eine Frau in weißem Habit. Sie sieht den Brief in deiner Hand und nickt langsam.",
              '"Du musst niemandem etwas erzählen. Auch nicht mir. Erst, wenn du willst."',
            );
          } else {
            lines.push(
              "Eine Frau in weißem Habit. Sie sieht nur dich. Nichts in deinen Händen.",
              '"Du bist nicht der erste, der hierher kommt mit nichts. Komm rein."',
            );
          }
          lines.push("Hinter ihr: ein Flur, Stimmen anderer Kinder, das Klirren von Geschirr. Eine Welt, die weitergeht.");
          return {
            id: "helena",
            lines,
            choices: [
              { label: "Eintreten — ihr vertrauen", value: "vertrauen" },
              { label: "Weglaufen — du kennst sie nicht", value: "fliehen" },
            ],
          };
        },
      },
    ],
    tick: (_dt, t) => {
      lampLight.intensity = 2.8 + Math.sin(t * 0.004) * 0.3 + (Math.random() - 0.5) * 0.2;
      doorGlow.intensity = 1.0 + Math.sin(t * 0.002) * 0.15;
      windowsLit.forEach((w) => {
        const m = w.mesh.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 1.6 + Math.sin(t * 0.001 + w.phase) * 0.15;
      });
      const rp = rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = rp.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        const b = i * 6;
        arr[b + 1] -= 14 * _dt;
        arr[b + 4] -= 14 * _dt;
        if (arr[b + 1] < 0.05) {
          const nx = (Math.random() - 0.5) * 30;
          const nz = (Math.random() - 0.5) * 30;
          arr[b] = nx;
          arr[b + 1] = 14;
          arr[b + 2] = nz;
          arr[b + 3] = nx + 0.02;
          arr[b + 4] = 13.6;
          arr[b + 5] = nz;
        }
      }
      rp.needsUpdate = true;
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Procedural audio per chapter
// ─────────────────────────────────────────────────────────────────────────────
function createAudio(chapter: ChapterId) {
  let ctx: AudioContext | null = null;
  const stoppers: Array<() => void> = [];

  const start = () => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new Ctx();
      const c = ctx;
      const master = c.createGain();
      master.gain.value = 0.6;
      master.connect(c.destination);

      // shared noise buffer
      const bufSize = 2 * c.sampleRate;
      const noiseBuf = c.createBuffer(1, bufSize, c.sampleRate);
      const out = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) out[i] = Math.random() * 2 - 1;

      // base drone
      const d1 = c.createOscillator();
      d1.type = "sine";
      const d2 = c.createOscillator();
      d2.type = "sine";
      const dGain = c.createGain();
      d1.connect(dGain);
      d2.connect(dGain);
      dGain.connect(master);

      // ambience noise
      const noise = c.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      const noiseGain = c.createGain();
      noise.connect(filter).connect(noiseGain).connect(master);

      // chapter-specific tuning
      if (chapter === "werkstatt") {
        d1.frequency.value = 90;
        d2.frequency.value = 135;
        dGain.gain.value = 0.04;
        filter.frequency.value = 800;
        noiseGain.gain.value = 0.025; // soft room hum
      } else if (chapter === "zimmer") {
        d1.frequency.value = 60;
        d2.frequency.value = 90;
        dGain.gain.value = 0.05;
        filter.frequency.value = 500;
        noiseGain.gain.value = 0.03;
      } else if (chapter === "wald") {
        d1.frequency.value = 45;
        d2.frequency.value = 67;
        dGain.gain.value = 0.06;
        filter.frequency.value = 350;
        noiseGain.gain.value = 0.07; // wind through trees
      } else {
        // waisenhaus
        d1.frequency.value = 50;
        d2.frequency.value = 75;
        dGain.gain.value = 0.05;
        filter.frequency.value = 420;
        noiseGain.gain.value = 0.05;

        // rain hiss
        const rainNoise = c.createBufferSource();
        rainNoise.buffer = noiseBuf;
        rainNoise.loop = true;
        const rainHP = c.createBiquadFilter();
        rainHP.type = "highpass";
        rainHP.frequency.value = 1800;
        const rainGain = c.createGain();
        rainGain.gain.value = 0.06;
        rainNoise.connect(rainHP).connect(rainGain).connect(master);
        rainNoise.start();
        stoppers.push(() => {
          try {
            rainNoise.stop();
          } catch {
            /* noop */
          }
        });
      }

      // wind LFO on noise
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = c.createGain();
      lfoGain.gain.value = noiseGain.gain.value * 0.6;
      lfo.connect(lfoGain).connect(noiseGain.gain);

      d1.start();
      d2.start();
      noise.start();
      lfo.start();

      stoppers.push(() => {
        try {
          d1.stop();
          d2.stop();
          noise.stop();
          lfo.stop();
        } catch {
          /* noop */
        }
      });
    } catch {
      /* no audio */
    }
  };

  const stop = () => {
    stoppers.forEach((s) => s());
    try {
      ctx?.close();
    } catch {
      /* noop */
    }
  };

  return { start, stop };
}
