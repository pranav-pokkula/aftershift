# How a recovery is verified

The [rewards policy workflow](endgame.md) adds adaptive test selection, explicit ambiguity blocking and a separate exhaustive reference check. It uses the same scoped persistence boundary.

The [payment adapter and consumer checks](repair.md) use a version-bound demo command with a typed search, ambiguous result veto and held-out consumer probes. The browser lab evaluates supplied examples in the tab. The hosted model receives only the server-defined case for this flow.

The [Continuity Compiler](compiler.md) uses this same transaction boundary for isolated ticket configuration, evidence and rollback. The following graph shows the general portfolio investigation.

AFTERSHIFT runs as one Next.js application. The browser sends typed commands to a session-scoped route. PostgreSQL holds a versioned JSON checkpoint, normalized graph, monetary inventory, rehearsal assertions, approval seals, operation keys and an append-oriented audit history. Relations and constraints are in the numbered SQL migrations. Each successful action stores its measured workflow checkpoints. Notices, evaluated alternatives, constraint reasons, model provenance, evaluated budgets and approved pre-change evidence remain queryable by workspace and version. Imports and notices retain their provenance in the checkpoint. UTC timestamps identify when observations were made.

```mermaid
flowchart LR
 Inputs[Repository, manifest, notice, billing] --> W[Workspace checkpoint]
 W --> J[Leased server continuation]
 J --> I[Change Interpreter]
 I --> G[Dependency paths]
 G --> P[Recovery Planner]
 P --> C[Constraint evaluation]
 C --> R[Trusted simulated adapter]
 R --> T[Behavioral assertions]
 T --> A[Human approval]
 A --> D[Transactional graph update and receipt]
```

**Interpretation.** The deterministic interpreter recognizes a small vocabulary and checks provider, version and competing values. The optional Gemini adapter receives sanitized notice text and recognized providers. It returns structured JSON. Unsupported critical facts block manual planning. Autopilot can recover through separate validated source rules as described below. Exact text matching is a provenance check. A real source document can still contain an inaccurate claim. The local adapter makes one timed request per role per action. Hosted retries are bounded as described below. Review the execution evidence in Rehearsals. Customer data should be submitted for live interpretation only with authorization.

**Planning.** Read-only catalog, path and contract selectors bound the planner's context. The planner proposes candidates. The constraint evaluator considers structured JSON, location, monthly volume, quota, adapter compatibility and the workspace budget. The fictional catalog assumes USD cents per thousand requests with aggregate cost rounded up to a cent. Ranking prefers eligible candidates, then lower estimated monthly cost. A declared structured format can still fail the application contract.

**Rehearsal.** The routing contract sends fixed synthetic requests for billing, access, general routing, rate limiting, timeout, and invalid input. It examines actual adapter return values. Meridian returns a nested object. Relay and Cedar return a flat record. Failure injection alters a login response. The same independent assertions run for every adapter. Each result stores its input hash, observed output, assertion outcome, time, contract and adapter version.

**Approval.** Eligible plans can run up to eight rehearsals for the current planning cycle. A successful run generates a SHA-256 seal over the current source, facts, graph, plan set, budget, run and exact state version. Canonical key ordering survives PostgreSQL JSONB serialization. Approval checks the seal, current constraints and successful result. The transaction writes the workspace, graph, approval, audit and idempotency key together. Rollback restores the previous verified graph. Provider traffic and repository contents remain outside the write boundary.

**Isolation.** An HttpOnly bearer cookie identifies an expiring workspace. Legacy opens use 32 server-random bytes. For retryable opens the client creates a fresh UUIDv4 and the server derives a stable session token from its kind and that private nonce. Treat the nonce as a bearer secret. Only its hash is persisted. Reads, deletes and command writes verify the cookie and ownership. State changes require same-origin JSON. Session creation, command rate, operation count and model calls are bounded. Expired data is pruned when new sessions are admitted. Public GitHub discovery reads allowed root blobs at a pinned commit with deadlines, byte caps and redirect rejection. It never executes imported code. The demo supports anonymous temporary sessions. It has no durable account recovery or team roles.

**Scope.** The workspace enforces structured routing and any additional versioned requirements saved in Contract Studio. Unsupported or missing contracts, unknown volume and ambiguous signals produce a blocked plan. GitHub SDK presence alone does not establish paid usage or an application capability. A customer can supply a validated manifest to declare those requirements. The simulation measures behavior inside AFTERSHIFT. Real vendor migration, external rollback and real provider uptime require independent verification.

## Continuity Autopilot

The browser starts an investigation with one command. The server chooses each subsequent action from the persisted phase. Interpretation, planning and each rehearsal use the manual command handlers, row ownership checks, optimistic version checks, idempotency keys and normalized evidence tables. A candidate can be tried once in the automatic cycle. A failed required assertion advances to another eligible candidate. A passing run stops at the human approval boundary. A Next.js after callback advances the run using a time-limited PostgreSQL claim. The browser polls committed state. Closing it leaves the server free to finish.

This design uses short requests and the existing database. A single long serverless request would make interruptions hard to recover from. The existing function runtime hosts the worker. An authenticated daily maintenance invocation and an explicit resume action can reclaim interrupted runs. The browser integration tests cover persisted recommendations and rollback. Approval repeats the contract after redirecting the graph, verifies the affected edges and commits only the verified result. Failed post-change validation restores the previous graph inside the transaction. A controlled malformed-response fixture exercises this path.

For live interpretation, the model selects the event class and provider. The server checks those choices and extracts literal values from the source. Replay retains the original full extraction schema. An unsupported model claim in Autopilot triggers fresh deterministic extraction. Ambiguity in the source still blocks planning. The planner nominates catalog IDs. Within the eligible set Autopilot tries nominations first in static rank order, then the remaining eligible candidates. It checks capability contracts, monthly volume, location, quota, known cost, existing graph identity and evidence before any rehearsal. The four adapters share a single routing contract. Reliability and migration labor outside that contract are unknown.

The synthetic portfolio example replays only exact input-bound recordings. Changed inputs in Autopilot may fall back to rules with a reason in the receipt. Local live execution uses loopback. Hosted Gemini requires a server key, model and owner-confirmed free tier. A workspace admits four actual attempts per rolling minute. Each retry needs its own admission. A hosted role can retry once on a transient gateway response, under a single 9.5 s routine or 13 s elevated deadline. Two expiring global slots and durable per-model, per-lane request and token reservations bound hosted use across instances. Judge capacity is reserved separately from customer and local evaluation traffic. The original local comparison used Qwen. The current hosted role checks and provider migration are recorded in the [validation report](engineering-validation.md).

## Controlled HTTP reference

The optional reference service binds an ephemeral loopback port, accepts only the four catalog adapters and bounded synthetic routing requests, and closes after the experiment. The same contract drives both in-process and HTTP execution. The HTTP offline case delays the server reply beyond the client deadline. The published report includes the returned JSON, status, normalized timeout, timings and assertion outcomes. Real provider transport and production traffic would require separately authorized validation.

```sh
node --import tsx scripts/reference-service.ts
```
