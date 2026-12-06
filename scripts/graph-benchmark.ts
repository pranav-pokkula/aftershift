import { trace, type Graph } from "../lib/manifest";
import { writeFileSync } from "node:fs";
const rows = [];
for (const topology of ["chain", "star", "layered"] as const)
  for (const n of [64, 200, 1024]) {
    const graph: Graph = {
      schemaVersion: 1,
      organization: "Synthetic traversal benchmark",
      nodes: Array.from({ length: n }, (_, i) => ({
        id: "n" + i,
        name: "Node " + i,
        kind: "capability",
      })),
      edges: [],
    };
    const add = (i: number, to: number) =>
      graph.edges.push({
        from: "n" + i,
        to: "n" + to,
        source: "benchmark",
        status: "confirmed",
      });
    for (let i = 1; i < n; i++) {
      add(
        i,
        topology === "star"
          ? 0
          : topology === "chain"
            ? i - 1
            : Math.floor((i - 1) / 4),
      );
      if (topology === "layered" && i > 8) add(i, Math.floor((i - 2) / 4) - 1);
    }
    if (trace(graph, "n0").length !== n - 1)
      throw Error("Incomplete traversal");
    const timings = [];
    for (let j = 0; j < 31; j++) {
      const t = performance.now();
      trace(graph, "n0");
      timings.push(performance.now() - t);
    }
    timings.sort((a, b) => a - b);
    rows.push({
      topology,
      nodes: n,
      edges: graph.edges.length,
      reachable: n - 1,
      medianMs: timings[15],
      p95Ms: timings[29],
    });
  }
writeFileSync(
  "public/evaluation/graph-shapes.json",
  JSON.stringify({ repetitions: 31, rows }, null, 2) + "\n",
);
