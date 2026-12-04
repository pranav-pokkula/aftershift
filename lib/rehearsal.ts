import { createHash } from "node:crypto";
import { catalog, contractVersion, type Provider } from "./catalog";
import { trace, type Graph } from "./manifest";
export const digest = (value: unknown) =>
  createHash("sha256")
    .update(
      JSON.stringify(value, (_, v) =>
        v && typeof v === "object" && !Array.isArray(v)
          ? Object.fromEntries(
              Object.keys(v)
                .sort()
                .map((k) => [k, v[k]]),
            )
          : v,
      ),
    )
    .digest("hex");
export function candidates(graph: Graph, target: string, budget: number) {
  const paths = trace(graph, target);
  const affected = new Set(paths.map((p) => p.node));
  const capabilities = graph.nodes.filter(
    (n) => affected.has(n.id) && n.kind === "capability",
  );
  const usage = capabilities.reduce(
    (sum, n) => sum + (n.monthlyRequests ?? 0),
    0,
  );
  return catalog
    .map((p) => {
      const cents = Math.ceil((usage * p.price) / 1000);
      const reasons: string[] = [];
      if (!capabilities.length)
        reasons.push("No confirmed affected capability.");
      if (capabilities.some((n) => !n.monthlyRequests))
        reasons.push("Monthly volume is unknown.");
      if (capabilities.some((n) => n.contract !== contractVersion))
        reasons.push("A required behavioral contract is unavailable.");
      if (
        graph.edges.some(
          (e) => e.to === target && !capabilities.some((n) => n.id === e.from),
        )
      )
        reasons.push(
          "A direct dependency lacks a supported capability contract.",
        );
      const existing = graph.nodes.find((n) => n.id === p.id);
      if (
        existing &&
        (existing.kind !== "provider" ||
          existing.name !== p.name ||
          existing.version !== p.id.split("-").at(-1))
      )
        reasons.push("Replacement identity conflicts with an existing node.");
      const incoming = graph.edges.filter((e) => e.to === target);
      if (
        incoming.some(
          (e) => !["authoritative", "confirmed", "detected"].includes(e.status),
        )
      )
        reasons.push(
          "Confirm uncertain source dependencies before replacing them.",
        );
      if (
        incoming.some((e) =>
          graph.edges.some(
            (other) => other.from === e.from && other.to === p.id,
          ),
        )
      )
        reasons.push(
          "Replacement dependency already exists for this capability.",
        );
      if (!p.structured) reasons.push("Structured routing output is required.");
      if (p.region !== "EU") reasons.push("Contract requires EU processing.");
      if (p.quota < usage) reasons.push("Monthly quota is below demand.");
      if (cents > budget)
        reasons.push("Estimated monthly cost exceeds budget.");
      if (
        target === p.id ||
        trace(graph, p.id, "upstream", true).some((p) => affected.has(p.node))
      )
        reasons.push("Replacement would repeat or cycle the dependency.");
      return {
        id: p.id,
        name: p.name,
        cents: capabilities.some((n) => !n.monthlyRequests) ? null : cents,
        reasons,
        volume: usage,
      };
    })
    .sort(
      (a, b) =>
        a.reasons.length - b.reasons.length ||
        (a.cents ?? Infinity) - (b.cents ?? Infinity),
    );
}
type Request = {
  message: string;
  attempt: number;
  condition: "steady" | "busy" | "offline";
};
type Response = { status: number; body: unknown };
function simulate(p: Provider, input: Request, inject: boolean): Response {
  if (input.condition === "offline") throw new Error("timeout");
  if (input.condition === "busy" && input.attempt === 1)
    return { status: 429, body: { retryAfterMs: 50 } };
  if (!input.message.trim())
    return { status: 400, body: { error: "empty_input" } };
  const route = /invoice|refund/i.test(input.message)
    ? "billing"
    : /login|password/i.test(input.message)
      ? "access"
      : "general";
  const data = { route, confidence: 0.88 };
  if (inject && input.message.includes("login"))
    return { status: 200, body: { route: null } };
  return {
    status: 200,
    body:
      p.format === "nested"
        ? { result: data }
        : p.format === "text"
          ? route
          : data,
  };
}
const cases = [
  {
    name: "Invoice routing",
    message: "Please resend the invoice",
    route: "billing",
  },
  {
    name: "Credential recovery",
    message: "My login stopped working",
    route: "access",
  },
  {
    name: "General correspondence",
    message: "Change the mailing address",
    route: "general",
  },
  {
    name: "Case-insensitive refund",
    message: "REFUND requested",
    route: "billing",
  },
];
export function execute(provider: Provider, inject: boolean) {
  const start = performance.now();
  const results: {
    assertion: string;
    inputHash: string;
    observed: unknown;
    passed: boolean;
  }[] = [];
  const record = (
    assertion: string,
    input: unknown,
    observed: unknown,
    passed: boolean,
  ) => results.push({ assertion, inputHash: digest(input), observed, passed });
  for (const c of cases) {
    const req: Request = {
      message: c.message,
      condition: "steady",
      attempt: 1,
    };
    const out = simulate(provider, req, inject);
    const body = out.body as Partial<{
      route: unknown;
      confidence: unknown;
    }> | null;
    record(
      c.name,
      req,
      out,
      out.status === 200 &&
        body?.route === c.route &&
        typeof body.confidence === "number" &&
        body.confidence >= 0 &&
        body.confidence <= 1,
    );
  }
  const empty: Request = { message: " ", condition: "steady", attempt: 1 },
    bad = simulate(provider, empty, inject);
  record(
    "Invalid input normalization",
    empty,
    bad,
    bad.status === 400 &&
      (bad.body as { error?: string }).error === "empty_input",
  );
  const busy: Request = { message: "invoice", condition: "busy", attempt: 1 },
    first = simulate(provider, busy, inject);
  const second =
    first.status === 429
      ? simulate(provider, { ...busy, attempt: 2 }, inject)
      : null;
  record(
    "Bounded rate-limit retry",
    busy,
    { first, second },
    first.status === 429 &&
      (first.body as { retryAfterMs?: number }).retryAfterMs === 50 &&
      second?.status === 200,
  );
  const offline: Request = {
    message: "invoice",
    condition: "offline",
    attempt: 1,
  };
  let error = "none";
  try {
    simulate(provider, offline, inject);
  } catch (e) {
    error = e instanceof Error ? e.message : "unknown";
  }
  record("Timeout normalization", offline, error, error === "timeout");
  return {
    providerId: provider.id,
    contract: contractVersion,
    adapter: provider.id + ".sim.1",
    mode: "simulated" as const,
    observedAt: new Date().toISOString(),
    durationMs: performance.now() - start,
    results,
    passed: results.every((r) => r.passed),
  };
}
