// Chapter-based narrative engine — 8 chapters covering ordinary life to aftermath.
// Pure data + a tiny state layer. No gameplay judgement, no scores.

export type Choice = {
  id: string;
  label: string;
  reflection: string;
  sets?: Record<string, string | boolean | number>;
  requires?: (flags: Flags) => boolean;
  echoesIn?: string;
};

export type Beat = {
  id: string;
  kind: "narration" | "dialogue" | "environment" | "decision" | "memory";
  speaker?: string;
  text: string;
  choices?: Choice[];
  memoryId?: string;
  envDetail?: string;
};

export type Character = {
  id: string; name: string; role: string; age?: string;
  bio: string; fears: string; hopes: string; firstSeen: string;
};

export type Chapter = {
  id: string; number: number; title: string; subtitle: string;
  year: string; place: string; theme: string; mechanic: string;
  historicalContext: string; beats: Beat[];
};

export type Flags = Record<string, string | boolean | number>;

export const CHARACTERS: Character[] = [
  { id: "protag", name: "Hanna Lewin", role: "Protagonistin", age: "14 zu Beginn",
    bio: "Wächst in Łódź auf, spielt Klavier, liest zu viel, streitet mit ihrem Bruder über Kleinigkeiten.",
    fears: "Dass sie vergisst, wie Mutter geklungen hat.",
    hopes: "Einmal Ärztin werden. Später: einmal wieder frei atmen.", firstSeen: "ch1" },
  { id: "vater", name: "Jakub Lewin", role: "Vater", age: "43",
    bio: "Schneider mit einer kleinen Werkstatt am Piotrkowska. Ruhig, methodisch.",
    fears: "Seine Familie nicht schützen zu können.",
    hopes: "Dass die Kinder studieren dürfen.", firstSeen: "ch1" },
  { id: "mutter", name: "Estera Lewin", role: "Mutter", age: "39",
    bio: "Grundschullehrerin, spielt Klavier. Kennt jeden Nachbarn beim Vornamen.",
    fears: "Die Kinder zu verlieren.", hopes: "Dass Musik im Haus bleibt.", firstSeen: "ch1" },
  { id: "bruder", name: "Dawid Lewin", role: "Bruder", age: "11",
    bio: "Zeichnet ständig. Ist frech zu Hanna, teilt heimlich Süßigkeiten.",
    fears: "Alleingelassen zu werden.", hopes: "Ein eigenes Fahrrad.", firstSeen: "ch1" },
  { id: "marta", name: "Marta Kaminska", role: "Beste Freundin", age: "14",
    bio: "Polnisch-katholisch, wohnt zwei Häuser weiter. Teilt seit Jahren jeden Schulweg.",
    fears: "Falsches zu sagen und Hanna zu verletzen.",
    hopes: "Dass sich nichts ändert.", firstSeen: "ch1" },
  { id: "onkel", name: "Onkel Awrom", role: "Onkel aus Warschau", age: "50",
    bio: "Warmherzig, laut, backt schlecht. Schreibt Briefe, die immer zu spät kommen.",
    fears: "Nichts mehr tun zu können.", hopes: "Alle einmal in einem Raum zu haben.", firstSeen: "ch1" },
  { id: "nachbarin", name: "Frau Nowak", role: "Nachbarin", age: "60",
    bio: "Witwe, hütet Katzen, hört Radio. Beobachtet mehr, als sie sagt.",
    fears: "Für ihre Meinung bestraft zu werden.",
    hopes: "Dass irgendwer sie um Hilfe bittet.", firstSeen: "ch2" },
  { id: "lehrer", name: "Herr Adler", role: "Klavierlehrer", age: "55",
    bio: "Streng, verschmitzt, spielt Chopin auswendig. Verliert seine Stelle im Frühjahr 1939.",
    fears: "Nicht mehr gebraucht zu werden.",
    hopes: "Dass jemand nach ihm fragt.", firstSeen: "ch1" },
];

export const CHAPTERS: Chapter[] = [
  {
    id: "ch1", number: 1, title: "Ein gewöhnlicher Sommer",
    subtitle: "Łódź, Juli 1938 · Ordinary Life",
    year: "1938", place: "Łódź, Wohnung der Familie Lewin",
    theme: "Bindung aufbauen: Alltag, Musik, kleine Streitereien.",
    mechanic: "Freies Erkunden von Räumen; Gespräche starten.",
    historicalContext: "Vor September 1939 lebten in Łódź rund 230.000 jüdische Einwohner:innen — etwa ein Drittel der Stadt. Werkstätten, Schulen, Synagogen, Vereine und Presse bildeten einen dichten Alltag, der im Rückblick oft nur als „das Ghetto danach\" erinnert wird.",
    beats: [
      { id: "b1", kind: "narration", text: "Der Ventilator dreht sich schief, seit Vater ihn im Frühjahr repariert hat. Er brummt, dreht, brummt. Sonst ist die Wohnung still." },
      { id: "b2", kind: "environment", envDetail: "Klavier im Wohnzimmer, offen",
        text: "Auf dem Notenpult liegt Chopins Nocturne op. 9 Nr. 2. Die vierte Seite ist eingeknickt — da bleibst du immer hängen." },
      { id: "b3", kind: "dialogue", speaker: "Dawid", text: "„Hanna. Wenn du das Kirschglas nicht aufmachst, mache ich es kaputt." },
      { id: "b4", kind: "dialogue", speaker: "Mutter (aus der Küche)", text: "„Niemand macht heute etwas kaputt. Es ist zu heiß dafür." },
      { id: "b5", kind: "decision", text: "Der Nachmittag gehört dir.",
        choices: [
          { id: "c1a", label: "Mit Dawid auf den Hof gehen",
            reflection: "Ihr habt zusammen die Katze der Nachbarin gefüttert. Er hat gelacht, wie er es nur bei dir tut.",
            sets: { bond_dawid: 2 }, echoesIn: "ch6" },
          { id: "c1b", label: "Mutter am Klavier zuhören",
            reflection: "Sie hat dich die zweite Stimme spielen lassen. Ihr habt euch nicht gestritten. Selten.",
            sets: { bond_mutter: 2, memory_music: true }, echoesIn: "ch7" },
          { id: "c1c", label: "Zu Marta laufen",
            reflection: "Ihr habt am Küchentisch Karten gespielt. Ihre Mutter hat euch Kompott gegeben und nichts gefragt.",
            sets: { bond_marta: 2 }, echoesIn: "ch4" },
        ] },
      { id: "b6", kind: "memory", memoryId: "photo.familie-1936",
        text: "In der Kommode: das Familienfoto von 1936. Vater hat sich einen Ventilator gegönnt, damit Mutters Haar so aussieht." },
      { id: "b7", kind: "dialogue", speaker: "Vater", text: "„Später gehen wir zum Fluss. Alle vier. Ich hänge das Schild an die Werkstatt." },
    ],
  },
  {
    id: "ch2", number: 2, title: "Kleine Veränderungen",
    subtitle: "Herbst 1938 – Frühling 1939 · Small Changes",
    year: "1938–1939", place: "Schulweg, Werkstatt, Nachbarschaft",
    theme: "Unbehagen ohne Gewalt: veränderte Blicke, neue Aushänge.",
    mechanic: "Umgebungsdetails lesen; Gerüchte hören; Notizbucheinträge.",
    historicalContext: "Zwischen 1935 (Nürnberger Gesetze) und Ende 1938 verschärften sich Ausgrenzung und Berufsverbote in immer neuen Verordnungen. Der Novemberpogrom 1938 machte im deutschen Reichsgebiet sichtbar, was in vielen Nachbarländern bald folgen würde.",
    beats: [
      { id: "b1", kind: "environment", envDetail: "Aushang am Zeitungskiosk",
        text: "Ein neuer Aushang. Karikatur, dick gerahmt. Der Zeitungsverkäufer sieht dich sehen, sagt nichts." },
      { id: "b2", kind: "dialogue", speaker: "Marta",
        text: "„Meine Mutter hat gesagt, wir sollten nicht mehr zu viert auf der Straße spielen. Ich weiß nicht warum." },
      { id: "b3", kind: "narration",
        text: "Herr Adler lässt beim Klavierunterricht die Haustür zu. Vorher stand sie immer offen — wegen der Katze." },
      { id: "b4", kind: "decision", text: "Du sitzt am Küchentisch. Der Ventilator dreht sich schief.",
        choices: [
          { id: "c2a", label: "Vater fragen, was los ist",
            reflection: "Er hat lange geschwiegen und dann gesagt: ‚Manche Dinge werden zuerst leiser, bevor sie lauter werden.‘",
            sets: { knows_early: true, bond_vater: 2 } },
          { id: "c2b", label: "Tagebuch schreiben",
            reflection: "‚Heute war noch nichts anders.‘ Du wolltest, dass da etwas steht, an das du dich erinnerst.",
            sets: { keeps_diary: true, memory_diary: true }, echoesIn: "ch8" },
          { id: "c2c", label: "Nichts sagen, weitermachen",
            reflection: "Du hast Klavier geübt, als wäre nichts. Manchmal ist Nicht-Reden auch eine Entscheidung.",
            sets: { silent_early: true }, echoesIn: "ch4" },
        ] },
      { id: "b5", kind: "memory", memoryId: "letter.onkel-warschau",
        text: "Ein Brief liegt auf der Anrichte. Onkel Awrom, aus Warschau. ‚Kommt uns besuchen, solange es noch geht.‘" },
    ],
  },
  {
    id: "ch3", number: 3, title: "Der Kreis wird enger",
    subtitle: "Sommer 1939 – Winter 1940 · Isolation",
    year: "1939–1940", place: "Schule, Nachbarschaft, Ghetto Litzmannstadt",
    theme: "Verlust ohne Explosion: Freundschaften, Rechte, Räume verschwinden.",
    mechanic: "Räume schließen sich; verfügbare Wege reduzieren sich sichtbar.",
    historicalContext: "Ab September 1939 unter deutscher Besatzung wurden in Łódź jüdische Familien schrittweise entrechtet, ihr Eigentum enteignet und ab Frühjahr 1940 in einem Ghetto zusammengedrängt. Nachbarschaften wurden Grenzen.",
    beats: [
      { id: "b1", kind: "narration",
        text: "Herr Adler kommt nicht mehr zur Tür. Ein Zettel: ‚Ich darf nicht mehr unterrichten. Danke für die Musik.‘" },
      { id: "b2", kind: "dialogue", speaker: "Marta",
        text: "„Ich soll nicht mehr mit dir gesehen werden, hat mein Vater gesagt. Ich komme trotzdem zum Zaun." },
      { id: "b3", kind: "environment", envDetail: "Fenster gegenüber, dunkel",
        text: "Familie Weinberg. Die Fenster gegenüber sind seit drei Tagen dunkel. Niemand redet darüber." },
      { id: "b4", kind: "decision", text: "Ein Weg führt aus der Wohnung.",
        choices: [
          { id: "c3a", label: "Bei den Weinbergs klingeln",
            reflection: "Niemand hat geöffnet. Auf der Fußmatte lag ein einzelner Handschuh, ein Kinderhandschuh.",
            sets: { checked_weinbergs: true } },
          { id: "c3b", label: "Zum Zaun gehen, Marta treffen",
            reflection: "Ihr habt euch nur angesehen. Sie hat dir einen Apfel durch den Zaun geschoben.",
            sets: { bond_marta: 3 }, requires: (f) => Number(f.bond_marta ?? 0) > 0 },
          { id: "c3c", label: "Vater in der Werkstatt helfen",
            reflection: "Er hat kaum gesprochen. Er hat dir gezeigt, wie man einen doppelten Saum näht — schnell.",
            sets: { bond_vater: 3, learned_seam: true }, echoesIn: "ch5" },
        ] },
    ],
  },
  {
    id: "ch4", number: 4, title: "Was du nicht zurücknehmen kannst",
    subtitle: "Frühling 1941 · Difficult Choices",
    year: "1941", place: "Wohnung, Hinterhof, Nachbarhaus",
    theme: "Moralische Dilemmata ohne saubere Antwort.",
    mechanic: "Zeitdruck-Entscheidungen (weicher Timer, ohne Fail-State).",
    historicalContext: "Zwischen 1940 und 1942 stellten sich unzähligen Familien Fragen, für die weder Erziehung noch Religion Antworten bereithielt: Wer wird versteckt? Wer bleibt draußen? Wem sagt man was?",
    beats: [
      { id: "b1", kind: "narration", text: "Es klopft. Zweimal kurz, einmal lang. Das ist Frau Nowak. Sie klopft nie so." },
      { id: "b2", kind: "dialogue", speaker: "Frau Nowak",
        text: "„Ich habe jemanden bei mir. Ein Junge. Ich kann ihn nicht behalten. Ich weiß nicht, ob ich dich fragen darf." },
      { id: "b3", kind: "decision", text: "Deine Eltern sind nicht da. Du entscheidest.",
        choices: [
          { id: "c4a", label: "Ihn im Kohlekeller verstecken",
            reflection: "Er blieb zwei Nächte. Ihr habt nicht geredet. Er hieß Sammy, oder er sagte, so hieße er.",
            sets: { hid_boy: true }, echoesIn: "ch6" },
          { id: "c4b", label: "Sagen, ihr könnt das nicht",
            reflection: "Frau Nowak nickte, sagte ‚Ich verstehe‘ und ging. Du hast lange nicht schlafen können.",
            sets: { refused_boy: true }, echoesIn: "ch8" },
          { id: "c4c", label: "Zu Marta schicken",
            reflection: "Marta hat ihn genommen. Ihre Eltern haben tagelang nicht gewusst, dass er da war.",
            sets: { sent_boy_marta: true }, requires: (f) => Number(f.bond_marta ?? 0) > 1, echoesIn: "ch6" },
        ] },
      { id: "b4", kind: "environment", envDetail: "Zettel unter der Tür",
        text: "Später — ein Zettel. Vaters Schrift: ‚Nimm den kleinen Koffer. Wenn du das liest, bin ich schon fort.‘" },
      { id: "b5", kind: "memory", memoryId: "letter.abschied-vater", text: "Fünf Zeilen. Keine Anrede." },
    ],
  },
  {
    id: "ch5", number: 5, title: "Zwischen den Häusern",
    subtitle: "1942–1943 · Survival",
    year: "1942–1943", place: "Ghetto, Werkstatt, unter den Dielen",
    theme: "Alltag als Überlebenshandwerk.",
    mechanic: "Ressourcen-Routen: Brot, Nachricht, Versteck — nicht optimierbar.",
    historicalContext: "Im Ghetto Litzmannstadt und in unzähligen ähnlichen Orten wurde jeder Tag zu einer Kette kleiner Entscheidungen: Wer holt die Suppe? Wer geht zum Zaun? Wer bleibt sichtbar, wer wird unsichtbar?",
    beats: [
      { id: "b1", kind: "narration", text: "Man zählt nicht mehr Stunden. Man zählt Atemzüge. Über dir gehen Stiefel, immer wieder." },
      { id: "b2", kind: "decision", text: "Der Morgen bringt drei Aufgaben. Du schaffst zwei.",
        choices: [
          { id: "c5a", label: "Brot für Dawid holen",
            reflection: "Er hat es in zwei Hälften geteilt und dir die größere gegeben, obwohl du sie ihm gegeben hast.",
            sets: { bread_dawid: true, bond_dawid: 3 }, echoesIn: "ch6" },
          { id: "c5b", label: "Nachricht zum Nachbarhaus tragen",
            reflection: "Der Zettel war so klein, dass er in deiner Wange Platz hatte. Du hast ihn nicht gelesen.",
            sets: { carried_message: true } },
          { id: "c5c", label: "Das Versteck unter den Dielen ausbauen",
            reflection: "Du hast eine zweite Bretterreihe gelöst. Es passte jetzt eine dritte Person hinein. Vielleicht.",
            sets: { expanded_hide: true }, echoesIn: "ch6" },
        ] },
      { id: "b3", kind: "memory", memoryId: "diary.unter-dielen",
        text: "Ein Blatt, unter der Diele. Handschrift, klein. ‚Man zählt nicht mehr Stunden.‘" },
    ],
  },
  {
    id: "ch6", number: 6, title: "Was verloren geht",
    subtitle: "1943–1944 · Loss",
    year: "1943–1944", place: "Deportationsrampe, Wald, Konvent",
    theme: "Zufall, Trennung, das Gewicht früherer Entscheidungen.",
    mechanic: "Nicht wählen können: Szenen laufen ohne dich weiter.",
    historicalContext: "Die meisten Überlebenden berichten von einem Moment, in dem sie nicht klug oder tapfer waren, sondern in dem eine Tür sich auf eine bestimmte Weise öffnete oder schloss. Der Anteil des Zufalls am Überleben ist enorm — und wird selten erzählt.",
    beats: [
      { id: "b1", kind: "narration",
        text: "Die Züge fahren jetzt morgens. Nachbarn winken nicht. Man sieht, wer noch am Fenster steht, indem man sieht, wo keine Gardine mehr hängt." },
      { id: "b2", kind: "narration",
        text: "Es passiert schnell und ohne Musik. Dawid hält deine Hand. Dann hält er sie nicht mehr." },
      { id: "b3", kind: "environment", envDetail: "Wald bei Nacht",
        text: "Nasses Laub. Ein Vogel, weit weg. Du atmest so leise, dass du dein Herz hörst." },
      { id: "b4", kind: "decision", text: "Vor dir: eine Konventtür. Rechts: ein Weg weiter.",
        choices: [
          { id: "c6a", label: "Klopfen",
            reflection: "Eine Schwester hat lange nichts gesagt, dann die Tür einen Spalt geöffnet und dich hineingelassen. Warum du, an diesem Tag, kannst du bis heute nicht sagen.",
            sets: { taken_in: true }, echoesIn: "ch7" },
          { id: "c6b", label: "Weitergehen",
            reflection: "Du hast einen Bauernhof erreicht, wo eine Frau dir Milch gab und dich am nächsten Morgen fortschickte. Auch das war eine Rettung.",
            sets: { farm_shelter: true }, echoesIn: "ch7" },
        ] },
    ],
  },
  {
    id: "ch7", number: 7, title: "Nach der Stille",
    subtitle: "1945–1946 · The End of the War",
    year: "1945–1946", place: "DP-Camp, Heimatstadt, Ruinen",
    theme: "Kein Sieg. Ein Vakuum, das sich langsam füllt oder nicht.",
    mechanic: "Fragen ohne Antwortpflicht; Listen, in denen Namen fehlen.",
    historicalContext: "1945 lebten Hunderttausende Überlebende in Displaced-Persons-Camps. Viele fanden keine Angehörigen mehr, keine Wohnung, keine Heimat. Es gab keinen ‚Tag danach‘ — nur viele Tage, an denen etwas begann und etwas anderes fehlte.",
    beats: [
      { id: "b1", kind: "narration",
        text: "Man hat dir eine Decke gegeben und ein Formular. Es fragt nach Angehörigen. Du schreibst drei Namen." },
      { id: "b2", kind: "decision", text: "Vor der Hausnummer 27.",
        choices: [
          { id: "c7a", label: "Klingeln",
            reflection: "Eine Frau öffnete. Sie kannte deinen Namen nicht, aber sie holte einen Karton aus dem Keller. Darin: Fotos.",
            sets: { returned_home: true, memory_return: true }, echoesIn: "ch8" },
          { id: "c7b", label: "Nur davorstehen",
            reflection: "Eine Stunde. Der Vorhang bewegte sich, blieb aber zu. Du bist gegangen und hast nicht mehr angesehen, wohin.",
            sets: { did_not_ring: true }, echoesIn: "ch8" },
        ] },
      { id: "b3", kind: "memory", memoryId: "photo.rueckkehr",
        text: "Foto: Hausnummer 27. Die Nummer stimmt. Das Klingelschild nicht." },
    ],
  },
  {
    id: "ch8", number: 8, title: "Weitertragen",
    subtitle: "1946–heute · Aftermath",
    year: "1946–heute", place: "Brooklyn, München, Wohnzimmer",
    theme: "Trauma, Bürokratie, Erinnerung, Weitergabe.",
    mechanic: "Gespräche mit Enkeln, Formulare, Schweigen als Option.",
    historicalContext: "Entschädigungen begannen 1953, für viele zu spät. Zwangsarbeit wurde erst 2000 anerkannt. Erinnerungskultur ist keine passive Handlung — sie muss durch jede Generation neu getragen werden.",
    beats: [
      { id: "b1", kind: "narration",
        text: "Brooklyn. Der Kühlschrank brummt, wie damals der Ventilator. Du legst ein Foto auf den Tisch und wieder zurück." },
      { id: "b2", kind: "dialogue", speaker: "Enkelin", text: "„Oma. Erzählst du mir etwas von damals? Nur eine Sache." },
      { id: "b3", kind: "decision", text: "Sie ist sieben. Sie hat dieselben Augen wie Mutter.",
        choices: [
          { id: "c8a", label: "Vom Ventilator erzählen",
            reflection: "Sie hat gelacht. Sie hat gefragt, ob Vater ihn wirklich schief repariert hat. Ja. Das hat er.",
            sets: { told_small: true }, echoesIn: "reflection" },
          { id: "c8b", label: "Von Dawid erzählen",
            reflection: "Sie hat lange nichts gesagt. Dann hat sie deinen Namen gesagt, nicht seinen. Sie wird ihn sich merken.",
            sets: { told_dawid: true }, echoesIn: "reflection" },
          { id: "c8c", label: "Sagen: heute nicht",
            reflection: "Sie hat genickt. Sie hat dir die Hand gegeben. Auch Schweigen ist Weitergabe, wenn es einen Halt hat.",
            sets: { chose_silence: true }, echoesIn: "reflection" },
        ] },
      { id: "b4", kind: "memory", memoryId: "diary.stein",
        text: "Der Kiesel. Er wiegt fast nichts. Und doch trägst du ihn seit dreißig Jahren." },
    ],
  },
];

const FLAGS_KEY = "nsg.chapters.flags.v1";
const DECISIONS_KEY = "nsg.chapters.decisions.v1";
const PROGRESS_KEY = "nsg.chapters.progress.v1";

export type Decision = {
  chapterId: string; chapterNumber: number; chapterTitle: string;
  choiceId: string; choiceLabel: string; reflection: string; at: number;
};

export function loadFlags(): Flags {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.localStorage.getItem(FLAGS_KEY) ?? "{}"); } catch { return {}; }
}
export function saveFlags(f: Flags) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(FLAGS_KEY, JSON.stringify(f)); } catch { /* */ }
}
export function loadDecisions(): Decision[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(window.localStorage.getItem(DECISIONS_KEY) ?? "[]"); } catch { return []; }
}
export function saveDecisions(d: Decision[]) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(DECISIONS_KEY, JSON.stringify(d)); } catch { /* */ }
}
export function recordDecision(ch: Chapter, c: Choice) {
  const cur = loadDecisions();
  cur.push({
    chapterId: ch.id, chapterNumber: ch.number, chapterTitle: ch.title,
    choiceId: c.id, choiceLabel: c.label, reflection: c.reflection, at: Date.now(),
  });
  saveDecisions(cur);
  if (c.sets) { const f = loadFlags(); Object.assign(f, c.sets); saveFlags(f); }
}
export function loadProgress(): { completed: string[] } {
  if (typeof window === "undefined") return { completed: [] };
  try { return JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? '{"completed":[]}'); }
  catch { return { completed: [] }; }
}
export function markCompleted(id: string) {
  const p = loadProgress();
  if (!p.completed.includes(id)) p.completed.push(id);
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch { /* */ }
}
export function resetChapterState() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(FLAGS_KEY);
    window.localStorage.removeItem(DECISIONS_KEY);
    window.localStorage.removeItem(PROGRESS_KEY);
  } catch { /* */ }
}

export const REFLECTION_QUESTIONS: string[] = [
  "Welche Entscheidung fiel dir am schwersten?",
  "Gab es einen Moment, in dem sich keine Option richtig anfühlte?",
  "Hat eine der Figuren deine Perspektive verändert?",
  "Welches Ereignis hat dich am stärksten berührt?",
  "Hat sich dein Verständnis dieser Epoche verändert?",
  "Welche Rolle glaubst du, spielte der Zufall im Überleben?",
  "Welche Verantwortung tragen Gesellschaften für das Bewahren von Erinnerung?",
];
