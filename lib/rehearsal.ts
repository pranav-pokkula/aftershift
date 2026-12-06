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
export type AdapterRequest = {
  message: string;
  attempt: number;
  condition: "steady" | "busy" | "offline";
};
export type AdapterResponse = { status: number; body: unknown };
export function simulate(
  p: Provider,
  input: AdapterRequest,
  inject: boolean,
): AdapterResponse {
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
type Observation = AdapterResponse | { error: string };
type Result = {
  assertion: string;
  inputHash: string;
  observed: unknown;
  passed: boolean;
};
type Report = {
  providerId: string;
  contract: string;
  adapter: string;
  mode: "simulated";
  observedAt: string;
  durationMs: number;
  results: Result[];
  passed: boolean;
};
function* routingContract(
  provider: Provider,
): Generator<AdapterRequest, Report, Observation> {
  const start = performance.now();
  const results: Result[] = [];
  const record = (
    assertion: string,
    input: unknown,
    observed: unknown,
    passed: boolean,
  ) => results.push({ assertion, inputHash: digest(input), observed, passed });
  for (const c of cases) {
    const req: AdapterRequest = {
      message: c.message,
      condition: "steady",
      attempt: 1,
    };
    const observed = yield req;
    const out = asResponse(observed);
    const body = out.body as Partial<{
      route: unknown;
      confidence: unknown;
    }> | null;
    record(
      c.name,
      req,
      observed,
      out.status === 200 &&
        body?.route === c.route &&
        typeof body.confidence === "number" &&
        body.confidence >= 0 &&
        body.confidence <= 1,
    );
  }
  const empty: AdapterRequest = {
      message: " ",
      condition: "steady",
      attempt: 1,
    },
    bad = asResponse(yield empty);
  record(
    "Invalid input normalization",
    empty,
    bad,
    bad.status === 400 &&
      (bad.body as { error?: string } | null)?.error === "empty_input",
  );
  const busy: AdapterRequest = {
      message: "invoice",
      condition: "busy",
      attempt: 1,
    },
    first = asResponse(yield busy);
  const second =
    first.status === 429 ? asResponse(yield { ...busy, attempt: 2 }) : null;
  record(
    "Bounded rate-limit retry",
    busy,
    { first, second },
    first.status === 429 &&
      (first.body as { retryAfterMs?: number } | null)?.retryAfterMs === 50 &&
      second?.status === 200,
  );
  const offline: AdapterRequest = {
    message: "invoice",
    condition: "offline",
    attempt: 1,
  };
  const outcome = yield offline;
  const error = "error" in outcome ? outcome.error : "none";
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

function asResponse(observation: Observation): AdapterResponse {
  return "error" in observation
    ? { status: 0, body: observation }
    : observation;
}
function failure(error: unknown) {
  return { error: error instanceof Error ? error.message : "unknown" };
}
export function execute(provider: Provider, inject: boolean) {
  const contract = routingContract(provider);
  let step = contract.next();
  while (!step.done) {
    let observation: Observation;
    try {
      observation = simulate(provider, step.value, inject);
    } catch (error) {
      observation = failure(error);
    }
    step = contract.next(observation);
  }
  return step.value;
}
export async function executeService(
  provider: Provider,
  call: (input: AdapterRequest) => Promise<AdapterResponse>,
) {
  const contract = routingContract(provider);
  let step = contract.next();
  while (!step.done) {
    let observation: Observation;
    try {
      observation = await call(step.value);
    } catch (error) {
      observation = failure(error);
    }
    step = contract.next(observation);
  }
  return {
    ...step.value,
    adapter: provider.id + ".loopback.1",
    transport: "loopback HTTP",
  };
}
