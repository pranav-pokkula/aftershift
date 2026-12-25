import { useEffect, useState } from "react";
import { sample } from "../lib/semantic/charge";
import { inspect } from "../lib/semantic/local";
import { execute } from "../lib/semantic/adapter";
export function download(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const json = (v: unknown) => JSON.stringify(v, null, 2);
export function ContractLab() {
  const [value, edit] = useState(json(sample)),
    [result, set] = useState<ReturnType<typeof inspect> | null>(null),
    [error, fail] = useState(""),
    [body, update] = useState(""),
    [output, show] = useState("");
  useEffect(() => {
    if (location.hash === "#lab")
      document.querySelector("#lab details")?.setAttribute("open", "");
  }, []);
  function run() {
    fail("");
    show("");
    set(null);
    try {
      const check = inspect(JSON.parse(value));
      set(check);
      update(json(check.input.examples[0].body));
    } catch (e) {
      fail(
        e instanceof SyntaxError
          ? "Check JSON syntax."
          : "Check declared types, paths and expected outputs. " +
              (e instanceof Error ? e.message.slice(0, 350) : ""),
      );
    }
  }
  return (
    <section id="lab" className="trail">
      <details>
        <summary>Test your own JSON contract</summary>
        <p>
          Private to this tab. Deterministic search uses up to 12 declared
          scalar fields, 4 targets and 2–8 examples. Supply expected outputs for
          every example. Start with the payment case or replace it. Use
          synthetic data.
        </p>
        <textarea
          aria-label="Contract JSON"
          value={value}
          rows={14}
          maxLength={80000}
          onChange={(ev) => {
            edit(ev.target.value);
            set(null);
            fail("");
          }}
        />
        <div className="actions">
          <button onClick={run}>Check contract</button>
          <button
            className="link"
            onClick={() => {
              edit(json(sample));
              set(null);
              fail("");
            }}
          >
            Reset example
          </button>
        </div>
        {error && <pre role="alert">{error}</pre>}
        {result && (
          <>
            <p role="status">
              {result.plan
                ? "One matching adapter. Test it on a fresh response."
                : result.choices.length
                  ? "Ambiguous. Add an example that separates the remaining choices."
                  : "No permitted mapping matches every example."}
            </p>
            <pre>
              {json(
                result.plan ??
                  (result.choices.length ? result.choices : result.failures),
              )}
            </pre>
            {result.plan && (
              <>
                <textarea
                  rows={6}
                  aria-label="New response JSON"
                  value={body}
                  maxLength={20000}
                  onChange={(ev) => {
                    update(ev.target.value);
                    show("");
                  }}
                />
                <div className="actions">
                  <button
                    onClick={() => {
                      try {
                        show(
                          json(
                            execute(
                              result.input,
                              result.plan,
                              JSON.parse(body),
                            ),
                          ),
                        );
                      } catch {
                        show(
                          "Rejected. Check the JSON, paths, types and ranges.",
                        );
                      }
                    }}
                  >
                    Run new response
                  </button>
                  <button
                    className="link"
                    onClick={() => download("contract.json", result.input)}
                  >
                    Save contract
                  </button>
                  <button
                    className="link"
                    onClick={() => download("adapter.json", result.plan)}
                  >
                    Save mapping
                  </button>
                </div>
                <pre aria-live="polite">{output}</pre>
              </>
            )}
            <p>
              Examples establish a match only for these inputs. Review the
              mapping before use.{" "}
              <a href="https://github.com/pranav-pokkula/aftershift/blob/main/docs/repair.md">
                Run offline or in CI ↗
              </a>
            </p>
          </>
        )}
      </details>
    </section>
  );
}
