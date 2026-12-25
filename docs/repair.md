# Reversible response adapters

[Open the payment sandbox](https://aftershift-nine.vercel.app/payment) · [Compare all 16 study cases](https://aftershift-nine.vercel.app/payment#study) · [Study, uncertainty and failures](../evaluation/semantic/results.md) · [Historical HTTP experiment](compiler.md)

A store authorizes $80 and collects $42. Its shared response reader uses the authorization. A receipt overstates the purchase and a rewards app grants an unearned benefit. This scenario uses synthetic USD inputs and field semantics from the [Stripe Charge object](https://docs.stripe.com/api/charges/object). The integration change is fictional. The demo never connects to a payment account.

## What the judge can challenge

1. Drag the slider to $80 to hide the bug and down below $60 to expose it. The slider probes the current reader or preview. It never modifies the fixed regression suite.
2. Choose **Find a fix with Gemini**. A scoped server command sends the notice, provider, fields and output requirements to hosted Flash-Lite. The model never sees example bodies, expected values or held-out app assertions. The browser shows the live latency, or the reason for rules-only search. A wrong suggestion enters the same elimination loop as a wrong rule.
3. Choose **Remove partial tests**. This reruns the deterministic solver on two full payments. Both fields now pass, so approval disappears. Add partial payments back. The $42 example suffices to exclude fourteen of fifteen numeric choices. Three fresh app probes include $59.99 and $60.00.
4. Approve in this sandbox, reload, probe and roll back. The previous reader fails again because checkout still allows partial payments. Open the evidence, download it and recompute it locally.

```mermaid
flowchart TD
  B[Declared fields and output requirements] --> G[Gemini proposal or lexical ordering]
  G --> C[Compile allowlisted mappings]
  E[Expected examples kept outside prompt] --> T[Run assertions]
  C --> T
  T -->|failure| R[Remove incompatible options per key]
  R --> C
  R -->|empty| X[Withhold approval]
  T -->|match| U[Enumerate surviving options]
  U -->|multiple| X
  U -->|unique| H[Receipt and reward holdouts]
  H -->|failed| X
  H -->|passed| A[Human approval on this version]
  A --> P[Recompute evidence and postcheck candidate]
  P -->|passed| S[Commit session reader and audit atomically]
  S --> O[Restore previous reader and retest]
```

## Boundary and complexity

[Adapter](../lib/semantic/adapter.ts) · [Planner](../lib/semantic/planner.ts) · [Sandbox](../lib/semantic/recovery.ts) · [Transactions](../lib/store.ts) · [Executable tests](../tests/repair.test.ts)

The typed language maps each required output to one declared own-property scalar path, at most six keys deep. It supports identity, upper/lower case, boolean inversion, seconds ↔ milliseconds and cents ↔ units. No arbitrary code, joins, array traversal or network access. All currency examples assume two decimal places. JavaScript numeric conversions and rounding have precision limits. These examples are unsuitable for accounting. Missing fields, incompatible types and undeclared paths are rejected. Unused response fields are ignored.

A task supplies 1–12 fields, 1–4 targets and 2–8 examples. For each target, the solver orders legal mappings using lexical similarity and transformation cues. A valid suggestion moves to the front. A failed row eliminates every option that disagrees with its expected value. Each new failure removes at least the failing option and the same row cannot fail again on valid finite inputs. After ranking, elimination and survivor checking take O(rows × total options) scalar comparisons, plus at most rows + 1 complete plan tests. There are at most 240 options across targets. Enumerating at most 255 row subsets finds a smallest set preserving the observed exclusions. This explains a test decision, without making predictions for all future inputs. The live demo and local export require a single remaining operation per output. The frozen research comparison used a weaker source-path veto.

The approval envelope binds the database workspace, version, task, selected mapping and checks. Configuration postchecks run in memory before the atomic session commit. Replaying the same committed operation is idempotent. Concurrent requests may both do work, but only the current version can commit. Interrupted clients reload the saved state. A session expires after 24 hours. The receipt is a recomputable consistency record. Anyone could manufacture a new internally consistent file. It is neither a signed provider attestation nor proof of a real checkout. A new release changing the reference task should version the verifier and retain old readers.

## Use a contract in CI

Use Node 22.20+ or 24 per package.json and `npm ci`. In **Test your own JSON contract**, edit the example, run a fresh response and save the contract and mapping. Everything in this browser lab runs in the tab. Use synthetic examples, since saved files can contain all supplied values. Check the reviewed mapping into your own test project alongside a sanitized contract. The following commands also work without a database or inference key.

```sh
node --import tsx scripts/adapter.ts solve contract.json > candidate.json
node --import tsx scripts/adapter.ts check contract.json candidate.json
node --import tsx scripts/adapter.ts check contract.json candidate.json response.json
node --import tsx scripts/adapter.ts verify aftershift-repair.json
node --import tsx scripts/semantic-audit.ts
```

A failed check exits nonzero, including any ambiguity or drift from the reviewed candidate. The optional response is a single already-parsed resource represented by a JSON object. The file limit is 100 KB. To try an independent example without a browser, extract the Square task.

```sh
node -e "console.log(JSON.stringify(require('./evaluation/semantic/cases.json').find(t => t.id === 'counter')))" > contract.json
```

Optional `node --env-file=.env.local --import tsx scripts/adapter.ts suggest contract.json` sends the schema descriptions, paths, provider, notice and targets to Google. Use only approved non-sensitive inputs. This explicit network command needs a migrated local PostgreSQL instance and existing confirmed free configuration with GEMINI_API_KEY, GEMINI_MODEL=gemini-3.5-flash-lite and GEMINI_FREE_TIER_CONFIRMED=true. Never commit credentials. Model errors use a labeled deterministic fallback on stderr. Standard output contains the validated mapping only. The hosted UI limits model calls to its fixed payment case for this path. The separate portfolio workspace has its own import and planning flows.

## Operational limits

The judge lane caps routine hosted requests at four per minute and 160 per rolling day, with a token budget, shared slots, provider cooldown and up to one transient retry. Each workspace admits four actual attempts per rolling minute across tiers. Reusing a valid suggestion skips inference. [Quota diagnosis and repeat tests](endgame.md) Fresh session admission is capped at 40 per network bucket per hour. A venue sharing one address may hit this limit. The local browser lab and comparison still work without a session. A failed database blocks saved approvals. No availability promise, real merchant integration or arbitrary source patching is implied. Test more currencies, optional data, nulls, rounding and schema versions before considering any real integration.

