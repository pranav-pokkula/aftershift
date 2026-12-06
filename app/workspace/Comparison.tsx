"use client";
import migration from "../../public/evaluation/provider-migration.json";
import { referenceContracts } from "../../lib/contracts";
import { useEffect, useState } from "react";
type Method = "rules" | "rulesRehearsal" | "llm" | "withoutRehearsal" | "full";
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
  ["rulesRehearsal", "Rules + rehearsal"],
  ["withoutRehearsal", "AI without rehearsal"],
  ["full", "Full Autopilot"],
];
export function Comparison() {
  const [all, setRows] = useState<Row[]>([]),
    [split, splitBy] = useState("confirmation"),
    [id, select] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/evaluation/five-arm.json", { signal: controller.signal })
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
                Frozen operating conditions · 44 cases
              </option>
              <option value="development">
                Development operating conditions · 16 cases
              </option>
              <option value="legacy-confirmation">
                Earlier confirmation set · 16 cases
              </option>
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
      <p>
        On the frozen operating conditions, rules plus rehearsal and full
        Autopilot tied. The first pass missed two unfamiliar phrasings. Each
        notice was evaluated under four operating conditions.
      </p>
      <details className="migration-lab">
        <summary>Genuine model migration</summary>
        <p>
          The isolated app switched from local Qwen (5/6) to hosted Gemini
          (6/6). Restoring the previous configuration passed a fresh billing
          request.
        </p>
        {migration.migrated.map((row, i) => {
          const local = migration.initial[i],
            example = referenceContracts.find((c) => c.family === row.family)!
              .cases[row.case];
          return (
            <div className="row" key={row.family + row.case}>
              <span>
                {example.input || "Empty request"}
                <small>
                  {row.family} · expected {JSON.stringify(example.expected)}
                </small>
              </span>
              <span>
                <b className={local.checks.passed ? "ok" : "warn"}>
                  Qwen {local.checks.passed ? "pass" : "fail"}
                </b>
                <small>{JSON.stringify(local.observed.body)}</small>
              </span>
              <span>
                <b className={row.checks.passed ? "ok" : "warn"}>
                  Gemini {row.checks.passed ? "pass" : "fail"}
                </b>
                <small>{JSON.stringify(row.observed.body)}</small>
              </span>
            </div>
          );
        })}
        <a href="/evaluation/provider-migration.json">
          Read responses, latency and token usage
        </a>
      </details>
      <details>
        <summary>Hosted Flash-Lite comparison</summary>
        <p>
          On 15 previously seen notices, standalone Flash-Lite matched eight
          outcomes. Rules with rehearsal and full Autopilot each matched all 15.
          Source checks rejected three live classifications.
        </p>
        <a href="/evaluation/flash-lite-comparison.json">
          Inspect the hosted five-arm run
        </a>
        <p>
          <a href="/evaluation/provider-migration-lite.json">
            Inspect the Flash-Lite HTTP migration and rollback
          </a>
        </p>
      </details>
      <a href="/evaluation/five-arm.json">
        Inspect inputs, raw outputs, tokens and latency
      </a>
    </section>
  );
}
