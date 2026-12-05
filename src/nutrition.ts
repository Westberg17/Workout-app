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
  { time: "07:00", name: "Frukost", items: "2 skivor levainbröd, 4 ägg, 2 skivor ost, kiwi + päron. Tillskott." },
  { time: "12:00", name: "Lunch (prep)", items: "200 g nötfärs eller kyckling, 75 g okokt ris, ½ avokado, rejält med grönsaker." },
  { time: "15:00", name: "Mellanmål", items: "Overnight oats: 50 g havre, chia, mjölk, yoghurt, bär, banan, 15 g jordnötssmör, honung. Hoppa aldrig över före träning." },
  { time: "19:00", name: "Middag", items: "Med familjen. En tallrik – protein och grönsaker först, mindre av pasta/ris/potatis/sås." },
];

export interface Habit {
  id: string;
  label: string;
}

/** Dagliga vanor att bocka av (steg 1). */
export const HABITS: Habit[] = [
  { id: "snack", label: "Åt mellanmålet före passet" },
  { id: "veg", label: "Grönsaker till lunch" },
  { id: "plate", label: "En tallrik till middag" },
  { id: "nosnack", label: "Inget småätande (dadlar, mango, chips) – frukt vid sötsug" },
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
  if (change < -0.7) return { status: "fast", text: "För snabbt. Lägg tillbaka ca 150–200 kcal/dag (t.ex. honungen eller en halv banan)." };
  if (change > -0.2) return { status: "slow", text: "Går långsamt. Ta bort ca 150–200 kcal/dag till (t.ex. mindre sås/ost, honungen ur havren)." };
  return { status: "ok", text: "I fas – fortsätt som det är." };
}
