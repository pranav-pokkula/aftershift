"use client";
import { useState } from "react";
import type { State } from "../../lib/workflow";
import type { Bill } from "../../lib/billing";
export type Send = (cmd: Record<string, unknown>) => Promise<boolean>;
const empty: Bill = {
  provider: "",
  service: "",
  interval: "monthly",
  currency: "USD",
  recurringCents: null,
  usageCents: null,
  creditCents: null,
  creditExpiry: null,
  renewal: null,
  autoRenew: null,
  applications: [],
  status: "unverified",
  evidence: "",
};
function Inventory({
  s,
  send,
  keys,
}: {
  s: State;
  send: Send;
  keys: string[];
}) {
  const [b, set] = useState<Bill>(empty),
    [idx, index] = useState(-1);
  const update = <K extends keyof Bill>(key: K, v: Bill[K]) =>
    set((x) => ({ ...x, [key]: v }));
  return (
    <section className="panel">
      <header>
        <h2>Service inventory</h2>
        <span>{s.bills.length} records</span>
      </header>
      {s.bills.map((v, i) => (
        <div className="row" key={i}>
          <span>
            <strong>{v.provider}</strong> · {v.service}
            <small>
              {v.currency} · {v.interval} · {v.status}
            </small>
          </span>
          <button
            onClick={() => {
              set(v);
              index(i);
            }}
          >
            Edit
          </button>
        </div>
      ))}
      <details open={idx >= 0 || undefined}>
        <summary>
          {idx >= 0 ? "Edit billing record" : "Add billing record"}
        </summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await send({
                type: "bill",
                bill: b,
                ...(idx >= 0 ? { previous: keys[idx] } : {}),
              })
            ) {
              set(empty);
              index(-1);
            }
          }}
        >
          <div className="fields">
            {(["provider", "service", "evidence"] as const).map((k) => (
              <label key={k}>
                {k}
                <input
                  value={b[k]}
                  required={k !== "evidence"}
                  onChange={(e) => update(k, e.target.value)}
                />
              </label>
            ))}
            {(
              [
                ["currency", ["USD", "EUR", "GBP", "CAD"]],
                ["interval", ["monthly", "annual", "unknown"]],
                [
                  "status",
                  [
                    "authoritative",
                    "detected",
                    "confirmed",
                    "unverified",
                    "conflicting",
                    "stale",
                  ],
                ],
              ] as const
            ).map(([k, opts]) => (
              <label key={k}>
                {k}
                <select
                  value={b[k]}
                  onChange={(e) => set((x) => ({ ...x, [k]: e.target.value }))}
                >
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ))}
            {(["recurringCents", "usageCents", "creditCents"] as const).map(
              (k) => (
                <label key={k}>
                  {k.replace("Cents", " amount")} ({b.currency})
                  <input
                    type="number"
                    step=".01"
                    min="0"
                    placeholder="Unknown"
                    value={b[k] === null ? "" : b[k]! / 100}
                    onChange={(e) =>
                      update(
                        k,
                        e.target.value === ""
                          ? null
                          : Math.round(e.target.valueAsNumber * 100),
                      )
                    }
                  />
                </label>
              ),
            )}
            {(["creditExpiry", "renewal"] as const).map((k) => (
              <label key={k}>
                {k === "renewal" ? "Renewal date" : "Credit expiry"}
                <input
                  type="date"
                  value={b[k] ?? ""}
                  onChange={(e) => update(k, e.target.value || null)}
                />
              </label>
            ))}
            <label>
              Auto renewal
              <select
                value={String(b.autoRenew)}
                onChange={(e) =>
                  update(
                    "autoRenew",
                    e.target.value === "null"
                      ? null
                      : e.target.value === "true",
                  )
                }
              >
                <option value="null">Unknown</option>
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            </label>
          </div>
          <fieldset>
            <legend>Associated applications</legend>
            {s.graph.nodes
              .filter((n) => n.kind === "application")
              .map((n) => (
                <label className="check" key={n.id}>
                  <input
                    type="checkbox"
                    checked={b.applications.includes(n.id)}
                    onChange={(e) =>
                      update(
                        "applications",
                        e.target.checked
                          ? [...b.applications, n.id]
                          : b.applications.filter((a) => a !== n.id),
                      )
                    }
                  />
                  {n.name}
                </label>
              ))}
          </fieldset>
          <button className="primary">Save record</button>
        </form>
      </details>
    </section>
  );
}
export function Inputs({
  s,
  send,
  keys,
}: {
  s: State;
  send: Send;
  keys: string[];
}) {
  const [repo, R] = useState(""),
    [manifest, M] = useState(""),
    [replace, setReplace] = useState(false),
    [csv, C] = useState(""),
    [err, E] = useState("");
  async function load(file: File | undefined, fn: (s: string) => void) {
    if (!file) return;
    if (file.size > 90000) {
      E("Select a file smaller than 90 KB.");
      return;
    }
    fn(await file.text());
    E("");
  }
  return (
    <>
      <section className="panel">
        <header>
          <h2>Public GitHub discovery</h2>
          <small>Read only · active integration</small>
        </header>
        <p>
          Scans supported root package files and allowlisted source files for
          known SDKs. Billing details require separate evidence.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send({ type: "github", repo });
          }}
        >
          <label>
            Public repository
            <input
              required
              value={repo}
              onChange={(e) => R(e.target.value)}
              placeholder="owner/repository"
            />
          </label>
          <button>Inspect repository</button>
        </form>
      </section>
      <section className="panel">
        <header>
          <h2>Dependency manifest</h2>
          <a href="/examples/portfolio.json" download>
            Download sample
          </a>
        </header>
        <p>
          Import adds applications by their declared IDs. Matching records are
          deduplicated. Resolve conflicting records before merging.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={replace}
            onChange={(e) => setReplace(e.target.checked)}
          />
          Replace entire atlas
        </label>
        <label>
          Manifest file
          <input
            type="file"
            accept=".json"
            onChange={(e) => void load(e.target.files?.[0], M)}
          />
        </label>
        <label>
          Manifest JSON
          <textarea value={manifest} onChange={(e) => M(e.target.value)} />
        </label>
        <button
          onClick={() => {
            try {
              const graph = JSON.parse(manifest);
              E("");
              if (
                !replace ||
                window.confirm(
                  "Replace all applications and evidence in this atlas?",
                )
              )
                void send({ type: "manifest", graph, replace });
            } catch {
              E("Invalid JSON. Check quotes, brackets and commas.");
            }
          }}
        >
          Import manifest
        </button>
      </section>
      <section className="panel">
        <header>
          <h2>Billing CSV</h2>
          <a href="/examples/billing.csv" download>
            Download sample
          </a>
        </header>
        <p>
          Canonical billing CSV or AWS legacy Cost and Usage Report usage rows.
          Blank amounts remain unknown.
        </p>
        <label>
          CSV file
          <input
            type="file"
            accept=".csv"
            onChange={(e) => void load(e.target.files?.[0], C)}
          />
        </label>
        <label>
          Billing CSV text
          <textarea value={csv} onChange={(e) => C(e.target.value)} />
        </label>
        <button onClick={() => void send({ type: "csv", text: csv })}>
          Preview billing
        </button>
        {s.csvPreview && (
          <div className="inspector">
            <strong>
              {s.csvPreview.bills.length} new · {s.csvPreview.duplicates}{" "}
              duplicates
            </strong>
            {s.csvPreview.bills.map((b, i) => (
              <p key={i}>
                {b.provider} · {b.service} · {b.currency}
              </p>
            ))}
            <button
              onClick={() =>
                void send({
                  type: "csv",
                  text: csv,
                  previewHash: s.csvPreview!.hash,
                })
              }
            >
              Confirm import
            </button>
          </div>
        )}
      </section>
      <Inventory s={s} send={send} keys={keys} />
      {err && <p role="alert">{err}</p>}
    </>
  );
}
