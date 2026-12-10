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

export const Route = createFileRoute("/spielen3d-akt3")({
  head: () => ({
    meta: [
      { title: "Asche und Papier — Akt III" },
      {
        name: "description",
        content:
          "Cinematischer First-Person Vertical Slice durch Akt III: DP-Lager, Heimkehr, Brief, Hafen.",
      },
    ],
  }),
  component: Game,
});

// Types
type ChapterId = "lager" | "heimkehr" | "brief" | "hafen";

type Choice = { label: string; value: string };
type DialogState = {
  id: string;
  lines: string[];
  choices?: Choice[];
} | null;

type GameState = {
  // 3.1 Lager
  gemeldet: "echt" | "marya" | null;
  // 3.4 Heimkehr
  mitnehmen: "tin" | "lassen" | null;
  // 3.7 Brief
  brief: "beantworten" | "verbrennen" | null;
  // 3.10 Hafen
  weg: "schiff" | "bleiben" | null;
};

const CHAPTERS: ChapterId[] = ["lager", "heimkehr", "brief", "hafen"];

const CHAPTER_TITLES: Record<ChapterId, { eyebrow: string; title: string; sub: string }> = {
  lager: {
    eyebrow: "Akt III · Szene 3.1",
    title: "Die Liste",
    sub: "Ein Barackenraum im DP-Lager. Eine Schreibmaschine, eine lange Liste von Namen, ein Beamter mit müden Augen. Welcher Name gehört dir jetzt?",
  },
  heimkehr: {
    eyebrow: "Akt III · Szene 3.4",
    title: "Heimkehr",
    sub: "Du stehst vor dem Haus, in dem du aufgewachsen bist. Die Wände stehen noch. Alles andere ist Asche. Unter der Diele liegt etwas, das auf dich gewartet hat.",
  },
  brief: {
    eyebrow: "Akt III · Szene 3.7",
    title: "Der Brief",
    sub: "Ein winziges Zimmer, eine geliehene Lampe. Ein Brief auf dem Tisch — die Schrift kennst du aus deiner Kindheit. Du musst antworten. Oder nicht.",
  },
  hafen: {
    eyebrow: "Akt III · Szene 3.10",
    title: "Der Hafen",
    sub: "Möwen, Schiffsdiesel, salzige Luft. Eine Gangway in eine Richtung, ein Bahnsteig in die andere. Du musst dich entscheiden — endgültig.",
  },
};

function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [chapter, setChapter] = useState<ChapterId>("lager");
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
    gemeldet: null,
    mitnehmen: null,
    brief: null,
    weg: null,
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
  const persistState = () => saveActState("akt3", { ...stateRef.current });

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
    if (s.weg === "schiff") {
      body = "Du gehst die Gangway hinauf. Hinter dir bleibt ein Land, das deinen Namen nie wirklich aussprechen konnte. Vor dir: ein Horizont, der dir nichts schuldig ist — und nichts verspricht.";
    } else if (s.weg === "bleiben") {
      body = "Du bleibst. Auf dem Bahnsteig wird es kalt. Du hast beschlossen, die Sprache der Toten nicht aufzugeben. Jemand muss bleiben, damit das Vergessen nicht gewinnt.";
    } else {
      body = "Du stehst zwischen Gangway und Bahnsteig. Vielleicht ist das eine Antwort.";
    }
    if (s.gemeldet === "echt") {
      body += " Auf der Liste steht dein alter Name. Du hast ihn zurückgenommen, Buchstabe für Buchstabe.";
    } else if (s.gemeldet === "marya") {
      body += " Auf der Liste steht Marya Kowalska. Es ist einfacher so — und vielleicht ist Einfachheit gerade alles, was du noch tragen kannst.";
    }
    if (s.mitnehmen === "tin") {
      body += " In deiner Tasche: die kleine Blechdose deiner Mutter. Sie ist leicht, aber sie wiegt schwer.";
    }
    if (s.brief === "beantworten") {
      body += " Der Brief deiner Kusine aus Brooklyn ist beantwortet. Irgendwo wartet jemand auf deine Schrift.";
    } else if (s.brief === "verbrennen") {
      body += " Den Brief hast du verbrannt. Manche Türen muss man zuziehen, bevor man weitergeht.";
    }
    setEpilogue({
      title: "Ende von Akt III — Nach der Asche",
      body,
    });
  };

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

    const composer = createComposer(renderer, scene, camera, "akt3", mount.clientWidth, mount.clientHeight);
    const headMotion = createHeadMotion(0.9);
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
      playMusicalCue(ctx, "akt3");
    }

    if (id === "name") {
      s.gemeldet = value as "echt" | "marya";
      flashWhisper(
        value === "echt"
          ? "Du sprichst deinen alten Namen aus. Er klingt fremd in deinem eigenen Mund."
          : "Du sagst: Marya Kowalska. Der Beamte schreibt, ohne aufzusehen.",
        4500,
      );
    } else if (id === "diele") {
      s.mitnehmen = value as "tin" | "lassen";
      flashWhisper(
        value === "tin"
          ? "Du steckst die Blechdose in deine Tasche. Sie ist kalt vom Erdboden."
          : "Du legst die Diele zurück. Manches gehört dorthin, wo es gewartet hat.",
        4200,
      );
    } else if (id === "brief") {
      s.brief = value as "beantworten" | "verbrennen";
      flashWhisper(
        value === "beantworten"
          ? "Du nimmst Papier. Die Feder zittert. Liebe Hannah, schreibst du."
          : "Das Papier kräuselt sich. Die Schrift verschwindet zuerst, dann der Name.",
        4500,
      );
    } else if (id === "hafen") {
      s.weg = value as "schiff" | "bleiben";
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
              Vertical Slice · Akt III · Vier Szenen
            </div>
            <h1 className="font-serif text-5xl tracking-tight">Nach der Asche</h1>
            <p className="text-sm text-muted-foreground leading-relaxed italic">
              Asche und Papier — Akt III. Der Krieg ist vorbei, aber nichts ist
              zu Ende. Vier kleine Räume des Danach: ein DP-Lager mit einer
              langen Liste, das verbrannte Haus deiner Kindheit, ein Brief aus
              Brooklyn, ein Hafen im Frühnebel. Jede leise Entscheidung trägt
              sich in die nächste Szene.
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
            … ein neues Jahr beginnt …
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
                href="/uebergang/akt4"
                className="px-6 py-2.5 border border-amber-200/50 bg-amber-100/5 hover:bg-amber-100/15 transition text-[11px] tracking-[0.3em] uppercase text-amber-100"
              >
                Weiter zu Akt IV →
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

// Chapter builders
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
  if (id === "lager") return buildLager(scene, state);
  if (id === "heimkehr") return buildHeimkehr(scene, state);
  if (id === "brief") return buildBrief(scene, state);
  return buildHafen(scene, state);
}

// ── 3.1 Lager — DP camp barrack office ────────────────────────────────────
function buildLager(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x1a1c20);
  scene.fog = new THREE.FogExp2(0x1a1c20, 0.045);

  scene.add(new THREE.AmbientLight(0x8a8878, 0.96));
  scene.add(new THREE.HemisphereLight(0xb0a890, 0x14100c, 1.12));

  // bare bulb hanging from the ceiling
  const bulb = new THREE.PointLight(0xfff0c0, 2.2, 8, 1.6);
  bulb.position.set(0, 2.6, 0);
  bulb.castShadow = true;
  bulb.shadow.mapSize.set(1024, 1024);
  scene.add(bulb);
  const bulbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff0c0 }),
  );
  bulbMesh.position.copy(bulb.position);
  scene.add(bulbMesh);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x14100a }),
  );
  cord.position.set(0, 2.9, 0);
  scene.add(cord);

  // window with pale grey sky
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.0),
    new THREE.MeshStandardMaterial({
      color: 0xc8ccd0,
      emissive: 0x9aa0a8,
      emissiveIntensity: 1.4,
    }),
  );
  win.position.set(0, 2.0, -3.85);
  scene.add(win);

  // Floor — worn boards
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ color: 0x2a2218, roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls — pale green-grey
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6a7068, roughness: 0.98 });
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

  // Desk
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.85 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.9), deskMat);
  desk.position.set(-1.0, 0.95, -2.4);
  desk.castShadow = true;
  desk.receiveShadow = true;
  scene.add(desk);
  [
    [-1.9, 0.48, -2.75],
    [-0.1, 0.48, -2.75],
    [-1.9, 0.48, -2.05],
    [-0.1, 0.48, -2.05],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), deskMat);
    leg.position.set(x, y, z);
    scene.add(leg);
  });

  // Typewriter
  const tw = new THREE.Group();
  const twBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.2, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.6, metalness: 0.4 }),
  );
  twBody.position.y = 0.1;
  tw.add(twBody);
  const carriage = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.05, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.5, metalness: 0.6 }),
  );
  carriage.position.set(0, 0.22, -0.18);
  tw.add(carriage);
  tw.position.set(-1.3, 1.0, -2.4);
  tw.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  scene.add(tw);

  // List of names — long paper hanging off the desk (INTERACTABLE: name)
  const list = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.55),
    new THREE.MeshStandardMaterial({
      color: 0xe8dcc0,
      emissive: 0x3a2a18,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  list.position.set(-0.3, 1.0, -2.3);
  list.rotation.x = -Math.PI / 2;
  list.castShadow = true;
  list.userData.kind = "name";
  list.userData.label = "In die Liste schauen";
  scene.add(list);

  // Bench against far wall
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.08, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.95 }),
  );
  bench.position.set(2.0, 0.5, 3.6);
  bench.castShadow = true;
  scene.add(bench);

  // Suitcase by the bench — silent witness
  const suit = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.3, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.9 }),
  );
  suit.position.set(3.2, 0.15, 3.2);
  suit.castShadow = true;
  scene.add(suit);

  // Door (exit)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.4, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.7 }),
  );
  door.position.set(0, 1.2, 3.9);
  door.castShadow = true;
  scene.add(door);

  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.16 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 3.0);
  scene.add(threshold);

  // Dust motes
  const dustCount = 280;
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
      color: 0xe8d8b8,
      size: 0.018,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  return {
    spawn: new THREE.Vector3(1.5, 1.65, 2.5),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -3.5, maxX: 3.5, minZ: -3.5, maxZ: 3.5 },
    interactables: [
      {
        kind: "name",
        object: list,
        onInteract: () => ({
          id: "name",
          lines: [
            "Die Liste ist lang. Spalten von Namen, von Geburtsdaten, von Orten, die es so vielleicht nicht mehr gibt.",
            "Der Beamte hebt nicht den Blick. \"Name?\" fragt er, als wäre es eine Formalität.",
            "In dir: zwei Namen. Der, mit dem du geboren wurdest. Der, der dich gerettet hat.",
          ],
          choices: [
            { label: "Den alten Namen sagen — den echten zurücknehmen", value: "echt" },
            { label: "Marya Kowalska sagen — weiter unsichtbar bleiben", value: "marya" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, 3.0),
      radius: 1.0,
      ready: (s) => s.gemeldet !== null,
    },
    tick: (_dt, t) => {
      bulb.intensity = 2.0 + Math.sin(t * 0.003) * 0.15 + (Math.random() - 0.5) * 0.08;
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = arr.getY(i);
        y += 0.00025 + Math.sin((t + i * 17) * 0.001) * 0.00015;
        if (y > 3.5) y = 0;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;
      if (state.gemeldet) {
        (door.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x1a0a04);
        (door.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6;
      }
    },
  };
}

// ── 3.4 Heimkehr — burnt-out apartment ruin ──────────────────────────────
function buildHeimkehr(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x3a3a40);
  scene.fog = new THREE.FogExp2(0x3a3a40, 0.06);

  scene.add(new THREE.AmbientLight(0xa0a098, 1.17));
  scene.add(new THREE.HemisphereLight(0xc8c8c0, 0x20180c, 1.30));

  // Overcast sun, no shadows hard
  const sun = new THREE.DirectionalLight(0xe8d8b8, 0.9);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  // Floor — burnt boards + ash
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Partial walls — broken
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a3830, roughness: 1 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = true;
    scene.add(m);
  };
  // back wall (mostly intact)
  mkWall(8, 3.2, 0.3, 0, 1.6, -5);
  // left wall — broken at top
  mkWall(0.3, 1.8, 6, -4, 0.9, -2);
  mkWall(0.3, 2.6, 2, -4, 1.3, 1.5);
  // right wall — partial
  mkWall(0.3, 2.4, 4, 4, 1.2, -3);
  // a fallen beam diagonally
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.25, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 1 }),
  );
  beam.position.set(-1.5, 1.2, -1);
  beam.rotation.z = 0.3;
  beam.rotation.y = 0.4;
  beam.castShadow = true;
  scene.add(beam);

  // Sky visible through missing ceiling (no ceiling)

  // Scorched wallpaper hint — small rectangle on back wall
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.8),
    new THREE.MeshStandardMaterial({
      color: 0x5a3a28,
      roughness: 1,
      side: THREE.DoubleSide,
    }),
  );
  paper.position.set(-1.5, 2.0, -4.84);
  scene.add(paper);

  // Burnt cradle / chair
  const chair = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.5, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 1 }),
  );
  chair.position.set(2.5, 0.25, -2.0);
  chair.rotation.y = 0.4;
  chair.castShadow = true;
  scene.add(chair);

  // Stove fragment
  const stove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.9, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a2218, roughness: 0.7, metalness: 0.5 }),
  );
  stove.position.set(3.2, 0.45, -4);
  stove.castShadow = true;
  scene.add(stove);

  // Loose floorboard with hidden tin (INTERACTABLE: diele)
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.05, 0.3),
    new THREE.MeshStandardMaterial({
      color: 0x3a2818,
      roughness: 0.9,
      emissive: 0x1a0a04,
      emissiveIntensity: 0.4,
    }),
  );
  board.position.set(0.5, 0.04, 1.5);
  board.castShadow = true;
  board.userData.kind = "diele";
  board.userData.label = "Die lose Diele anheben";
  scene.add(board);

  // soft glow under it to draw the eye
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.7),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.12 }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0.5, 0.015, 1.5);
  scene.add(glow);

  // Distant ruined street silhouettes
  const ruinMat = new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 1 });
  for (let i = -3; i <= 3; i++) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(3 + Math.random() * 2, 4 + Math.random() * 4, 3 + Math.random() * 2),
      ruinMat,
    );
    r.position.set(i * 5 + 1, (4 + Math.random() * 4) / 2, -18 - Math.random() * 4);
    r.castShadow = true;
    scene.add(r);
  }

  // Ash drifting
  const ashCount = 320;
  const ashPos = new Float32Array(ashCount * 3);
  for (let i = 0; i < ashCount; i++) {
    ashPos[i * 3] = (Math.random() - 0.5) * 18;
    ashPos[i * 3 + 1] = Math.random() * 6;
    ashPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
  }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute("position", new THREE.BufferAttribute(ashPos, 3));
  const ash = new THREE.Points(
    ashGeo,
    new THREE.PointsMaterial({
      color: 0xc8c0b0,
      size: 0.03,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  scene.add(ash);

  // Exit — the doorway out, glowing once choice is made
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.3),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.0 }),
  );
  doorGlow.rotation.x = -Math.PI / 2;
  doorGlow.position.set(0, 0.02, 5);
  scene.add(doorGlow);

  return {
    spawn: new THREE.Vector3(0, 1.65, 4),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -3.8, maxX: 3.8, minZ: -4.5, maxZ: 5.5 },
    interactables: [
      {
        kind: "diele",
        object: board,
        onInteract: () => ({
          id: "diele",
          lines: [
            "Die Diele knackt, wie sie es immer getan hat. Du wusstest es. Du hast es nie vergessen.",
            "Im Hohlraum darunter: eine kleine Blechdose, mit Erde verklebt. Du öffnest sie.",
            "Drei Knöpfe von Vaters Mantel. Ein zusammengefaltetes Foto, zur Hälfte verbrannt. Ein Stück Schnur, an dem einmal ein Schlüssel hing.",
            "Deine Mutter hat das versteckt. Damals. Bevor.",
          ],
          choices: [
            { label: "Die Dose mitnehmen — sie tragen, solange du lebst", value: "tin" },
            { label: "Die Diele wieder zurücklegen — hier soll sie bleiben", value: "lassen" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, 5),
      radius: 1.2,
      ready: (s) => s.mitnehmen !== null,
    },
    tick: (_dt, t) => {
      const arr = ashGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ashCount; i++) {
        let y = arr.getY(i);
        let x = arr.getX(i);
        y += 0.003 + Math.sin((t + i * 13) * 0.0008) * 0.001;
        x += Math.sin((t + i * 7) * 0.0009) * 0.003;
        if (y > 7) { y = 0; x = (Math.random() - 0.5) * 18; }
        arr.setY(i, y);
        arr.setX(i, x);
      }
      arr.needsUpdate = true;
      (glow.material as THREE.MeshBasicMaterial).opacity = 0.10 + Math.sin(t * 0.003) * 0.04;
      if (state.mitnehmen) {
        (doorGlow.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(t * 0.004) * 0.06;
      }
    },
  };
}

// ── 3.7 Brief — small rented room with a letter ──────────────────────────
function buildBrief(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x0e1014);
  scene.fog = new THREE.FogExp2(0x0e1014, 0.06);

  scene.add(new THREE.AmbientLight(0x4a4838, 0.96));
  scene.add(new THREE.HemisphereLight(0x8e846e, 0x0c0a08, 0.64));

  // Warm desk lamp
  const lamp = new THREE.PointLight(0xffc070, 3.4, 6.5, 1.6);
  lamp.position.set(-1.0, 1.3, -2.0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  scene.add(lamp);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.25, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe8c890, side: THREE.DoubleSide, emissive: 0x4a3010, emissiveIntensity: 0.6 }),
  );
  lampShade.position.set(-1.0, 1.45, -2.0);
  scene.add(lampShade);
  const lampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a140c, metalness: 0.4 }),
  );
  lampStem.position.set(-1.0, 1.15, -2.0);
  scene.add(lampStem);

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls — peeling wallpaper green-brown
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a3a30, roughness: 1 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  mkWall(7, 3, 0.3, 0, 1.5, -3);
  mkWall(0.3, 3, 6, -3, 1.5, 0);
  mkWall(0.3, 3, 6, 3, 1.5, 0);
  mkWall(7, 3, 0.3, 0, 1.5, 3);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 1 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 3;
  scene.add(ceil);

  // Window with night sky (dim blue glow)
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.4),
    new THREE.MeshStandardMaterial({
      color: 0x14182a,
      emissive: 0x202840,
      emissiveIntensity: 1.6,
    }),
  );
  win.position.set(0, 1.8, -2.85);
  scene.add(win);

  // Desk
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.9 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.7), deskMat);
  desk.position.set(-1.0, 0.95, -2.0);
  desk.castShadow = true;
  desk.receiveShadow = true;
  scene.add(desk);
  [
    [-1.75, 0.48, -2.3],
    [-0.25, 0.48, -2.3],
    [-1.75, 0.48, -1.7],
    [-0.25, 0.48, -1.7],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), deskMat);
    leg.position.set(x, y, z);
    scene.add(leg);
  });

  // The letter — clearly lit, INTERACTABLE: brief
  const letter = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0xf0e4c8,
      emissive: 0x4a3018,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  letter.position.set(-0.7, 0.99, -1.9);
  letter.rotation.x = -Math.PI / 2;
  letter.rotation.z = 0.08;
  letter.castShadow = true;
  letter.userData.kind = "brief";
  letter.userData.label = "Den Brief lesen";
  scene.add(letter);

  // Inkwell + pen
  const ink = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.07, 12),
    new THREE.MeshStandardMaterial({ color: 0x1a1018, roughness: 0.3, metalness: 0.5 }),
  );
  ink.position.set(-1.5, 1.0, -2.1);
  scene.add(ink);
  const pen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6),
    new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.6 }),
  );
  pen.position.set(-1.35, 1.0, -2.05);
  pen.rotation.z = Math.PI / 3;
  scene.add(pen);

  // Bed (small, unmade)
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.4, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.95 }),
  );
  bed.position.set(1.5, 0.2, 1.5);
  bed.castShadow = true;
  scene.add(bed);
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.12, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 1 }),
  );
  blanket.position.set(1.5, 0.46, 1.5);
  scene.add(blanket);

  // Door (exit)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.3, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.7 }),
  );
  door.position.set(0, 1.15, 2.9);
  scene.add(door);
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.14 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 2.2);
  scene.add(threshold);

  // Dust in lamp cone
  const dustCount = 220;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = -1.0 + (Math.random() - 0.5) * 1.5;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 1.3;
    dustPos[i * 3 + 2] = -2.0 + (Math.random() - 0.5) * 1.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffd890,
      size: 0.018,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  return {
    spawn: new THREE.Vector3(1.2, 1.65, 1.5),
    spawnYaw: -Math.PI * 0.7,
    eyeHeight: 1.65,
    bounds: { minX: -2.6, maxX: 2.6, minZ: -2.5, maxZ: 2.6 },
    interactables: [
      {
        kind: "brief",
        object: letter,
        onInteract: () => ({
          id: "brief",
          lines: [
            "Der Brief ist auf Jiddisch geschrieben, mit Tinte, die schon wieder durchgeschlagen hat.",
            "\"Meine liebste Cousine — wir haben deinen Namen auf einer Liste in Frankfurt gefunden. Hannah und ich leben in Brooklyn. Wir haben gebetet, dass es du bist.\"",
            "\"Komm zu uns. Es gibt hier ein Zimmer, einen Tisch, ein Fenster mit Licht. Schreib uns, ob du lebst. Schreib uns überhaupt etwas.\"",
            "Du hältst den Brief. Deine Hand zittert nicht — du hast vergessen, wie das geht.",
          ],
          choices: [
            { label: "Antworten — die Feder eintauchen", value: "beantworten" },
            { label: "Den Brief in der Lampenflamme verbrennen", value: "verbrennen" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, 2.2),
      radius: 1.0,
      ready: (s) => s.brief !== null,
    },
    tick: (_dt, t) => {
      lamp.intensity = 2.4 + Math.sin(t * 0.005) * 0.18 + (Math.random() - 0.5) * 0.12;
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = arr.getY(i);
        y += 0.0004 + Math.sin((t + i * 17) * 0.001) * 0.0002;
        if (y > 1.7) y = 0.4;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;
      if (state.brief) {
        (door.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x2a1808);
        (door.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
      }
    },
  };
}

// ── 3.10 Hafen — harbor at dawn ──────────────────────────────────────────
function buildHafen(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x8090a0);
  scene.fog = new THREE.FogExp2(0xa0b0bc, 0.04);

  scene.add(new THREE.AmbientLight(0xc8d0d8, 1.59));
  scene.add(new THREE.HemisphereLight(0xffe8c8, 0x40483c, 1.68));

  const sun = new THREE.DirectionalLight(0xfff0c8, 1.4);
  sun.position.set(-8, 8, -6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -25;
  sun.shadow.camera.right = 25;
  sun.shadow.camera.top = 25;
  sun.shadow.camera.bottom = -25;
  scene.add(sun);

  // Dock (wooden planks)
  const dockMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 14), dockMat);
  dock.position.set(0, -0.05, 0);
  dock.receiveShadow = true;
  scene.add(dock);

  // Plank lines
  for (let i = -14; i <= 14; i += 2) {
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.32, 14),
      new THREE.MeshStandardMaterial({ color: 0x1a120a, roughness: 1 }),
    );
    seam.position.set(i, -0.04, 0);
    scene.add(seam);
  }

  // Water (in front)
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 60),
    new THREE.MeshStandardMaterial({
      color: 0x2a3848,
      roughness: 0.2,
      metalness: 0.6,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.4, -22);
  scene.add(water);

  // Ship hull on the left (huge wall)
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.85 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 12), hullMat);
  hull.position.set(-22, 7.5, -14);
  hull.castShadow = true;
  scene.add(hull);
  // hull stripe
  const hullStripe = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.6, 12.1),
    new THREE.MeshStandardMaterial({ color: 0xa83020, roughness: 0.6 }),
  );
  hullStripe.position.set(-22, 12, -14);
  scene.add(hullStripe);
  // smokestack
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.4, 5, 16),
    new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 0.9 }),
  );
  stack.position.set(-22, 18, -14);
  scene.add(stack);

  // Gangway — slanted plank leading toward the ship (INTERACTABLE: hafen / schiff)
  const gangway = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.15, 8),
    new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.9 }),
  );
  gangway.position.set(-7, 1.2, -6);
  gangway.rotation.z = -0.25;
  gangway.rotation.y = -Math.PI / 2;
  gangway.castShadow = true;
  scene.add(gangway);
  // gangway interact zone — invisible plane at base
  const gangInteract = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
  );
  gangInteract.rotation.x = -Math.PI / 2;
  gangInteract.position.set(-4.5, 0.12, -4);
  gangInteract.userData.kind = "hafen";
  gangInteract.userData.label = "An die Gangway treten";
  scene.add(gangInteract);
  // soft glow
  const gangGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.18 }),
  );
  gangGlow.rotation.x = -Math.PI / 2;
  gangGlow.position.set(-4.5, 0.115, -4);
  scene.add(gangGlow);

  // Train platform on the right (rails + simple wagon)
  const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2418, roughness: 0.5, metalness: 0.6 });
  for (const z of [-1.5, 1.5]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.08, 0.08),
      railMat,
    );
    rail.position.set(12, 0.12, z + 4);
    scene.add(rail);
  }
  for (let i = 0; i < 10; i++) {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.06, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x1a120a, roughness: 1 }),
    );
    tie.position.set(4 + i * 2, 0.09, 4);
    scene.add(tie);
  }
  // simple wagon
  const wagon = new THREE.Mesh(
    new THREE.BoxGeometry(6, 3, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x3a2a18, roughness: 0.95 }),
  );
  wagon.position.set(18, 1.7, 4);
  wagon.castShadow = true;
  scene.add(wagon);

  // Bollards along dock
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 0.7, metalness: 0.5 });
  for (let i = -10; i <= 10; i += 4) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.6, 12), bollardMat);
    b.position.set(i, 0.4, -5);
    b.castShadow = true;
    scene.add(b);
  }

  // Crates
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 1 });
  const crate = (x: number, y: number, z: number, s: number = 0.8) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
    c.position.set(x, y, z);
    c.castShadow = true;
    scene.add(c);
  };
  crate(2, 0.4, 2);
  crate(2.8, 0.4, 2.2);
  crate(2.4, 1.2, 2.1, 0.7);
  crate(-2, 0.4, 3);

  // Suitcase next to player (your own)
  const suit = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.3, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.9 }),
  );
  suit.position.set(0, 0.25, 4);
  suit.castShadow = true;
  scene.add(suit);

  // Distant figures queueing toward gangway
  const figMat = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 1 });
  const queuePos: [number, number][] = [
    [-3.5, -3], [-4.2, -3.6], [-4.9, -4.2], [-5.6, -4.8],
  ];
  queuePos.forEach(([x, z]) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 4, 8), figMat);
    body.position.y = 0.7;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), figMat);
    head.position.y = 1.25;
    g.add(head);
    g.position.set(x, 0, z);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    scene.add(g);
  });

  // Seagulls (small white planes drifting)
  const gulls: THREE.Mesh[] = [];
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xf0f0e8, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.08), gullMat);
    g.position.set((Math.random() - 0.5) * 30, 6 + Math.random() * 6, -8 - Math.random() * 8);
    g.userData.seed = Math.random() * Math.PI * 2;
    scene.add(g);
    gulls.push(g);
  }

  // Mist near water
  const mistCount = 350;
  const mistPos = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    mistPos[i * 3] = (Math.random() - 0.5) * 50;
    mistPos[i * 3 + 1] = Math.random() * 2.5;
    mistPos[i * 3 + 2] = -8 - Math.random() * 30;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute("position", new THREE.BufferAttribute(mistPos, 3));
  const mist = new THREE.Points(
    mistGeo,
    new THREE.PointsMaterial({
      color: 0xc8d0d8,
      size: 0.18,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  scene.add(mist);

  // marker on right for "bleiben" choice — the train platform
  const trainGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ color: 0xb0c0d0, transparent: true, opacity: 0.12 }),
  );
  trainGlow.rotation.x = -Math.PI / 2;
  trainGlow.position.set(5, 0.115, 4);
  scene.add(trainGlow);
  const trainInteract = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
  );
  trainInteract.rotation.x = -Math.PI / 2;
  trainInteract.position.set(5, 0.12, 4);
  trainInteract.userData.kind = "hafen2";
  trainInteract.userData.label = "Zum Bahnsteig treten";
  scene.add(trainInteract);

  return {
    spawn: new THREE.Vector3(0, 1.65, 3),
    spawnYaw: -Math.PI / 2,
    eyeHeight: 1.65,
    bounds: { minX: -9, maxX: 11, minZ: -4.5, maxZ: 6 },
    interactables: [
      {
        kind: "hafen",
        object: gangInteract,
        onInteract: () => ({
          id: "hafen",
          lines: [
            "Vor dir die Gangway. Holz, nass von Salzluft. Oben, auf dem Schiff, eine Schlange, die nicht mehr abreißt.",
            "Brooklyn. Ein Tisch. Ein Fenster mit Licht. Eine Cousine, die deine Schrift kennt.",
            "Hinter dir, auf dem Bahnsteig: ein Zug Richtung Osten. Vielleicht eine Heimkehr. Vielleicht nur ein Wort dafür.",
          ],
          choices: [
            { label: "Die Gangway hinaufgehen — über das Meer", value: "schiff" },
            { label: "Umkehren — den Zug nehmen, bleiben", value: "bleiben" },
          ],
        }),
      },
      {
        kind: "hafen2",
        object: trainInteract,
        onInteract: () => ({
          id: "hafen",
          lines: [
            "Der Zug raucht schon. Es riecht nach Kohle, nach Kindheit, nach einer Sprache, die hier noch geflüstert wird.",
            "Auf der anderen Seite des Hafens wartet ein Schiff. Es ist nicht zu spät.",
            "Du hast ein Leben lang geflohen. Vielleicht heißt Heimkehren heute: nicht weiterlaufen.",
          ],
          choices: [
            { label: "In den Zug steigen — bleiben", value: "bleiben" },
            { label: "Umkehren — die Gangway nehmen, über das Meer", value: "schiff" },
          ],
        }),
      },
    ],
    tick: (_dt, t) => {
      gulls.forEach((g) => {
        const seed = g.userData.seed as number;
        g.position.x += Math.sin(t * 0.0005 + seed) * 0.02;
        g.position.y += Math.cos(t * 0.0008 + seed) * 0.005;
        g.rotation.z = Math.sin(t * 0.001 + seed) * 0.3;
      });
      const arr = mistGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < mistCount; i++) {
        let x = arr.getX(i);
        x += 0.01 + Math.sin((t + i * 7) * 0.0004) * 0.008;
        if (x > 28) x = -28;
        arr.setX(i, x);
      }
      arr.needsUpdate = true;
      (gangGlow.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 0.003) * 0.06;
      (trainGlow.material as THREE.MeshBasicMaterial).opacity = 0.10 + Math.sin(t * 0.003 + 1) * 0.05;
      void state;
    },
  };
}

// Procedural audio per chapter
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

      if (chapter === "lager") {
        // distant chatter + typewriter ticks
        d1.frequency.value = 70;
        d2.frequency.value = 105;
        dGain.gain.value = 0.04;
        filter.frequency.value = 600;
        noiseGain.gain.value = 0.04;

        const tickFn = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "square";
          o.frequency.value = 1200 + Math.random() * 400;
          const g = c.createGain();
          g.gain.value = 0;
          const bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1400;
          bp.Q.value = 6;
          o.connect(bp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.04, now + 0.003);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
          o.start(now);
          o.stop(now + 0.08);
        };
        const tickTimer = window.setInterval(() => {
          const n = 3 + Math.floor(Math.random() * 5);
          for (let i = 0; i < n; i++) window.setTimeout(tickFn, i * (90 + Math.random() * 60));
        }, 2200 + Math.random() * 1800);
        stoppers.push(() => window.clearInterval(tickTimer));
      } else if (chapter === "heimkehr") {
        // wind through ruins + distant crow
        d1.frequency.value = 55;
        d2.frequency.value = 82;
        dGain.gain.value = 0.05;
        filter.frequency.value = 420;
        noiseGain.gain.value = 0.09;

        const cawTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sawtooth";
          o.frequency.value = 360 + Math.random() * 80;
          const g = c.createGain();
          g.gain.value = 0;
          const hp = c.createBiquadFilter();
          hp.type = "bandpass";
          hp.frequency.value = 850;
          hp.Q.value = 2;
          o.connect(hp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.035, now + 0.05);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
          o.frequency.exponentialRampToValueAtTime(210, now + 0.5);
          o.start(now);
          o.stop(now + 0.6);
        };
        const cawTimer = window.setInterval(() => {
          if (Math.random() < 0.5) cawTick();
        }, 9000);
        stoppers.push(() => window.clearInterval(cawTimer));
      } else if (chapter === "brief") {
        // soft warm hum + occasional clock tick + distant city
        d1.frequency.value = 90;
        d2.frequency.value = 134;
        dGain.gain.value = 0.045;
        filter.frequency.value = 800;
        noiseGain.gain.value = 0.025;

        const clockTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "triangle";
          o.frequency.value = 900;
          const g = c.createGain();
          g.gain.value = 0;
          o.connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.025, now + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
          o.start(now);
          o.stop(now + 0.06);
        };
        const clockTimer = window.setInterval(clockTick, 1000);
        stoppers.push(() => window.clearInterval(clockTimer));
      } else {
        // hafen: ship horn, gulls, water lap
        d1.frequency.value = 60;
        d2.frequency.value = 88;
        dGain.gain.value = 0.05;
        filter.frequency.value = 900;
        noiseGain.gain.value = 0.07;

        const hornTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sine";
          o.frequency.value = 90;
          const o2 = c.createOscillator();
          o2.type = "sine";
          o2.frequency.value = 134;
          const g = c.createGain();
          g.gain.value = 0;
          o.connect(g);
          o2.connect(g);
          g.connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.18, now + 0.4);
          g.gain.linearRampToValueAtTime(0.18, now + 2.4);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
          o.start(now);
          o2.start(now);
          o.stop(now + 3.7);
          o2.stop(now + 3.7);
        };
        const hornTimer = window.setInterval(() => {
          if (Math.random() < 0.6) hornTick();
        }, 18000);
        window.setTimeout(hornTick, 4000);
        stoppers.push(() => window.clearInterval(hornTimer));

        const gullTick = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sawtooth";
          o.frequency.value = 1200 + Math.random() * 400;
          const g = c.createGain();
          g.gain.value = 0;
          const bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1600;
          bp.Q.value = 3;
          o.connect(bp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.03, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          o.frequency.exponentialRampToValueAtTime(700, now + 0.3);
          o.start(now);
          o.stop(now + 0.4);
        };
        const gullTimer = window.setInterval(() => {
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) window.setTimeout(gullTick, i * (180 + Math.random() * 120));
        }, 6000);
        stoppers.push(() => window.clearInterval(gullTimer));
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
