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

export const Route = createFileRoute("/spielen3d-akt2")({
  head: () => ({
    meta: [
      { title: "Asche und Papier — Akt II" },
      {
        name: "description",
        content:
          "Cinematischer First-Person Vertical Slice durch Akt II: Versteck, Razzia, Waggon, Morgendämmerung.",
      },
    ],
  }),
  component: Game,
});

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type ChapterId = "kloster" | "razzia" | "waggon" | "morgen";

type Choice = { label: string; value: string };
type DialogState = {
  id: string;
  lines: string[];
  choices?: Choice[];
} | null;

type GameState = {
  // 2.1 Kloster
  neuerName: "marya" | "ich" | null;
  bekreuzigt: boolean;
  // 2.4 Razzia
  atem: "halten" | "weinen" | null;
  // 2.7 Waggon
  wasser: "geben" | "behalten" | null;
  geschaut: boolean;
  // 2.10 Morgen
  aufstehen: boolean | null;
};

const CHAPTERS: ChapterId[] = ["kloster", "razzia", "waggon", "morgen"];

const CHAPTER_TITLES: Record<ChapterId, { eyebrow: string; title: string; sub: string }> = {
  kloster: {
    eyebrow: "Akt II · Szene 2.1",
    title: "Der neue Name",
    sub: "Morgenglocken hinter dicken Mauern. Ein Bett, ein Kreuz, ein Name, der dir nicht gehört — und doch dich retten soll.",
  },
  razzia: {
    eyebrow: "Akt II · Szene 2.4",
    title: "Unter den Dielen",
    sub: "Stiefel über dir. Atem im Staub. Eine Nacht, in der jedes Geräusch eine Entscheidung ist.",
  },
  waggon: {
    eyebrow: "Akt II · Szene 2.7",
    title: "Der Waggon",
    sub: "Schienenstoß, Schienenstoß. Ein Streifen Licht durch das Brett. Was du siehst, kannst du nicht mehr vergessen.",
  },
  morgen: {
    eyebrow: "Akt II · Szene 2.10",
    title: "Morgendämmerung",
    sub: "Nebel über einem leeren Feld. Stacheldraht, Asche, ein Mantel im Wind. Irgendwo bricht ein Tag an, den niemand bestellt hat.",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [chapter, setChapter] = useState<ChapterId>("kloster");
  const [chapterIntro, setChapterIntro] = useState(true);
  const [locked, setLocked] = useState(false);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const [epilogue, setEpilogue] = useState<{ title: string; body: string } | null>(null);

  const promptKindRef = useRef<string | null>(null);
  const dialogOpenRef = useRef(false);
  const stateRef = useRef<GameState>({
    neuerName: null,
    bekreuzigt: false,
    atem: null,
    wasser: null,
    geschaut: false,
    aufstehen: null,
  });
  const cueCtxRef = useRef<AudioContext | null>(null);
  const getCueCtx = () => {
    if (typeof window === "undefined") return null;
    if (!cueCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      try { cueCtxRef.current = new Ctx(); } catch { return null; }
    }
    return cueCtxRef.current;
  };
  const persistState = () => saveActState("akt2", { ...stateRef.current });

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
    let body = "";
    if (s.aufstehen === true) {
      body = "Du stehst auf. Die nassen Halme streifen deine Hände. Irgendwo, hinter dem Nebel, wartet ein Tag, den du nicht gewählt hast — aber du gehst ihm entgegen.";
    } else if (s.aufstehen === false) {
      body = "Du bleibst liegen. Das Gras ist kalt, der Himmel weit. Vielleicht findet dich jemand. Vielleicht ist es das, was du willst.";
    } else {
      body = "Du atmest. Das ist, für diesen Moment, genug.";
    }
    if (s.neuerName === "marya") {
      body += " Den Namen Marya hast du behalten — er ist dünn wie Papier, aber er hat dich getragen.";
    } else if (s.neuerName === "ich") {
      body += " Deinen alten Namen flüsterst du nur noch in dich hinein, wenn niemand zuhört.";
    }
    if (s.wasser === "geben") {
      body += " Im Waggon hast du der Frau Wasser gegeben. Sie hat dich angesehen, als wärst du jemand. Das hast du mitgenommen.";
    }
    setEpilogue({
      title: "Ende von Akt II — Im Verborgenen",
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
      200,
    );

    const yawObject = new THREE.Object3D();
    const pitchObject = new THREE.Object3D();
    pitchObject.add(camera);
    yawObject.add(pitchObject);
    scene.add(yawObject);

    const composer = createComposer(renderer, scene, camera, "akt2", mount.clientWidth, mount.clientHeight);
    const headMotion = createHeadMotion(1.1);
    const rig = createFirstPersonRig(pitchObject);

    const built = buildChapter(chapter, scene, stateRef.current);
    yawObject.position.copy(built.spawn);
    yawObject.rotation.y = built.spawnYaw;

    const audio = createAudio(chapter);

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

      const sprint = keys["ShiftLeft"] || keys["ShiftRight"];
      const speedScale = built.slow ? 0.55 : 1.0;
      const speed = (sprint ? 3.0 : 1.9) * speedScale * dt;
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
      const bobAmp = built.slow ? 0.018 : 0.035;
      const bobY = Math.sin(bobT) * bobAmp * smoothBob;
      const bobX = Math.cos(bobT * 0.5) * bobAmp * 0.7 * smoothBob;
      yawObject.position.y = built.eyeHeight + bobY;
      pitchObject.position.x = bobX;
      pitchObject.rotation.z = Math.sin(performance.now() * 0.0007) * 0.005;

      built.tick(dt, performance.now());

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

        const exit = built.exitTrigger;
        if (exit) {
          const dist = yawObject.position.distanceTo(exit.position);
          if (dist < exit.radius && exit.ready(stateRef.current)) {
            exit.position.set(9999, 9999, 9999);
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
      playMusicalCue(ctx, "akt2");
    }

    if (id === "name") {
      s.neuerName = value as "marya" | "ich";
      flashWhisper(
        value === "marya"
          ? "Du flüsterst: Marya. Marya. Marya. Bis es klingt wie du."
          : "Du flüsterst deinen alten Namen in das Kissen. Nur einmal.",
        4500,
      );
    } else if (id === "kreuz") {
      s.bekreuzigt = value === "ja";
      flashWhisper(
        value === "ja"
          ? "Stirn. Brust. Schulter, Schulter. Du übst es, bis die Hand nicht mehr zittert."
          : "Du lässt die Hand sinken. Heute noch nicht.",
        4200,
      );
    } else if (id === "razzia") {
      s.atem = value as "halten" | "weinen";
      flashWhisper(
        value === "halten"
          ? "Du hältst die Luft an, bis die Welt sich dreht."
          : "Du weinst lautlos in den Stoff deines Ärmels.",
        4200,
      );
    } else if (id === "wasser") {
      s.wasser = value as "geben" | "behalten";
    } else if (id === "spalt") {
      s.geschaut = value === "schauen";
      flashWhisper(
        value === "schauen"
          ? "Du siehst es. Du wirst es immer gesehen haben."
          : "Du schließt die Augen. Es reicht zu wissen, dass es da ist.",
        4500,
      );
    } else if (id === "morgen") {
      s.aufstehen = value === "aufstehen";
    }
    persistState();
    closeDialog();
  };

  const continueChapter = () => {
    setChapterIntro(false);
  };

  const meta = CHAPTER_TITLES[chapter];

  return (
    <div className="fixed inset-0 z-50 bg-black text-foreground">
      <div ref={mountRef} className="absolute inset-0" />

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

      {!started && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/95">
          <div className="max-w-xl px-6 text-center space-y-7">
            <div className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground">
              Vertical Slice · Akt II · Vier Szenen
            </div>
            <h1 className="font-serif text-5xl tracking-tight">Im Verborgenen</h1>
            <p className="text-sm text-muted-foreground leading-relaxed italic">
              Asche und Papier — Akt II. Vier kleine Räume des Versteckens:
              eine Klosterzelle bei Morgengrauen, ein Hohlraum unter den
              Dielen während einer Razzia, das Innere eines fahrenden
              Waggons, ein Feld bei Tagesanbruch. Jede deiner stillen
              Entscheidungen wandert in die nächste Szene mit.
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

      {started && !chapterIntro && !locked && !dialog && !epilogue && !transitioning && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
          <div className="text-[11px] uppercase tracking-[0.4em] text-foreground/85 animate-pulse">
            Klicken, um zu spielen
          </div>
        </div>
      )}

      {locked && !dialog && !chapterIntro && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div
            className={`rounded-full transition-all duration-300 ${
              promptText ? "w-2 h-2 bg-white/95" : "w-1 h-1 bg-white/45"
            }`}
          />
        </div>
      )}

      {locked && promptText && !dialog && (
        <div className="absolute bottom-[14vh] left-0 right-0 flex justify-center pointer-events-none">
          <div className="rounded-md border border-white/20 bg-black/45 px-4 py-2 text-[11px] tracking-[0.12em] uppercase text-white/90 flex items-center gap-3 shadow-[0_0_24px_rgba(0,0,0,0.35)] backdrop-blur-sm">
            <span className="border border-white/40 px-2 py-0.5 rounded-sm">E</span>
            <span>E drücken · {promptText}</span>
          </div>
        </div>
      )}

      {started && !chapterIntro && !epilogue && (
        <div className="absolute top-6 left-6 pointer-events-none text-[10px] tracking-[0.4em] uppercase text-white/45">
          {meta.eyebrow} · {meta.title}
        </div>
      )}

      {whisper && !dialog && (
        <div className="absolute top-[14vh] left-0 right-0 flex justify-center pointer-events-none">
          <div className="font-serif italic text-base md:text-lg text-white/75 animate-in fade-in duration-1000 text-balance text-center max-w-md px-6">
            {whisper}
          </div>
        </div>
      )}

      {transitioning && (
        <div className="absolute inset-0 bg-black animate-in fade-in duration-700 flex items-center justify-center">
          <div className="text-[10px] uppercase tracking-[0.5em] text-white/35 animate-pulse">
            … die Welt wird kleiner …
          </div>
        </div>
      )}

      {dialog && <DialogPanel dialog={dialog} onChoose={onChoose} onClose={closeDialog} />}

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
                href="/uebergang/akt3"
                className="px-6 py-2.5 border border-amber-200/50 bg-amber-100/5 hover:bg-amber-100/15 transition text-[11px] tracking-[0.3em] uppercase text-amber-100"
              >
                Weiter zu Akt III →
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
  slow?: boolean;
};

function buildChapter(id: ChapterId, scene: THREE.Scene, state: GameState): Built {
  if (id === "kloster") return buildKloster(scene, state);
  if (id === "razzia") return buildRazzia(scene, state);
  if (id === "waggon") return buildWaggon(scene, state);
  return buildMorgen(scene, state);
}

// ── 2.1 Kloster — narrow cell at dawn ──────────────────────────────────────
function buildKloster(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x14181f);
  scene.fog = new THREE.FogExp2(0x14181f, 0.05);

  scene.add(new THREE.AmbientLight(0x8090a8, 0.85));
  scene.add(new THREE.HemisphereLight(0xa0b0c8, 0x14100c, 1.02));

  // Cold dawn light through a slit window
  const dawn = new THREE.DirectionalLight(0xfff0c8, 1.6);
  dawn.position.set(6, 6, 2);
  dawn.castShadow = true;
  dawn.shadow.mapSize.set(2048, 2048);
  dawn.shadow.camera.left = -8;
  dawn.shadow.camera.right = 8;
  dawn.shadow.camera.top = 8;
  dawn.shadow.camera.bottom = -8;
  scene.add(dawn);

  // Single candle on the table
  const candle = new THREE.PointLight(0xffb070, 1.6, 4, 1.8);
  candle.position.set(-1.4, 1.1, -2.6);
  candle.castShadow = true;
  scene.add(candle);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd090 }),
  );
  flame.position.copy(candle.position);
  scene.add(flame);

  // Floor — cold stone
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls — pale plaster
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6a6258, roughness: 0.98 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  mkWall(8, 4, 0.3, 0, 2, -4);
  mkWall(0.3, 4, 8, -4, 2, 0);
  mkWall(0.3, 4, 8, 4, 2, 0);
  mkWall(8, 4, 0.3, 0, 2, 4);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshStandardMaterial({ color: 0x4a4640, roughness: 1 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 4;
  scene.add(ceil);

  // Slit window with dawn glow
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 1.6),
    new THREE.MeshStandardMaterial({
      color: 0xfff0d0,
      emissive: 0xffd890,
      emissiveIntensity: 2.4,
    }),
  );
  win.position.set(3.85, 2.6, -1);
  win.rotation.y = -Math.PI / 2;
  scene.add(win);
  const winBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.7, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x1a140c }),
  );
  winBar.position.set(3.84, 2.6, -1);
  scene.add(winBar);

  // Iron bed
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 0.6, metalness: 0.4 });
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.9), bedMat);
  bedFrame.position.set(-2.5, 0.4, -2.5);
  bedFrame.castShadow = true;
  scene.add(bedFrame);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.15, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xc8b89a, roughness: 0.95 }),
  );
  mattress.position.set(-2.5, 0.6, -2.5);
  mattress.castShadow = true;
  scene.add(mattress);
  // Iron headboard bars
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8),
      bedMat,
    );
    bar.position.set(-2.5 - 0.8 + i * 0.4, 0.7, -2.9);
    scene.add(bar);
  }

  // Wooden table with candle, paper, ink
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.7), tableMat);
  table.position.set(-1.4, 0.9, -2.6);
  table.castShadow = true;
  table.receiveShadow = true;
  scene.add(table);
  [
    [-1.95, 0.45, -2.9],
    [-0.85, 0.45, -2.9],
    [-1.95, 0.45, -2.3],
    [-0.85, 0.45, -2.3],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), tableMat);
    leg.position.set(x, y, z);
    scene.add(leg);
  });

  // Paper with new name on it (INTERACTABLE: name)
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.3),
    new THREE.MeshStandardMaterial({
      color: 0xf0e4c8,
      emissive: 0x402a18,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    }),
  );
  paper.position.set(-1.2, 0.94, -2.5);
  paper.rotation.x = -Math.PI / 2;
  paper.rotation.z = 0.1;
  paper.castShadow = true;
  paper.userData.kind = "name";
  paper.userData.label = "Den Taufschein lesen";
  scene.add(paper);

  // Candle stub
  const candleStub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.045, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xe8dcb8, roughness: 0.6 }),
  );
  candleStub.position.set(-1.6, 1.02, -2.7);
  scene.add(candleStub);

  // Wall cross (INTERACTABLE: kreuz)
  const crossGroup = new THREE.Group();
  const crossMat = new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.7 });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.04), crossMat);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.04), crossMat);
  crossH.position.y = 0.1;
  crossGroup.add(crossV);
  crossGroup.add(crossH);
  crossGroup.position.set(0, 2.3, -3.85);
  crossGroup.userData.kind = "kreuz";
  crossGroup.userData.label = "Vor dem Kreuz stehen bleiben";
  crossGroup.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      (o as THREE.Mesh).userData.kind = "kreuz";
    }
  });
  scene.add(crossGroup);

  // Wash basin
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.2, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0x9a9088, roughness: 0.4, metalness: 0.5 }),
  );
  basin.position.set(2.5, 0.9, -2.5);
  basin.castShadow = true;
  scene.add(basin);
  const basinStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.85, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9 }),
  );
  basinStand.position.set(2.5, 0.42, -2.5);
  scene.add(basinStand);
  // water
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 18),
    new THREE.MeshStandardMaterial({
      color: 0x1a2030,
      roughness: 0.05,
      metalness: 0.9,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(2.5, 0.97, -2.5);
  scene.add(water);

  // Door (exit) — opens after name has been chosen
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.4, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.7 }),
  );
  door.position.set(0, 1.2, 3.9);
  door.castShadow = true;
  scene.add(door);

  // Threshold marker
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.16 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 3.0);
  scene.add(threshold);

  // Dust motes in dawn light
  const dustCount = 350;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 7;
    dustPos[i * 3 + 1] = Math.random() * 3.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 7;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffe8c8,
      size: 0.018,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  return {
    spawn: new THREE.Vector3(1.5, 1.55, 2),
    spawnYaw: Math.PI,
    eyeHeight: 1.55,
    bounds: { minX: -3.5, maxX: 3.5, minZ: -3.5, maxZ: 3.5 },
    interactables: [
      {
        kind: "name",
        object: paper,
        onInteract: () => ({
          id: "name",
          lines: [
            "Auf dem Papier ein Name in fremder Schrift: Marya Kowalska. Geboren in Krakau. Eltern: katholisch.",
            "Schwester Helena hat es selbst geschrieben. Heute Abend wirst du das erste Mal aufgerufen werden.",
            "Du sprichst den Namen leise aus. Er bleibt im Mund hängen wie etwas, das nicht hineingehört.",
          ],
          choices: [
            { label: "Den neuen Namen annehmen — Marya sein", value: "marya" },
            { label: "Den alten Namen in dir behalten", value: "ich" },
          ],
        }),
      },
      {
        kind: "kreuz",
        object: crossGroup,
        onInteract: () => ({
          id: "kreuz",
          lines: [
            "Das Kreuz hängt schief, nur ein Nagel hält es. Schwester Helena hat dir gezeigt, wie man sich bekreuzigt.",
            "Wenn morgen jemand fragt, musst du es können, ohne nachzudenken.",
          ],
          choices: [
            { label: "Die Geste üben — Stirn, Brust, Schulter, Schulter", value: "ja" },
            { label: "Nicht jetzt. Noch nicht.", value: "nein" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.55, 3.0),
      radius: 1.0,
      ready: (s) => s.neuerName !== null,
    },
    tick: (_dt, t) => {
      candle.intensity = 1.4 + Math.sin(t * 0.012) * 0.3 + (Math.random() - 0.5) * 0.25;
      (flame.material as THREE.MeshBasicMaterial).color.setHSL(
        0.08,
        0.9,
        0.55 + Math.sin(t * 0.02) * 0.1,
      );
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = arr.getY(i);
        y += 0.0003 + Math.sin((t + i * 17) * 0.001) * 0.0002;
        if (y > 3.5) y = 0;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;
      // door subtly glows if name chosen
      if (state.neuerName) {
        (door.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x1a0a04);
        (door.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6;
      }
    },
  };
}

// ── 2.4 Razzia — cramped hideout under the floorboards ─────────────────────
function buildRazzia(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x05060a);
  scene.fog = new THREE.FogExp2(0x05060a, 0.145);

  scene.add(new THREE.AmbientLight(0x303848, 0.6));
  scene.add(new THREE.HemisphereLight(0x7c8ea6, 0x080608, 0.54));

  // Single thin shaft of moonlight through a crack above
  const shaft = new THREE.SpotLight(0xc0d0e8, 3.3, 10, Math.PI * 0.14, 0.75, 1.2);
  shaft.position.set(0.5, 3, -1);
  shaft.target.position.set(0.5, 0, -1);
  shaft.castShadow = true;
  shaft.shadow.mapSize.set(1024, 1024);
  scene.add(shaft);
  scene.add(shaft.target);

  // Floor — packed earth
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Low wooden ceiling (the underside of the floorboards) - VERY LOW
  const ceilingPlanks = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 1 });
  for (let i = -4; i <= 4; i++) {
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.08, 0.5), plankMat,
    );
    p.position.set(0, 1.3, i * 0.5);
    p.castShadow = true;
    p.receiveShadow = true;
    ceilingPlanks.add(p);
  }
  scene.add(ceilingPlanks);

  // Crack in ceiling that lets light through
  const crack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xe0e8f8, transparent: true, opacity: 0.7 }),
  );
  crack.rotation.x = Math.PI / 2;
  crack.position.set(0.5, 1.29, -1);
  scene.add(crack);

  // Walls — close, oppressive
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a140c, roughness: 1 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  mkWall(8, 1.4, 0.2, 0, 0.7, -3.5);
  mkWall(0.2, 1.4, 7, -3.5, 0.7, 0);
  mkWall(0.2, 1.4, 7, 3.5, 0.7, 0);
  mkWall(8, 1.4, 0.2, 0, 0.7, 3.5);

  // The other child (silhouette, INTERACTABLE)
  const childGroup = new THREE.Group();
  const childBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.5, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 1 }),
  );
  childBody.position.y = 0.35;
  childBody.rotation.z = Math.PI / 2;
  childGroup.add(childBody);
  const childHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x20180e, roughness: 1 }),
  );
  childHead.position.set(-0.4, 0.35, 0);
  childGroup.add(childHead);
  childGroup.position.set(-1.5, 0, -0.5);
  childGroup.userData.kind = "razzia";
  childGroup.userData.label = "Bei deinem Bruder bleiben";
  childGroup.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      (o as THREE.Mesh).userData.kind = "razzia";
    }
  });
  scene.add(childGroup);

  // Dust falling from boots overhead
  const dustCount = 200;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 6;
    dustPos[i * 3 + 1] = Math.random() * 1.3;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xc0b8a8,
      size: 0.02,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  // Trapdoor exit (only after choice)
  const trap = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.06, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.9 }),
  );
  trap.position.set(2.5, 1.27, 2.5);
  trap.castShadow = true;
  scene.add(trap);
  // marker on floor under trap
  const exitMarker = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.2),
    new THREE.MeshBasicMaterial({ color: 0xc0d0e8, transparent: true, opacity: 0.0 }),
  );
  exitMarker.rotation.x = -Math.PI / 2;
  exitMarker.position.set(2.5, 0.02, 2.5);
  scene.add(exitMarker);

  return {
    spawn: new THREE.Vector3(0.5, 0.95, 1.5),
    spawnYaw: Math.PI,
    eyeHeight: 0.95, // CROUCHED — low ceiling
    bounds: { minX: -3.2, maxX: 3.2, minZ: -3.2, maxZ: 3.2 },
    slow: true,
    interactables: [
      {
        kind: "razzia",
        object: childGroup,
        onInteract: () => ({
          id: "razzia",
          lines: [
            "Dein kleiner Bruder. Er zittert nicht — er ist über das Zittern hinaus.",
            "Über euch: Stiefel. Männerstimmen. Ein Schrank fällt um.",
            "Er sieht dich an. Er fragt nichts. Er weiß, dass du keine Antwort hast.",
            "Etwas kratzt an seiner Kehle. Ein Husten will heraus.",
          ],
          choices: [
            { label: "Ihm den Mund zuhalten — leise sein, atme nicht", value: "halten" },
            { label: "Ihn an dich drücken, weinen lassen — ganz leise", value: "weinen" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(2.5, 0.95, 2.5),
      radius: 1.0,
      ready: (s) => s.atem !== null,
    },
    tick: (dt, t) => {
      // Footstep / shaft pulses to imply soldiers above
      const beat = Math.floor(t / 700) % 2;
      shaft.intensity = beat ? 2.6 + Math.sin(t * 0.015) * 0.4 : 1.4;
      (crack.material as THREE.MeshBasicMaterial).opacity = beat ? 0.85 : 0.55;

      // Dust falling
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = arr.getY(i);
        y -= 0.002 + Math.random() * 0.001;
        if (y < 0) y = 1.3;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;

      // Subtle ceiling shake on footstep
      ceilingPlanks.position.y = beat ? Math.sin(t * 0.06) * 0.003 : 0;

      // trapdoor glow when choice made
      if (state.atem) {
        (trap.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x1a2030);
        (trap.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8;
        (exitMarker.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(t * 0.004) * 0.06;
      }
      // also let camera bounce dt for unused-suppress
      void dt;
    },
  };
}

// ── 2.7 Waggon — interior of a moving cattle car ───────────────────────────
function buildWaggon(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x040608);
  scene.fog = new THREE.FogExp2(0x040608, 0.125);

  scene.add(new THREE.AmbientLight(0x303840, 0.66));
  scene.add(new THREE.HemisphereLight(0x7e8ca0, 0x080608, 0.5));

  // Light through gaps in planks
  const gapLight = new THREE.DirectionalLight(0xa0b0c8, 0.95);
  gapLight.position.set(5, 4, 0);
  scene.add(gapLight);

  // Floor — planks
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 10),
    new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Ceiling
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 10),
    new THREE.MeshStandardMaterial({ color: 0x0a0804, roughness: 1 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 2.6;
  scene.add(ceil);

  // Walls of planks with gaps (the light streaks)
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 1 });
  const gapStreaks: THREE.Mesh[] = [];
  const mkWall = (side: 1 | -1) => {
    for (let i = -4; i <= 4; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.22, 8), plankMat,
      );
      p.position.set(side * 3, 0.5 + i * 0.25, 0);
      p.castShadow = true;
      p.receiveShadow = true;
      scene.add(p);
      // light streak between planks
      if (i % 2 === 0 && i !== 4 && i !== -4) {
        const streak = new THREE.Mesh(
          new THREE.PlaneGeometry(0.025, 7.8),
          new THREE.MeshBasicMaterial({
            color: 0xc8d0e0,
            transparent: true,
            opacity: 0.55,
          }),
        );
        streak.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        streak.position.set(side * 2.99, 0.5 + i * 0.25 + 0.13, 0);
        scene.add(streak);
        gapStreaks.push(streak);
      }
    }
  };
  mkWall(1);
  mkWall(-1);

  // End walls
  const endMat = new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 1 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 0.15), endMat);
  back.position.set(0, 1.3, -5);
  back.receiveShadow = true;
  scene.add(back);
  const front = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 0.15), endMat);
  front.position.set(0, 1.3, 5);
  scene.add(front);

  // Larger gap on one side wall — the "spalt" you can look through
  const spaltGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.04, 0.5),
    new THREE.MeshBasicMaterial({ color: 0xe0e8f8, transparent: true, opacity: 0.85 }),
  );
  spaltGlow.rotation.y = -Math.PI / 2;
  spaltGlow.position.set(2.98, 1.5, -1);
  scene.add(spaltGlow);
  // an invisible interactable plane next to it
  const spaltInteract = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
  );
  spaltInteract.rotation.y = -Math.PI / 2;
  spaltInteract.position.set(2.95, 1.5, -1);
  spaltInteract.userData.kind = "spalt";
  spaltInteract.userData.label = "Durch den Spalt schauen";
  scene.add(spaltInteract);

  // Huddled figures (silhouettes) along walls
  const huddleMat = new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 1 });
  const huddlePositions: [number, number, number][] = [
    [-2.2, 0, -3], [-2.2, 0, -1.5], [-2.2, 0, 0.5], [-2.2, 0, 2.5],
    [2.2, 0, -3.5], [2.2, 0, 2], [2.2, 0, 3.5],
  ];
  huddlePositions.forEach(([x, , z]) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.4, 4, 8), huddleMat,
    );
    body.position.y = 0.45;
    g.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12), huddleMat,
    );
    head.position.y = 0.78;
    g.add(head);
    g.position.set(x, 0, z);
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    scene.add(g);
  });

  // The old woman — INTERACTABLE: wasser
  const oldWoman = new THREE.Group();
  const owBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.45, 4, 10),
    new THREE.MeshStandardMaterial({ color: 0x12100c, roughness: 1 }),
  );
  owBody.position.y = 0.5;
  oldWoman.add(owBody);
  const owHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x382820, roughness: 1 }),
  );
  owHead.position.y = 0.85;
  oldWoman.add(owHead);
  // a small subtle highlight to find her
  const owShawl = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 1 }),
  );
  owShawl.position.y = 0.85;
  owShawl.scale.set(1.3, 0.9, 1.3);
  oldWoman.add(owShawl);
  oldWoman.position.set(-1.5, 0, 3);
  oldWoman.userData.kind = "wasser";
  oldWoman.userData.label = "Der alten Frau begegnen";
  oldWoman.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      (o as THREE.Mesh).userData.kind = "wasser";
    }
  });
  scene.add(oldWoman);

  // Tin cup near her
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x8a8880, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }),
  );
  cup.position.set(-1.2, 0.04, 2.7);
  scene.add(cup);

  // Door at end (exit) — needs wasser choice AND spalt
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.2, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 0.9 }),
  );
  door.position.set(0, 1.1, 4.95);
  scene.add(door);

  const exitMark = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xc0d0e8, transparent: true, opacity: 0 }),
  );
  exitMark.rotation.x = -Math.PI / 2;
  exitMark.position.set(0, 0.02, 4.0);
  scene.add(exitMark);

  // Camera shake state stored via floor reference (no extra obj)
  return {
    spawn: new THREE.Vector3(0, 1.55, 0),
    spawnYaw: 0,
    eyeHeight: 1.55,
    bounds: { minX: -2.6, maxX: 2.6, minZ: -4.5, maxZ: 4.5 },
    slow: true,
    interactables: [
      {
        kind: "spalt",
        object: spaltInteract,
        onInteract: () => ({
          id: "spalt",
          lines: [
            "Du legst das Auge an den Spalt. Wind, kalt, riecht nach Rauch und Nadelwald.",
            "Vorbeiziehende Felder. Eine kleine Station — der Name unleserlich. Ein Schild, das du nicht lesen willst.",
            "Auf dem Bahnsteig: Frauen, Männer in Uniform. Hunde. Ein Mantel ohne Träger im Schnee.",
          ],
          choices: [
            { label: "Weiterschauen — alles aufnehmen", value: "schauen" },
            { label: "Vom Spalt zurücktreten — die Augen schließen", value: "weg" },
          ],
        }),
      },
      {
        kind: "wasser",
        object: oldWoman,
        onInteract: (s) => ({
          id: "wasser",
          lines: [
            "Eine alte Frau, eingewickelt in ein Tuch, das zu groß ist. Ihre Lippen sind aufgerissen.",
            "In deiner Hand: der letzte Schluck Wasser aus dem Blechbecher. Du hast ihn seit Stunden aufgespart.",
            s.geschaut
              ? '"Trink, Kind", flüstert sie. "Du hast jung Augen. Du musst sehen, was kommt."'
              : '"Ich habe lange genug gelebt", sagt sie leise. "Behalte es. Du nicht."',
          ],
          choices: [
            { label: "Ihr den Becher reichen", value: "geben" },
            { label: "Den Schluck für sich behalten", value: "behalten" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.55, 4.0),
      radius: 1.2,
      ready: (s) => s.wasser !== null,
    },
    tick: (_dt, t) => {
      // train sway — entire scene rocks via fog & light flicker
      gapLight.intensity = 0.45 + Math.sin(t * 0.008) * 0.15;
      gapStreaks.forEach((s, i) => {
        const m = s.material as THREE.MeshBasicMaterial;
        m.opacity = 0.45 + Math.sin(t * 0.004 + i * 0.6) * 0.15;
      });
      (spaltGlow.material as THREE.MeshBasicMaterial).opacity =
        0.75 + Math.sin(t * 0.006) * 0.15;

      if (state.wasser) {
        (exitMark.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 0.004) * 0.06;
        (door.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x080a10);
        (door.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
      }
    },
  };
}

// ── 2.10 Morgen — empty field at dawn after liberation ─────────────────────
function buildMorgen(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x6a7080);
  scene.fog = new THREE.FogExp2(0x9aa0ad, 0.045);

  scene.add(new THREE.AmbientLight(0xc8d0d8, 1.49));
  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x40483c, 1.58));

  // Pale early sun
  const sun = new THREE.DirectionalLight(0xffe8c0, 1.3);
  sun.position.set(-10, 6, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  scene.add(sun);

  // Ground — wet grass
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x40463a, roughness: 1 });
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120, 32, 32),
    groundMat,
  );
  const gpos = ground.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gpos.count; i++) {
    gpos.setZ(i, (Math.random() - 0.5) * 0.25);
  }
  gpos.needsUpdate = true;
  ground.geometry.computeVertexNormals();
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Grass tufts (instanced-ish small planes)
  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0x5a6244,
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 240; i++) {
    const t = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.35), tuftMat,
    );
    const x = (Math.random() - 0.5) * 40;
    const z = (Math.random() - 0.5) * 40;
    t.position.set(x, 0.17, z);
    t.rotation.y = Math.random() * Math.PI;
    scene.add(t);
  }

  // Barbed wire fence in the distance
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.6, metalness: 0.6 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.95 });
  for (let i = -6; i <= 6; i++) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.8, 0.1), postMat,
    );
    post.position.set(i * 2, 0.9, -10);
    post.castShadow = true;
    scene.add(post);
  }
  for (let row = 0; row < 4; row++) {
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 26, 6), wireMat,
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(0, 0.3 + row * 0.4, -10);
    scene.add(wire);
  }

  // A coat caught on the wire (INTERACTABLE: morgen)
  const coat = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.9, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 1 }),
  );
  coat.position.set(0.5, 0.7, -9.7);
  coat.rotation.z = 0.15;
  coat.castShadow = true;
  coat.userData.kind = "morgen";
  coat.userData.label = "Vor dem Mantel niederknien";
  scene.add(coat);

  // Distant silhouette of a watchtower (abandoned, leaning)
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x2a2418, roughness: 1 });
  const tower = new THREE.Group();
  const towerLeg = (x: number, z: number) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5, 0.12), towerMat);
    l.position.set(x, 2.5, z);
    return l;
  };
  tower.add(towerLeg(-0.6, -0.6));
  tower.add(towerLeg(0.6, -0.6));
  tower.add(towerLeg(-0.6, 0.6));
  tower.add(towerLeg(0.6, 0.6));
  const towerTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.4, 1.6), towerMat,
  );
  towerTop.position.y = 5.2;
  tower.add(towerTop);
  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 0.8, 4), towerMat,
  );
  towerRoof.position.y = 5.8;
  towerRoof.rotation.y = Math.PI / 4;
  tower.add(towerRoof);
  tower.position.set(-12, 0, -16);
  tower.rotation.z = 0.06; // leaning
  tower.rotation.y = 0.3;
  tower.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  scene.add(tower);

  // Ash flakes drifting up (the camp behind, smoke clearing)
  const ashCount = 500;
  const ashPos = new Float32Array(ashCount * 3);
  for (let i = 0; i < ashCount; i++) {
    ashPos[i * 3] = (Math.random() - 0.5) * 60;
    ashPos[i * 3 + 1] = Math.random() * 12;
    ashPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute("position", new THREE.BufferAttribute(ashPos, 3));
  const ash = new THREE.Points(
    ashGeo,
    new THREE.PointsMaterial({
      color: 0xe8e0d0,
      size: 0.05,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  scene.add(ash);

  // Track of footprints in the grass — softly hinting where to go (back away from camp)
  // (Already handled by exit trigger at south edge)
  void state;

  return {
    spawn: new THREE.Vector3(0, 1.65, 6),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -18, maxX: 18, minZ: -9, maxZ: 18 },
    interactables: [
      {
        kind: "morgen",
        object: coat,
        onInteract: () => ({
          id: "morgen",
          lines: [
            "Der Mantel hängt im Stacheldraht, als hätte ihn jemand fallen lassen, im Laufen.",
            "Er ist nass vom Tau. In der Innentasche: ein zusammengefaltetes Stück Papier — der Name darauf ist verblasst.",
            "Hinter dem Zaun: Stille. Kein Wachturm besetzt. Kein Hund. Nur Krähen im Morgenlicht.",
            "Du kniest im Gras. Niemand sagt dir, was jetzt kommt.",
          ],
          choices: [
            { label: "Aufstehen — weitergehen, irgendwohin", value: "aufstehen" },
            { label: "Liegen bleiben — den Himmel ansehen", value: "liegen" },
          ],
        }),
      },
    ],
    // No exitTrigger — the choice ends the act
    tick: (dt, t) => {
      const arr = ashGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ashCount; i++) {
        let y = arr.getY(i);
        y += 0.004 + Math.sin((t + i * 13) * 0.0008) * 0.001;
        let x = arr.getX(i);
        x += Math.sin((t + i * 7) * 0.0009) * 0.003;
        if (y > 14) { y = 0; x = (Math.random() - 0.5) * 60; }
        arr.setY(i, y);
        arr.setX(i, x);
      }
      arr.needsUpdate = true;
      void dt;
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
      master.gain.value = 0.55;
      master.connect(c.destination);

      const bufSize = 2 * c.sampleRate;
      const noiseBuf = c.createBuffer(1, bufSize, c.sampleRate);
      const out = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) out[i] = Math.random() * 2 - 1;

      const d1 = c.createOscillator();
      d1.type = "sine";
      const d2 = c.createOscillator();
      d2.type = "sine";
      const dGain = c.createGain();
      d1.connect(dGain);
      d2.connect(dGain);
      dGain.connect(master);

      const noise = c.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      const noiseGain = c.createGain();
      noise.connect(filter).connect(noiseGain).connect(master);

      if (chapter === "kloster") {
        d1.frequency.value = 80;
        d2.frequency.value = 120;
        dGain.gain.value = 0.04;
        filter.frequency.value = 700;
        noiseGain.gain.value = 0.025;

        // distant bell — single soft chime every ~12s
        const bellTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sine";
          o.frequency.value = 220;
          const g = c.createGain();
          g.gain.value = 0;
          o.connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.06, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4);
          o.start(now);
          o.stop(now + 4.2);
        };
        const bellTimer = window.setInterval(bellTick, 12000);
        stoppers.push(() => window.clearInterval(bellTimer));
      } else if (chapter === "razzia") {
        d1.frequency.value = 38;
        d2.frequency.value = 55;
        dGain.gain.value = 0.07;
        filter.frequency.value = 240;
        noiseGain.gain.value = 0.03;

        // footstep thuds overhead — irregular
        const stepTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sine";
          o.frequency.value = 55 + Math.random() * 20;
          const g = c.createGain();
          g.gain.value = 0;
          const lp = c.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 180;
          o.connect(lp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.18, now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          o.start(now);
          o.stop(now + 0.4);
        };
        const stepTimer = window.setInterval(() => {
          // a small burst of 2–4 footsteps
          const n = 2 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) window.setTimeout(stepTick, i * (220 + Math.random() * 120));
        }, 3000 + Math.random() * 2000);
        stoppers.push(() => window.clearInterval(stepTimer));
      } else if (chapter === "waggon") {
        d1.frequency.value = 42;
        d2.frequency.value = 63;
        dGain.gain.value = 0.06;
        filter.frequency.value = 300;
        noiseGain.gain.value = 0.06;

        // rail clatter — periodic clack
        const clackTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "square";
          o.frequency.value = 110;
          const g = c.createGain();
          g.gain.value = 0;
          const bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 280;
          bp.Q.value = 4;
          o.connect(bp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.06, now + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
          o.start(now);
          o.stop(now + 0.2);
        };
        const clackTimer = window.setInterval(() => {
          clackTick();
          window.setTimeout(clackTick, 280);
        }, 1300);
        stoppers.push(() => window.clearInterval(clackTimer));
      } else {
        // morgen
        d1.frequency.value = 110;
        d2.frequency.value = 165;
        dGain.gain.value = 0.035;
        filter.frequency.value = 1100;
        noiseGain.gain.value = 0.05;

        // distant crow caw
        const cawTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sawtooth";
          o.frequency.value = 380 + Math.random() * 80;
          const g = c.createGain();
          g.gain.value = 0;
          const hp = c.createBiquadFilter();
          hp.type = "bandpass";
          hp.frequency.value = 900;
          hp.Q.value = 2;
          o.connect(hp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.04, now + 0.05);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
          o.frequency.exponentialRampToValueAtTime(220, now + 0.5);
          o.start(now);
          o.stop(now + 0.6);
        };
        const cawTimer = window.setInterval(() => {
          if (Math.random() < 0.5) cawTick();
        }, 7000);
        stoppers.push(() => window.clearInterval(cawTimer));
      }

      const lfo = c.createOscillator();
      lfo.frequency.value = 0.07;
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
