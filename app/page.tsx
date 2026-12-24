"use client";
import { useEffect, useRef, useState } from "react";
import { charge, consumers, sample, original } from "../lib/semantic/charge";
import type { View } from "../lib/store";
import { ContractLab, download } from "./ContractLab";
import "./landing.css";
import { Study } from "./Study";

const repository = "https://github.com/pranav-pokkula/aftershift";
const ledger = "/workspace?start=compiler";
async function request(data?: object): Promise<View | null> {
  const res = await fetch(
    "/api/workspace?kind=demo" + (data ? "" : "&resume=1"),
    {
      cache: "no-store",
      signal: AbortSignal.timeout(28000),
      ...(data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    },
  );
  const body = await res.json();
  if (!res.ok) throw Error(body?.error || "Unable to load the sandbox.");
  return body;
}
const amount = (n: number) => "$" + (n / 100).toFixed(2);
function Brand() {
  return (
    <a className="brand" href="/">
      <svg width="35" height="32" viewBox="0 0 36 33" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1 28l10-23h6L7 28z M11 28l10-23h6L17 28z M21 28l7-16 7 16z"
        />
      </svg>
      AFTERSHIFT
    </a>
  );
}

export default function Home() {
  const [v, set] = useState<View | null>(null),
    [busy, wait] = useState(""),
    [error, fail] = useState(""),
    [paid, change] = useState(4200),
    [live, toggle] = useState(true);
  const lock = useRef(false),
    key = useRef("");
  useEffect(() => {
    let stale = false;
    void request()
      .then((data) => {
        if (!stale && !lock.current) set((old) => old ?? data);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, []);
  const r = v?.state.repair,
    e = r?.evidence,
    claim = e?.claim,
    applied = r?.status === "applied",
    restored = r?.status === "restored",
    blocked = !!e && !e.safe,
    ready = r?.status === "prepared" && !blocked && v?.version === e?.version;
  const preview = ready && e?.safe ? e.safe : (r?.active ?? original);
  const actual = consumers(preview, charge(8000, paid));
  const receipt = actual.receipt === (paid / 100).toFixed(2),
    perk = actual.perk === paid >= 6000;
  async function send(command: {
    type: string;
    seal?: string;
    limited?: boolean;
    live?: boolean;
  }) {
    if (lock.current) return;
    lock.current = true;
    wait(
      command.type === "repair"
        ? command.live
          ? "Asking Gemini…"
          : "Checking readings…"
        : command.type === "installRepair"
          ? "Running postchecks…"
          : "Restoring…",
    );
    fail("");
    try {
      let current = v ?? (await request());
      if (!current) {
        key.current ||= crypto.randomUUID();
        current = await request({
          type: "open",
          kind: "demo",
          requestId: key.current,
        });
        key.current = "";
      }
      if (!current) throw Error("Opening failed. Please retry.");
      set(current);
      const data = await request({
        workspace: current.id,
        version: current.version,
        operation: crypto.randomUUID(),
        command,
      });
      set(data);
      change(4200);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      fail(
        /fetch|abort|timeout|JSON|network|load failed/i.test(message)
          ? "Connection interrupted. Check the saved state below or refresh before retrying."
          : message,
      );
      try {
        set(await request());
      } catch {}
    } finally {
      wait("");
      lock.current = false;
    }
  }
  const run = (limited = false) => send({ type: "repair", live, limited });
  const result = applied
    ? "Installed in sandbox"
    : restored
      ? "Original reader restored"
      : blocked
        ? "Approval blocked"
        : ready
          ? "Verified preview"
          : r
            ? "Review expired"
            : "Original reader";
  return (
    <div className="shift">
      <div className="wrap">
        <header>
          <Brand />
          <nav aria-label="Main">
            <a
              onClick={() =>
                document.querySelector("#lab details")?.setAttribute("open", "")
              }
              href="#lab"
            >
              Test your JSON
            </a>
            <a href={ledger}>Explore live demo</a>
            <a href="/workspace?start=customer">Workspace ↗</a>
          </nav>
        </header>
        <main>
          <section className="incident">
            <article>
              <div className="label">
                <b>200 OK</b> Payment API &nbsp; / &nbsp; Simulation
              </div>
              <div aria-live="polite">
                <h1>
                  {ready ? (
                    <>
                      One fix.
                      <br />
                      <i>Two apps pass.</i>
                    </>
                  ) : applied ? (
                    <>
                      Both apps
                      <br />
                      <i>are in sync.</i>
                    </>
                  ) : blocked ? (
                    <>
                      Two fields.
                      <br />
                      <i>No verdict.</i>
                    </>
                  ) : restored ? (
                    <>
                      Old code.
                      <br />
                      <i>{paid === 8000 ? "Bug hidden." : "Same bug."}</i>
                    </>
                  ) : (
                    <>
                      Paid ${paid / 100}.<br />
                      <i>
                        {paid === 8000 ? "Bug hidden." : "Receipt says $80."}
                      </i>
                    </>
                  )}
                </h1>
                <p>
                  {ready
                    ? claim?.plan && e?.search.attempts.length
                      ? "Gemini’s proposal failed example " +
                        (e.search.attempts[0].row + 1) +
                        ". AFTERSHIFT switched to the captured amount and verified both apps on three more purchases."
                      : "Read the captured amount instead of the authorization. Three unseen purchases passed both app checks, including the $60 rewards cutoff."
                    : applied
                      ? "The sandbox now uses the new reader. Drag the amount across $60 to test both apps. Reload to check persistence."
                      : blocked
                        ? "Full payments make two fields look identical. Even a passing proposal needs more evidence. Add a partial payment to separate them."
                        : restored
                          ? "Rollback restored the old reader. Partial payments are still enabled, so the receipt and rewards bug returns."
                          : "Checkout now collects partial payments. Two apps still use the full authorization. AFTERSHIFT tests an AI repair before you switch either app."}
                </p>
              </div>
              {v?.state.pilot?.active ? (
                <a href="/workspace?start=demo">
                  Finish the active investigation →
                </a>
              ) : (
                <div className="actions">
                  <button
                    className="go"
                    disabled={!!busy}
                    onClick={() =>
                      applied
                        ? send({ type: "undoRepair" })
                        : ready
                          ? send({ type: "installRepair", seal: r.seal })
                          : run()
                    }
                  >
                    {busy ||
                      (applied
                        ? "Roll back reader"
                        : ready
                          ? "Approve in sandbox"
                          : blocked
                            ? "Add partial payments"
                            : live
                              ? "Find a fix with Gemini"
                              : "Find a fix with rules")}{" "}
                    <span aria-hidden="true">→</span>
                  </button>
                  {!applied && !ready && (
                    <label>
                      <input
                        type="checkbox"
                        checked={live}
                        disabled={!!busy}
                        onChange={(ev) => toggle(ev.target.checked)}
                      />{" "}
                      Live AI
                    </label>
                  )}
                  {ready && (
                    <button
                      className="link"
                      disabled={!!busy}
                      onClick={() =>
                        send({ type: "repair", limited: true, live: false })
                      }
                    >
                      Remove partial tests
                    </button>
                  )}
                </div>
              )}
              <div className="fine" role="status">
                {busy ||
                  (e
                    ? (claim?.plan
                        ? "Live Gemini · " +
                          (claim.telemetry.latencyMs / 1000).toFixed(1) +
                          "s · "
                        : "") +
                      (e.reason ? e.reason + " " : "") +
                      (!claim?.plan ? "Rules only · " : "") +
                      result
                    : live
                      ? "Gemini sees the demo schema and notice only. Rules take over if unavailable."
                      : "Local rules on the server. No model request.")}
              </div>
              {error && <p role="alert">{error}</p>}
            </article>
            <section
              className="board"
              aria-label="Interactive payment simulator"
            >
              <div className="meta">
                <span>Checkout / USD</span>
                <strong>{result}</strong>
              </div>
              <div className="track">
                <div>
                  <small>Authorized</small>
                  <b>$80.00</b>
                </div>
                <div>
                  <small>Collected</small>
                  <b>{amount(paid)}</b>
                </div>
              </div>
              <input
                aria-label="Amount collected in cents"
                type="range"
                min={100}
                max={8000}
                step={100}
                value={paid}
                onChange={(ev) => change(+ev.target.value)}
                aria-valuetext={amount(paid)}
              />
              <div className="wire">
                <svg
                  viewBox="0 0 400 56"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M200 0V26H96Q88 26 88 34V56M200 26H304Q312 26 312 34V56" />
                </svg>
                <code>{preview[0].path} ÷ 100</code>
              </div>
              <div className="prints">
                <div className="slip">
                  <small>Receipt app</small>
                  <output>{"$" + actual.receipt}</output>
                  <em className={receipt ? "good" : ""}>
                    {receipt ? "✓ Matches" : "Expected " + amount(paid)}
                  </em>
                  <div className="bars" />
                </div>
                <div className="reward">
                  <small>Rewards app</small>
                  <output>{actual.perk ? "Unlocked" : "Locked"}</output>
                  <em className={perk ? "good" : ""}>
                    {perk ? "✓ Correct" : "Should be locked"}
                  </em>
                  <div className="rule">★ &nbsp; $60 minimum</div>
                </div>
              </div>
              <div className="hint">
                ↔ &nbsp; Drag the slider to test another payment
              </div>
            </section>
          </section>
          <section className="trail">
            <div className="meta">
              <h2>{e ? "Repair evidence" : "What failed?"}</h2>
              <a href={sample.source} target="_blank" rel="noreferrer">
                Stripe Charge reference ↗
              </a>
            </div>
            <div className="cells">
              <div>
                <small>01 / Original</small>
                <b>amount → $80</b>
                <p>
                  The authorization still looks valid. Both apps trust it when
                  only $42 was collected.
                </p>
              </div>
              <div>
                <small>
                  02 / {claim?.plan ? "Gemini proposal" : "Candidate"}
                </small>
                <b>
                  {claim?.plan?.[0]?.path ??
                    e?.search.plan?.[0]?.path ??
                    "Read the right field"}
                </b>
                <p>
                  {!e
                    ? "The model gets descriptions and units. Expected answers stay hidden."
                    : e.search.attempts.length
                      ? "Example " +
                        (e.search.attempts[0].row + 1) +
                        " rejected the first mapping. The search removed every option that failed the same check."
                      : claim?.plan
                        ? "Gemini’s first mapping matched the supplied examples."
                        : "Deterministic search checked the supplied examples."}
                </p>
              </div>
              <div>
                <small>03 / Verification</small>
                <b>
                  {blocked
                    ? "2 possible sources"
                    : e
                      ? e.witness.excluded +
                        " of " +
                        e.witness.possible +
                        " options ruled out"
                      : "Try to disprove it"}
                </b>
                <p>
                  {blocked
                    ? "Two full charges pass either way. Approval stays locked."
                    : e
                      ? "Example " +
                        (e.witness.rows[0] + 1) +
                        " alone separates the accepted mapping from every alternative."
                      : "Check every allowed field and conversion. Hold approval if two readings still fit."}
                </p>
              </div>
            </div>
            {!blocked && !ready && !applied && (
              <button
                className="link"
                disabled={!!busy}
                onClick={() => run(true)}
              >
                Try with full payments only →
              </button>
            )}
            {e && r && (
              <details>
                <summary>Inspect tests, model input and rollback</summary>
                <p>
                  Frozen examples are independent of the slider. The sandbox
                  changes only this session’s payment reader. No money moves.
                </p>
                {e.task.examples.map(({ body, expected }, i) => (
                  <div className="check" key={i}>
                    #{i + 1} · {String(body.amount)} authorized /{" "}
                    {String(body.amount_captured)} captured (¢) · expected $
                    {expected?.total} · original{" "}
                    {e.baseline[i].passed ? "passed" : "failed"}
                  </div>
                ))}
                {e.checks.map(({ expected, passed }, i) => (
                  <div className="check" key={i}>
                    Held out · ${expected.receipt} /{" "}
                    {expected.perk ? "reward" : "no reward"} ·{" "}
                    {passed ? "passed" : "failed"}
                    {r.status === "restored"
                      ? " · restored reader " +
                        (r.afterRollback[i].passed ? "passed" : "failed")
                      : r.status === "applied"
                        ? " · postcheck " +
                          (r.postcheck[i].passed ? "passed" : "failed")
                        : ""}
                  </div>
                ))}
                {e.search.attempts.map(({ plan, row }, i) => (
                  <div className="check" key={i}>
                    Rejected on #{row + 1} · {plan[0].path} · {plan[0].op}
                  </div>
                ))}
                {e.safe && (
                  <div className="check">
                    Verified · {e.safe[0].path} · {e.safe[0].op}
                  </div>
                )}
                <p>Model context when enabled</p>
                <pre>
                  {JSON.stringify(
                    {
                      provider: sample.provider,
                      notice: sample.notice,
                      fields: sample.fields,
                      targets: sample.targets,
                    },
                    null,
                    2,
                  )}
                </pre>
                <button onClick={() => download("aftershift-repair.json", r)}>
                  Download repair evidence
                </button>
              </details>
            )}
          </section>
          <ContractLab />
          <section className="trail" id="study">
            <h2>How much does AI help?</h2>
            <p>
              On 13 feasible tasks Gemini got 13 right on its first try, then 10
              in a repeat with three request errors. Rules alone got 9. After
              search and verification, both recovered all 13 and withheld all
              three unsupported changes. This small study cannot establish a
              general advantage.
            </p>
            <Study />
            <a href={repository + "/blob/main/evaluation/semantic/results.md"}>
              Inspect the paired study ↗
            </a>
          </section>
        </main>
        <footer>
          <Brand />
          <a href={ledger}>Ticket migration →</a>
          <a href={repository}>GitHub ↗</a>
        </footer>
      </div>
    </div>
  );
}
