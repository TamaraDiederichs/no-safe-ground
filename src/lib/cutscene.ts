// Short in-engine cutscene definitions. The overlay component reads these
// via window events and renders a filmic letterbox above the running scene.
// Every cutscene is 5–10 seconds, skippable with ESC, and never mutates
// gameplay state — it only locks input and dispatches lifecycle events.

import type { AktPreset } from "@/lib/akt-engine";

export type CutsceneAmbience =
  | "street" // distant footsteps, wind, faint voices
  | "raid"   // sirens, shouts, running feet
  | "silence" // near-silence + heartbeat
  | "wind"   // wind, creaking wood
  | "rain"   // rain on stone
  | "memorial"; // low room-tone hush

// A "shot" is one framed, camera-directed beat inside a cinematic.
// We render it in-engine as a composited layer stack on top of the live
// game view: sky wash, distant silhouettes, mid-ground subject, foreground
// vignette + film grain. Every shot has a camera motion intent and a
// framing (wide / medium / close / insert), plus optional caption text
// that appears in the lower third.
export type ShotCam =
  | "dolly-in" | "dolly-out" | "pan-left" | "pan-right"
  | "pull-back" | "push-in" | "crane-up" | "crane-down"
  | "rack-focus" | "hold";
export type ShotFrame = "wide" | "medium" | "close" | "insert";
export type ShotSubject =
  | "family" | "child" | "figure" | "worker" | "soldier"
  | "suitcase" | "candle" | "letter" | "photo" | "toy"
  | "window" | "door" | "chair" | "table" | "memorial-stone"
  | "rooftops" | "street" | "courtyard" | "field" | "ruins"
  | "none";

export type Shot = {
  id: string;
  duration: number;              // ms — 2500–6000 typical
  cam: ShotCam;
  frame: ShotFrame;
  subject: ShotSubject;
  eyebrow?: string;              // small kicker
  caption?: string;              // whispered line, one sentence max
  tint?: string;                 // per-shot colour wash
  vignette?: number;             // 0..1 additional darkness
  fog?: number;                  // 0..1 haze intensity
  focus?: "front" | "back";      // rack focus target
};

export type Cutscene = {
  id: string;
  preset: AktPreset;
  duration: number; // ms, 5000–10000
  eyebrow: string;
  title: string;
  caption: string;
  ambience: CutsceneAmbience;
  tint: string; // css color-mix background wash
  vignette?: number; // 0..1 additional darkness
  fog?: number;      // 0..1 additional atmospheric haze
  // Optional multi-shot cinematic sequence. When present the overlay
  // plays these shots in order with crossfades, and duration is derived
  // from the sum of shot durations.
  shots?: Shot[];
};

// Route-mount ("opening") cutscenes — 1 per act + prolog.
export const OPENING_CUTSCENES: Record<string, Cutscene> = {
  "/story-prolog": {
    id: "opening.prolog",
    preset: "akt1",
    duration: 16000,
    eyebrow: "Prolog · Lodz 1938",
    title: "Ein gewöhnlicher Morgen",
    caption: "Kreide auf Holz. Der Duft von Leim. Draußen ein Wagen, ein Rufen — noch klingt es normal.",
    ambience: "street",
    tint: "rgba(190,140,70,0.22)",
    shots: [
      { id: "s1", duration: 5000, cam: "crane-down", frame: "wide", subject: "rooftops",
        eyebrow: "Lodz · Frühling 1938",
        caption: "Die Stadt wacht auf, wie an jedem anderen Morgen." },
      { id: "s2", duration: 5500, cam: "dolly-in", frame: "medium", subject: "street",
        caption: "Ein Kind rennt vorbei. Ein Rufen aus einem Fenster. Nichts weiter." },
      { id: "s3", duration: 5500, cam: "push-in", frame: "close", subject: "table",
        caption: "Auf dem Tisch: Brot, ein Buch, eine Nadel. Der Tag beginnt." },
    ],
  },
  "/spielen3d": {
    id: "opening.akt1",
    preset: "akt1",
    duration: 17000,
    eyebrow: "Akt I · Werkstatt",
    title: "Bevor alles zerbrach",
    caption: "Die Nähmaschine summt. Vater lächelt kurz. Du wirst dich später an dieses Lächeln erinnern.",
    ambience: "street",
    tint: "rgba(200,150,80,0.20)",
    shots: [
      { id: "s1", duration: 5500, cam: "dolly-in", frame: "wide", subject: "courtyard",
        eyebrow: "Werkstatt",
        caption: "Morgenlicht fällt schräg durch das Hoffenster." },
      { id: "s2", duration: 6000, cam: "pan-right", frame: "medium", subject: "worker",
        caption: "Vater beugt sich über die Nähmaschine. Er lächelt kurz." },
      { id: "s3", duration: 5500, cam: "push-in", frame: "insert", subject: "photo",
        caption: "Ein Foto an der Wand. Ihr, im Sommer." },
    ],
  },
  "/spielen3d-akt2": {
    id: "opening.akt2",
    preset: "akt2",
    duration: 18000,
    eyebrow: "Akt II · Hinterhof",
    title: "Schritte im Treppenhaus",
    caption: "Eine Sirene, weit weg. Dann näher. Türen schließen sich leise, damit niemand sie hört.",
    ambience: "raid",
    tint: "rgba(60,80,110,0.28)",
    vignette: 0.15,
    shots: [
      { id: "s1", duration: 5500, cam: "crane-down", frame: "wide", subject: "courtyard",
        eyebrow: "Hinterhof · später",
        caption: "Über den Dächern hängt kein Rauch — noch nicht.", fog: 0.25 },
      { id: "s2", duration: 6000, cam: "pan-left", frame: "medium", subject: "figure",
        caption: "Eine Frau tritt vom Fenster zurück. Sie zieht den Vorhang.", vignette: 0.2 },
      { id: "s3", duration: 6500, cam: "push-in", frame: "close", subject: "door",
        caption: "Türen schließen sich leise. Damit niemand sie hört.", vignette: 0.3 },
    ],
  },
  "/spielen3d-akt3": {
    id: "opening.akt3",
    preset: "akt3",
    duration: 19000,
    eyebrow: "Akt III · Nach der Asche",
    title: "Es ist still geworden",
    caption: "Kein Läuten. Kein Ruf über den Hof. Nur der Wind, der Papier über die Steine trägt.",
    ambience: "silence",
    tint: "rgba(120,110,100,0.22)",
    vignette: 0.2,
    shots: [
      { id: "s1", duration: 6000, cam: "dolly-in", frame: "wide", subject: "street",
        eyebrow: "Nach den Zügen",
        caption: "Die Straße ist leer. Nicht ruhig — leer.", fog: 0.4, vignette: 0.25 },
      { id: "s2", duration: 6500, cam: "pull-back", frame: "medium", subject: "chair",
        caption: "Ein umgestürzter Stuhl. Sonst nichts.", vignette: 0.3 },
      { id: "s3", duration: 6500, cam: "hold", frame: "insert", subject: "toy",
        caption: "Eine Holzpuppe, halb im Staub. Der Wind bewegt sie nicht.", vignette: 0.35 },
    ],
  },
  "/spielen3d-akt4": {
    id: "opening.akt4",
    preset: "akt4",
    duration: 17000,
    eyebrow: "Akt IV · Gedenkstätte",
    title: "Ein Ort, der bleibt",
    caption: "Stein an Stein. Ein Name, dann noch einer. Regen sammelt sich in den eingemeißelten Buchstaben.",
    ambience: "memorial",
    tint: "rgba(150,140,110,0.18)",
    shots: [
      { id: "s1", duration: 5500, cam: "crane-up", frame: "wide", subject: "memorial-stone",
        eyebrow: "Später · viel später",
        caption: "Der Regen schreibt die Namen noch einmal.", fog: 0.3 },
      { id: "s2", duration: 5500, cam: "push-in", frame: "close", subject: "memorial-stone",
        caption: "Ein Name. Und daneben ein zweiter." },
      { id: "s3", duration: 6000, cam: "pull-back", frame: "medium", subject: "figure",
        caption: "Jemand legt einen Kiesel ab — leise, als wäre es ein Wort." },
    ],
  },
  "/spielen3d-akt5": {
    id: "opening.akt5",
    preset: "akt5",
    duration: 17000,
    eyebrow: "Akt V · Vermächtnis",
    title: "Was du weitergibst",
    caption: "Ein Kiesel in der Tasche eines Enkelkindes. Eine Frage, die niemand mehr stellt — und doch trägt.",
    ambience: "rain",
    tint: "rgba(210,180,130,0.22)",
    shots: [
      { id: "s1", duration: 5500, cam: "pan-right", frame: "wide", subject: "field",
        eyebrow: "Generationen später",
        caption: "Ein Weg durch das Feld, wie er immer da war." },
      { id: "s2", duration: 6000, cam: "push-in", frame: "medium", subject: "child",
        caption: "Ein Kind bleibt stehen. Es fragt nichts — noch nicht." },
      { id: "s3", duration: 5500, cam: "hold", frame: "insert", subject: "letter",
        caption: "In einer Tasche: ein Brief, zusammengefaltet, weich geworden." },
    ],
  },
};

// Ad-hoc cutscene library, triggered by chapter code via triggerCutscene(id).
export const CUTSCENES: Record<string, Cutscene> = {
  "consequence.verhaftung": {
    id: "consequence.verhaftung",
    preset: "akt2",
    duration: 6500,
    eyebrow: "Später erfährst du…",
    title: "Die Nachbarin ist fort",
    caption: "Zwei Männer in Mänteln. Kein Geräusch. Nur ein Stuhl, umgestürzt im Flur.",
    ambience: "silence",
    tint: "rgba(70,60,80,0.32)",
    vignette: 0.25,
  },
  "consequence.versteck": {
    id: "consequence.versteck",
    preset: "akt2",
    duration: 6000,
    eyebrow: "Woanders, gleichzeitig",
    title: "Sie sind entkommen",
    caption: "Ein Fenster steht offen. Vorhang, im Wind. Der Rest ist Stille — diesmal die gute.",
    ambience: "wind",
    tint: "rgba(80,100,130,0.22)",
  },
  "tension.klopfen": {
    id: "tension.klopfen",
    preset: "akt2",
    duration: 5500,
    eyebrow: "",
    title: "Es klopft.",
    caption: "Einmal. Zweimal. Dann Stille, die schwerer wiegt als jedes Wort.",
    ambience: "silence",
    tint: "rgba(30,30,40,0.55)",
    vignette: 0.4,
  },
  "emotion.abschied": {
    id: "emotion.abschied",
    preset: "akt1",
    duration: 7000,
    eyebrow: "",
    title: "Der letzte Blick",
    caption: "Vater legt seine Hand kurz auf deinen Kopf. Er sagt nichts. Es ist alles gesagt.",
    ambience: "wind",
    tint: "rgba(160,120,80,0.28)",
  },
  "nachkrieg.rueckkehr": {
    id: "nachkrieg.rueckkehr",
    preset: "akt4",
    duration: 8000,
    eyebrow: "1946",
    title: "Zurück in einer fremden Stadt",
    caption: "Die Hausnummer stimmt. Der Name am Klingelschild ist ein anderer.",
    ambience: "street",
    tint: "rgba(130,120,110,0.22)",
    vignette: 0.15,
  },
  "transition.akt1_to_akt2": {
    id: "transition.akt1_to_akt2",
    preset: "akt2",
    duration: 10000,
    eyebrow: "Wochen später",
    title: "Die Straßen werden leiser",
    caption: "Auf den Zeitungen: neue Worte. In den Fenstern: weniger Licht. Der Sommer riecht schon nach Herbst.",
    ambience: "wind",
    tint: "rgba(120,110,120,0.20)",
  },
  "transition.akt2_to_akt3": {
    id: "transition.akt2_to_akt3",
    preset: "akt3",
    duration: 11000,
    eyebrow: "Monate vergehen",
    title: "Ein Winter ohne Nachrichten",
    caption: "Ein Koffer im Flur, längst vergessen. Eine Uhr, die keiner mehr aufzieht. Draußen fällt Schnee auf Papier.",
    ambience: "silence",
    tint: "rgba(140,150,170,0.16)",
  },
  "transition.akt3_to_akt4": {
    id: "transition.akt3_to_akt4",
    preset: "akt4",
    duration: 10500,
    eyebrow: "Nach dem Krieg",
    title: "Namen in Stein",
    caption: "Regen sammelt sich in den Buchstaben. Jemand legt einen Kiesel ab — leise, als wäre es ein Wort.",
    ambience: "memorial",
    tint: "rgba(180,175,165,0.16)",
  },
  "transition.akt4_to_akt5": {
    id: "transition.akt4_to_akt5",
    preset: "akt5",
    duration: 10500,
    eyebrow: "Generationen später",
    title: "Was übrig bleibt",
    caption: "Ein Kind fragt nach einem Foto. Eine Großmutter sucht ein Wort und findet Tränen.",
    ambience: "rain",
    tint: "rgba(210,190,150,0.18)",
  },
};

// ── Chapter openings & endings ────────────────────────────────────────
// Multi-shot in-engine cinematics that top-and-tail each narrative
// chapter. Fired by kapitel/$id via triggerCutscene("chapter.<n>.open"|"close").
// Openings run 15–25s, endings 10–20s. Every shot is composited from the
// same silhouette/subject layer stack the overlay renders, so nothing
// leaves the game world.
export const CHAPTER_CINEMATICS: Record<string, Cutscene> = {
  "chapter.1.open": {
    id: "chapter.1.open", preset: "akt1", duration: 18000,
    eyebrow: "Kapitel I", title: "Ein gewöhnliches Leben",
    caption: "Morgenlicht. Stimmen. Der Tag beginnt.",
    ambience: "street", tint: "rgba(210,170,100,0.20)",
    shots: [
      { id: "a", duration: 6000, cam: "crane-down", frame: "wide", subject: "rooftops",
        eyebrow: "Lodz · 1938", caption: "Morgen. Über den Dächern liegt Wärme." },
      { id: "b", duration: 6000, cam: "pan-right", frame: "medium", subject: "street",
        caption: "Kinder rennen. Ein Bäcker öffnet den Laden." },
      { id: "c", duration: 6000, cam: "push-in", frame: "close", subject: "family",
        caption: "Am Tisch: das übliche Frühstück, das übliche Lachen." },
    ],
  },
  "chapter.1.close": {
    id: "chapter.1.close", preset: "akt1", duration: 12000,
    eyebrow: "Kapitelende", title: "Etwas verschiebt sich",
    caption: "Ein leises Wort. Ein Blick, zu lang.",
    ambience: "wind", tint: "rgba(170,140,100,0.24)", vignette: 0.15,
    shots: [
      { id: "a", duration: 6000, cam: "hold", frame: "medium", subject: "window",
        caption: "Ein Vorhang bewegt sich. Draußen: ein Plakat, das gestern nicht dort hing." },
      { id: "b", duration: 6000, cam: "push-in", frame: "insert", subject: "letter",
        caption: "Ein Brief liegt ungeöffnet auf dem Tisch." },
    ],
  },
  "chapter.2.open": {
    id: "chapter.2.open", preset: "akt1", duration: 17000,
    eyebrow: "Kapitel II", title: "Erste Risse",
    caption: "Blicke werden vorsichtiger.",
    ambience: "street", tint: "rgba(160,140,110,0.22)", vignette: 0.1,
    shots: [
      { id: "a", duration: 5500, cam: "pan-left", frame: "wide", subject: "street",
        eyebrow: "Wochen später", caption: "Die Straße ist voller — und doch stiller." },
      { id: "b", duration: 6000, cam: "dolly-in", frame: "medium", subject: "figure",
        caption: "Jemand wechselt die Straßenseite. Es ist kein Zufall mehr." },
      { id: "c", duration: 5500, cam: "push-in", frame: "close", subject: "photo",
        caption: "Zu Hause: ein Foto wird umgedreht." },
    ],
  },
  "chapter.2.close": {
    id: "chapter.2.close", preset: "akt2", duration: 12000,
    eyebrow: "Kapitelende", title: "Die Welt wird enger",
    caption: "Was noch normal wirkt, ist es nicht mehr.",
    ambience: "silence", tint: "rgba(90,90,110,0.28)", vignette: 0.25,
    shots: [
      { id: "a", duration: 6000, cam: "hold", frame: "medium", subject: "door",
        caption: "An der Tür: ein Schild, das gestern nicht dort hing." },
      { id: "b", duration: 6000, cam: "pull-back", frame: "wide", subject: "courtyard",
        caption: "Der Hof leert sich schneller als sonst." },
    ],
  },
  "chapter.3.open": {
    id: "chapter.3.open", preset: "akt2", duration: 18000,
    eyebrow: "Kapitel III", title: "Isolation",
    caption: "Graue Himmel. Uniformen. Weniger Worte.",
    ambience: "wind", tint: "rgba(90,100,120,0.26)", vignette: 0.2, fog: 0.35,
    shots: [
      { id: "a", duration: 6000, cam: "crane-down", frame: "wide", subject: "street",
        eyebrow: "Herbst", caption: "Die Stadt wirkt kälter, obwohl der Sommer erst ging.", fog: 0.4 },
      { id: "b", duration: 6000, cam: "pan-right", frame: "medium", subject: "soldier",
        caption: "Eine Patrouille zieht vorbei. Niemand hebt den Blick." },
      { id: "c", duration: 6000, cam: "push-in", frame: "close", subject: "window",
        caption: "Hinter dem Fenster: jemand, der lange nicht mehr hinausgeht." },
    ],
  },
  "chapter.3.close": {
    id: "chapter.3.close", preset: "akt2", duration: 12000,
    eyebrow: "Kapitelende", title: "Der Koffer steht bereit",
    caption: "Man weiß nie, ob heute Nacht.",
    ambience: "silence", tint: "rgba(70,70,90,0.32)", vignette: 0.3,
    shots: [
      { id: "a", duration: 6000, cam: "push-in", frame: "insert", subject: "suitcase",
        caption: "Ein Koffer, gepackt seit Tagen." },
      { id: "b", duration: 6000, cam: "hold", frame: "close", subject: "candle",
        caption: "Eine Kerze, die niemand mehr anzündet." },
    ],
  },
  "chapter.4.open": {
    id: "chapter.4.open", preset: "akt2", duration: 17000,
    eyebrow: "Kapitel IV", title: "Die Nacht",
    caption: "Schritte im Treppenhaus.",
    ambience: "raid", tint: "rgba(50,60,90,0.34)", vignette: 0.3,
    shots: [
      { id: "a", duration: 5500, cam: "crane-down", frame: "wide", subject: "rooftops",
        eyebrow: "Später — spät", caption: "Weit weg eine Sirene. Dann näher.", fog: 0.4 },
      { id: "b", duration: 6000, cam: "dolly-in", frame: "medium", subject: "figure",
        caption: "Ein Kind, das nicht schläft. Es hält die Decke fest." },
      { id: "c", duration: 5500, cam: "hold", frame: "insert", subject: "door",
        caption: "Es klopft. Einmal. Zweimal." },
    ],
  },
  "chapter.4.close": {
    id: "chapter.4.close", preset: "akt3", duration: 12000,
    eyebrow: "Kapitelende", title: "Was übrig bleibt",
    caption: "Ein Zimmer, plötzlich zu groß.",
    ambience: "silence", tint: "rgba(90,90,100,0.30)", vignette: 0.35,
    shots: [
      { id: "a", duration: 6000, cam: "pull-back", frame: "medium", subject: "chair",
        caption: "Ein Stuhl, umgestürzt. Sonst nichts." },
      { id: "b", duration: 6000, cam: "hold", frame: "insert", subject: "toy",
        caption: "Eine Puppe am Boden. Niemand hebt sie auf." },
    ],
  },
  "chapter.5.open": {
    id: "chapter.5.open", preset: "akt3", duration: 18000,
    eyebrow: "Kapitel V", title: "Die langen Jahre",
    caption: "Winter, dann wieder Winter.",
    ambience: "silence", tint: "rgba(140,140,150,0.20)", fog: 0.3,
    shots: [
      { id: "a", duration: 6000, cam: "pan-left", frame: "wide", subject: "field",
        caption: "Ein Weg, ein Feld, kein Ende." },
      { id: "b", duration: 6000, cam: "push-in", frame: "medium", subject: "worker",
        caption: "Hände, die nicht mehr aufhören zu arbeiten." },
      { id: "c", duration: 6000, cam: "hold", frame: "close", subject: "letter",
        caption: "Ein Brief, geschrieben und nie abgeschickt." },
    ],
  },
  "chapter.5.close": {
    id: "chapter.5.close", preset: "akt3", duration: 12000,
    eyebrow: "Kapitelende", title: "Etwas neigt sich",
    caption: "Am Horizont: eine andere Farbe.",
    ambience: "wind", tint: "rgba(150,140,120,0.22)",
    shots: [
      { id: "a", duration: 6000, cam: "crane-up", frame: "wide", subject: "rooftops",
        caption: "Rauch am Rand des Himmels — nicht mehr nur einer." },
      { id: "b", duration: 6000, cam: "hold", frame: "insert", subject: "candle",
        caption: "Eine Kerze, wieder angezündet." },
    ],
  },
  "chapter.6.open": {
    id: "chapter.6.open", preset: "akt3", duration: 18000,
    eyebrow: "Kapitel VI", title: "Nach dem Feuer",
    caption: "Trümmer. Rauch. Stille.",
    ambience: "silence", tint: "rgba(120,110,105,0.24)", vignette: 0.25, fog: 0.5,
    shots: [
      { id: "a", duration: 6000, cam: "crane-down", frame: "wide", subject: "ruins",
        eyebrow: "Frühling, ohne Datum", caption: "Wo ein Haus stand, steht jetzt eine Wand.", fog: 0.55 },
      { id: "b", duration: 6000, cam: "dolly-in", frame: "medium", subject: "figure",
        caption: "Jemand geht vorbei. Erschöpft, aber aufrecht." },
      { id: "c", duration: 6000, cam: "push-in", frame: "insert", subject: "photo",
        caption: "Ein Foto im Schutt. Niemand nimmt es mit." },
    ],
  },
  "chapter.6.close": {
    id: "chapter.6.close", preset: "akt4", duration: 12000,
    eyebrow: "Kapitelende", title: "Man beginnt zu zählen",
    caption: "Namen. Steine. Tage.",
    ambience: "memorial", tint: "rgba(150,140,120,0.20)",
    shots: [
      { id: "a", duration: 6000, cam: "pan-right", frame: "medium", subject: "memorial-stone",
        caption: "Der erste Stein. Der zweite. Der zehnte." },
      { id: "b", duration: 6000, cam: "hold", frame: "wide", subject: "field",
        caption: "Der Himmel bleibt gleich. Alles andere nicht." },
    ],
  },
  "chapter.7.open": {
    id: "chapter.7.open", preset: "akt4", duration: 17000,
    eyebrow: "Kapitel VII", title: "Rückkehr",
    caption: "Die Hausnummer stimmt. Der Name nicht.",
    ambience: "street", tint: "rgba(140,130,120,0.22)", vignette: 0.15,
    shots: [
      { id: "a", duration: 5500, cam: "pan-right", frame: "wide", subject: "street",
        eyebrow: "1946", caption: "Die Straße kennt einen. Man sie selbst nicht mehr." },
      { id: "b", duration: 6000, cam: "push-in", frame: "close", subject: "door",
        caption: "Am Klingelschild ein anderer Name." },
      { id: "c", duration: 5500, cam: "hold", frame: "insert", subject: "letter",
        caption: "Aus der Tasche fällt ein Zettel. Man hebt ihn wieder auf." },
    ],
  },
  "chapter.7.close": {
    id: "chapter.7.close", preset: "akt4", duration: 12000,
    eyebrow: "Kapitelende", title: "Etwas bleibt",
    caption: "Erinnerung, die trägt.",
    ambience: "memorial", tint: "rgba(160,150,130,0.20)",
    shots: [
      { id: "a", duration: 6000, cam: "push-in", frame: "insert", subject: "photo",
        caption: "Ein Foto, das jemand aufhebt." },
      { id: "b", duration: 6000, cam: "crane-up", frame: "wide", subject: "memorial-stone",
        caption: "Ein Ort, den man wieder betreten kann." },
    ],
  },
  "chapter.8.open": {
    id: "chapter.8.open", preset: "akt5", duration: 17000,
    eyebrow: "Kapitel VIII", title: "Weitergeben",
    caption: "Was du hierlässt, ist nicht Papier.",
    ambience: "rain", tint: "rgba(200,180,140,0.20)",
    shots: [
      { id: "a", duration: 5500, cam: "pan-right", frame: "wide", subject: "field",
        eyebrow: "Heute", caption: "Der Weg ist derselbe. Wer geht, ein anderer." },
      { id: "b", duration: 6000, cam: "dolly-in", frame: "medium", subject: "child",
        caption: "Ein Kind fragt etwas Leises." },
      { id: "c", duration: 5500, cam: "push-in", frame: "close", subject: "photo",
        caption: "Auf einem alten Foto: dein Gesicht, jünger." },
    ],
  },
  "chapter.8.close": {
    id: "chapter.8.close", preset: "akt5", duration: 14000,
    eyebrow: "Kapitelende", title: "Was du weitergibst",
    caption: "Ein Wort. Ein Blick. Ein Kiesel.",
    ambience: "rain", tint: "rgba(210,190,150,0.20)",
    shots: [
      { id: "a", duration: 7000, cam: "pull-back", frame: "wide", subject: "memorial-stone",
        caption: "Ein Kiesel wird abgelegt — leise, als wäre es ein Wort." },
      { id: "b", duration: 7000, cam: "crane-up", frame: "wide", subject: "rooftops",
        caption: "Der Himmel bleibt. Der Rest liegt bei denen, die weitergehen." },
    ],
  },
};

// Fire a cutscene from anywhere in the app.
export function triggerCutscene(id: string): void {
  if (typeof window === "undefined") return;
  const cs = CUTSCENES[id] ?? OPENING_CUTSCENES[id] ?? CHAPTER_CINEMATICS[id];
  if (!cs) return;
  window.dispatchEvent(new CustomEvent("nsg:cutscene", { detail: cs }));
}

// Session guard — an opening cutscene should play once per route entry,
// not on every re-render / HMR.
export function shouldPlayOpening(pathname: string): Cutscene | null {
  if (typeof window === "undefined") return null;
  const cs = OPENING_CUTSCENES[pathname];
  if (!cs) return null;
  const key = `nsg.cutscene.seen.${cs.id}`;
  try {
    if (window.sessionStorage.getItem(key)) return null;
    window.sessionStorage.setItem(key, "1");
  } catch { /* ignore */ }
  return cs;
}