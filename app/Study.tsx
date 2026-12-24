import { useState } from "react";
import cases from "../evaluation/semantic/cases.json";
import replay from "../public/evaluation/semantic-replay.json";
import {
  task,
  compile,
  lexical,
  rehearse,
  testPlan,
  type Plan,
} from "../lib/semantic/adapter";
export function Study() {
  const [id, choose] = useState("counter"),
    [repeat, round] = useState(1);
  const t = task.parse(cases.find((c) => c.id === id));
  const record = replay.find((r) => r.id === id && r.repeat === repeat)!;
  const ai = record.plan ? compile(t, record.plan) : null;
  const full = rehearse(t, ai);
  function outcome(p: Plan | null, reason?: string) {
    if (!p) return <p>{reason || "No mapping"}</p>;
    const rows = testPlan(t, p);
    return (
      <>
        <b>
          {rows.filter((c) => c.passed).length} / {rows.length} examples passed
        </b>
        {p.map((m) => (
          <code key={m.key}>
            {m.key} ← {m.path} · {m.op}
          </code>
        ))}
        <pre>{JSON.stringify(rows[0].actual, null, 2)}</pre>
      </>
    );
  }
  return (
    <div className="replay">
      <div className="actions">
        <label>
          API
          <select value={id} onChange={(ev) => choose(ev.target.value)}>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.provider}
              </option>
            ))}
          </select>
        </label>
        <label>
          Recording
          <select value={repeat} onChange={(ev) => round(+ev.target.value)}>
            <option value={1}>First run</option>
            <option value={2}>Repeat</option>
          </select>
        </label>
        <a href={t.source} target="_blank" rel="noreferrer">
          Provider reference ↗
        </a>
      </div>
      <p>{t.notice}</p>
      <div className="cells" aria-live="polite">
        <div>
          <small>Name and unit rules</small>
          {outcome(lexical(t))}
        </div>
        <div>
          <small>Gemini · recorded</small>
          {outcome(
            ai,
            record.error
              ? "Request failed"
              : record.invalid
                ? "Invalid proposal"
                : "Declined",
          )}
        </div>
        <div>
          <small>After verification</small>
          {outcome(full.accepted, "Blocked by the test contract")}
        </div>
      </div>
      <details>
        <summary>Show the first example and requirements</summary>
        <pre>
          {JSON.stringify({ targets: t.targets, ...t.examples[0] }, null, 2)}
        </pre>
      </details>
      <p>
        First output shown. The browser recomputes all checks on synthetic
        examples. Unsupported cases explicitly require abstention. No new
        inference.
      </p>
    </div>
  );
}
