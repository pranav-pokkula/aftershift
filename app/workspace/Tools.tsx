"use client";
import { useState } from "react";
import { catalog, origin } from "../../lib/catalog";
import { contractSchema, referenceContracts } from "../../lib/contracts";
import { candidates, defaultLimits, operatingLimits } from "../../lib/planning";
import { trace } from "../../lib/manifest";
import { matchEvent } from "../../lib/radar";
import type { State } from "../../lib/workflow";
import type { Send } from "./Inputs";

export function Radar({ s, send }: { s: State; send: Send }) {
  return (
    <details className="panel">
      <summary>Change Radar</summary>
      <p>
        Scan official SDK releases, Gemini API announcements and scheduled model
        retirements. A portfolio match can start an investigation.
      </p>
      <button onClick={() => void send({ type: "scan" })}>
        Scan official releases
      </button>
      {s.radar && (
        <>
          <p>
            Scanned {new Date(s.radar.at).toISOString()} ·{" "}
            {s.radar.events.length} releases.{" "}
            {s.radar.failed.length > 0 &&
              "Unavailable: " + s.radar.failed.join(", ")}
          </p>
          {s.radar.events.map((e) => (
            <details key={e.id}>
              <summary>
                {e.provider} · {e.title}
              </summary>
              <p>{e.excerpt || "No release description."}</p>
              <a href={e.url} target="_blank" rel="noreferrer">
                Official source ·{" "}
                {e.published?.slice(0, 10) ??
                  "Earliest shutdown " + e.earliestShutdown}
              </a>
              {matchEvent(e, s.graph).length ? (
                <button
                  onClick={() =>
                    void send({ type: "investigateEvent", id: e.id })
                  }
                >
                  Investigate matched release
                </button>
              ) : (
                <p>No matching portfolio dependency.</p>
              )}
            </details>
          ))}
        </>
      )}
    </details>
  );
}
export function Studio({ s, send }: { s: State; send: Send }) {
  const [draft, edit] = useState(
      JSON.stringify(s.contract ?? referenceContracts[0], null, 2),
    ),
    [error, setError] = useState("");
  let definition;
  try {
    definition = contractSchema.safeParse(JSON.parse(draft)).data;
  } catch {}
  return (
    <details className="panel">
      <summary>Contract Studio</summary>
      <p>
        Add required fields, allowed values, expected responses and a latency
        bound. Every candidate must also pass the built-in routing contract.
      </p>
      <label>
        Start from a contract
        <select
          defaultValue=""
          onChange={(e) => {
            edit(
              JSON.stringify(
                referenceContracts[Number(e.target.value)],
                null,
                2,
              ),
            );
            setError("");
          }}
        >
          <option value="" disabled>
            Choose template
          </option>
          {referenceContracts.map((c, i) => (
            <option key={c.family} value={i}>
              {c.name} · {c.family}
            </option>
          ))}
        </select>
      </label>
      {definition && (
        <>
          <label>
            Contract name
            <input
              maxLength={80}
              defaultValue={definition.name}
              key={definition.name}
              onBlur={(e) =>
                edit(
                  JSON.stringify(
                    { ...definition, name: e.target.value },
                    null,
                    2,
                  ),
                )
              }
            />
          </label>
          <label>
            Response deadline (ms)
            <input
              type="number"
              min={1}
              max={60000}
              defaultValue={definition.maxLatencyMs}
              key={definition.maxLatencyMs}
              onBlur={(e) =>
                edit(
                  JSON.stringify(
                    { ...definition, maxLatencyMs: Number(e.target.value) },
                    null,
                    2,
                  ),
                )
              }
            />
          </label>
        </>
      )}
      <label>
        Versioned requirements (JSON)
        <textarea
          rows={12}
          value={draft}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <button
        onClick={async () => {
          try {
            const parsed = contractSchema.parse(JSON.parse(draft));
            if (await send({ type: "contract", definition: parsed }))
              setError("Saved for the next rehearsal.");
          } catch {
            setError(
              "Check the JSON, field types, required values and example statuses.",
            );
          }
        }}
      >
        Save requirements
      </button>
      {s.contract && (
        <button
          onClick={() => void send({ type: "contract", definition: null })}
        >
          Remove additional contract
        </button>
      )}
      <p role="status">{error}</p>
    </details>
  );
}
export function WhatIf({ s, send }: { s: State; send: Send }) {
  const caps = s.graph.nodes.filter(
    (n) => n.kind === "capability" && n.monthlyRequests,
  );
  const [target, choose] = useState(
    s.facts?.providerId ??
      s.graph.nodes.find((n) => n.id === origin)?.id ??
      s.graph.nodes.find((n) => n.kind === "provider")?.id ??
      "",
  );
  const [limits, set] = useState(s.conditions ?? defaultLimits),
    [budget, B] = useState(s.budget),
    [demand, D] = useState<Record<string, number>>({});
  const graph = {
    ...s.graph,
    nodes: s.graph.nodes.map((n) =>
      Object.hasOwn(demand, n.id) ? { ...n, monthlyRequests: demand[n.id] } : n,
    ),
  };
  const projected = candidates(graph, target, budget, limits),
    paths = trace(graph, target),
    valid =
      operatingLimits.safeParse(limits).success &&
      Number.isInteger(budget) &&
      budget >= 0 &&
      budget <= 100000000 &&
      Object.values(demand).every(
        (v) => Number.isInteger(v) && v > 0 && v <= 10000000,
      );
  return (
    <details className="panel">
      <summary>What If? simulator</summary>
      <p>
        Explore a disruption across the current portfolio. Applying assumptions
        updates this workspace and invalidates earlier approvals.
      </p>
      <label>
        Affected dependency
        <select value={target} onChange={(e) => choose(e.target.value)}>
          {s.graph.nodes
            .filter((n) => n.kind === "provider")
            .map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} {n.version}
              </option>
            ))}
        </select>
      </label>
      <label>
        Monthly budget (USD)
        <input
          type="number"
          min="0"
          step=".01"
          value={budget / 100}
          onChange={(e) => B(Math.round(Number(e.target.value) * 100))}
        />
      </label>
      {caps.map((n) => (
        <label key={n.id}>
          {n.name} monthly requests
          <input
            type="number"
            min="1"
            value={demand[n.id] ?? n.monthlyRequests}
            onChange={(e) => D({ ...demand, [n.id]: Number(e.target.value) })}
          />
        </label>
      ))}
      <label>
        Replacement quota (requests/month)
        <input
          type="number"
          min="0"
          value={limits.quota}
          onChange={(e) => set({ ...limits, quota: Number(e.target.value) })}
        />
      </label>
      <label>
        Maximum catalog latency (ms)
        <input
          type="number"
          min="1"
          value={limits.maxLatencyMs}
          onChange={(e) =>
            set({ ...limits, maxLatencyMs: Number(e.target.value) })
          }
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={limits.flat}
          onChange={(e) => set({ ...limits, flat: e.target.checked })}
        />
        Require declared top-level fields
      </label>
      <fieldset>
        <legend>Unavailable replacements</legend>
        {catalog.map((p) => (
          <label className="check" key={p.id}>
            <input
              type="checkbox"
              checked={limits.unavailable.includes(p.id)}
              onChange={(e) =>
                set({
                  ...limits,
                  unavailable: e.target.checked
                    ? [...limits.unavailable, p.id]
                    : limits.unavailable.filter((id) => id !== p.id),
                })
              }
            />
            {p.name}
          </label>
        ))}
      </fieldset>
      <p>
        {
          paths.filter((p) =>
            graph.nodes.some(
              (n) => n.id === p.node && n.kind === "application",
            ),
          ).length
        }{" "}
        affected applications
      </p>
      {valid ? (
        projected.map((p) => (
          <p key={p.id}>
            <b>{p.name}</b> ·{" "}
            {p.cents === null
              ? "Unknown estimate"
              : "$" + (p.cents / 100).toFixed(2) + "/mo"}
            <small>{p.reasons.join(" ") || "Eligible for rehearsal"}</small>
          </p>
        ))
      ) : (
        <p role="status">
          Enter whole request counts and valid operational bounds.
        </p>
      )}
      <button
        disabled={!valid || !!s.prior}
        onClick={() =>
          void send({
            type: "conditions",
            budget,
            limits,
            demand: Object.entries(demand).map(([id, requests]) => ({
              id,
              requests,
            })),
          })
        }
      >
        Apply assumptions to workspace
      </button>
    </details>
  );
}
