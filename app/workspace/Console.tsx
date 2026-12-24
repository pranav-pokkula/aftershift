"use client";
import { useEffect, useState, useRef } from "react";
import type { View } from "../../lib/store";
import type { State } from "../../lib/workflow";
import { trace } from "../../lib/manifest";
import { scenarios, catalog, origin } from "../../lib/catalog";
import { Comparison } from "./Comparison";
import { Radar, Studio, WhatIf } from "./Tools";
import { Autopilot } from "./Autopilot";
import { Atlas } from "./Atlas";
import { Inputs, type Send } from "./Inputs";
import "./workspace.css";
import CommandCenter from "./CommandCenter";
const sections = [
  "Overview",
  "Autopilot",
  "Applications",
  "Connections",
  "Changes",
  "Rehearsals",
  "Settings",
  "Evaluation lab",
  "Audit trail",
] as const;
type Tab = (typeof sections)[number];
const money = (c: number, code = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(
    c / 100,
  );
async function workspaceRequest(
  kind: State["kind"],
  data?: unknown,
  resume = false,
  retry = true,
): Promise<View> {
  const res = await fetch(
    "/api/workspace?kind=" + kind + (resume ? "&resume=1" : ""),
    {
      cache: "no-store",
      signal: AbortSignal.timeout(28000),
      ...(data
        ? {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    },
  );
  if (
    retry &&
    res.status === 503 &&
    (resume || (data as { type?: string })?.type === "open")
  ) {
    await res.body?.cancel();
    await new Promise((r) => setTimeout(r, 1800));
    return workspaceRequest(kind, data, resume, false);
  }
  const body = await res
    .json()
    .catch(() => ({ error: "Service unavailable. Please retry." }));
  if (!res.ok) throw Error(body.error || "Could not reach the workspace.");
  return body as View;
}
export default function Console({
  kind,
  compiler,
}: {
  kind: State["kind"];
  compiler?: boolean;
}) {
  const [v, V] = useState<View | null>(null),
    [tab, T] = useState<Tab>("Overview"),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [notice, N] = useState(""),
    [secondary, setSecondary] = useState(""),
    [budget, U] = useState(""),
    [live, L] = useState<boolean | "replay">(false),
    [inject, I] = useState(false),
    [injectFinal, setInjectFinal] = useState(false),
    [organization, O] = useState(""),
    [portfolio, P] = useState("Studio"),
    [light, H] = useState(false);
  const api = (data?: unknown) => workspaceRequest(kind, data);
  const once = useRef(false);
  const [center, showCenter] = useState(!!compiler);
  const opening = useRef<string | null>(null);
  async function start() {
    B(true);
    E("");
    try {
      const found: View | null = await workspaceRequest(kind, undefined, true);
      const data =
        found?.state.kind === kind
          ? found
          : await api({
              type: "open",
              kind,
              requestId: (opening.current ??= crypto.randomUUID()),
            });
      opening.current = null;
      V(data);
      U(String(data.state.budget / 100));
      O(data.state.graph.organization);
      if (data.state.pilot?.active || (!compiler && data.state.pilot))
        T("Autopilot");
      if (data.state.pilot?.active)
        await api({ type: "resumeInvestigation", workspace: data.id });
    } catch (e) {
      E(String((e as Error).message));
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    if (!once.current) {
      once.current = true;
      void start();
    }
  }, [kind]);
  const send: Send = async (cmd) => {
    if (!v || busy) return false;
    B(true);
    E("");
    try {
      const data = await api({
        workspace: v.id,
        version: v.version,
        operation: crypto.randomUUID(),
        command: cmd,
      });
      V(data);
      U(String(data.state.budget / 100));
      return true;
    } catch (e) {
      E((e as Error).message);
      try {
        V(await api());
      } catch {}
      return false;
    } finally {
      B(false);
    }
  };
  const [resumeAttempt, retryPilot] = useState(0);
  useEffect(() => {
    if (!v?.state.pilot?.active || tab !== "Autopilot") return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    let unchanged = 0;
    async function tick() {
      try {
        const data = await workspaceRequest(kind);
        if (disposed) return;
        V((old) => (!old || data.version >= old.version ? data : old));
        if (data.state.pilot?.active && data.version === v?.version) {
          if (++unchanged === 40 || unchanged === 95)
            await workspaceRequest(kind, {
              type: "resumeInvestigation",
              workspace: data.id,
            });
          if (unchanged >= 115) {
            E("The last checkpoint is saved. Retry to resume investigation.");
            return;
          }
          timer = setTimeout(tick, 600);
        }
      } catch (e) {
        if (!disposed) E((e as Error).message);
      }
    }
    timer = setTimeout(tick, 200);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [v?.id, v?.version, tab, resumeAttempt, kind]);
  const nav = (t: Tab) => {
    showCenter(false);
    T(t);
    E("");
    window.scrollTo(0, 0);
  };
  if (!v)
    return (
      <main className="initial">
        <a href="/">AFTERSHIFT</a>
        <h1>{error ? "Workspace unavailable" : "Opening workspace…"}</h1>
        <p role="status">{error || "Connecting to isolated storage."}</p>
        {!busy && <button onClick={start}>Try again</button>}
      </main>
    );
  if (center && kind === "demo")
    return (
      <CommandCenter
        view={v}
        send={send}
        busy={busy}
        error={error}
        leave={nav}
      />
    );
  const s = v.state,
    scenario = scenarios.find((x) => x.id === s.scenario)!,
    target = s.facts?.providerId,
    paths = target ? trace(s.graph, target) : [],
    run = s.runs.at(-1),
    apps = s.graph.nodes.filter((n) => n.kind === "application"),
    name = (id: string) => s.graph.nodes.find((n) => n.id === id)?.name ?? id;
  const overviewTarget =
    s.phase === "Verified"
      ? null
      : (target ?? (kind === "demo" ? origin : null));
  const overviewPaths = overviewTarget ? trace(s.graph, overviewTarget) : [];
  const atRisk = apps.filter((a) => overviewPaths.some((p) => p.node === a.id));
  const missingContracts = s.graph.nodes.filter(
    (n) => n.kind === "capability" && !n.contract,
  );
  const pendingLinks = s.graph.edges.filter((e) =>
    ["unverified", "stale", "conflicting"].includes(e.status),
  );
  const sourceText = notice || (kind === "demo" ? scenario.notice : s.source);
  const launch = async (hosted = false) => {
    const featured = tab === "Overview" && kind === "demo";
    if (
      await send({
        type: "autopilot",
        text: featured ? scenario.notice : sourceText,
        live: hosted ? true : featured ? "replay" : live,
        secondary: !featured && secondary.trim() ? secondary : undefined,
        injectRelay: inject,
        injectFinal,
      })
    )
      nav("Autopilot");
  };
  const mode = (
    <label className="mode">
      Interpretation & planning
      <select
        value={live === "replay" ? "replay" : live ? "live" : "deterministic"}
        onChange={(e) =>
          L(e.target.value === "replay" ? "replay" : e.target.value === "live")
        }
      >
        <option value="deterministic">Deterministic</option>
        <option value="replay">Recorded Qwen response · sample inputs</option>
        <option value="live" disabled={!v.live}>
          {v.modelLabel} live{v.live ? "" : " · unavailable"}
        </option>
      </select>
      {live === true && v.modelLabel === "Gemini" && (
        <small>
          Live mode sends the redacted notice and portfolio context to Google.
          Use authorized, non-sensitive inputs.
        </small>
      )}
    </label>
  );
  const constraint = (
    <form
      className="inline"
      onSubmit={(e) => {
        e.preventDefault();
        void send({ type: "budget", cents: Math.round(Number(budget) * 100) });
      }}
    >
      <label>
        Monthly budget · USD
        <input
          type="number"
          required
          step=".01"
          min="0"
          value={budget}
          onChange={(e) => U(e.target.value)}
        />
      </label>
      <button>Update budget</button>
    </form>
  );
  const audit = (
    <section className="panel">
      <header>
        <h2>Operation history</h2>
        <small>UTC</small>
      </header>
      {v.audit.map((a) => (
        <div className="row" key={a.version}>
          <span>
            <strong>{a.detail}</strong>
            <small>
              {new Date(a.observed_at).toISOString()} · {a.mode}
            </small>
          </span>
          {a.checkpoints?.length > 1 && (
            <details>
              <summary>Workflow checkpoints</summary>
              {a.checkpoints.map((c, i) => (
                <small key={i}>
                  {c.phase} · {new Date(c.at).toISOString()}
                </small>
              ))}
            </details>
          )}
          <code>v{a.version}</code>
        </div>
      ))}
    </section>
  );
  return (
    <div className={"console" + (light ? " light" : "")}>
      <aside>
        <a className="wordmark" href="/">
          <i>╱╱</i> AFTERSHIFT
        </a>
        <small>Workspace</small>
        <nav>
          {sections.map((n, i) => (
            <button
              key={n}
              className={
                (tab === n ? "selected " : "") + (i === 6 ? "divider" : "")
              }
              aria-current={tab === n ? "page" : undefined}
              onClick={() => nav(n)}
            >
              <span aria-hidden="true">
                {["▦", "↗", "▤", "⌘", "⌁", "⤨", "⚙", "▥", "≡"][i]}
              </span>
              {n}
            </button>
          ))}
        </nav>
        <footer>
          <i /> {kind === "demo" ? "Judge session" : "Private session"}
          <small>Expires after 24 hours</small>
        </footer>
      </aside>
      <main>
        <div className="crumb">
          <a href="/">AFTERSHIFT</a>
          <span>/</span>
          {s.graph.organization}
          <b>{kind === "demo" ? "Synthetic demo" : "Customer workspace"}</b>
        </div>
        <div className="title">
          <div>
            <small>{s.portfolioType} / Continuity workspace</small>
            <h1>{tab}</h1>
          </div>
          <span className="version">State v{v.version}</span>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div role="status" className="status">
          {busy ? "Operation in progress…" : ""}
        </div>
        <fieldset disabled={busy} className="body-fields">
          {tab === "Overview" && (
            <>
              {kind === "demo" && (
                <button className="cc-entry" onClick={() => showCenter(true)}>
                  Open Continuity Compiler · Historical API migration →
                </button>
              )}
              <section className="panel feature pilot-intro">
                <div>
                  <small>
                    {kind === "demo"
                      ? "Synthetic disruption"
                      : "Portfolio investigation"}
                  </small>
                  <h2>
                    {kind === "demo"
                      ? scenario.title
                      : "Investigate a vendor change"}
                  </h2>
                  <p>
                    {kind === "demo"
                      ? scenario.notice
                      : "Add application dependencies and a source notice to trace the impact."}
                  </p>
                  {!!atRisk.length && (
                    <p className="impact-line">
                      Affected · {atRisk.map((a) => a.name).join(" and ")}
                    </p>
                  )}
                </div>
                <div className="pilot-actions">
                  <small>
                    {s.source
                      ? s.phase + " · " + s.facts?.kind
                      : kind === "demo"
                        ? "Recorded Qwen · executable simulated adapters"
                        : ""}
                  </small>
                  {s.pilot ? (
                    <button
                      className="primary"
                      onClick={() => nav("Autopilot")}
                    >
                      Open investigation
                    </button>
                  ) : kind === "demo" ? (
                    <button className="primary" onClick={() => void launch()}>
                      Run Autopilot
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={() =>
                        nav(apps.length ? "Changes" : "Connections")
                      }
                    >
                      {apps.length ? "Add a notice" : "Add first application"}
                    </button>
                  )}
                  {apps.length > 0 && (
                    <button onClick={() => nav("Changes")}>
                      Inspect change
                    </button>
                  )}
                  {kind === "demo" && v.live && !s.pilot && (
                    <button onClick={() => void launch(true)}>
                      Run with live {v.modelLabel}
                    </button>
                  )}
                </div>
              </section>
              <div className="stats">
                {[
                  [String(apps.length), "Applications"],
                  [
                    String(
                      s.graph.nodes.filter((n) => n.kind === "provider").length,
                    ),
                    "External providers",
                  ],
                  [
                    String(
                      s.graph.edges.filter(
                        (e) =>
                          e.status !== "confirmed" &&
                          e.status !== "authoritative",
                      ).length,
                    ),
                    "Links to review",
                  ],
                  [String(s.runs.length), "Rehearsals"],
                ].map(([num, txt]) => (
                  <div key={txt}>
                    <small>{txt}</small>
                    <strong>{num}</strong>
                  </div>
                ))}
              </div>
              <Atlas graph={s.graph} target={overviewTarget} />
              {(missingContracts.length > 0 || pendingLinks.length > 0) && (
                <section className="panel">
                  <header>
                    <h2>Evidence to review</h2>
                    <button onClick={() => nav("Applications")}>
                      Inspect applications
                    </button>
                  </header>
                  {!!missingContracts.length && (
                    <p>
                      {missingContracts.map((n) => n.name).join(", ")}
                      <small>
                        Missing a behavioral contract. Supply the capability
                        requirements in a reviewed manifest before rehearsing a
                        replacement.
                      </small>
                    </p>
                  )}
                  {!!pendingLinks.length && (
                    <p>
                      {pendingLinks.length} uncertain dependencies
                      <small>
                        Review the evidence and confirm or remove each
                        relationship to resolve its impact.
                      </small>
                    </p>
                  )}
                </section>
              )}
              <section className="panel">
                <header>
                  <h2>Known expenditure</h2>
                  <button onClick={() => nav("Connections")}>Inventory</button>
                </header>
                {Object.entries(v.totals).map(([c, g]) => (
                  <p key={c}>
                    {money(g.monthly, c)} monthly recurring ·{" "}
                    {g.unknownUsage ===
                    s.bills.filter((b) => b.currency === c).length
                      ? "Usage unknown"
                      : money(g.usage, c) + " known usage"}{" "}
                    ·{" "}
                    {g.unknownCredit ===
                    s.bills.filter((b) => b.currency === c).length
                      ? "Credits unknown"
                      : money(g.credit, c) + " known credits"}
                    <small>
                      {g.unknownRecurring} unknown recurring · {g.unknownUsage}{" "}
                      unknown usage · {g.unknownCredit} unknown credit records
                    </small>
                  </p>
                ))}
                {!s.bills.length && (
                  <p>Add billing evidence to see currency-specific totals.</p>
                )}
              </section>
            </>
          )}
          {tab === "Applications" && (
            <>
              <section className="panel">
                <header>
                  <h2>Connected applications</h2>
                  <button onClick={() => nav("Connections")}>
                    Add application
                  </button>
                </header>
                {apps.map((a) => (
                  <details key={a.id}>
                    <summary>{a.name}</summary>
                    {trace(s.graph, a.id, "upstream", true).map((p) => (
                      <p key={p.node}>
                        {p.path.slice().reverse().map(name).join(" → ")}
                      </p>
                    ))}
                  </details>
                ))}
              </section>
              <Atlas graph={s.graph} target={target} />
              <section className="panel">
                <h2>Dependency evidence</h2>
                {s.graph.edges.map((e) => (
                  <div className="row" key={e.from + e.to}>
                    <span>
                      <strong>
                        {name(e.from)} → {name(e.to)}
                      </strong>
                      <small>
                        {e.status} · {e.source}
                      </small>
                    </span>
                    <div>
                      <button
                        onClick={() =>
                          void send({
                            type: "edge",
                            from: e.from,
                            to: e.to,
                            decision: "confirm",
                          })
                        }
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() =>
                          void send({
                            type: "edge",
                            from: e.from,
                            to: e.to,
                            decision: "remove",
                          })
                        }
                      >
                        Remove link
                      </button>
                    </div>
                  </div>
                ))}
                <button onClick={() => nav("Connections")}>
                  Import application
                </button>
              </section>
              <section className="panel">
                <h2>Import history</h2>
                {s.imports.length ? (
                  s.imports.map((r, i) => (
                    <p key={i}>
                      {r.method} · {r.detail}
                      <small>{r.when}</small>
                    </p>
                  ))
                ) : (
                  <p>No manual imports recorded.</p>
                )}
              </section>
            </>
          )}
          {tab === "Connections" && (
            <Inputs s={s} keys={v.billKeys} send={send} />
          )}
          {tab === "Autopilot" && (
            <>
              {s.pilot ? (
                <Autopilot view={v} send={send} />
              ) : (
                <section className="panel">
                  <h2>Investigate a disruption</h2>
                  <p>{sourceText || "Import a source notice to begin."}</p>
                  {mode}
                  <button
                    className="primary"
                    disabled={!sourceText}
                    onClick={() => void launch()}
                  >
                    Run Autopilot
                  </button>
                </section>
              )}
              {error && s.pilot?.active && (
                <button
                  onClick={async () => {
                    E("");
                    try {
                      await api({
                        type: "resumeInvestigation",
                        workspace: v.id,
                      });
                      retryPilot((n) => n + 1);
                    } catch (e) {
                      E((e as Error).message);
                    }
                  }}
                >
                  Retry checkpoint
                </button>
              )}
              <div className="panel">
                <button onClick={() => nav("Changes")}>
                  Change scenario or notice
                </button>{" "}
                <button onClick={() => nav("Rehearsals")}>
                  Manual rehearsal controls
                </button>
              </div>
            </>
          )}
          {tab === "Changes" && (
            <>
              <Radar
                s={s}
                send={async (cmd) => {
                  const ok = await send(cmd);
                  if (ok && cmd.type === "investigateEvent") nav("Autopilot");
                  return ok;
                }}
              />
              <WhatIf s={s} send={send} />
              <section className="panel">
                {kind === "demo" && (
                  <label>
                    Demo scenario
                    <select
                      value={s.scenario}
                      onChange={async (e) => {
                        if (
                          await send({ type: "scenario", id: e.target.value })
                        ) {
                          N("");
                          I(false);
                          setInjectFinal(false);
                        }
                      }}
                    >
                      {scenarios.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <h2>
                  {kind === "demo" ? scenario.title : "Vendor announcement"}
                </h2>
                <label>
                  Source notice
                  <textarea
                    key={s.scenario}
                    value={notice || (kind === "demo" ? scenario.notice : "")}
                    onChange={(e) => N(e.target.value)}
                  />
                </label>
                <label>
                  Import TXT or Markdown
                  <input
                    type="file"
                    accept=".txt,.md,text/plain,text/markdown"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        if (f.size > 8000) E("Choose a notice under 8 KB.");
                        else N(await f.text());
                      }
                    }}
                  />
                </label>
                {kind === "demo" && (
                  <details>
                    <summary>Controlled simulation faults</summary>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={inject}
                        onChange={(e) => I(e.target.checked)}
                      />
                      Malformed Relay login response
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={injectFinal}
                        onChange={(e) => setInjectFinal(e.target.checked)}
                      />
                      Malformed response after approval
                    </label>
                  </details>
                )}
                <details>
                  <summary>Concurrent disruption</summary>
                  <label>
                    Second provider notice
                    <textarea
                      value={secondary}
                      maxLength={2000}
                      onChange={(e) => setSecondary(e.target.value)}
                      placeholder="Relay Standard v2 will retire on 2028-08-01."
                    />
                  </label>
                  <p>
                    A confirmed replacement retirement excludes that candidate.
                    A second migration involving active applications requires
                    separate review.
                  </p>
                </details>
                {mode}
                <button className="primary" onClick={() => void launch()}>
                  Run Autopilot
                </button>
                <button
                  className="primary"
                  onClick={() =>
                    void send({
                      type: "notice",
                      text: notice || (kind === "demo" ? scenario.notice : ""),
                      live,
                    })
                  }
                >
                  Interpret notice
                </button>
              </section>
              {s.facts && (
                <section className="panel">
                  <header>
                    <h2>Source evidence</h2>
                    <small>{s.telemetry[0]?.mode}</small>
                  </header>
                  <blockquote>{s.facts.excerpt}</blockquote>
                  <p>
                    {s.facts.kind} ·{" "}
                    {target ? name(target) : "Provider unknown"} ·{" "}
                    {s.facts.version ?? "Version unknown"} ·{" "}
                    {s.facts.date ?? "Date unknown"}
                    {s.facts.limit ? " · " + s.facts.limit + " requests" : ""}
                  </p>
                  {s.facts.ambiguities.map((a) => (
                    <p className="warn" key={a}>
                      {a}
                    </p>
                  ))}
                  <h3>Affected paths</h3>
                  {paths.map((p) => (
                    <p key={p.node}>
                      {p.path.map(name).join(" → ")}{" "}
                      <small>{p.direct ? "Direct" : "Transitive"}</small>
                    </p>
                  ))}
                  <button
                    className="primary"
                    disabled={!!s.facts.ambiguities.length}
                    onClick={async () => {
                      if (await send({ type: "plan", live })) nav("Rehearsals");
                    }}
                  >
                    Generate recovery plans
                  </button>
                </section>
              )}
              <details className="panel">
                <summary>Change history · {s.history.length}</summary>
                {s.history
                  .slice()
                  .reverse()
                  .map((h, i) => (
                    <p key={i}>
                      {h.when}
                      <small>{h.source}</small>
                    </p>
                  ))}
              </details>
            </>
          )}
          {tab === "Rehearsals" && (
            <>
              <Studio s={s} send={send} />
              <section className="panel">
                <header>
                  <div>
                    <small>Controlled execution</small>
                    <h2>Migration rehearsal</h2>
                  </div>
                  <span className="badge">{s.phase}</span>
                </header>
                <div className="compare">
                  <div>
                    <small>Current dependency</small>
                    <strong>
                      {target
                        ? name(
                            s.phase === "Verified" && run
                              ? run.providerId
                              : target,
                          )
                        : "Select a change"}
                    </strong>
                  </div>
                  <div>
                    <small>Tested alternative</small>
                    <strong>
                      {catalog.find((c) => c.id === run?.providerId)?.name ??
                        "Awaiting rehearsal"}
                    </strong>
                  </div>
                </div>
                {constraint}
                {!s.facts ? (
                  <button onClick={() => nav("Changes")}>Open changes</button>
                ) : (
                  s.phase !== "Verified" && (
                    <button onClick={() => void send({ type: "plan", live })}>
                      Replan candidates
                    </button>
                  )
                )}
              </section>
              {s.plans.length > 0 && (
                <section className="panel">
                  <header>
                    <h2>Candidate comparison</h2>
                    <small>USD / month</small>
                  </header>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={inject}
                      onChange={(e) => I(e.target.checked)}
                    />
                    Inject malformed login response
                  </label>
                  {s.plans.map((p) => (
                    <div className="row" key={p.id}>
                      <div>
                        <strong>{p.name}</strong> ·{" "}
                        {p.cents === null ? "Unknown cost" : money(p.cents)}
                        <small>
                          {p.reasons.join(" ") ||
                            "Eligible · " +
                              p.volume.toLocaleString() +
                              " monthly requests"}
                        </small>
                      </div>
                      <button
                        aria-label={"Rehearse " + p.name}
                        disabled={
                          !!p.reasons.length ||
                          !["Planning", "Awaiting approval", "Failed"].includes(
                            s.phase,
                          )
                        }
                        onClick={() =>
                          void send({ type: "run", candidate: p.id, inject })
                        }
                      >
                        {p.reasons.length ? "Rejected" : "Rehearse"}
                      </button>
                    </div>
                  ))}
                  {s.phase === "Blocked" && (
                    <p className="warn">
                      No feasible migration. Review the constraints before
                      replanning.
                    </p>
                  )}
                </section>
              )}
              {run && (
                <section className="panel">
                  <header>
                    <h2>Behavioral verification</h2>
                    <small>Simulated provider execution</small>
                  </header>
                  <p>
                    {run.adapter} · {run.contract} · {run.durationMs.toFixed(2)}{" "}
                    ms
                  </p>
                  {run.results.map((t) => (
                    <details key={t.assertion}>
                      <summary>
                        <b className={t.passed ? "ok" : "warn"}>
                          {t.passed ? "Pass" : "Fail"}
                        </b>{" "}
                        {t.assertion}
                      </summary>
                      <pre>{JSON.stringify(t.observed, null, 2)}</pre>
                    </details>
                  ))}
                  {s.seal && (
                    <button
                      className="primary"
                      onClick={() =>
                        void send({ type: "approve", seal: s.seal })
                      }
                    >
                      Approve rehearsal migration
                    </button>
                  )}
                  {s.receipt && (
                    <p className="receipt">
                      Verification receipt <code>{s.receipt}</code>
                    </p>
                  )}
                  {s.phase === "Verified" && (
                    <button onClick={() => void send({ type: "rollback" })}>
                      Roll back rehearsal state
                    </button>
                  )}
                </section>
              )}
              {s.telemetry.length > 0 && (
                <details className="panel">
                  <summary>Execution evidence and assumptions</summary>
                  <pre>
                    {JSON.stringify(
                      { telemetry: s.telemetry, assumptions: s.assumptions },
                      null,
                      2,
                    )}
                  </pre>
                </details>
              )}
            </>
          )}
          {tab === "Settings" && (
            <>
              <section className="panel">
                <h2>Workspace preferences</h2>
                {kind === "customer" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send({
                        type: "onboard",
                        organization,
                        portfolioType: portfolio,
                      });
                    }}
                  >
                    <label>
                      Workspace name
                      <input
                        value={organization}
                        onChange={(e) => O(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      Portfolio type
                      <select
                        value={portfolio}
                        onChange={(e) => P(e.target.value)}
                      >
                        {[
                          "Studio",
                          "Independent developer",
                          "Engineering team",
                        ].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <button>Save profile</button>
                  </form>
                )}
                {constraint}
                <button onClick={() => H(!light)}>
                  {light ? "Dark" : "Light"} appearance
                </button>
              </section>
              <section className="panel">
                <h2>Session controls</h2>
                <p>
                  Reset replaces this portfolio with its initial state. The
                  audit trail records the reset.
                </p>
                <button
                  onClick={async () => {
                    if (
                      window.confirm(
                        "Reset this workspace and replace its portfolio?",
                      ) &&
                      (await send({ type: "reset" }))
                    ) {
                      N("");
                      I(false);
                      setInjectFinal(false);
                      nav("Overview");
                    }
                  }}
                >
                  Reset workspace
                </button>{" "}
                <button
                  onClick={async () => {
                    if (
                      window.confirm(
                        "Delete this workspace and its audit history?",
                      )
                    ) {
                      try {
                        await api({ type: "delete", workspace: v.id });
                        window.location.assign("/");
                      } catch (e) {
                        E((e as Error).message);
                      }
                    }
                  }}
                >
                  Delete workspace
                </button>
              </section>
            </>
          )}
          {tab === "Audit trail" && audit}
          {tab === "Evaluation lab" && (
            <>
              <Comparison />
              <section className="panel">
                <small>Deterministic evaluation</small>
                <h2>Run the reference suite</h2>
                <p>
                  Compare traversal, schema validation, constraints, provider
                  outputs and grounded interpretation against labeled fixtures.
                </p>
                <button
                  className="primary"
                  onClick={() => void send({ type: "evaluation" })}
                >
                  Run evaluation
                </button>
                {s.evaluation && (
                  <h3>
                    {s.evaluation.passed} of {s.evaluation.total} passed ·{" "}
                    {s.evaluation.durationMs.toFixed(2)} ms
                  </h3>
                )}
                <p>
                  <a href="/evaluation/results.json">
                    Inspect published cases and measurements
                  </a>
                </p>
                <small>
                  Three Qwen model comparisons used local inference.{" "}
                  <a href="/evaluation/model-results.json">
                    Inspect model outputs
                  </a>
                </small>
              </section>
            </>
          )}
        </fieldset>
      </main>
    </div>
  );
}
