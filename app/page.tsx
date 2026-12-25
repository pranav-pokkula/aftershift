"use client";
import { useState } from "react";
import { Brand, useSandbox, useInferencePreference } from "./Sandbox";
import { download } from "./ContractLab";
import { legacy, rewards, labels, describeMask } from "../lib/policy/demo";
import { encode, seed, type Rule } from "../lib/policy/search";
import "./landing.css";
import "./policy.css";
import Results from "./Results";
const repo = "https://github.com/pranav-pokkula/aftershift";
function explain(p: Rule) {
  return (
    [...p.required, ...p.forbidden.map((k) => "NOT " + k)].join(" AND ") +
    (p.exceptions.length ? " OR " + p.exceptions.join(" OR ") : "")
  );
}
const old = encode(rewards, legacy).answers;
export default function Home() {
  const { v, busy, error, send } = useSandbox();
  const [mask, setMask] = useState(7),
    [live, toggle] = useInferencePreference("aftershift-page");
  const r = v?.state.policy,
    d = r?.data,
    saved = v?.state.savedPolicy,
    active = r?.phase === "active",
    restored = r?.phase === "restored",
    blocked = d && !d.safe,
    ready = !!d?.safe && r?.phase === "review" && v?.version === d.version;
  const reader = ready ? d.safe! : (r?.active ?? legacy);
  const after = encode(rewards, reader).answers[mask],
    before = old[mask];
  const amount = mask & 1 ? 80 : 40;
  const run = async (budget = 64, fresh = false) => {
    if (await send({ type: "discoverPolicy", budget, live, fresh })) setMask(7);
  };
  const action = async () => {
    if (active || ready) {
      if (
        await send(
          active
            ? { type: "restorePolicy" }
            : { type: "activatePolicy", seal: r!.seal },
        )
      )
        setMask(7);
    } else await run();
  };
  const source =
    d?.source === "live"
      ? "Live Gemini · " +
        ((d.suggestion?.telemetry.latencyMs ?? 0) / 1000).toFixed(1) +
        "s"
      : d?.source === "cached"
        ? "Cached Gemini · no new request"
        : "Balanced search · no model suggestion";
  return (
    <div className="shift end">
      <div className="wrap">
        <header>
          <Brand />
          <nav aria-label="Main">
            <a href="#study">AI study</a>
            <a href="/payment">Payment lab</a>
            <a href="/workspace?start=compiler">Explore live demo</a>
            <a href="/workspace?start=customer">Workspace ↗</a>
          </nav>
        </header>
        <main>
          <section className="incident">
            <article>
              <div className="label">
                <b>4 / 4 tests pass</b> &nbsp; Rewards sandbox
              </div>
              <div aria-live="polite">
                <h1>
                  {active ? (
                    <>
                      Refunds fixed.
                      <br />
                      <i>Try an exception.</i>
                    </>
                  ) : ready ? (
                    <>
                      One rule left.
                      <br />
                      <i>64 checks pass.</i>
                    </>
                  ) : blocked ? (
                    <>
                      Still ambiguous.
                      <br />
                      <i>Approval blocked.</i>
                    </>
                  ) : restored ? (
                    <>
                      Rule restored.
                      <br />
                      <i>Bug reproduced.</i>
                    </>
                  ) : (
                    <>
                      Tests pass.
                      <br />
                      <i>
                        Refunds still
                        <br />
                        earn points.
                      </i>
                    </>
                  )}
                </h1>
                <p>
                  {active
                    ? "The new rule is installed. Switch on a goodwill pass to honor an exception, or reload to check persistence."
                    : ready
                      ? d.source === "rules"
                        ? "Balanced search identified the missing refund check after " +
                          d.steps.length +
                          " questions. All 64 orders passed before approval."
                        : "AFTERSHIFT found the missing refund check. It asked the simulated store " +
                          d.steps.length +
                          " questions. Balanced search needed " +
                          d.baseline.length +
                          ". Both reached the same rule."
                      : blocked
                        ? d.remaining +
                          " rules still fit after " +
                          d.steps.length +
                          (d.steps.length === 1
                            ? " extra check."
                            : " extra checks.") +
                          " Keep testing before changing the rewards app."
                        : restored
                          ? "The original rule is back. It passes all four old tests but disagrees with the store on four refunded orders."
                          : "A store issues points after a full refund. AFTERSHIFT reads the policy, finds the missing tests and verifies a repair before you switch rules."}
                </p>
              </div>
              {v?.state.pilot?.active ? (
                <a href="/workspace?start=demo">
                  Finish the active investigation →
                </a>
              ) : (
                <>
                  <div className="actions">
                    <button className="go" onClick={action} disabled={!!busy}>
                      {busy ||
                        (active
                          ? "Roll back policy"
                          : ready
                            ? "Approve in sandbox"
                            : blocked
                              ? "Finish testing"
                              : live
                                ? saved
                                  ? "Reuse Gemini & retest"
                                  : "Find missing tests"
                                : "Run balanced search")}{" "}
                      <span aria-hidden="true">→</span>
                    </button>
                    {ready ? (
                      <button
                        className="link"
                        onClick={() => run(1)}
                        disabled={!!busy}
                      >
                        Limit to one check
                      </button>
                    ) : (
                      !active && (
                        <label>
                          <input
                            type="checkbox"
                            checked={live}
                            disabled={!!busy}
                            onChange={(ev) => toggle(ev.target.checked)}
                          />
                          Use Gemini
                        </label>
                      )
                    )}
                  </div>
                  <div className="fine" role="status">
                    {busy ||
                      (d
                        ? (d.reason ? d.reason + " " : "") +
                          source +
                          " · " +
                          (active
                            ? "installed"
                            : ready
                              ? "preview"
                              : blocked
                                ? "withheld"
                                : restored
                                  ? "restored"
                                  : "approval expired")
                        : live
                          ? "Gemini sees the store policy and six field descriptions."
                          : "No inference request. Each test splits the remaining rules.")}
                  </div>
                  {saved && !active && live && (
                    <button
                      className="link"
                      disabled={!!busy}
                      onClick={() => run(64, true)}
                    >
                      Request fresh Gemini analysis
                    </button>
                  )}
                </>
              )}
              {error && (
                <p role="alert">
                  {error} <a href="/">Refresh</a>
                </p>
              )}
            </article>
            <section className="board" aria-label="Order simulator">
              <div className="meta">
                <span>Test order / USD</span>
                <strong>
                  {active
                    ? "Installed"
                    : ready
                      ? "Verified preview"
                      : restored
                        ? "Rolled back"
                        : "Original rule"}
                </strong>
              </div>
              <div className="pass">
                <div className="stamp" aria-hidden="true">
                  ✦
                </div>
                <small>
                  {mask & 4 ? "Member" : "Guest"} &nbsp; / &nbsp; Order $
                  {amount}
                </small>
                <output aria-label="Points awarded">
                  {after ? "+80" : "0"} <span>points</span>
                </output>
                <div className="tear" />
                <div className="passbottom">
                  <b>{mask & 2 ? "Refunded in full" : "Kept purchase"}</b>
                  <span>
                    {mask & 32
                      ? "Goodwill pass"
                      : mask & 2 && after
                        ? "Check refund rule"
                        : mask & 2
                          ? "No reward"
                          : "Standard policy"}
                  </span>
                </div>
              </div>
              <div className="switches">
                {labels.map((t, i) => (
                  <button
                    key={t}
                    aria-pressed={!!(mask & (1 << i))}
                    onClick={() => setMask(mask ^ (1 << i))}
                  >
                    <span aria-hidden="true">
                      {mask & (1 << i) ? "✓" : "+"}
                    </span>
                    {t}
                  </button>
                ))}
              </div>
              <div className="hint">
                {before !== after
                  ? "Original " +
                    (before ? "80" : "0") +
                    " points → verified " +
                    (after ? "80" : "0") +
                    " points"
                  : "Toggle any condition to test a different order."}{" "}
                <button className="link" onClick={() => setMask(7)}>
                  Reset
                </button>
              </div>
            </section>
          </section>
          <section className="trail" id="evidence">
            <div className="meta">
              <h2>{d ? "Why this rule?" : "What the four tests miss"}</h2>
              <a href={repo + "/blob/main/docs/endgame.md"}>How it works ↗</a>
            </div>
            <p className="policyText">“{rewards.policy}”</p>
            {d ? (
              <>
                <div className="cells">
                  <div>
                    <small>01 / Existing coverage</small>
                    <b>{d.start} rules fit</b>
                    <p>
                      Four passing tests leave a refund loophole. The model
                      cannot see the reference answers.
                    </p>
                  </div>
                  <div>
                    <small>02 / New tests</small>
                    <b>
                      {d.steps.length} additional{" "}
                      {d.steps.length === 1 ? "question" : "questions"}
                    </b>
                    <p>
                      {d.found
                        ? "A refunded member order with no goodwill pass reveals the mistake."
                        : "The reference sandbox answers one yes or no question per test."}
                    </p>
                  </div>
                  <div>
                    <small>03 / Decision</small>
                    <b>
                      {d.safe
                        ? "64 / 64 outcomes match"
                        : d.remaining + " candidates remain"}
                    </b>
                    <p>
                      {d.safe
                        ? "An independent check covers every combination of six flags. No real accounts change."
                        : "A plausible suggestion cannot authorize a switch."}
                    </p>
                  </div>
                </div>
                <div className="proof">
                  <small>Old rule</small>
                  <code>{explain(legacy)}</code>
                  {d.suggestion?.plan && (
                    <>
                      <small>Model proposal</small>
                      <code>{explain(d.suggestion.plan)}</code>
                    </>
                  )}
                  {d.safe && (
                    <>
                      <small>Verified rule</small>
                      <code>{explain(d.safe)}</code>
                    </>
                  )}
                </div>
                <h3>Replay the questions</h3>
                <p>
                  Each row shows the true flags. All other flags are off. Choose
                  an order to try it above.
                </p>
                {d.steps.map((s) => (
                  <div className="probe" key={s.mask}>
                    <button
                      className="link"
                      onClick={() => {
                        setMask(s.mask);
                        document
                          .querySelector(".board")
                          ?.scrollIntoView({ block: "center" });
                      }}
                    >
                      {describeMask(s.mask).join(" + ") || "No flags"}
                    </button>
                    <span>
                      {s.allow ? "Award" : "Deny"}
                      {old[s.mask] !== s.allow ? " · old rule fails" : ""}
                    </span>
                    <b>
                      {s.before} → {s.after}
                    </b>
                  </div>
                ))}
                <p>
                  The reference service is a synthetic store function. In the
                  same simulation, balanced search reaches one rule after{" "}
                  {d.baseline.length} extra labels. The final exhaustive check
                  runs separately.
                </p>
                <div className="actions">
                  <button onClick={() => download("aftershift-policy.json", r)}>
                    Download evidence
                  </button>
                  {d.safe && (
                    <button
                      className="link"
                      onClick={() =>
                        download("reward-tests.json", {
                          brief: rewards,
                          rule: d.safe,
                          examples: d.tests,
                        })
                      }
                    >
                      Export regression tests
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="cells">
                <div>
                  <small>01 / Ambiguity</small>
                  <b>759 possible rules</b>
                  <p>
                    Four examples pass even when the refund check is missing.
                  </p>
                </div>
                <div>
                  <small>02 / Investigation</small>
                  <b>Ask better questions</b>
                  <p>
                    Gemini suggests a rule. AFTERSHIFT selects orders that can
                    disprove it using a simulated reference service.
                  </p>
                </div>
                <div>
                  <small>03 / Approval</small>
                  <b>Check every combination</b>
                  <p>
                    All 64 orders must match before installation. Only this
                    sandbox changes.
                  </p>
                </div>
              </div>
            )}
            <details>
              <summary>See the original tests</summary>
              {seed.map((m) => (
                <div key={m} className="check">
                  {describeMask(m).join(" + ") || "No flags"} →{" "}
                  {old[m] ? "Award" : "Deny"}
                </div>
              ))}
            </details>
          </section>
          <Results />
          <section className="trail">
            <h2>Try your own contract</h2>
            <p>
              Run six-flag policy discovery from the command line or test your
              JSON response mappings in a private browser tab.
            </p>
            <div className="actions">
              <a href={repo + "/blob/main/docs/endgame.md"}>Policy CLI ↗</a>
              <a href="/payment#lab">Open JSON lab →</a>
              <a href="/payment#study">Earlier adapter study →</a>
            </div>
          </section>
        </main>
        <footer>
          <Brand />
          <a href="/payment">Payment lab →</a>
          <a href="/workspace?start=customer">Workspace ↗</a>
          <a href={repo}>GitHub ↗</a>
        </footer>
      </div>
    </div>
  );
}
