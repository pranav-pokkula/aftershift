# Continuity Compiler v1

The ticket compiler remains available in Endgame. This page documents the earlier Ascension workflow and its recorded experiments. [Endgame walkthrough](endgame.md)

The release implements a bounded recovery mechanism for project-owned HTTP ticket applications. It integrates with the existing command envelope, PostgreSQL workspace and optimistic concurrency checks. This is an engineering contribution, with no claim of academic novelty.

```mermaid
flowchart LR
  A[Reviewed retirement and migration excerpts] --> B[Typed notice and affected version]
  B --> C[Reverse dependency paths]
  C --> D[Typed request and response mapping]
  D --> E[Execute fixed application contract]
  E -->|Missing response field| F[Bounded observation to planner]
  F -->|One revision| D
  E -->|Two passed| G[Two separate verification inputs]
  G --> H[Workspace and version bound approval]
  H --> I[Install session reader and retest four]
  I --> J[Probe or restore]
  J --> K[Export replayable evidence]
  E -->|Unsupported or exhausted| L[Block]
```

## What changed

The [announcement](https://openai.com/index/gpt-4-api-general-availability/) and [deprecation table](https://developers.openai.com/api/docs/deprecations) agree on the January 4, 2024 retirement of text-davinci-003. They come from one vendor. OpenAI offered gpt-3.5-turbo-instruct. The sandbox policy specifically requires [chat messages](https://help.openai.com/en/articles/7042661-moving-from-completions-to-chat-completions-in-the-openai-api). The historical date, suggested model and chosen target are distinct claims. The lab injects 410. It makes no assertion about what code the historical provider returned.

[Reviewed excerpts](../lib/compiler/evidence.ts) include normalized table cells. Check both dates, exact affected model and proposed replacement against a pinned inventory. Missing, conflicting and altered evidence fails closed. Hashes bind these reviewed extracts and inputs, not entire remote web pages. The [interpreter](../lib/compiler/engine.ts) carries the source, version, behavior, lifecycle uncertainty, requirement and refusal reasons. Wider language handling uses structured model suggestions in experiments. This parser cannot safely auto-approve arbitrary natural language. Live monitoring and customer-discovered SDKs still enter the separate existing investigation workflow.

[Five project declarations](../lib/compiler/tickets.ts) feed the shared manifest validator and reverse traversal. The observed wire response corroborates the chat field. Only the declared graph is known. The two applications are logical consumers of a shared service, not two independent customer deployments.

## Execution boundary

The [compiler](../lib/compiler/engine.ts) accepts a strict next-version patch with write key, read projection, authentication mode and a single rate-limit retry flag. Paths are bounded, use own properties only and exclude prototype access. A plan cannot supply a URL, arbitrary code, credentials, assertions, or a new schema. Authentication is an enum checked against the target contract. No credentials are provisioned. The live lab fixes loopback addresses and an exact model. The adapter owns system prompts, schema and the legacy prompt. The transformation wraps input as messages and reads structured JSON through an allowlisted path. Fields are synthesized within this vocabulary. Arbitrary SDK rewrites, arbitrary error handling and production substitution are outside v1.

First attempt switches to chat while retaining the text reader. A provider success yields a missing text value and the app returns 502. The planner receives the failed slot and observed alternative path. The case contract stays inaccessible. The alternate mapping must agree with deterministic validation. The original Qwen planning call abstained. On a follow-up with the same hashed observation, Gemini Flash-Lite selected the corroborated path. The hosted workspace replays that proposal and the local HTTP responses, including their provenance. A fresh rehearsal checks the first two inputs and then two distinct inputs. These were available during adapter development, so independent here describes verifier ownership and separation from the planner, not a blind dataset.

## State invariants

| From | Operation | Guard and effect |
|---|---|---|
| Empty or restored | Compile | Demo only, no active pilot. Verify source and bound recordings. At most two attempts. All gates pass or no installable certificate. |
| Rehearsed | Apply | Owned session, fresh version, matching scope and seal, recomputed certificate. Install the reader on a copy and verify all four inputs before transaction commit. |
| Applied | Probe | Execute the current reader against one bound exchange. Reject an unrecognized ticket index. |
| Applied | Restore | Reset the reader, show failure while retired, then separately reset simulation and verify four. |
| Any | Duplicate operation | Same key and fingerprint returns current view. Different input conflicts. A competing version cannot commit. |
| Applied | Replace, reset or reapply | Reject until restored. Session expiry or deletion discards the isolated sandbox. |

See [workflow](../lib/workflow.ts), [store](../lib/store.ts) and [certificate](../lib/compiler/certificate.ts). SHA-256 over sorted-key JSON binds the evidence, including scope, version, fixture revision, paths, contract, model responses, rehearsal and policy. Applied changes and recovery evidence are re-derived during verification. The repository identifier refers to the fixture checkpoint. The deployed revision is recorded in the [release log](ascension.md). This is a consistency check. It does not authenticate a person, prove an external provider performed a call, establish that a button was pressed, or protect against replacement of both verifier and evidence.

## Reproduce

After `npm ci` use the checked-in certificate or one exported from the demo. The verifier is offline.

```sh
node --import tsx scripts/verify-certificate.ts public/evaluation/ticket-certificate.json
node --import tsx --test tests/compiler.test.ts
node scripts/asc-mutate.mjs
```

For fresh inference follow the [pinned local model instructions](evaluation.md). Verify the GGUF SHA-256 against [recording metadata](../lib/recordings/qwen-v1.json). Start only the trusted loopback server, then run from the project root with an unused output name.

```sh
mkdir -p .private
AFTERSHIFT_LOCAL_MODEL=true node --import tsx scripts/ticket-http.ts .private/my-run.json --approve-sandbox
```

The flag authorizes only an isolated temporary JSON configuration. The script creates its own directory, binds a local HTTP server to a random port and exposes only fixed ticket routes. It sends requests before and after interruption, rehearses two readers, verifies, renames a file atomically, sends four new application requests, restores the original file, checks continued outage and resets the disruption. A finalizer restores the file on exceptions. Process death can strand an isolated temp file. No external account is used. The public hosted equivalent stores a per-session config in PostgreSQL. [Raw run](../public/evaluation/ticket-http.json) · [Gemini follow-up](../public/evaluation/asc-hosted.json)

## Portfolio solver

[Branch and bound](../lib/compiler/portfolio.ts) enumerates at most four choices for each of eight unsplittable demands. It prunes over-budget and over-quota prefixes and those that cannot beat the incumbent with positive costs. Compatibility comes from each job's allowlist. Increasing declared downstream exposure determines ordering with a stable name tie-break. The solution includes ordered checkpoint indices and a reversed undo order. This is a planning exercise. It does not coordinate live writes or schedule overlapping cutovers.

The two-app fixture needs six units. The cheapest supplier has four, the second has three. Costs per unit are one and two. There are four assignments. Both on either supplier exceed quota. Both split assignments cost nine. The budget slider rejects eight. A second generator compares 128 small four-job problems to direct bitmask enumeration. This result does not imply feasibility for an unbounded production portfolio.
