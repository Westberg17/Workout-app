/** Kostplan v1 – långsam deff (dec 2026). Samma innehåll som "Kostplan v1 - långsam deff.md". */

export const BODY_GOAL = {
  /** Målvikt, intervall i kg */
  low: 82,
  high: 83,
  /** Önskad takt i kg/vecka (negativt = ner) */
  rateMin: -0.5,
  rateMax: -0.3,
};

export interface Meal {
  time: string;
  name: string;
  items: string;
}

export const MEALS: Meal[] = [
  { time: "07:00", name: "Frukost · ca 740 kcal", items: "2 skivor levainbröd, 4 ägg, 2 skivor herrgårdsost, kiwi. Tillskott." },
  {
    time: "12:00",
    name: "Lunch (prep) · ca 700–800 kcal",
    items: "200 g nötfärs 12 % eller 250 g kyckling, 75 g okokt ris, ½ avokado, ca 200 g grönsaker (gärna gömda i köttfärssåsen). Päron efteråt.",
  },
  {
    time: "15:00",
    name: "Overnight oats · ca 615 kcal",
    items: "50 g havre, 100 ml mjölk, 10 g chia, 100 g yoghurt 3 %, 5 g honung, 15 g jordnötssmör, ca 100 g bär, 1 banan. Hoppa aldrig över före träning.",
  },
  { time: "19:00", name: "Middag · sikta på 700–900 kcal", items: "Med familjen. En tallrik – protein och grönsaker först, mindre av pasta/ris/potatis/sås." },
];

export interface Habit {
  id: string;
  label: string;
}

/** Dagliga vanor att bocka av (steg 1). */
export const HABITS: Habit[] = [
  { id: "snack", label: "Åt mellanmålet före passet" },
  { id: "veg", label: "Grönsaker till lunch (ca 200 g)" },
  { id: "plate", label: "En tallrik till middag" },
  { id: "nosnack", label: "Inget småätande (dadlar, mango, chips) – päron eller annan frukt vid sötsug" },
];

export const WEEKLY_RULES = [
  "Lördagar med alkohol: halvera ölen (ca 4 i stället för 7–9).",
  "Väg dig 3–4 morgnar i veckan, efter toa och före frukost.",
  "Mät midjan en gång i veckan, i höjd med naveln.",
  "Söndag: preppa luncher + overnight oats för minst 3 dagar och lägg in veckans pass i kalendern.",
];

export interface RateAdvice {
  status: "ok" | "slow" | "fast" | "early";
  text: string;
}

/** Justeringsregler från kostplanen, utifrån förändringen i veckosnitt (kg). */
export function rateAdvice(change: number | null, weeksOfData: number): RateAdvice {
  if (change == null || weeksOfData < 2) {
    return { status: "early", text: "Behöver minst två veckor med vägningar. Första veckan går ofta snabbare (vätska) – bedöm från vecka 2." };
  }
  if (change < -0.7) return { status: "fast", text: "För snabbt. Lägg tillbaka ca 150–200 kcal/dag (t.ex. 25 g ris till lunch eller en frukt till)." };
  if (change > -0.2)
    return { status: "slow", text: "Går långsamt. Ta bort ca 150–200 kcal/dag till – först middagen och småätandet, sedan ½ banan eller 10 g jordnötssmör i havren." };
  return { status: "ok", text: "I fas – fortsätt som det är." };
}
