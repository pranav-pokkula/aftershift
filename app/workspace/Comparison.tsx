"use client";
import { useEffect, useState } from "react";
type Method = "rules" | "llm" | "withoutRehearsal" | "full";
type Outcome = { selected: string | null; correct: boolean };
type Row = Record<Method, Outcome> & {
  id: string;
  split: string;
  expected: string[];
  notice: string;
};
const methods: [Method, string][] = [
  ["rules", "Static rules"],
  ["llm", "Local Qwen alone"],
  ["withoutRehearsal", "Verification removed"],
  ["full", "Full Autopilot"],
];
export function Comparison() {
  const [all, setRows] = useState<Row[]>([]),
    [split, splitBy] = useState("confirmation"),
    [id, select] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/evaluation/comparison.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => setRows(data.results))
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, []);
  const rows = all.filter((r) => r.split === split);
  const row = rows.find((r) => r.id === id) ?? rows[0];
  return (
    <section className="panel">
      <header>
        <div>
          <small>Local Qwen · frozen synthetic cases</small>
          <h2>Recovery decisions compared</h2>
        </div>
      </header>
      {row ? (
        <>
          <p>
            Each method received the notice, portfolio, requirements and
            catalog. A correct result selects an acceptable replacement or
            abstains when migration is infeasible or unnecessary.
          </p>
          <label>
            Case set
            <select
              value={split}
              onChange={(e) => {
                splitBy(e.target.value);
                select("");
              }}
            >
              <option value="confirmation">
                Separate confirmation set · 16 cases
              </option>
              <option value="held-out">
                Original frozen set · release retest
              </option>
              <option value="development">Development scenarios</option>
              <option value="repeat">Repeat observations</option>
            </select>
          </label>
          {methods.map(([key, title]) => (
            <div className="row" key={key}>
              <strong>{title}</strong>
              <span>
                {rows.filter((r) => r[key].correct).length} / {rows.length}{" "}
                correct
              </span>
            </div>
          ))}
          <label>
            Inspect an evaluation case
            <select value={row.id} onChange={(e) => select(e.target.value)}>
              {rows.map((r) => (
                <option key={r.id}>{r.id}</option>
              ))}
            </select>
          </label>
          <p>
            {row.notice}
            <small>
              Accepted outcome · {row.expected.join(" or ") || "Abstain"}
            </small>
          </p>
          {methods.map(([key, title]) => (
            <p key={key}>
              {title} · {row[key].selected ?? "Abstain"}{" "}
              <b className={row[key].correct ? "ok" : "warn"}>
                {row[key].correct ? "Match" : "Miss"}
              </b>
            </p>
          ))}
        </>
      ) : (
        <p>
          {error
            ? "Could not load the comparative run."
            : "Loading measured outcomes…"}
        </p>
      )}
      <a href="/evaluation/comparison.json">
        Inspect inputs, raw outputs, tokens and latency
      </a>
    </section>
  );
}
