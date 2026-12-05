import { describe, expect, it } from "vitest";
import { rateAdvice } from "./nutrition";
import { PROGRAM_VERSION, defaultProgram, startWeights } from "./program";
import { applyLog, bodyWeeks, fitTargets, migrate, sessionsForDay, upsertBody, weekStart } from "./store";
import type { AppState, Target, WorkoutLog } from "./types";

const target = (weight: number, repLow = 8, repHigh = 8, sets = 3): Target => ({
  weight,
  repLow,
  repHigh,
  sets,
  rir: 2,
  reason: "",
  source: "rule",
  trend: "same",
});

const baseState = (patch: Partial<AppState> = {}): AppState =>
  ({
    version: 1,
    programVersion: PROGRAM_VERSION,
    program: defaultProgram,
    logs: [],
    targets: {},
    active: null,
    settings: { apiKey: "k", model: "m", autoAnalyze: true, restSeconds: 90 },
    body: [],
    ...patch,
  }) as AppState;

describe("migrate", () => {
  it("byter till nytt program men behåller loggar, mål och inställningar", () => {
    const old = {
      version: 1,
      programVersion: 2,
      program: { sessions: [], schedule: {} },
      logs: [{ id: "a" }],
      targets: { squat: target(102.5, 7, 8) },
      active: null,
      settings: { apiKey: "k", model: "m", autoAnalyze: true, restSeconds: 90 },
    } as unknown as AppState;
    const st = migrate(old);
    expect(st.programVersion).toBe(PROGRAM_VERSION);
    expect(st.program).toBe(defaultProgram);
    expect(st.logs).toHaveLength(1);
    expect(st.settings.apiKey).toBe("k");
    expect(st.body).toEqual([]);
    // Befintlig vikt behålls, repintervallet följer nya programmet (6–10)
    expect(st.targets.squat.weight).toBe(102.5);
    expect(st.targets.squat.repHigh).toBe(10);
    expect(st.targets.squat.repLow).toBe(7);
  });
  it("ger startvikt till övningar som saknar mål", () => {
    const st = migrate({ ...baseState(), programVersion: 1, targets: {} });
    expect(st.targets["incline-db-press"].weight).toBe(startWeights["incline-db-press"]);
    expect(st.targets["incline-db-press"].source).toBe("start");
    // Övningar utan känd vikt får inget påhittat mål
    expect(st.targets["shoulder-press"]).toBeUndefined();
  });
  it("rör inte ett redan uppdaterat tillstånd", () => {
    const st = baseState();
    expect(migrate(st)).toBe(st);
  });
});

describe("fitTargets", () => {
  it("drar upp ett för lågt repmål till nya intervallets botten", () => {
    const t = fitTargets(defaultProgram, { "lat-pulldown-neutral": target(70, 6, 8) }, {});
    expect(t["lat-pulldown-neutral"].repLow).toBe(10);
    expect(t["lat-pulldown-neutral"].repHigh).toBe(12);
  });
});

describe("sessionsForDay", () => {
  it("onsdag: Överkropp eller PT", () => {
    expect(sessionsForDay(baseState(), 3).map((s) => s.id)).toEqual(["upper", "pt-group"]);
  });
  it("torsdag är vila", () => {
    expect(sessionsForDay(baseState(), 4)).toEqual([]);
  });
});

describe("applyLog", () => {
  it("använder passets egen definition när samma övning finns i flera pass", () => {
    // Face pulls: 3 set i Drag, 2 set i Överkropp. Två toppset i Överkropp ska räcka för ökning.
    const log: WorkoutLog = {
      id: "l1",
      sessionId: "upper",
      sessionName: "Pass 4",
      kind: "strength",
      date: "2026-12-09",
      startedAt: 1,
      warmupDone: [],
      finisherDone: [],
      exercises: [
        {
          exerciseId: "face-pull",
          name: "Face pulls",
          sets: [
            { weight: 20, reps: 20, rir: 1, done: true },
            { weight: 20, reps: 20, rir: 1, done: true },
          ],
        },
      ],
      ratings: {},
      comment: "",
    };
    const t = applyLog(baseState(), log);
    expect(t["face-pull"].trend).toBe("up");
  });
});

describe("kroppslogg", () => {
  it("veckostart är måndag", () => {
    expect(weekStart("2026-12-05")).toBe("2026-11-30"); // lördag → måndag
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
  });
  it("upsert ersätter samma dag utan att tappa midjemåttet", () => {
    let e = upsertBody([], { date: "2026-12-07", weight: 89, waist: 90 });
    e = upsertBody(e, { date: "2026-12-07", weight: 88.8, waist: null });
    expect(e).toEqual([{ date: "2026-12-07", weight: 88.8, waist: 90, habits: undefined }]);
  });
  it("räknar veckosnitt och förändring, nyast först", () => {
    const entries = [
      { date: "2026-12-07", weight: 89, waist: 90 },
      { date: "2026-12-09", weight: 88.6, waist: null },
      { date: "2026-12-14", weight: 88.5, waist: null },
      { date: "2026-12-16", weight: 88.3, waist: 89.5 },
    ];
    const w = bodyWeeks(entries);
    expect(w[0]).toMatchObject({ week: "2026-12-14", avgWeight: 88.4, weighIns: 2, waist: 89.5, change: -0.4 });
    expect(w[1]).toMatchObject({ week: "2026-12-07", avgWeight: 88.8, change: null });
  });
  it("justeringsregler", () => {
    expect(rateAdvice(null, 1).status).toBe("early");
    expect(rateAdvice(-0.4, 2).status).toBe("ok");
    expect(rateAdvice(-0.1, 3).status).toBe("slow");
    expect(rateAdvice(-0.9, 3).status).toBe("fast");
  });
});
