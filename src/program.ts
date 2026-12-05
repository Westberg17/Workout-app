import type { ExerciseDef, Program, RatingDef, SessionDef, WorkoutLog } from "./types";

const ex = (
  id: string,
  name: string,
  sets: number,
  repMin: number,
  repMax: number,
  opts: Partial<ExerciseDef> = {}
): ExerciseDef => ({ id, name, sets, repMin, repMax, rir: 2, increment: 2.5, load: "kg", ...opts });

const energy: RatingDef = { id: "energy", label: "Energi", min: 1, max: 10 };
const feel: RatingDef = { id: "feel", label: "Passkänsla", min: 1, max: 10 };
const legs: RatingDef = { id: "legs", label: "Benens känsla", min: 1, max: 10 };
const shoulders: RatingDef = { id: "shoulders", label: "Axlar (10 = helt bra)", min: 1, max: 10 };
const stomach: RatingDef = { id: "stomach", label: "Mage (10 = helt bra)", min: 1, max: 10 };
const fingers: RatingDef = { id: "fingers", label: "Fingrar/armbågar", min: 1, max: 10 };

const B = { priority: "B" as const };
const HEAVY = 150; // vila basövningar (s)
const MID = 120;
const ISO = 75;

const upperWarmup = [
  "5 min lätt cardio (cykel eller rodd)",
  "Face pulls eller band pull-aparts 1–2×15 (axeln)",
  "Öppen bok / thread the needle 1×8/sida",
  "Wall slides 1×10",
  "2–3 uppvärmningsset på första övningen",
];

/* ---------- Pass 1–4 (program v3, dec 2026) ---------- */

export const legs1: SessionDef = {
  id: "legs",
  name: "Pass 1 – Ben",
  short: "Ben",
  kind: "strength",
  focus: "Knäböj, lår, vader & bål",
  warmup: [
    "5 min lugn cykel",
    "Knä mot vägg (fotled) 1×10/sida",
    "90/90 höftrotationer 1×8/sida",
    "2–3 uppvärmningsset knäböj",
  ],
  exercises: [
    ex("squat", "Knäböj", 3, 6, 10, { rest: HEAVY, note: "Så djupt du kan med neutral rygg." }),
    ex("leg-curl", "Sittande lårcurl", 4, 8, 12, { rir: 1, rest: 90, note: "Sittande – inte liggande (magen)." }),
    ex("leg-extension", "Benspark", 3, 10, 15, { rir: 1, rest: 90 }),
    ex("step-up", "Step-ups", 3, 8, 10, { ...B, perSide: true, increment: 2, rest: 90, note: "Vikt per hand." }),
    ex("standing-calf", "Stående vadpress", 3, 10, 15, { ...B, rir: 1, rest: 60, note: "Superset med tibialis + Pallof. Paus 1–2 s i botten." }),
    ex("tibialis", "Tibialis raises", 2, 15, 20, { ...B, load: "bw", rir: 1, rest: 30, note: "Vid 25+ reps: lägg på vikt eller sänk långsammare." }),
    ex("pallof", "Pallof press", 2, 10, 12, { ...B, perSide: true, increment: 1.25, rest: 60 }),
  ],
  finisher: [],
  ratings: [energy, feel, legs, stomach],
};

export const press2: SessionDef = {
  id: "press",
  name: "Pass 2 – Press",
  short: "Press",
  kind: "strength",
  focus: "Bröst, axlar & triceps",
  warmup: upperWarmup,
  exercises: [
    ex("incline-db-press", "Lutande hantelpress", 4, 6, 10, { increment: 2, rest: HEAVY, note: "Djup stretch i botten." }),
    ex("shoulder-press", "Axelpress hantlar (eller stående militärpress)", 3, 6, 10, { increment: 2, rest: HEAVY }),
    ex("cable-fly", "Kabelflyes", 3, 10, 15, { rir: 1, rest: 45, note: "Superset med sidolyft." }),
    ex("lateral-raise", "Sidolyft (kabel eller hantlar)", 3, 12, 20, { rir: 1, increment: 1, rest: ISO, note: "Kontrollerat, ingen sving." }),
    ex("skullcrusher", "Skullcrushers", 3, 8, 12, { ...B, rir: 1, rest: 90 }),
    ex("rope-pushdown-twist", "Rope pushdown med twist", 2, 10, 15, { ...B, rir: 1, rest: 60 }),
  ],
  finisher: ["Valfritt: 20–30 min lugn kondition (lutande gång, cykel eller rodd)"],
  ratings: [energy, feel, shoulders, stomach],
};

export const pull3: SessionDef = {
  id: "pull",
  name: "Pass 3 – Drag",
  short: "Drag",
  kind: "strength",
  focus: "Rygg, biceps & baksida axel",
  warmup: upperWarmup,
  exercises: [
    ex("lat-pulldown", "Latsdrag", 4, 6, 10, { rest: HEAVY, note: "Full stretch i toppen, dra mot övre bröstet." }),
    ex("chest-supported-row", "Chest-supported row", 3, 8, 12, { rest: MID }),
    ex("face-pull", "Face pulls", 3, 12, 20, { rir: 1, rest: 60 }),
    ex("hammer-curl", "Hammercurl", 3, 8, 12, { rir: 1, increment: 2, rest: ISO }),
    ex("db-curl", "Hantelcurl", 2, 8, 12, { ...B, rir: 1, increment: 2, rest: 60 }),
    ex("reverse-curl", "Omvänd curl", 2, 10, 15, { ...B, rir: 1, increment: 1, rest: 60, note: "Bra för armbågarna vid klättring." }),
  ],
  finisher: ["Valfritt: 20–30 min lugn kondition (lutande gång, cykel eller rodd)"],
  ratings: [energy, feel, shoulders, stomach],
};

export const upper4: SessionDef = {
  id: "upper",
  name: "Pass 4 – Överkropp",
  short: "Ö",
  kind: "strength",
  focus: "Blandat, lite lättare & högre reps",
  warmup: upperWarmup,
  exercises: [
    ex("incline-db-press-light", "Lutande hantelpress (lättare)", 3, 10, 12, { increment: 2, rest: MID }),
    ex("lat-pulldown-neutral", "Latsdrag, smalt/neutralt grepp", 3, 10, 12, { rest: MID }),
    ex("lateral-raise", "Sidolyft (kabel eller hantlar)", 3, 12, 20, { rir: 1, increment: 1, rest: 45, note: "Superset med face pulls." }),
    ex("face-pull", "Face pulls", 2, 12, 20, { rir: 1, rest: ISO }),
    ex("triceps-pushdown", "Triceps pushdown", 3, 10, 15, { ...B, rir: 1, rest: 45, note: "Superset med hantelcurl." }),
    ex("db-curl", "Hantelcurl", 3, 8, 12, { ...B, rir: 1, increment: 2, rest: ISO }),
    ex("cable-fly", "Kabelflyes", 2, 10, 15, { ...B, rir: 1, rest: 60 }),
  ],
  finisher: [],
  ratings: [energy, feel, shoulders, stomach],
};

export const ptClass: SessionDef = {
  id: "pt-group",
  name: "PT – small group",
  short: "PT",
  kind: "class",
  focus: "Jobbets gruppass: kondition, styrka & rörlighet",
  warmup: [],
  exercises: [],
  finisher: ["Ersätter Pass 4 den här veckan. Orkar du kan Pass 4 köras på lördag istället."],
  ratings: [energy, feel, stomach],
};

export const cardio: SessionDef = {
  id: "cardio",
  name: "Lugn kondition",
  short: "Kond",
  kind: "cardio",
  focus: "20–30 min inomhus, du ska kunna prata",
  warmup: [],
  exercises: [],
  finisher: ["Lutande gång på löpband, cykel eller roddmaskin", "20–30 min i pratbart tempo", "Gärna direkt efter pass 2 eller 3"],
  ratings: [energy, feel],
};

export const climb: SessionDef = {
  id: "climb",
  name: "Klättring",
  short: "Klätt",
  kind: "climb",
  focus: "Rutter med kompis – räknas som dragpass",
  warmup: ["10 min lätta leder/problem", "Fingrar: gradvis belastning", "Axlar: band pull-aparts 1×15"],
  exercises: [],
  finisher: ["Antagonist: 2×15 armhävningar", "Underarmsstretch 1 min"],
  ratings: [energy, feel, fingers],
};

export const mobility: SessionDef = {
  id: "mobility",
  name: "Rörlighet",
  short: "Rörl",
  kind: "mobility",
  focus: "Ca 25 min, lugnt tempo – stretcha till dragkänsla, inte smärta",
  warmup: [],
  exercises: [],
  finisher: [
    "Katt–ko 10 långsamma reps",
    "Sittande höftstretch (nära 90/90) 60–90 s/sida",
    "Knä mot vägg (fotled) 2×10/sida",
    "Djup squat-hold 2–3×45–60 s (lätt kettlebell som motvikt)",
    "Höftböjarstretch halvknästående 45–60 s/sida – spänn rumpan",
    "Öppen bok / thread the needle 8–10/sida",
    "Wall slides 2×10",
    "Bröststretch i dörrkarm 2×30–45 s/sida",
    "Nedåtgående hund 3×5 andetag – byt mot nästa om magen protesterar",
    "Liggande baksida lår med band 45 s/sida",
    "Kobran 3×5 andetag – låt nacken följa ryggen",
  ],
  ratings: [],
};

/** Höj när standardprogrammet ändras – appen byter då program men behåller loggar och mål. */
export const PROGRAM_VERSION = 3;

export const defaultProgram: Program = {
  sessions: [legs1, press2, pull3, upper4, ptClass, climb, mobility, cardio],
  schedule: {
    1: "legs", // måndag
    2: "press", // tisdag
    3: "upper", // onsdag – eller PT
    4: null, // torsdag – vila
    5: "pull", // fredag
    6: "mobility", // lördag
    0: "climb", // söndag
  },
  alternatives: {
    3: ["pt-group"],
  },
};

/**
 * Startvikter (dec 2026, ca 2 RIR). Används bara för övningar som saknar mål i appen –
 * vikter som redan räknats fram från dina loggar behålls.
 */
export const startWeights: Record<string, number> = {
  squat: 100,
  "leg-curl": 50,
  "leg-extension": 80,
  "step-up": 8,
  "standing-calf": 60,
  tibialis: 0,
  pallof: 10,
  "incline-db-press": 35,
  "lateral-raise": 8,
  skullcrusher: 25,
  "lat-pulldown": 80,
  "chest-supported-row": 65,
  "face-pull": 20,
  "hammer-curl": 12,
  "db-curl": 12,
  "incline-db-press-light": 32,
  "lat-pulldown-neutral": 70,
};

/* ---------- Importerade loggar (från dina ChatGPT-anteckningar) ---------- */

const s = (weight: number | null, reps: number | null, rir: number | null) => ({ weight, reps, rir, done: true });

export const importedLogs: WorkoutLog[] = [
  {
    id: "import-upper",
    sessionId: "upper-a",
    sessionName: "Överkropp (importerad)",
    kind: "strength",
    date: "",
    startedAt: 1,
    finishedAt: 1,
    warmupDone: [],
    finisherDone: [],
    imported: true,
    exercises: [
      { exerciseId: "lat-pulldown", name: "Latsdrag", sets: [s(80, 9, 2), s(75, 10, 1)] },
      { exerciseId: "machine-chest-press", name: "Bröstpress i maskin", sets: [s(70, 10, 2), s(70, 10, 2)] },
      { exerciseId: "lateral-raise", name: "Sidolyft", sets: [s(10, 12, 2), s(10, 12, 2), s(10, 12, 1)] },
      { exerciseId: "chest-supported-row", name: "Chest-supported row", sets: [s(65, 10, 2), s(65, 10, 2)] },
      { exerciseId: "reverse-pec-deck", name: "Reverse pec deck", sets: [], skipped: true, note: "Hoppade över – kändes redundant med face pulls." },
      { exerciseId: "face-pull", name: "Face pulls", sets: [s(20, 12, 2), s(20, 14, 1)] },
      { exerciseId: "biceps-curl", name: "Bicepscurl", sets: [s(15, 10, 2)], note: "Fel gym – körde hantlar 15 kg istället för maskin." },
      { exerciseId: "triceps-pushdown", name: "Rope triceps pushdown", sets: [s(35, 12, 2), s(35, 10, 2)] },
    ],
    ratings: { energy: 8, back: 7, shoulders: 8, feel: 8 },
    comment: "",
  },
  {
    id: "import-lower",
    sessionId: "lower-a",
    sessionName: "Underkropp (importerad, söndag)",
    kind: "strength",
    date: "",
    startedAt: 2,
    finishedAt: 2,
    warmupDone: [],
    finisherDone: [],
    imported: true,
    exercises: [
      { exerciseId: "squat", name: "Knäböj", sets: [s(100, 8, 2), s(100, 8, 1)] },
      { exerciseId: "leg-curl", name: "Lårcurl", sets: [s(57.5, 11, 2), s(57.5, 11, 1)] },
      { exerciseId: "leg-extension", name: "Benspark", sets: [s(80, 10, 1), s(80, 8, 1)] },
      { exerciseId: "step-up", name: "Step-ups", sets: [s(5, 11, 2), s(5, 10, 2)] },
      { exerciseId: "standing-calf", name: "Stående vadpress", sets: [s(60, 12, 2), s(60, 12, 1)] },
      { exerciseId: "tibialis", name: "Tibialis raises", sets: [s(0, 20, null), s(0, 20, null)] },
    ],
    ratings: { energy: 8, back: 7, legs: 8, feel: 9 },
    comment:
      "Riktigt bra pass en söndagsmorgon. Känner mig stark, uthållig och bra. Ska vi höja tibialis nästa vecka? Detta benpass var mycket bättre än det schemalagda.",
  },
];
