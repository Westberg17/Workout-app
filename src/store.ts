import { useEffect, useState } from "react";
import { computeTarget, startTarget } from "./progression";
import { PROGRAM_VERSION, defaultProgram, importedLogs, startWeights } from "./program";
import type { AppState, BodyEntry, ExerciseDef, ExerciseLog, Program, SessionDef, Target, WorkoutLog } from "./types";

const KEY = "pass-app-state-v1";

export function localDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/** Alla loggade förekomster av en övning, nyast först. */
export function exerciseHistory(logs: WorkoutLog[], exerciseId: string, excludeLogId?: string): ExerciseLog[] {
  return [...logs]
    .filter((l) => l.id !== excludeLogId)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((l) => l.exercises.find((e) => e.exerciseId === exerciseId && !e.skipped && e.sets.some((s) => s.reps)))
    .filter((e): e is ExerciseLog => !!e);
}

export function findSession(state: AppState, id: string | null | undefined): SessionDef | undefined {
  return state.program.sessions.find((s) => s.id === id);
}

/** Pass som går att välja en viss veckodag: det schemalagda först, sedan alternativen (t.ex. PT). */
export function sessionsForDay(state: AppState, day: number): SessionDef[] {
  const ids = [state.program.schedule[day], ...(state.program.alternatives?.[day] ?? [])];
  const out: SessionDef[] = [];
  for (const id of ids) {
    const s = findSession(state, id);
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

/**
 * Mål anpassade till ett (nytt) program: befintliga vikter behålls men repintervall, set och RIR
 * följer programmet. Övningar utan mål får startvikt om en sådan finns.
 */
export function fitTargets(program: Program, targets: Record<string, Target>, starts: Record<string, number> = startWeights): Record<string, Target> {
  const out = { ...targets };
  for (const def of program.sessions.flatMap((s) => s.exercises)) {
    const t = out[def.id];
    if (t) {
      const repLow = Math.min(Math.max(t.repLow, def.repMin), def.repMax);
      out[def.id] = { ...t, repLow, repHigh: def.repMax, sets: def.sets, rir: def.rir };
    } else if (starts[def.id] != null) {
      out[def.id] = {
        weight: starts[def.id],
        repLow: def.repMin,
        repHigh: def.repMax,
        sets: def.sets,
        rir: def.rir,
        reason: "Startvikt från genomgången i december (ca 2 RIR). Justera om den känns fel.",
        source: "start",
        trend: "new",
      };
    }
  }
  return out;
}

export function targetFor(state: AppState, def: ExerciseDef): Target {
  return state.targets[def.id] ?? startTarget(def);
}

/** Räkna fram nya mål för alla övningar i ett avslutat pass. */
export function applyLog(state: AppState, log: WorkoutLog): Record<string, Target> {
  const targets = { ...state.targets };
  // Slå upp övningen i hela programmet – samma övning kan finnas i flera pass.
  // Passets egen definition går före (set och intervall kan skilja mellan pass).
  const defs = new Map(state.program.sessions.flatMap((s) => s.exercises.map((e) => [e.id, e] as const)));
  for (const e of findSession(state, log.sessionId)?.exercises ?? []) defs.set(e.id, e);
  for (const exLog of log.exercises) {
    const def = defs.get(exLog.exerciseId);
    if (!def) continue;
    const history = exerciseHistory(state.logs, def.id, log.id);
    const t = computeTarget(def, exLog, { history, ratings: log.ratings });
    if (t) targets[def.id] = t;
  }
  return targets;
}

function initialState(): AppState {
  const base: AppState = {
    version: 1,
    programVersion: PROGRAM_VERSION,
    program: defaultProgram,
    logs: [],
    targets: {},
    active: null,
    settings: { apiKey: "", model: "claude-haiku-5-5", autoAnalyze: true, restSeconds: 120 },
    body: [],
  };
  let st = base;
  for (const log of importedLogs) {
    st = { ...st, targets: applyLog(st, log), logs: [...st.logs, log] };
  }
  // Biceps kördes med hantlar på fel gym – utgå från senaste maskinresultat istället.
  st.targets["biceps-curl"] = {
    weight: 20,
    repLow: 11,
    repHigh: 12,
    sets: 2,
    rir: 2,
    reason: "Senaste maskinresultat: 20 kg × 10 (RIR 1) – sikta på 11–12.",
    source: "start",
    trend: "same",
  };
  st.targets = fitTargets(st.program, st.targets);
  return st;
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.version === 1) return migrate(parsed);
    }
  } catch {
    /* ignorerar trasig data */
  }
  return initialState();
}

/** Ny version av standardprogrammet → byt program, behåll loggar, mål och inställningar. */
export function migrate(st: AppState): AppState {
  if ((st.programVersion ?? 1) >= PROGRAM_VERSION) return st.body ? st : { ...st, body: [] };
  return {
    ...st,
    programVersion: PROGRAM_VERSION,
    program: defaultProgram,
    targets: fitTargets(defaultProgram, st.targets ?? {}),
    body: st.body ?? [],
  };
}

/* ---------- Kropp: vikt och midja ---------- */

/** Lägg till eller ersätt dagens mätning. Tomma värden tar inte bort ett tidigare värde samma dag. */
export function upsertBody(entries: BodyEntry[], entry: BodyEntry): BodyEntry[] {
  const prev = entries.find((e) => e.date === entry.date);
  const merged: BodyEntry = {
    date: entry.date,
    weight: entry.weight ?? prev?.weight ?? null,
    waist: entry.waist ?? prev?.waist ?? null,
    habits: entry.habits ?? prev?.habits,
  };
  return [...entries.filter((e) => e.date !== entry.date), merged].sort((a, b) => a.date.localeCompare(b.date));
}

/** Måndagen i veckan för ett datum (YYYY-MM-DD). */
export function weekStart(date: string): string {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDate(d);
}

export interface BodyWeek {
  week: string; // måndagens datum
  avgWeight: number | null;
  weighIns: number;
  waist: number | null;
  /** Skillnad i snittvikt mot föregående vecka med vägningar */
  change: number | null;
}

/** Veckosnitt, nyast först. */
export function bodyWeeks(entries: BodyEntry[]): BodyWeek[] {
  const groups = new Map<string, BodyEntry[]>();
  for (const e of entries) {
    const w = weekStart(e.date);
    groups.set(w, [...(groups.get(w) ?? []), e]);
  }
  const weeks = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, es]) => {
      const ws = es.map((e) => e.weight).filter((v): v is number => v != null);
      const waists = es.filter((e) => e.waist != null).sort((a, b) => a.date.localeCompare(b.date));
      return {
        week,
        avgWeight: ws.length ? Math.round((ws.reduce((a, b) => a + b, 0) / ws.length) * 10) / 10 : null,
        weighIns: ws.length,
        waist: waists.length ? waists[waists.length - 1].waist : null,
        change: null as number | null,
      };
    });
  let last: number | null = null;
  for (const w of weeks) {
    if (w.avgWeight != null) {
      if (last != null) w.change = Math.round((w.avgWeight - last) * 10) / 10;
      last = w.avgWeight;
    }
  }
  return weeks.reverse();
}

export function saveState(st: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch (e) {
    console.error("Kunde inte spara", e);
  }
}

export function resetState(): AppState {
  const st = initialState();
  saveState(st);
  return st;
}

export function useAppState() {
  const [state, setState] = useState<AppState>(loadState);
  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    // Be iOS/Chrome att inte rensa lagringen automatiskt (stöd varierar).
    navigator.storage?.persist?.().catch(() => undefined);
  }, []);
  return [state, setState] as const;
}

export function newWorkout(state: AppState, session: SessionDef): WorkoutLog {
  return {
    id: uid(),
    sessionId: session.id,
    sessionName: session.name,
    kind: session.kind,
    date: localDate(),
    startedAt: Date.now(),
    warmupDone: session.warmup.map(() => false),
    finisherDone: session.finisher.map(() => false),
    exercises: session.exercises.map((def) => {
      const t = targetFor(state, def);
      return {
        exerciseId: def.id,
        name: def.name,
        sets: Array.from({ length: def.sets }, () => ({ weight: t.weight, reps: null, rir: null, done: false })),
      };
    }),
    cardio: session.kind === "cardio" || session.kind === "climb" || session.kind === "class" ? { minutes: null, effort: null, notes: "" } : undefined,
    ratings: {},
    comment: "",
  };
}

export function exportJson(state: AppState): string {
  return JSON.stringify({ ...state, settings: { ...state.settings, apiKey: "" } }, null, 2);
}

export function importJson(text: string, current: AppState): AppState {
  const parsed = JSON.parse(text) as AppState;
  if (!parsed || parsed.version !== 1 || !parsed.program || !Array.isArray(parsed.logs)) {
    throw new Error("Filen ser inte ut som en backup från appen.");
  }
  return migrate({ ...parsed, settings: { ...parsed.settings, apiKey: current.settings.apiKey || parsed.settings.apiKey } });
}
