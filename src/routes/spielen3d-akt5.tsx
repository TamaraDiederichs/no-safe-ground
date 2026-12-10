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

export const Route = createFileRoute("/spielen3d-akt5")({
  head: () => ({
    meta: [
      { title: "Asche und Papier — Akt V" },
      {
        name: "description",
        content:
          "Cinematischer First-Person Vertical Slice durch Akt V: Das Vermächtnis — die Enkelin erbt die Erinnerung.",
      },
    ],
  }),
  component: Game,
});

// Types
type ChapterId = "brooklyn" | "klasse" | "archiv" | "gedenk";

type Choice = { label: string; value: string };
type DialogState = {
  id: string;
  lines: string[];
  choices?: Choice[];
} | null;

type GameState = {
  // 4.1 Brooklyn — Foto rahmen oder in der Schublade lassen
  foto: "rahmen" | "schublade" | null;
  // 4.4 Klasse — Antwort an das Kind
  antwort: "wahrheit" | "schonen" | null;
  // 4.7 Archiv — Namen aufs Band sprechen
  namen: "nennen" | "schweigen" | null;
  // 4.10 Gedenkstätte — Kiesel ablegen oder mitnehmen
  stein: "legen" | "behalten" | null;
};

const CHAPTERS: ChapterId[] = ["brooklyn", "klasse", "archiv", "gedenk"];

const CHAPTER_TITLES: Record<ChapterId, { eyebrow: string; title: string; sub: string }> = {
  brooklyn: {
    eyebrow: "Akt V · Szene 5.1",
    title: "Brooklyn, heute",
    sub: "Die Wohnung deiner Großmutter, drei Tage nach der Beerdigung. Spätnachmittagslicht durch denselben Vorhang. Das alte Radio summt noch. Auf dem Regal: ein gerahmtes Foto, das sie zuletzt selbst dorthin gestellt hat.",
  },
  klasse: {
    eyebrow: "Akt V · Szene 5.4",
    title: "Das Klassenzimmer",
    sub: "Berlin, ein Gymnasium. Du bist gebeten worden, ihre Geschichte vorzulesen — du, die Enkelin, die nichts überlebt hat als einen Stapel Briefe. Vierundzwanzig Kinder warten. Ein Mädchen in der ersten Reihe hebt die Hand.",
  },
  archiv: {
    eyebrow: "Akt V · Szene 5.7",
    title: "Das Archiv",
    sub: "Eine Sichtungskabine der Shoah Foundation. Ein Stuhl, ein Bildschirm, ein rotes Licht. Auf dem Band: ihre Stimme, dreißig Jahre alt. Du bist gekommen, um sie zum ersten Mal zu hören.",
  },
  gedenk: {
    eyebrow: "Akt V · Szene 5.10",
    title: "Gedenkstätte",
    sub: "Schotter, ein langer Weg aus Stein, ein grauer Himmel. In deiner Hand ein kleiner Kiesel, den sie dir einmal geschenkt hat. Du bist die Erste deiner Generation, die hierhergekommen ist.",
  },
};

function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [chapter, setChapter] = useState<ChapterId>("brooklyn");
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
    foto: null,
    antwort: null,
    namen: null,
    stein: null,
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
  const persistState = () => saveActState("akt5", { ...stateRef.current });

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
    if (s.stein === "legen") {
      body = "Du legst den Kiesel auf den großen Stein. Eine kleine Geste, älter als jede Sprache. Sie sagt nur: ich war hier. Ich habe euch nicht vergessen.";
    } else if (s.stein === "behalten") {
      body = "Du schließt die Hand um den Kiesel und nimmst ihn mit. Manche Erinnerung muss man bei sich tragen — weil sie sonst nirgendwo bleibt.";
    } else {
      body = "Du stehst am Ende des Weges, den Kiesel kalt in deiner Hand.";
    }
    if (s.foto === "rahmen") {
      body += " In Brooklyn steht ein Foto in einem schlichten Holzrahmen auf deinem Regal. Vier Gesichter, die zurückschauen.";
    } else if (s.foto === "schublade") {
      body += " In einer Schublade in Brooklyn liegt ein Foto, gut gefaltet. Du weißt, wo es ist. Das genügt — manchmal.";
    }
    if (s.antwort === "wahrheit") {
      body += " Ein Kind in einem Klassenzimmer hat gehört, wie es wirklich war. Es wird das nie wieder vergessen.";
    } else if (s.antwort === "schonen") {
      body += " Du hast die Kinder geschont. Vielleicht war das richtig. Vielleicht hast du dich selbst geschont.";
    }
    if (s.namen === "nennen") {
      body += " Auf einem Band in einem Archiv liegen jetzt die Namen deiner Familie. Sie sind nicht mehr nur in dir.";
    } else if (s.namen === "schweigen") {
      body += " Die Namen sind in dir geblieben. Niemand hört sie. Aber du trägst sie weiter, solange du kannst.";
    }
    setEpilogue({
      title: "Ende von Akt V — Das Vermächtnis",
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

    const composer = createComposer(renderer, scene, camera, "akt5", mount.clientWidth, mount.clientHeight);
    const headMotion = createHeadMotion(0.95);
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
      playMusicalCue(ctx, "akt5");
    }

    if (id === "foto") {
      s.foto = value as "rahmen" | "schublade";
      flashWhisper(
        value === "rahmen"
          ? "Du stellst das Foto auf das Regal. Es passt dort hin, als hätte es immer dort gestanden."
          : "Du legst das Foto zurück in die Schublade. Sie schließt sich leise.",
        4500,
      );
    } else if (id === "klasse") {
      s.antwort = value as "wahrheit" | "schonen";
      flashWhisper(
        value === "wahrheit"
          ? "Du erzählst es. Die Stille im Raum wird dicht. Niemand schaut weg."
          : "Du wählst andere Worte. Sanfter. Das Mädchen nickt langsam.",
        4500,
      );
    } else if (id === "namen") {
      s.namen = value as "nennen" | "schweigen";
      flashWhisper(
        value === "nennen"
          ? "Du sprichst die Namen. Einen nach dem anderen. Das rote Licht blinkt nicht — es leuchtet."
          : "Du schweigst. Die Kamera läuft weiter. Die Stille ist auch ein Zeugnis.",
        4800,
      );
    } else if (id === "stein") {
      s.stein = value as "legen" | "behalten";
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
              Vertical Slice · Akt V · Vier Szenen
            </div>
            <h1 className="font-serif text-5xl tracking-tight">Das Vermächtnis</h1>
            <p className="text-sm text-muted-foreground leading-relaxed italic">
              Asche und Papier — Akt V. Sie ist gestorben, und jetzt bist du
              die, die trägt. Vier kleine Räume des Erbens: ihre Wohnung in
              Brooklyn, ein Klassenzimmer in Berlin, eine Sichtungskabine im
              Archiv, eine Gedenkstätte im Nieselregen. Jede leise Geste
              entscheidet, was weitergegeben wird.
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
            … die Jahre ziehen weiter …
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
                href="/uebergang/finale"
                className="px-6 py-2.5 border border-amber-200/50 bg-amber-100/5 hover:bg-amber-100/15 transition text-[11px] tracking-[0.3em] uppercase text-amber-100"
              >
                Reise abschließen →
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
  if (id === "brooklyn") return buildBrooklyn(scene, state);
  if (id === "klasse") return buildKlasse(scene, state);
  if (id === "archiv") return buildArchiv(scene, state);
  return buildGedenk(scene, state);
}

// ── 4.1 Brooklyn — small apartment, late afternoon ───────────────────────
function buildBrooklyn(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x2a1e14);
  scene.fog = new THREE.FogExp2(0x2a1e14, 0.04);

  scene.add(new THREE.AmbientLight(0xb89878, 1.17));
  scene.add(new THREE.HemisphereLight(0xffcc88, 0x20180c, 1.58));

  // warm late-afternoon sun pouring through the window
  const sun = new THREE.DirectionalLight(0xffb060, 2.4);
  sun.position.set(-6, 4, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  scene.add(sun);

  // Window with bright orange sky
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 1.6),
    new THREE.MeshStandardMaterial({
      color: 0xffa860,
      emissive: 0xff8030,
      emissiveIntensity: 2.4,
    }),
  );
  win.position.set(-3.85, 1.8, 0);
  win.rotation.y = Math.PI / 2;
  scene.add(win);

  // Window frame cross
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x14100a, roughness: 0.9 });
  const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 0.1), frameMat);
  vbar.position.set(-3.82, 1.8, 0);
  scene.add(vbar);
  const hbar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 2.05), frameMat);
  hbar.position.set(-3.82, 1.8, 0);
  scene.add(hbar);

  // Floor — old wood, warm
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls — cream / faded
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x9a7858, roughness: 1 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  mkWall(8, 3.4, 0.3, 0, 1.7, -4);
  mkWall(0.3, 3.4, 8, -4, 1.7, 0);
  mkWall(0.3, 3.4, 8, 4, 1.7, 0);
  mkWall(8, 3.4, 0.3, 0, 1.7, 4);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 1 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 3.4;
  scene.add(ceil);

  // Bookshelf on far wall
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.85 });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.32), shelfMat);
  shelf.position.set(1.5, 1.45, -3.7);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  scene.add(shelf);
  const shelf2 = shelf.clone();
  shelf2.position.y = 1.95;
  scene.add(shelf2);
  // Books
  const bookColors = [0x6a2a1a, 0x2a3a5a, 0x5a4a1a, 0x3a2a4a, 0x1a3a2a, 0x6a3a2a];
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.12 + Math.random() * 0.05, 0.28, 0.22),
      new THREE.MeshStandardMaterial({
        color: bookColors[i % bookColors.length],
        roughness: 0.9,
      }),
    );
    b.position.set(0.4 + i * 0.16, 2.12, -3.7);
    b.castShadow = true;
    scene.add(b);
  }
  // photo frame INTERACTABLE on the lower shelf (face down at first, suggested empty)
  const photo = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.42, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0x3a2818,
      emissive: 0x6a4828,
      emissiveIntensity: 0.45,
      roughness: 0.5,
    }),
  );
  photo.position.set(1.5, 1.62, -3.65);
  photo.castShadow = true;
  photo.userData.kind = "foto";
  photo.userData.label = "Den Bilderrahmen betrachten";
  scene.add(photo);

  // Small armchair
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x5a2a1a, roughness: 1 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.85), chairMat);
  seat.position.set(2.4, 0.45, 1.5);
  seat.castShadow = true;
  scene.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 0.18), chairMat);
  back.position.set(2.4, 0.95, 1.85);
  back.castShadow = true;
  scene.add(back);

  // Side table with radio
  const tbl = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.04, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.85 }),
  );
  tbl.position.set(1.2, 0.7, 1.4);
  tbl.castShadow = true;
  scene.add(tbl);
  [
    [1.0, 0.35, 1.2],
    [1.4, 0.35, 1.2],
    [1.0, 0.35, 1.6],
    [1.4, 0.35, 1.6],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.7, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x2a1a0c }),
    );
    leg.position.set(x, y, z);
    scene.add(leg);
  });
  const radio = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.22, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.7 }),
  );
  radio.position.set(1.2, 0.83, 1.4);
  radio.castShadow = true;
  scene.add(radio);
  const dial = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0xffd890,
      emissive: 0xffb060,
      emissiveIntensity: 1.2,
    }),
  );
  dial.position.set(1.2, 0.88, 1.55);
  scene.add(dial);

  // Threshold (exit) — toward door at +Z
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.3, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.7 }),
  );
  door.position.set(0, 1.15, 3.9);
  scene.add(door);
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.5),
    new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.0 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 3.0);
  scene.add(threshold);

  // Dust motes in sunbeam
  const dustCount = 360;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = -2.5 + (Math.random() - 0.3) * 3;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 2.6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffd8a0,
      size: 0.022,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  return {
    spawn: new THREE.Vector3(0.5, 1.65, 2.6),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -3.5, maxX: 3.5, minZ: -3.5, maxZ: 3.5 },
    interactables: [
      {
        kind: "foto",
        object: photo,
        onInteract: () => ({
          id: "foto",
          lines: [
            "Du nimmst den Rahmen in die Hand. Das Glas ist staubig. Das Foto darin: vier Gesichter, dein Vater, deine Mutter, dein Bruder, du als Kind in einem zu großen Mantel.",
            "Du hast es in der Schublade aufbewahrt, all die Jahre. Jedes Mal beim Umzug eingewickelt. Jedes Mal nicht aufgestellt.",
            "Auf dem Regal ist ein Platz, genau in deiner Augenhöhe. Wenn du dich morgens an den Tisch setzt, würden sie dich anschauen.",
          ],
          choices: [
            { label: "Den Rahmen auf das Regal stellen — sie zurückholen", value: "rahmen" },
            { label: "In die Schublade zurücklegen — noch nicht", value: "schublade" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, 3.0),
      radius: 1.0,
      ready: (s) => s.foto !== null,
    },
    tick: (_dt, t) => {
      sun.intensity = 2.3 + Math.sin(t * 0.0006) * 0.15;
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = arr.getY(i);
        y += 0.00035 + Math.sin((t + i * 17) * 0.0008) * 0.0002;
        if (y > 3.0) y = 0.3;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;
      if (state.foto === "rahmen") {
        (photo.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0xffb070);
        (photo.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9;
      }
      if (state.foto !== null) {
        (threshold.material as THREE.MeshBasicMaterial).opacity =
          0.14 + Math.sin(t * 0.003) * 0.05;
      }
    },
  };
}

// ── 4.4 Klassenzimmer — German school, 1978 ──────────────────────────────
function buildKlasse(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0xb8b8b0);
  scene.fog = new THREE.FogExp2(0xb8b8b0, 0.035);

  scene.add(new THREE.AmbientLight(0xd0d0c8, 1.80));
  scene.add(new THREE.HemisphereLight(0xf0f0e8, 0x4a4838, 1.86));

  // Cool overhead fluorescent feel
  const fluo = new THREE.RectAreaLight(0xf0f0e8, 3.5, 6, 3);
  fluo.position.set(0, 3.4, 0);
  fluo.lookAt(0, 0, 0);
  scene.add(fluo);

  // Floor — pale linoleum
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ color: 0xa89e8a, roughness: 0.7 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls — institutional cream / lower wood panel
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 1 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x6a4828, roughness: 0.95 });
  const mkWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  const mkPanel = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), panelMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  mkWall(12, 3.6, 0.3, 0, 1.8, -5);
  mkPanel(12, 1.2, 0.32, 0, 0.6, -5);
  mkWall(0.3, 3.6, 10, -6, 1.8, 0);
  mkWall(0.3, 3.6, 10, 6, 1.8, 0);
  mkWall(12, 3.6, 0.3, 0, 1.8, 5);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshStandardMaterial({ color: 0xeae4d4, roughness: 1 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 3.6;
  scene.add(ceil);

  // Blackboard
  const blackboard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x1a2a1a, roughness: 0.85 }),
  );
  blackboard.position.set(0, 2.0, -4.83);
  scene.add(blackboard);
  // chalk word on board
  const chalk = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xeae0c8, transparent: true, opacity: 0.85 }),
  );
  chalk.position.set(0, 2.1, -4.82);
  scene.add(chalk);

  // Teacher desk (where you stand near)
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.9 });
  const tdesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.9), deskMat);
  tdesk.position.set(0, 0.95, -3.4);
  tdesk.castShadow = true;
  scene.add(tdesk);

  // Student desks — rows of small box pairs with little blue figures
  const studentBodyMat = new THREE.MeshStandardMaterial({ color: 0x2a3a5a, roughness: 1 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xe8c8a8, roughness: 1 });
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const dx = -3 + col * 3;
      const dz = -1.6 + row * 1.4;
      // desk
      const d = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.55), deskMat);
      d.position.set(dx, 0.7, dz);
      d.castShadow = true;
      d.receiveShadow = true;
      scene.add(d);
      // two students per desk
      [-0.4, 0.4].forEach((ox) => {
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.16, 0.5, 4, 8),
          studentBodyMat,
        );
        body.position.set(dx + ox, 0.55, dz + 0.18);
        body.castShadow = true;
        scene.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), headMat);
        head.position.set(dx + ox, 1.05, dz + 0.18);
        head.castShadow = true;
        scene.add(head);
      });
    }
  }

  // The girl with raised hand (front row, slightly different)
  const girlBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.17, 0.55, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x8a2a3a, roughness: 1 }),
  );
  girlBody.position.set(-0.4, 0.6, -1.5);
  girlBody.castShadow = true;
  scene.add(girlBody);
  const girlHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), headMat);
  girlHead.position.set(-0.4, 1.1, -1.5);
  girlHead.castShadow = true;
  scene.add(girlHead);
  // raised hand
  const hand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8c8a8 }),
  );
  hand.position.set(-0.4, 1.45, -1.5);
  hand.castShadow = true;
  hand.userData.kind = "klasse";
  hand.userData.label = "Dem Mädchen antworten";
  scene.add(hand);
  // soft halo
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.12 }),
  );
  halo.position.set(-0.4, 1.45, -1.49);
  scene.add(halo);

  // Window light bar on left
  const winLight = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.6),
    new THREE.MeshStandardMaterial({
      color: 0xeae4d4,
      emissive: 0xc8d0e0,
      emissiveIntensity: 1.4,
    }),
  );
  winLight.position.set(-5.85, 2.0, 1);
  winLight.rotation.y = Math.PI / 2;
  scene.add(winLight);

  // Door (exit) on right wall back
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.3, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x3a2010, roughness: 0.7 }),
  );
  door.position.set(5.85, 1.15, 3.5);
  door.rotation.y = -Math.PI / 2;
  scene.add(door);
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xc8d0e0, transparent: true, opacity: 0.18 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(4.8, 0.02, 3.5);
  scene.add(threshold);

  return {
    spawn: new THREE.Vector3(0, 1.65, -2.7),
    spawnYaw: 0,
    eyeHeight: 1.65,
    bounds: { minX: -5.4, maxX: 5.4, minZ: -3.0, maxZ: 4.5 },
    slow: true,
    interactables: [
      {
        kind: "klasse",
        object: hand,
        onInteract: () => ({
          id: "klasse",
          lines: [
            "Das Mädchen, rote Strickjacke, vielleicht zwölf. Sie hat die Hand fast die ganze Stunde oben. Jetzt fragt sie:",
            "\"Frau Wagner — wussten Sie wirklich nicht, was passiert? Mit den anderen?\"",
            "Im Raum ist es still. Vierundzwanzig Gesichter. Du spürst die Nummer auf deinem Unterarm wie eine zweite Haut.",
            "Du holst Luft. Du musst dich entscheiden, wie sie diesen Nachmittag in Erinnerung behalten werden.",
          ],
          choices: [
            { label: "Die Wahrheit sagen — auch das Schwere", value: "wahrheit" },
            { label: "Worte wählen, die sie tragen können", value: "schonen" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(4.8, 1.65, 3.5),
      radius: 1.2,
      ready: (s) => s.antwort !== null,
    },
    tick: (_dt, t) => {
      // hand wavers slightly
      hand.rotation.z = Math.sin(t * 0.002) * 0.05;
      (halo.material as THREE.MeshBasicMaterial).opacity =
        0.10 + Math.sin(t * 0.003) * 0.04;
      // subtle fluorescent flicker
      fluo.intensity = 3.5 + (Math.random() - 0.5) * 0.18;
      if (state.antwort !== null) {
        (threshold.material as THREE.MeshBasicMaterial).opacity =
          0.22 + Math.sin(t * 0.003) * 0.06;
      }
    },
  };
}

// ── 4.7 Archiv — Shoah Foundation interview room ─────────────────────────
function buildArchiv(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x08080a);
  scene.fog = new THREE.FogExp2(0x08080a, 0.06);

  scene.add(new THREE.AmbientLight(0x484850, 0.98));
  scene.add(new THREE.HemisphereLight(0x90a0c0, 0x0a0a0c, 0.7));

  // Soft key light on you (in front)
  const key = new THREE.SpotLight(0xfff0d8, 3.8, 12, Math.PI / 5, 0.55, 1.2);
  key.position.set(0, 2.6, -2.8);
  key.target.position.set(0, 1.3, 0);
  scene.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);
  // gentle fill
  const fill = new THREE.PointLight(0x90a0c0, 1.0, 8, 1.35);
  fill.position.set(-2, 1.5, 1.5);
  scene.add(fill);

  // Floor — dark grey
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Backdrop — deep blue muslin behind you
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 4),
    new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.95 }),
  );
  backdrop.position.set(0, 2, 2.4);
  backdrop.rotation.y = Math.PI;
  scene.add(backdrop);

  // Wooden chair (you sit / stand near it)
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.85 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.5), chairMat);
  seat.position.set(0, 0.5, 0.9);
  seat.castShadow = true;
  scene.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.06), chairMat);
  back.position.set(0, 0.85, 1.13);
  back.castShadow = true;
  scene.add(back);
  [
    [-0.22, 0.25, 0.7],
    [0.22, 0.25, 0.7],
    [-0.22, 0.25, 1.1],
    [0.22, 0.25, 1.1],
  ].forEach(([x, y, z]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), chairMat);
    l.position.set(x, y, z);
    scene.add(l);
  });

  // Camera tripod in front, with the camera
  const triMat = new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.5, metalness: 0.5 });
  [
    [-0.25, 0.75, -2.8],
    [0.25, 0.75, -2.8],
    [0, 0.75, -2.55],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.5, 8), triMat);
    leg.position.set(x, y, z);
    if (x !== 0) leg.rotation.z = (x < 0 ? 1 : -1) * 0.12;
    else leg.rotation.x = -0.12;
    leg.castShadow = true;
    scene.add(leg);
  });
  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.3, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x1a1a20, roughness: 0.5, metalness: 0.6 }),
  );
  camBody.position.set(0, 1.55, -2.65);
  camBody.castShadow = true;
  scene.add(camBody);
  // lens
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x0a0a10, roughness: 0.4, metalness: 0.7 }),
  );
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0, 1.55, -2.35);
  scene.add(lens);
  // The red REC tally light — INTERACTABLE (the act of speaking)
  const tally = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xff2030,
      emissive: 0xff2030,
      emissiveIntensity: 2.4,
    }),
  );
  tally.position.set(0.18, 1.66, -2.4);
  tally.userData.kind = "namen";
  tally.userData.label = "Beginnen — vor der Kamera sprechen";
  scene.add(tally);
  // halo around tally
  const tHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.5),
    new THREE.MeshBasicMaterial({ color: 0xff4050, transparent: true, opacity: 0.35 }),
  );
  tHalo.position.set(0.18, 1.66, -2.39);
  scene.add(tHalo);

  // Small table with a glass of water beside the chair
  const tbl = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.04, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.85 }),
  );
  tbl.position.set(-0.85, 0.7, 0.9);
  tbl.castShadow = true;
  scene.add(tbl);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.05, 0.12, 16),
    new THREE.MeshStandardMaterial({
      color: 0xc8d8e8,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.6,
    }),
  );
  glass.position.set(-0.85, 0.79, 0.9);
  scene.add(glass);

  // Door (exit) — far behind, dimly lit
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.3, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.7 }),
  );
  door.position.set(0, 1.15, 4.5);
  scene.add(door);
  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0.0 }),
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.02, 3.6);
  scene.add(threshold);

  // Dim particles — like very fine motes in studio air
  const dustCount = 200;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 5;
    dustPos[i * 3 + 1] = Math.random() * 3;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xc8c0b0,
      size: 0.018,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  return {
    spawn: new THREE.Vector3(0, 1.65, 1.6),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -2.6, maxX: 2.6, minZ: -2.0, maxZ: 4.0 },
    slow: true,
    interactables: [
      {
        kind: "namen",
        object: tally,
        onInteract: () => ({
          id: "namen",
          lines: [
            "Die Interviewerin nickt dir zu. Das rote Licht der Kamera leuchtet ruhig. Es blinkt nicht. Es wartet.",
            "Sie sagt: \"Wenn Sie können — sagen Sie die Namen. Ihre Eltern. Ihre Geschwister. Wen Sie mit sich tragen.\"",
            "Du hast die Namen jeden Morgen gedacht, fünfzig Jahre lang. Aber laut, vor einem Apparat, der sie aufnimmt — das ist etwas anderes.",
          ],
          choices: [
            { label: "Die Namen sprechen — laut, langsam, für das Band", value: "nennen" },
            { label: "Schweigen — manche Dinge gehören dir allein", value: "schweigen" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, 3.6),
      radius: 1.2,
      ready: (s) => s.namen !== null,
    },
    tick: (_dt, t) => {
      // tally light pulses faintly
      const i = 2.2 + Math.sin(t * 0.004) * 0.4;
      (tally.material as THREE.MeshStandardMaterial).emissiveIntensity = i;
      (tHalo.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(t * 0.004) * 0.1;
      // key light very subtle breath
      key.intensity = 3.7 + Math.sin(t * 0.0007) * 0.15;
      const arr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let n = 0; n < dustCount; n++) {
        let y = arr.getY(n);
        y += 0.00025 + Math.sin((t + n * 17) * 0.0008) * 0.00015;
        if (y > 3) y = 0;
        arr.setY(n, y);
      }
      arr.needsUpdate = true;
      if (state.namen !== null) {
        (threshold.material as THREE.MeshBasicMaterial).opacity =
          0.18 + Math.sin(t * 0.003) * 0.05;
      }
    },
  };
}

// ── 4.10 Gedenkstätte — memorial site, today, in the rain ─────────────────
function buildGedenk(scene: THREE.Scene, state: GameState): Built {
  scene.background = new THREE.Color(0x6a7078);
  scene.fog = new THREE.FogExp2(0x7a8088, 0.045);

  scene.add(new THREE.AmbientLight(0xb0b8c0, 1.80));
  scene.add(new THREE.HemisphereLight(0xc8d0d8, 0x3a4038, 1.76));

  // Pale overcast "sun"
  const sun = new THREE.DirectionalLight(0xd8dce0, 0.85);
  sun.position.set(4, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  scene.add(sun);

  // Gravel path
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x6a665c, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), gravelMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Path of darker stones leading forward
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x4a4640, roughness: 1 });
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 30), pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.005, -8);
  path.receiveShadow = true;
  scene.add(path);

  // Concrete memorial steles in a grid (Berlin-style, simplified)
  const steleMat = new THREE.MeshStandardMaterial({ color: 0x4a4a4e, roughness: 0.85 });
  const grid: THREE.Mesh[] = [];
  for (let gz = -10; gz <= -2; gz += 2) {
    for (let gx = -10; gx <= 10; gx += 2) {
      if (Math.abs(gx) < 1.4) continue; // leave path
      const h = 0.4 + Math.random() * 2.0;
      const s2 = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, h, 1.6),
        steleMat,
      );
      s2.position.set(gx, h / 2, gz);
      s2.castShadow = true;
      s2.receiveShadow = true;
      scene.add(s2);
      grid.push(s2);
    }
  }

  // The big memorial stone at the end of the path — INTERACTABLE
  const memStone = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.4, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0x2a2820,
      roughness: 0.7,
      emissive: 0x1a1810,
      emissiveIntensity: 0.4,
    }),
  );
  memStone.position.set(0, 0.7, -14);
  memStone.castShadow = true;
  memStone.receiveShadow = true;
  memStone.userData.kind = "stein";
  memStone.userData.label = "Den Kiesel ablegen";
  scene.add(memStone);
  // soft halo on the top
  const topGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.7),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.18 }),
  );
  topGlow.rotation.x = -Math.PI / 2;
  topGlow.position.set(0, 1.42, -14);
  scene.add(topGlow);

  // Small pebbles already left by previous visitors on top of the stone
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.04 + Math.random() * 0.02, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95 }),
    );
    p.position.set(
      (Math.random() - 0.5) * 2.0,
      1.42 + Math.random() * 0.02,
      -14 + (Math.random() - 0.5) * 0.4,
    );
    p.castShadow = true;
    scene.add(p);
  }

  // Distant tree line / wall
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x2a3028, roughness: 1 });
  for (let i = -12; i <= 12; i++) {
    const tree = new THREE.Mesh(
      new THREE.ConeGeometry(0.9 + Math.random() * 0.4, 3 + Math.random() * 2, 8),
      treeMat,
    );
    tree.position.set(i * 2.6 + (Math.random() - 0.5), 2 + Math.random(), -25 - Math.random() * 4);
    tree.castShadow = true;
    scene.add(tree);
  }

  // Light drizzle
  const rainCount = 700;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 40;
    rainPos[i * 3 + 1] = Math.random() * 14;
    rainPos[i * 3 + 2] = -8 - Math.random() * 25;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      color: 0xb0b8c0,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  scene.add(rain);

  // Mist between the steles
  const mistCount = 380;
  const mistPos = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    mistPos[i * 3] = (Math.random() - 0.5) * 24;
    mistPos[i * 3 + 1] = Math.random() * 2.2;
    mistPos[i * 3 + 2] = -2 - Math.random() * 22;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute("position", new THREE.BufferAttribute(mistPos, 3));
  const mist = new THREE.Points(
    mistGeo,
    new THREE.PointsMaterial({
      color: 0xc8d0d8,
      size: 0.22,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  scene.add(mist);

  return {
    spawn: new THREE.Vector3(0, 1.65, 3.5),
    spawnYaw: Math.PI,
    eyeHeight: 1.65,
    bounds: { minX: -10, maxX: 10, minZ: -15, maxZ: 5 },
    slow: true,
    interactables: [
      {
        kind: "stein",
        object: memStone,
        onInteract: () => ({
          id: "stein",
          lines: [
            "Der Stein ist nass vom Nieselregen. Auf der Oberseite liegen schon andere Kiesel — kleine, dunkle, manche moosig. Jeder steht für jemanden, der gekommen ist.",
            "In deiner Hand: dein Kiesel. Du hast ihn auf dem Parkplatz aufgehoben. Er passt genau in deine Faust.",
            "Du bist die Letzte deiner Familie. Wenn du ihn ablegst, weiß für einen Augenblick irgendwer, dass es sie gegeben hat.",
          ],
          choices: [
            { label: "Den Kiesel auf den Stein legen", value: "legen" },
            { label: "Den Kiesel in der Tasche behalten", value: "behalten" },
          ],
        }),
      },
    ],
    exitTrigger: {
      position: new THREE.Vector3(0, 1.65, -13),
      radius: 1.4,
      ready: (s) => s.stein !== null,
    },
    tick: (_dt, t) => {
      const arr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rainCount; i++) {
        let y = arr.getY(i);
        y -= 0.18;
        if (y < 0) y = 12 + Math.random() * 2;
        arr.setY(i, y);
      }
      arr.needsUpdate = true;
      const marr = mistGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < mistCount; i++) {
        let x = marr.getX(i);
        x += 0.008;
        if (x > 12) x = -12;
        marr.setX(i, x);
      }
      marr.needsUpdate = true;
      (topGlow.material as THREE.MeshBasicMaterial).opacity =
        0.16 + Math.sin(t * 0.0025) * 0.06;
      if (state.stein === "legen") {
        (memStone.material as THREE.MeshStandardMaterial).emissiveIntensity =
          0.7 + Math.sin(t * 0.003) * 0.15;
      }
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

      if (chapter === "brooklyn") {
        // warm apartment hum + distant Yiddish radio (very muffled voice-like tones)
        d1.frequency.value = 96;
        d2.frequency.value = 144;
        dGain.gain.value = 0.05;
        filter.frequency.value = 520;
        noiseGain.gain.value = 0.035;

        const radioTone = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "triangle";
          o.frequency.value = 280 + Math.random() * 320;
          const g = c.createGain();
          g.gain.value = 0;
          const lp = c.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 900;
          o.connect(lp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.018, now + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4 + Math.random() * 0.5);
          o.frequency.exponentialRampToValueAtTime(180 + Math.random() * 200, now + 0.5);
          o.start(now);
          o.stop(now + 1.0);
        };
        const t = window.setInterval(() => {
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) window.setTimeout(radioTone, i * (280 + Math.random() * 160));
        }, 2400);
        stoppers.push(() => window.clearInterval(t));
      } else if (chapter === "klasse") {
        // fluorescent hum + faint chair scrape, pencil
        d1.frequency.value = 100; // ~mains-ish
        d2.frequency.value = 150;
        dGain.gain.value = 0.055;
        filter.frequency.value = 720;
        noiseGain.gain.value = 0.03;

        const shuffle = () => {
          if (!ctx) return;
          const n = c.createBufferSource();
          n.buffer = noiseBuf;
          const g = c.createGain();
          g.gain.value = 0;
          const bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1400 + Math.random() * 600;
          bp.Q.value = 1.4;
          n.connect(bp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.04, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          n.start(now);
          n.stop(now + 0.25);
        };
        const t = window.setInterval(() => {
          if (Math.random() < 0.7) shuffle();
        }, 3500);
        stoppers.push(() => window.clearInterval(t));
      } else if (chapter === "archiv") {
        // very quiet studio, low room tone + occasional camera servo
        d1.frequency.value = 58;
        d2.frequency.value = 87;
        dGain.gain.value = 0.04;
        filter.frequency.value = 380;
        noiseGain.gain.value = 0.02;

        const servo = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sawtooth";
          o.frequency.value = 220;
          const g = c.createGain();
          g.gain.value = 0;
          const lp = c.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 600;
          o.connect(lp).connect(g).connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.012, now + 0.05);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          o.frequency.exponentialRampToValueAtTime(180, now + 0.3);
          o.start(now);
          o.stop(now + 0.4);
        };
        const t = window.setInterval(() => {
          if (Math.random() < 0.35) servo();
        }, 9000);
        stoppers.push(() => window.clearInterval(t));
      } else {
        // gedenkstätte: rain hiss + distant wind + occasional crow / bell
        d1.frequency.value = 48;
        d2.frequency.value = 70;
        dGain.gain.value = 0.04;
        filter.frequency.value = 1400;
        noiseGain.gain.value = 0.16;

        const bell = () => {
          if (!ctx) return;
          const o = c.createOscillator();
          o.type = "sine";
          o.frequency.value = 320;
          const o2 = c.createOscillator();
          o2.type = "sine";
          o2.frequency.value = 480;
          const g = c.createGain();
          g.gain.value = 0;
          o.connect(g);
          o2.connect(g);
          g.connect(master);
          const now = c.currentTime;
          g.gain.linearRampToValueAtTime(0.05, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
          o.start(now);
          o2.start(now);
          o.stop(now + 4.4);
          o2.stop(now + 4.4);
        };
        const t = window.setInterval(() => {
          if (Math.random() < 0.4) bell();
        }, 22000);
        window.setTimeout(bell, 6000);
        stoppers.push(() => window.clearInterval(t));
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
