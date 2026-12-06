"use client";
import { trace } from "../../lib/manifest";
import { catalog } from "../../lib/catalog";
import type { View } from "../../lib/store";
import type { Send } from "./Inputs";
import { Atlas } from "./Atlas";

export function Autopilot({ view, send }: { view: View; send: Send }) {
  const { state: s, version, audit } = view;
  const before = s.prior ?? s.graph;
  const paths = s.facts?.providerId ? trace(before, s.facts.providerId) : [];
  const name = (id: string) =>
    before.nodes.find((n) => n.id === id)?.name ??
    catalog.find((p) => p.id === id)?.name ??
    id;
  const apps = before.nodes.filter((n) => n.kind === "application");
  const last = s.runs.at(-1);
  const affected = apps.filter((n) => paths.some((p) => p.node === n.id));
  const timeline = audit
    .filter((a) => a.version >= (s.pilot?.started ?? version))
    .slice()
    .reverse();
  const changes =
    s.applied ??
    (s.prior
      ? s.prior.edges
          .filter((e) => e.to === s.facts?.providerId)
          .map((e) => ({
            from: e.from,
            previous: e.to,
            current: last?.providerId,
          }))
      : []);
  const risks = [
    "Compatibility covers routing.v1 in a fictional adapter. External availability, real migration effort and actual provider charges are unknown.",
    ...(s.facts?.ambiguities ?? []),
  ];
  function download() {
    const documentData = {
      schemaVersion: 1,
      stateVersion: version,
      phase: s.phase,
      disruption: s.source,
      officialSource: s.eventSource,
      concurrentDisruption: s.secondary,
      additionalContract: s.contract,
      operatingConditions: s.conditions,
      facts: s.facts,
      impactPaths: paths,
      applications: affected.map((a) => a.name),
      budgetUsdCents: s.budget,
      candidates: s.plans,
      rehearsals: s.runs,
      model: s.telemetry,
      approval: s.receipt,
      reviewSeal: s.seal,
      appliedChanges: changes,
      postcheck: s.postcheck,
      rollbackAvailable: !!s.prior,
      rollbackCompleted:
        s.phase === "Superseded" &&
        !!s.receipt &&
        timeline.some((a) => a.event === "rollback"),
      history: timeline,
      uncertainties: risks,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(documentData, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "aftershift-continuity-v" + version + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <section className="panel pilot-decision">
        <header>
          <div>
            <small>Recovery decision</small>
            <h2>
              {s.seal && last
                ? "Switch to " + name(last.providerId)
                : s.phase === "Verified"
                  ? "Workspace migration verified"
                  : s.phase === "Superseded" && s.receipt
                    ? "Previous graph restored"
                    : s.phase === "Blocked"
                      ? "Investigation blocked"
                      : s.pilot?.active
                        ? "Investigating the disruption"
                        : s.phase}
            </h2>
          </div>
          <span className="badge">{s.phase}</span>
        </header>
        <p>{s.source}</p>
        {s.secondary && <p>Concurrent disruption · {s.secondary.source}</p>}
        {s.seal && last && (
          <p>
            {last.results.length} behavioral checks passed. Approval redirects
            the affected workspace dependencies to {name(last.providerId)} and
            repeats the contract. You can restore the previous graph.
          </p>
        )}
        {s.phase === "Blocked" && (
          <p className="warn">
            {s.facts?.ambiguities.join(" ") ||
              "No verified alternative. Inspect candidate constraints and failed assertions below."}
          </p>
        )}
        {s.seal && (
          <button
            className="primary"
            onClick={() => void send({ type: "approve", seal: s.seal })}
          >
            Approve workspace change
          </button>
        )}
        {s.phase === "Verified" && (
          <button onClick={() => void send({ type: "rollback" })}>
            Roll back workspace change
          </button>
        )}
        {s.pilot?.active && (
          <button onClick={() => void send({ type: "cancel" })}>
            Cancel investigation
          </button>
        )}
        {s.source && (
          <button onClick={download}>Export Continuity Receipt</button>
        )}
        {s.postcheck && (
          <p>
            Post-change verification ·{" "}
            {s.postcheck.results.filter((r) => r.passed).length}/
            {s.postcheck.results.length} simulated checks ·{" "}
            {s.postcheck.contract}
          </p>
        )}
      </section>
      <section className="panel">
        <header>
          <h2>Execution timeline</h2>
          <small>Persisted checkpoints</small>
        </header>
        <ol className="pilot-timeline">
          {timeline.map((a) => (
            <li key={a.version}>
              <strong>{a.detail}</strong>
              <small>
                v{a.version} · {a.mode} ·{" "}
                {new Date(a.observed_at).toISOString().slice(11, 23)} UTC
              </small>
            </li>
          ))}
        </ol>
      </section>
      <section className="panel">
        <header>
          <h2>Application impact</h2>
          <small>
            {affected.length} of {apps.length} on confirmed paths
          </small>
        </header>
        {apps.map((a) => (
          <p key={a.id}>
            <strong>{a.name}</strong>
            <small>
              {paths
                .find((p) => p.node === a.id)
                ?.path.map(name)
                .join(" → ") ?? "No confirmed path to this disruption"}
            </small>
          </p>
        ))}
        {changes.map((c) => (
          <p key={c.from}>
            {name(c.from)} · {name(c.previous)} → {name(c.current!)}
          </p>
        ))}
      </section>
      <Atlas
        graph={s.graph}
        target={s.phase === "Verified" ? last?.providerId : s.facts?.providerId}
      />
      {!!s.plans.length && (
        <section className="panel">
          <header>
            <h2>Candidate evidence</h2>
            <small>Fictional provider adapters</small>
          </header>
          {s.plans.map((p) => {
            const r = s.runs.find((t) => t.providerId === p.id);
            return (
              <details key={p.id}>
                <summary>
                  <b>{p.name}</b> ·{" "}
                  {p.reasons.length
                    ? "Ineligible"
                    : r
                      ? r.passed
                        ? "Verified"
                        : "Failed"
                      : "Untested"}{" "}
                  ·{" "}
                  {p.cents === null
                    ? "Unknown cost"
                    : "$" + (p.cents / 100).toFixed(2) + "/mo"}
                </summary>
                <p>
                  {p.reasons.join(" ") ||
                    "Eligible under current requirements."}
                </p>
                {r?.results.map((a) => (
                  <div className="row" key={a.assertion}>
                    <span>
                      {a.passed ? "Pass" : "Fail"} · {a.assertion}
                      <small>{JSON.stringify(a.observed)}</small>
                    </span>
                  </div>
                ))}
              </details>
            );
          })}
        </section>
      )}
      <details className="panel">
        <summary>Model evidence and remaining risks</summary>
        {s.telemetry.map((t, i) => (
          <p key={i}>
            {t.mode} {t.transport} · {t.model ?? "Source rules"}
            <small>{t.validation}</small>
          </p>
        ))}
        {risks.map((r) => (
          <p key={r}>{r}</p>
        ))}
      </details>
    </>
  );
}
