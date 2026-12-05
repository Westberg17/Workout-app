import { useState } from "react";
import { fmtNum } from "../progression";
import { BODY_GOAL, HABITS, MEALS, WEEKLY_RULES, rateAdvice } from "../nutrition";
import { bodyWeeks, localDate, upsertBody } from "../store";
import type { AppState, BodyEntry } from "../types";
import { Checklist, Stepper } from "./ui";

export function Body({ state, setState }: { state: AppState; setState: (f: (s: AppState) => AppState) => void }) {
  const today = localDate();
  const entries = state.body ?? [];
  const todayEntry = entries.find((e) => e.date === today);
  const lastWeight = [...entries].reverse().find((e) => e.weight != null)?.weight ?? null;
  const lastWaist = [...entries].reverse().find((e) => e.waist != null)?.waist ?? null;

  const [weight, setWeight] = useState<number | null>(todayEntry?.weight ?? null);
  const [waist, setWaist] = useState<number | null>(todayEntry?.waist ?? null);
  const [saved, setSaved] = useState(false);

  const save = (patch: Partial<BodyEntry>) =>
    setState((s) => ({ ...s, body: upsertBody(s.body ?? [], { date: today, weight: null, waist: null, ...patch }) }));

  const weeks = bodyWeeks(entries);
  const withAvg = weeks.filter((w) => w.avgWeight != null);
  const current = withAvg[0];
  const advice = rateAdvice(current?.change ?? null, withAvg.length);
  const habitsDone = new Set(todayEntry?.habits ?? []);

  const toGo = current?.avgWeight != null ? Math.max(0, current.avgWeight - BODY_GOAL.high) : null;

  return (
    <div className="screen">
      <header className="page-head">
        <span className="eyebrow">
          Mål {BODY_GOAL.low}–{BODY_GOAL.high} kg · {fmtNum(-BODY_GOAL.rateMax)}–{fmtNum(-BODY_GOAL.rateMin)} kg/vecka
        </span>
        <h1>Kropp & kost</h1>
      </header>

      <section className="card form">
        <span className="eyebrow">Idag · morgonvikt</span>
        <div className="grid2">
          <div>
            <label className="label">Vikt</label>
            <Stepper value={weight} step={0.1} unit="kg" placeholder={lastWeight != null ? fmtNum(lastWeight) : "kg"} onChange={(v) => { setWeight(v); setSaved(false); }} />
          </div>
          <div>
            <label className="label">Midja (1 g/vecka)</label>
            <Stepper value={waist} step={0.5} unit="cm" placeholder={lastWaist != null ? fmtNum(lastWaist) : "cm"} onChange={(v) => { setWaist(v); setSaved(false); }} />
          </div>
        </div>
        <button
          className="btn btn-primary btn-block"
          disabled={weight == null && waist == null}
          onClick={() => {
            save({ weight, waist });
            setSaved(true);
          }}
        >
          {saved ? "Sparat ✓" : todayEntry ? "Uppdatera dagens mätning" : "Spara"}
        </button>
      </section>

      <section className={`card advice advice-${advice.status}`}>
        <span className="eyebrow">Den här veckan</span>
        {current ? (
          <div className="stats">
            <div className="stat">
              <strong>{fmtNum(current.avgWeight!)}</strong>
              <span>snitt kg ({current.weighIns} vägn.)</span>
            </div>
            <div className="stat">
              <strong>{current.change == null ? "–" : `${current.change > 0 ? "+" : ""}${fmtNum(current.change)}`}</strong>
              <span>mot förra veckan</span>
            </div>
            <div className="stat">
              <strong>{toGo == null ? "–" : fmtNum(Math.round(toGo * 10) / 10)}</strong>
              <span>kg kvar till {BODY_GOAL.high}</span>
            </div>
          </div>
        ) : (
          <p className="small muted">Inga vägningar ännu.</p>
        )}
        <p className="small">{advice.text}</p>
      </section>

      <section>
        <h2 className="section-title">Dagens kostvanor</h2>
        <div className="card">
          <Checklist
            items={HABITS.map((h) => h.label)}
            done={HABITS.map((h) => habitsDone.has(h.id))}
            onToggle={(i) => {
              const next = new Set(habitsDone);
              const id = HABITS[i].id;
              if (next.has(id)) next.delete(id);
              else next.add(id);
              save({ habits: [...next] });
            }}
          />
        </div>
      </section>

      <section>
        <h2 className="section-title">Grunddagen</h2>
        <div className="card">
          {MEALS.map((m) => (
            <div key={m.name} className="meal-row">
              <span className="meal-time">{m.time}</span>
              <div>
                <strong>{m.name}</strong>
                <p className="small muted">{m.items}</p>
              </div>
            </div>
          ))}
        </div>
        <ul className="bullets small">
          {WEEKLY_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      {weeks.length > 0 && (
        <section>
          <h2 className="section-title">Veckor</h2>
          <div className="card">
            <div className="week-row week-head">
              <span>Vecka från</span>
              <span>Snitt</span>
              <span>Förändr.</span>
              <span>Midja</span>
            </div>
            {weeks.map((w) => (
              <div key={w.week} className="week-row">
                <span>{new Date(w.week + "T12:00:00").toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}</span>
                <span>{w.avgWeight == null ? "–" : `${fmtNum(w.avgWeight)} kg`}</span>
                <span className={w.change != null && w.change < 0 ? "down-arrow" : ""}>
                  {w.change == null ? "–" : `${w.change > 0 ? "+" : ""}${fmtNum(w.change)}`}
                </span>
                <span>{w.waist == null ? "–" : `${fmtNum(w.waist)} cm`}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
