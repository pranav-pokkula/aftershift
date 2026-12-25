import { useState } from "react";
import rows from "../evaluation/policy/comparison.json";
export default function Results() {
  const [trial, select] = useState(1),
    [id, set] = useState("all");
  const batch = rows.filter((r) => r.trial === trial);
  const shown = batch.filter((r) => id === "all" || r.id === id);
  const total = (key: "balanced" | "semantic" | "lexical") =>
    shown.reduce((sum, x) => sum + x[key], 0);
  const best = Math.max(total("balanced"), total("semantic"), total("lexical"));
  const x = shown[0];
  return (
    <section className="trail" id="study">
      <div className="meta">
        <h2>Does AI save questions?</h2>
        <a href="https://github.com/pranav-pokkula/aftershift/blob/main/evaluation/policy/results.md">
          Read the study ↗
        </a>
      </div>
      <p>
        18 synthetic policies, four starting tests each. Every method must
        identify one rule. Count the extra yes or no answers it needs. Lower is
        better.
      </p>
      <div className="actions">
        <label>
          Case
          <select value={id} onChange={(e) => set(e.target.value)}>
            <option value="all">All 18 policies</option>
            {batch.map((r) => (
              <option key={r.id} value={r.id}>
                {r.domain}
              </option>
            ))}
          </select>
        </label>
        <label>
          Trial
          <select value={trial} onChange={(e) => select(+e.target.value)}>
            <option value={1}>First run</option>
            <option value={2}>Repeat</option>
          </select>
        </label>
        <button
          className="link"
          onClick={() => {
            select(1);
            set("departure");
          }}
        >
          Show a case AI made worse
        </button>
      </div>
      <div className="cells" aria-live="polite">
        {(["balanced", "lexical", "semantic"] as const).map((key, i) => (
          <div key={key}>
            <small>
              {
                [
                  "Balanced search",
                  "Text matching + search",
                  "Gemini + search",
                ][i]
              }
            </small>
            <b>
              {total(key)} {total(key) === 1 ? "question" : "questions"}
            </b>
            <div className="meter">
              <div style={{ width: (100 * total(key)) / best + "%" }} />
            </div>
          </div>
        ))}
      </div>
      {id === "all" ? (
        <p>
          Gemini-guided search identified{" "}
          {shown.filter((r) => r.semantic <= 8).length} of 18 rules within eight
          new answers. Balanced search identified{" "}
          {shown.filter((r) => r.balanced <= 8).length}. Both eventually
          resolved all 18. Recorded trials include{" "}
          {shown.filter((r) => r.error).length} fallback
          {shown.filter((r) => r.error).length === 1 ? "" : "s"}. These are
          simulated decisions, not timing measurements.
        </p>
      ) : (
        <>
          <p>{x.policy}</p>
          <p>
            {x.initial} rules matched the starting tests.{" "}
            {x.error
              ? x.error + " Balanced search took over."
              : x.exact
                ? "Gemini’s first proposal matched all 64 answers."
                : "Gemini proposed the wrong rule. Search recovered."}
          </p>
        </>
      )}
    </section>
  );
}
