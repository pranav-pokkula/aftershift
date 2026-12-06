import { catalog, contractVersion } from "./catalog";
import { trace, type Graph } from "./manifest";
import { z } from "zod";
export const operatingLimits = z.strictObject({
  unavailable: z
    .array(z.enum(["relay-v2", "cedar-v3", "meridian-v2", "bloom-v1"]))
    .max(4),
  flat: z.boolean(),
  maxLatencyMs: z.number().int().positive().max(60000),
  quota: z.number().int().nonnegative().max(10000000),
});
export type OperatingLimits = z.infer<typeof operatingLimits>;
export const defaultLimits: OperatingLimits = {
  unavailable: [],
  flat: false,
  maxLatencyMs: 60000,
  quota: 10000000,
};
export function candidates(
  graph: Graph,
  target: string,
  budget: number,
  limits?: OperatingLimits,
) {
  const paths = trace(graph, target);
  const affected = new Set(paths.map((p) => p.node));
  const capabilities = graph.nodes.filter(
    (n) => affected.has(n.id) && n.kind === "capability",
  );
  const affectedUsage = capabilities.reduce(
    (sum, n) => sum + (n.monthlyRequests ?? 0),
    0,
  );
  return catalog
    .map((p) => {
      const concurrent = new Set(trace(graph, p.id).map((path) => path.node));
      const existingLoad = graph.nodes.filter(
        (n) =>
          n.kind === "capability" &&
          concurrent.has(n.id) &&
          !affected.has(n.id),
      );
      const usage =
        affectedUsage +
        existingLoad.reduce((sum, n) => sum + (n.monthlyRequests ?? 0), 0);
      const cents = Math.ceil((usage * p.price) / 1000);
      const reasons: string[] = [];
      if (existingLoad.some((n) => !n.monthlyRequests))
        reasons.push("Existing replacement traffic has unknown demand.");
      if (limits?.unavailable.includes(p.id))
        reasons.push("Provider unavailable in this scenario.");
      if (limits?.flat && p.format !== "object")
        reasons.push("A declared flat response is required.");
      if (limits && p.latency > limits.maxLatencyMs)
        reasons.push("Catalog latency exceeds the requirement.");
      if (limits && limits.quota < usage)
        reasons.push("Scenario quota is below combined demand.");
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
        affectedVolume: affectedUsage,
        cents: [...existingLoad, ...capabilities].some(
          (n) => !n.monthlyRequests,
        )
          ? null
          : cents,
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
