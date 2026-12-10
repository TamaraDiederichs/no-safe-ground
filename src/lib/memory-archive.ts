// Memory Archive — collectible memory-object catalog + persistence.
// Objects are grouped by act and category. Collection state lives in
// localStorage so it survives reloads and cross-act play.

export type MemoryCategory = "photo" | "letter" | "diary" | "drawing";

export type MemoryObject = {
  id: string;
  akt: "akt1" | "akt2" | "akt3" | "akt4" | "akt5";
  category: MemoryCategory;
  title: string;
  year?: string;
  author?: string;
  short: string;
  body: string;
  unlocksHint?: string;
};

export const MEMORY_CATALOG: MemoryObject[] = [
  { id: "photo.familie-1936", akt: "akt1", category: "photo",
    title: "Familienfoto, Sommer 1936", year: "1936", author: "Studio Reichmann, Łódź",
    short: "Vier Gesichter im Studio-Licht. Alle lächeln.",
    body: "Auf der Rückseite steht in blauer Tinte: „Für später, wenn wir uns fragen, wie es damals war.\" Der Fotograf hat einen Ventilator laufen lassen; man sieht es an Mutters Haar.",
    unlocksHint: "Vater erwähnt später den Nachmittag beim Fotografen." },
  { id: "letter.onkel-warschau", akt: "akt1", category: "letter",
    title: "Brief von Onkel Awrom, Warschau", year: "März 1938", author: "Awrom Lewin",
    short: "„Kommt uns besuchen, solange es noch geht.\"",
    body: "Meine Lieben, wir haben lange nicht geschrieben. Hier wird die Luft dünn — man hört Dinge, man sieht Dinge. Bringt die Kinder, kommt für ein paar Wochen. Chana hat Kirschkuchen gebacken, ich verspreche es. Awrom." },
  { id: "drawing.werkstatt", akt: "akt1", category: "drawing",
    title: "Zeichnung: die Nähmaschine", year: "ca. 1937",
    short: "Kinderhand, Bleistift auf Rechnungspapier.",
    body: "Die Singer-Maschine, in kräftigen, schiefen Strichen. Daneben ein Strichmännchen mit Hut — Vater. Ein Herz, so klein, dass man es fast übersieht." },
  { id: "diary.montag", akt: "akt1", category: "diary",
    title: "Tagebuch: Montag", year: "1938",
    short: "„Heute war noch nichts anders.\"",
    body: "Heute war noch nichts anders. Die Straßenbahn kam pünktlich, Frau Kaminska hat gegrüßt, in der Bäckerei roch es nach Zwiebeln. Ich schreibe das auf, damit ich mich später daran erinnere, dass es Tage gab wie diesen." },

  { id: "letter.abschied-vater", akt: "akt2", category: "letter",
    title: "Zettel, unter der Tür", author: "Vater",
    short: "Fünf Zeilen. Keine Anrede.",
    body: "Wir haben keine Zeit für Sätze. Nimm den kleinen Koffer, nicht den großen. Vergiss die Papiere nicht. Wenn du diesen Zettel liest, bin ich schon fort. Zünde ihn an, wenn du kannst.",
    unlocksHint: "Neuer Dialog: die Mutter erklärt, warum sie geblieben ist." },
  { id: "photo.geschwister", akt: "akt2", category: "photo",
    title: "Geschwisterfoto, zerknittert",
    short: "Zwei Kinder, ein Apfel, ein Sommer.",
    body: "Der Rand ist abgerissen, ein Name fehlt. Auf der Rückseite eine Adresse: Ulica Piotrkowska 74. Dort steht heute ein anderes Haus." },
  { id: "diary.unter-dielen", akt: "akt2", category: "diary",
    title: "Tagebuch: unter den Dielen",
    short: "„Man zählt nicht mehr Stunden. Man zählt Atemzüge.\"",
    body: "Man zählt nicht mehr Stunden. Man zählt Atemzüge. Über mir gehen Stiefel, immer wieder. Ich denke an das Brot in der Schürze meiner Mutter und daran, wie warm ihr Rücken war." },
  { id: "drawing.fenster", akt: "akt2", category: "drawing",
    title: "Zeichnung: das Fenster",
    short: "Ein Vorhang, ein Vogel, ein Riss im Glas.",
    body: "Mit Kohle, in dünnen Strichen. Wer immer das gezeichnet hat, saß tagelang am selben Fenster. Der Vogel kommt in der Zeichnung viermal vor." },

  { id: "letter.dp-camp", akt: "akt3", category: "letter",
    title: "Brief aus dem DP-Camp", year: "1946",
    short: "„Ich schreibe unter meinem alten Namen. Es fühlt sich fremd an.\"",
    body: "Man hat mir eine Decke gegeben und ein Formular. Sie fragen nach Angehörigen. Ich schreibe drei Namen und weiß, dass zwei davon nicht mehr antworten werden. Vielleicht der dritte." },
  { id: "photo.rueckkehr", akt: "akt3", category: "photo",
    title: "Foto: Hausnummer 27", year: "1946",
    short: "Die Nummer stimmt. Das Klingelschild nicht.",
    body: "Ich stand eine Stunde davor. Eine Frau schaute aus dem Fenster, dann zog sie den Vorhang zu. Ich habe nicht geklingelt.",
    unlocksHint: "Neue Erinnerung: die Nachbarin, die geblieben ist." },
  { id: "diary.brooklyn-visum", akt: "akt3", category: "diary",
    title: "Tagebuch: Brooklyn-Visum",
    short: "„Ein Stempel. Ein neues Alphabet.\"",
    body: "Ein Stempel. Ein neues Alphabet. Sie sagen ‚welcome‘ und meinen es nicht böse. Ich lächle zurück und übe das Wort, bis es aussieht wie meins." },

  { id: "letter.schueler", akt: "akt4", category: "letter",
    title: "Brief einer Schülerin, München", year: "1978",
    short: "„Meine Großeltern haben nie über diese Zeit gesprochen.\"",
    body: "Sehr geehrte Frau —, meine Großeltern haben nie über diese Zeit gesprochen. Ich habe Sie sprechen gehört und danach zwei Nächte nicht geschlafen. Ich glaube, ich musste es hören." },
  { id: "photo.enkelkind", akt: "akt4", category: "photo",
    title: "Foto: Enkelkind im Garten", year: "1985",
    short: "Ein Kind, ein Apfel, ein Sommer.",
    body: "Auf der Rückseite steht: „Sie hat dein Lachen.\"" },
  { id: "diary.archiv-1995", akt: "akt4", category: "diary",
    title: "Tagebuch: nach dem Interview", year: "1995",
    short: "„Ich habe alle Namen gesagt. Es war schwer, aber richtig.\"",
    body: "Zwei Stunden Kamera. Am Ende hat der junge Mann geweint, nicht ich. Ich habe alle Namen gesagt. Es war schwer, aber richtig. Manche Namen sagt sonst niemand mehr." },

  { id: "drawing.enkelin", akt: "akt5", category: "drawing",
    title: "Zeichnung der Enkelin",
    short: "„Meine Oma und ich am Meer.\"",
    body: "In Buntstift. Zwei Figuren, Hand in Hand, ein Kiesel in der Hand der Kleineren. Über beiden ein sehr großer, gelber Punkt: die Sonne." },
  { id: "letter.urgrossmutter", akt: "akt5", category: "letter",
    title: "Brief an die Urgroßmutter, ungesendet",
    short: "„Du hättest sie geliebt.\"",
    body: "Liebe Ur-Oma, ich weiß nicht, wohin ich diesen Brief schicken soll. Aber ich habe dein Foto auf meinen Schreibtisch gestellt. Meine Tochter fragt nach dir. Sie ist sieben. Sie hat deine Augen." },
  { id: "diary.stein", akt: "akt5", category: "diary",
    title: "Tagebuch: der Kiesel",
    short: "„Ich habe ihn aus Auschwitz mitgebracht. Er wiegt fast nichts.\"",
    body: "Er wiegt fast nichts, und doch trage ich ihn seit dreißig Jahren mit mir. Wenn ich sterbe, soll ihn meine Enkelin bekommen. Sie wird wissen, wohin damit." },
];

const KEY = "nsg.memory.collected.v1";

export function loadCollected(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch { return new Set(); }
}

function saveCollected(set: Set<string>) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(KEY, JSON.stringify([...set])); } catch { /* ignore */ }
}

export function isCollected(id: string): boolean {
  return loadCollected().has(id);
}

export function collectMemory(id: string): MemoryObject | null {
  const obj = MEMORY_CATALOG.find((m) => m.id === id);
  if (!obj) return null;
  const set = loadCollected();
  if (set.has(id)) return null;
  set.add(id);
  saveCollected(set);
  if (typeof window !== "undefined") {
    try { window.dispatchEvent(new CustomEvent("nsg:memory-collected", { detail: obj })); } catch { /* ignore */ }
  }
  return obj;
}

export function grantAktMemories(akt: MemoryObject["akt"]): MemoryObject[] {
  const added: MemoryObject[] = [];
  for (const m of MEMORY_CATALOG.filter((x) => x.akt === akt)) {
    const r = collectMemory(m.id);
    if (r) added.push(r);
  }
  return added;
}

export function resetArchive() {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export const CATEGORY_LABEL: Record<MemoryCategory, string> = {
  photo: "Fotografie",
  letter: "Brief",
  diary: "Tagebuchseite",
  drawing: "Zeichnung",
};
