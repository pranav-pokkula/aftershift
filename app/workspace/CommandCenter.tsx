"use client";
import { useState } from "react";
import type { View } from "../../lib/store";
import type { Send } from "./Inputs";
import { sample, solve } from "../../lib/compiler/portfolio";
import "./command.css";

function Capacity() {
  const [budget, set] = useState(9);
  const result = solve({ ...sample, budget });
  return (
    <details>
      <summary>Can both apps migrate together?</summary>
      <p>
        Separate capacity exercise · Two migrations need three units each. Both
        prefer the shared service at one credit per unit. It can handle four.
        Backup can take three at twice the price.
      </p>
      <label>
        Combined budget · {budget} credits{" "}
        <input
          type="range"
          min="6"
          max="12"
          value={budget}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <p aria-live="polite">
        Independent choices demand 6 of 4 units.{" "}
        {result.optimal
          ? "Exact search fits both for " +
            result.optimal.cost +
            " credits. " +
            result.optimal.order
              .map((x) => x.app + " → " + x.to)
              .join(" then ") +
            ". Undo in reverse order."
          : "No feasible split under this budget."}
      </p>
    </details>
  );
}
export default function CommandCenter({
  view,
  send,
  busy,
  error,
  leave,
}: {
  view: View;
  send: Send;
  busy: boolean;
  error: string;
  leave: (tab: "Overview" | "Changes") => void;
}) {
  const { certificate: c, ticketProbe } = view.state,
    e = c?.evidence;
  const done = !!c?.restoration,
    active = !!c?.applied && !done,
    ready = c && !c.applied && view.version === e?.version;
  const [index, select] = useState(1);
  const rows =
    c?.restoration?.afterServiceReset ??
    c?.post ??
    (e ? [...e.plan.checks[1], ...e.independent] : []);
  const stage = done
    ? "Restored"
    : active
      ? "Verified"
      : ready
        ? "Awaiting approval"
        : c
          ? "Approval expired"
          : "Impact detected";
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(c, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "continuity.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <main className="cc">
      <div className="cc-wrap">
        <header>
          <a href="/">╱╱ AFTERSHIFT</a>
          <nav>
            <button onClick={() => leave("Overview")}>Workspace</button>
            <button onClick={() => leave("Changes")}>Changes</button>
          </nav>
        </header>
        <div className="cc-line">
          <span>Continuity Command Center</span>
          <span>01 / Ticket routing</span>
        </div>
        <h1>
          {done
            ? "The old reader is back."
            : active
              ? "Both apps are routing again."
              : ready
                ? "One reader fixes both apps."
                : "One retirement. Two broken apps."}
        </h1>
        <p className="cc-lead">
          OpenAI retired text-davinci-003 on January 4, 2024. In this historical
          exercise, two student projects share one ticket router. Both need to
          distinguish billing from access problems.
        </p>
        <div className="cc-map" aria-label="Dependency paths">
          <div>
            <b>Desk</b>
            <b>Inbox</b>
          </div>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 22H24C52 22 48 50 76 50H100M0 78H24C52 78 48 50 76 50" />
          </svg>
          <b>Ticket router</b>
          <i />
          <b className={active || done ? "cc-ok" : "cc-bad"}>
            {active ? "Chat Completions" : "text-davinci-003"}
            <small>
              {active
                ? "Reader installed"
                : done
                  ? "Simulation reset"
                  : "HTTP 410 · simulated"}
            </small>
          </b>
        </div>
        <div className="cc-caption">
          Unaffected · Notes, Calendar and Expenses use other services.
        </div>
        <section className="cc-decision">
          <div>
            <strong role="status">{busy ? "Running checks…" : stage}</strong>
            <p>
              {done
                ? "Rollback restored the legacy configuration. It still returned 410 until the simulation reset."
                : active
                  ? "Chat reader installed in this isolated session. All four tickets passed after the change."
                  : ready
                    ? "The old reader failed. The repaired mapping passed all four checks. Authorize it for this session only."
                    : c
                      ? "Workspace changed. Rehearse again before approval."
                      : "Try the chat interface, check the response and repair the adapter. No customer systems change."}
            </p>
          </div>
          <button
            disabled={busy}
            onClick={() =>
              void send(
                active
                  ? { type: "restoreTickets" }
                  : ready
                    ? { type: "applyTickets", seal: c.seal }
                    : { type: "compileTickets" },
              )
            }
          >
            {active
              ? "Restore previous reader"
              : ready
                ? "Approve sandbox change"
                : c
                  ? "Rehearse again"
                  : "Rehearse migration"}{" "}
            →
          </button>
        </section>
        {error && <p role="alert">{error}</p>}
        <p className="cc-caption">
          Recorded Qwen responses and Gemini repair · Checks run now · No live
          outage
        </p>
        {c && e && (
          <>
            <section className="cc-proof">
              <div>
                <h2>Why the first reader failed</h2>
                <p>
                  Chat accepted the request. Both apps returned 502 because the
                  reader looked for a missing text field. Gemini proposed the
                  observed message path. The compiler checked it and parsed the
                  route as JSON.
                </p>
                <pre>
                  <span>− prompt → choices[0].text</span>
                  {"\n"}+ messages → choices[0].message.content{"\n"}+ parse
                  JSON → route
                </pre>
              </div>
              <div>
                <h2>
                  {done
                    ? "After service reset"
                    : active
                      ? "After installation"
                      : "Before approval"}
                </h2>
                {rows.map((r, i) => (
                  <div className="cc-row" key={r.input}>
                    <span>
                      {r.input}
                      <small>
                        {r.app} ·{" "}
                        {active || done
                          ? "recheck"
                          : i < 2
                            ? "rehearsal"
                            : "independent"}
                      </small>
                    </span>
                    <b>
                      {r.pass ? "✓" : "×"} {r.actual}
                    </b>
                  </div>
                ))}
              </div>
            </section>
            {c.applied && (
              <div className="cc-probe">
                <label>
                  Test installed reader{" "}
                  <select
                    value={index}
                    onChange={(ev) => select(+ev.target.value)}
                  >
                    {rows.map((x, i) => (
                      <option key={i} value={i}>
                        {x.input}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  disabled={busy}
                  onClick={() => void send({ type: "probeTicket", index })}
                >
                  Route ticket
                </button>
                <output>
                  {ticketProbe && ticketProbe.input === rows[index].input
                    ? ticketProbe.status + " · " + ticketProbe.route
                    : ""}
                </output>
              </div>
            )}
            <details>
              <summary>Inspect the failure and recovery certificate</summary>
              <p>
                {e.plan.trials[0].failure?.observed} Qwen declined a repair.
                Gemini suggested the same mapping as the deterministic planner.
                Two rehearsal attempts were sufficient.
              </p>
              <p>Approval seal · {c.seal}</p>
              <button onClick={download}>Download certificate</button>{" "}
              <a href="/evaluation/ticket-http.json">Original HTTP run</a>
            </details>
          </>
        )}
        <details>
          <summary>What did the provider actually change?</summary>
          <p>
            The{" "}
            <a href="https://openai.com/index/gpt-4-api-general-availability/">
              retirement announcement
            </a>{" "}
            offered a drop-in instruct model. This sandbox instead requires a{" "}
            <a href="https://help.openai.com/en/articles/7042661-moving-from-completions-to-chat-completions-in-the-openai-api">
              chat migration
            </a>
            . A local Qwen server provided both HTTP interfaces. The replay
            covers four fixed tickets.
          </p>
        </details>
        <Capacity />
        <details>
          <summary>How much did the model contribute?</summary>
          <p>
            On ten new tasks, catalog rules, rehearsed rules and the full
            compiler each matched all ten decisions. The local model alone and
            with optional tools each matched four. No demonstrated accuracy
            gain. Four tasks share a provider family.
          </p>
          <a href="/evaluation/ascension.json">Read raw decisions</a>
        </details>
      </div>
    </main>
  );
}
