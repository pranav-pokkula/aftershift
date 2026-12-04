# How a recovery is verified

AFTERSHIFT runs as one Next.js application. The browser sends typed commands to a session-scoped route. PostgreSQL holds a versioned JSON checkpoint, normalized graph, monetary inventory, rehearsal assertions, approval seals, operation keys and an append-oriented audit history. Relations and constraints are in the numbered SQL migrations. Each successful action stores its measured workflow checkpoints. Notices, evaluated alternatives, constraint reasons, model provenance, evaluated budgets and approved pre-change evidence remain queryable by workspace and version. Imports and notices retain their provenance in the checkpoint. UTC timestamps identify when observations were made.

```mermaid
flowchart LR
 Inputs[Repository, manifest, notice, billing] --> W[Workspace checkpoint]
 W --> I[Change Interpreter]
 I --> G[Dependency paths]
 G --> P[Recovery Planner]
 P --> C[Constraint evaluation]
 C --> R[Trusted simulated adapter]
 R --> T[Behavioral assertions]
 T --> A[Human approval]
 A --> D[Transactional graph update and receipt]
```

**Interpretation.** The deterministic interpreter recognizes a small vocabulary and checks provider, version and competing values. The optional Gemini adapter receives sanitized notice text and recognized providers. It returns structured JSON. Invalid outputs or unsupported critical facts block planning. Exact text matching is a provenance check. A real source document can still contain an inaccurate claim. The adapter can make one timed request per role per action. Review the execution evidence in Rehearsals. Customer data should be submitted for live interpretation only with authorization.

**Planning.** Read-only catalog, path and contract selectors bound the planner's context. The planner proposes candidates. The constraint evaluator considers structured JSON, location, monthly volume, quota, adapter compatibility and the workspace budget. The fictional catalog assumes USD cents per thousand requests with aggregate cost rounded up to a cent. Ranking prefers eligible candidates, then lower estimated monthly cost. A declared structured format can still fail the application contract.

**Rehearsal.** The routing contract sends fixed synthetic requests for billing, access, general routing, rate limiting, timeout, and invalid input. It examines actual adapter return values. Meridian returns a nested object. Relay and Cedar return a flat record. Failure injection alters a login response. The same independent assertions run for every adapter. Each result stores its input hash, observed output, assertion outcome, time, contract and adapter version.

**Approval.** Eligible plans can run up to eight rehearsals for the current planning cycle. A successful run generates a SHA-256 seal over the current source, facts, graph, plan set, budget, run and exact state version. Canonical key ordering survives PostgreSQL JSONB serialization. Approval checks the seal, current constraints and successful result. The transaction writes the workspace, graph, approval, audit and idempotency key together. Rollback restores the previous verified graph. Provider traffic and repository contents remain outside the write boundary.

**Isolation.** A random 256-bit bearer cookie identifies an expiring workspace. Only its hash is persisted. Reads, deletes and command writes verify the cookie and ownership. State changes require same-origin JSON. Session creation, command rate, operation count and model calls are bounded. Expired data is pruned when new sessions are admitted. Public GitHub discovery reads allowed root blobs at a pinned commit with deadlines, byte caps and redirect rejection. It never executes imported code. The demo supports anonymous temporary sessions. It has no durable account recovery or team roles.

**Scope.** One supported behavioral contract covers structured routing. Unsupported or missing contracts, unknown volume and ambiguous signals produce a blocked plan. GitHub SDK presence alone does not establish paid usage or an application capability. A customer can supply a validated manifest to declare those requirements. The simulation measures behavior inside AFTERSHIFT. Real vendor migration, external rollback and real provider uptime require independent verification.
