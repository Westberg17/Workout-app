import { fmtWeight } from "../progression";
import { useState } from "react";
import { localDate, sessionsForDay, targetFor } from "../store";
import type { AppState, SessionDef } from "../types";
import { Checklist } from "./ui";

const DAYS = ["Sön", "Mån", "Tis", "Ons", "Tor", "Fre", "Lör"];
const DAYS_LONG = ["Söndag", "Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag"];

/** Datum för veckans dagar, måndag först. */
export function weekDates(today = new Date()): Date[] {
  const d = new Date(today);
  const offset = (d.getDay() + 6) % 7; // mån = 0
  d.setDate(d.getDate() - offset);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d);
    x.setDate(d.getDate() + i);
    return x;
  });
}

interface Props {
  state: AppState;
  onStart: (s: SessionDef) => void;
  onResume: () => void;
}

export function Today({ state, onStart, onResume }: Props) {
  const now = new Date();
  const todayKey = localDate(now);
  const week = weekDates(now);
  const weekKeys = week.map((d) => localDate(d));
  const doneThisWeek = state.logs.filter((l) => !l.imported && weekKeys.includes(l.date));
  const choices = sessionsForDay(state, now.getDay());
  const doneToday = doneThisWeek.filter((l) => l.date === todayKey);
  const [picked, setPicked] = useState<string | null>(null);
  const todaySession =
    choices.find((s) => s.id === picked) ?? choices.find((s) => doneToday.some((l) => l.sessionId === s.id)) ?? choices[0];

  // Pass som var schemalagda tidigare i veckan men inte körts (schemat "rullar").
  // Ett alternativ (t.ex. PT istället för Överkropp) räknas som att dagens pass är gjort.
  const missed = week
    .filter((d) => localDate(d) < todayKey)
    .map((d) => sessionsForDay(state, d.getDay()))
    .filter((opts) => opts.length > 0 && !opts.some((s) => doneThisWeek.some((l) => l.sessionId === s.id)))
    .map((opts) => opts[0])
    .filter((s) => s.kind !== "mobility" && s.kind !== "class")
    .filter((s, i, arr) => arr.indexOf(s) === i);

  const others = state.program.sessions.filter((s) => !choices.includes(s) && !missed.some((m) => m.id === s.id));

  return (
    <div className="screen">
      <header className="page-head">
        <span className="eyebrow">
          {DAYS_LONG[now.getDay()]} {now.getDate()} {now.toLocaleDateString("sv-SE", { month: "long" })}
        </span>
        <h1>{todaySession ? (todaySession.kind === "mobility" ? "Rörlighetsdag" : "Dagens pass") : "Vilodag"}</h1>
      </header>

      <div className="week">
        {week.map((d) => {
          const key = localDate(d);
          const opts = sessionsForDay(state, d.getDay());
          const done = doneThisWeek.some((l) => l.date === key);
          return (
            <div key={key} className={`day ${key === todayKey ? "today" : ""} ${done ? "done" : ""} ${key < todayKey ? "past" : ""}`}>
              <span className="day-name">{DAYS[d.getDay()]}</span>
              <span className="day-dot" />
              <span className="day-sess">{opts.length ? opts.map((o) => o.short).join("/") : "Vila"}</span>
            </div>
          );
        })}
      </div>

      {state.active && (
        <button className="card resume" onClick={onResume}>
          <span className="eyebrow">Pågående pass</span>
          <strong>{state.active.sessionName}</strong>
          <span className="resume-cta">Fortsätt →</span>
        </button>
      )}

      {doneToday.length > 0 && (
        <div className="card done-card">
          <span className="eyebrow">Klart idag</span>
          <strong>{doneToday.map((l) => l.sessionName).join(", ")} ✓</strong>
        </div>
      )}

      {choices.length > 1 && (
        <div className="segmented" role="tablist">
          {choices.map((s) => (
            <button key={s.id} role="tab" className={`seg ${s === todaySession ? "on" : ""}`} onClick={() => setPicked(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
      )}

      {todaySession && <SessionHero state={state} session={todaySession} onStart={onStart} disabled={!!state.active} />}

      {!todaySession && (
        <div className="card">
          <span className="eyebrow">Vila</span>
          <p className="small">Ingen träning idag. En promenad räknas – sikta på ca 8 000 steg.</p>
        </div>
      )}

      {missed.length > 0 && (
        <section>
          <h2 className="section-title">Ej körda denna vecka</h2>
          <div className="pill-row">
            {missed.map((s) => (
              <button key={s.id} className="pill pill-warn" disabled={!!state.active} onClick={() => onStart(s)}>
                {s.name}
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title">Kör ett annat pass</h2>
        <div className="pill-row">
          {others.map((s) => (
            <button key={s.id} className="pill" disabled={!!state.active} onClick={() => onStart(s)}>
              {s.name}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function SessionHero({ state, session, onStart, disabled }: { state: AppState; session: SessionDef; onStart: (s: SessionDef) => void; disabled: boolean }) {
  return (
    <section className="card hero">
      <span className="eyebrow">{session.focus}</span>
      <h2 className="hero-title">{session.name}</h2>

      {session.exercises.length > 0 && (
        <ol className="plan">
          {session.exercises.map((def) => {
            const t = targetFor(state, def);
            return (
              <li key={def.id} className={def.priority === "B" ? "plan-b" : ""}>
                <span className="plan-name">
                  {def.priority === "B" && <span className="b-tag">B</span>}
                  {def.name}
                </span>
                <span className="plan-target">
                  {t.weight == null && def.load === "kg" ? "hitta vikt" : fmtWeight(t.weight, def.load)}
                  <span className="muted">
                    {" "}
                    · {def.sets}×{t.repLow === t.repHigh ? t.repLow : `${t.repLow}–${t.repHigh}`}
                  </span>
                  {t.trend === "up" && <span className="up-arrow"> ↑</span>}
                  {t.trend === "down" && <span className="down-arrow"> ↓</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {session.kind === "mobility" && <Checklist items={session.finisher} done={session.finisher.map(() => false)} onToggle={() => onStart(session)} />}
      {session.exercises.some((e) => e.priority === "B") && (
        <p className="muted small">B = stryks först vid tidsbrist. Minipass = bara övningarna utan B (ca 35–40 min).</p>
      )}

      {(session.kind === "cardio" || session.kind === "climb" || session.kind === "class") && (
        <ul className="bullets">
          {session.finisher.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}

      <button className="btn btn-primary btn-block" disabled={disabled} onClick={() => onStart(session)}>
        {session.kind === "mobility" ? "Starta rörlighetspass" : session.kind === "class" ? "Logga PT-passet" : "Starta pass"}
      </button>
    </section>
  );
}
