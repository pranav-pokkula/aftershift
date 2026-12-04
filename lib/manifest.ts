import { z } from "zod";
export const id = z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/);
export const label = z.string().trim().min(1).max(120);
export const evidenceStatus = z.enum([
  "authoritative",
  "detected",
  "confirmed",
  "unverified",
  "conflicting",
  "stale",
]);
export const nodeSchema = z.strictObject({
  id,
  name: label,
  kind: z.enum(["application", "capability", "provider"]),
  version: label.optional(),
  contract: z.literal("routing.v1").optional(),
  monthlyRequests: z.number().int().min(1).max(10000000).optional(),
});
export const edgeSchema = z.strictObject({
  from: id,
  to: id,
  status: evidenceStatus,
  source: z.string().min(1).max(500),
});
export const baseManifest = z.strictObject({
  schemaVersion: z.literal(1),
  organization: label,
  nodes: z.array(nodeSchema).max(200),
  edges: z.array(edgeSchema).max(600),
});
export type Graph = z.infer<typeof baseManifest>;
export function trace(
  graph: Graph,
  start: string,
  direction: "upstream" | "downstream" = "downstream",
  includeUncertain = false,
) {
  const neighbors = new Map<string, string[]>();
  for (const edge of graph.edges) {
    if (
      !includeUncertain &&
      !["authoritative", "confirmed", "detected"].includes(edge.status)
    )
      continue;
    const [a, b] =
      direction === "downstream" ? [edge.to, edge.from] : [edge.from, edge.to];
    if (!neighbors.has(a)) neighbors.set(a, []);
    neighbors.get(a)!.push(b);
  }
  const parent = new Map<string, string | null>([[start, null]]),
    queue = [start];
  for (let i = 0; i < queue.length; i++)
    for (const next of neighbors.get(queue[i]) ?? []) {
      if (parent.has(next)) continue;
      parent.set(next, queue[i]);
      queue.push(next);
    }
  return queue.slice(1).map((node) => {
    const path: string[] = [];
    let at: string | null = node;
    while (at !== null) {
      path.push(at);
      at = parent.get(at) ?? null;
    }
    return { node, path, direct: path.length === 2 };
  });
}
export const manifest = baseManifest.superRefine((g, ctx) => {
  const ids = new Set(g.nodes.map((n) => n.id));
  const pairs = new Set<string>();
  const issue = (message: string) => ctx.addIssue({ code: "custom", message });
  if (ids.size !== g.nodes.length) issue("Node IDs must be unique.");
  for (const e of g.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) {
      issue("A dependency references an unknown node.");
      continue;
    }
    const key = e.from + "/" + e.to;
    if (pairs.has(key)) issue("A dependency occurs twice.");
    pairs.add(key);
  }
  const pending = new Map(g.nodes.map((n) => [n.id, 0]));
  const next = new Map<string, string[]>();
  for (const e of g.edges) {
    pending.set(e.to, (pending.get(e.to) ?? 0) + 1);
    next.set(e.from, [...(next.get(e.from) ?? []), e.to]);
  }
  const ready = [...pending.keys()].filter((k) => pending.get(k) === 0);
  for (let i = 0; i < ready.length; i++)
    for (const n of next.get(ready[i]) ?? []) {
      const count = pending.get(n)! - 1;
      pending.set(n, count);
      if (!count) ready.push(n);
    }
  if (ready.length !== ids.size)
    issue("Dependency cycles must be resolved before import.");
});
