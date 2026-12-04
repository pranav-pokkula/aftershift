import { writeFileSync } from "node:fs";
import { runEvaluation } from "../lib/evaluation";
import { trace, type Graph } from "../lib/manifest";
const report = runEvaluation();
const benchmark = [100, 1000, 5000].map((size) => {
  const graph: Graph = {
    schemaVersion: 1,
    organization: "Benchmark",
    nodes: [],
    edges: Array.from({ length: size }, (_, i) => ({
      from: "c" + i,
      to: "provider",
      status: "confirmed" as const,
      source: "synthetic star",
    })),
  };
  const samples = Array.from({ length: 9 }, () => {
    const start = performance.now();
    if (trace(graph, "provider").length !== size)
      throw Error("Incomplete traversal");
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return {
    shape: "shared provider star",
    edges: size,
    medianMs: samples[4],
    samples,
  };
});
writeFileSync(
  "public/evaluation/results.json",
  JSON.stringify(
    { ...report, benchmark, baselineA: "not run", baselineB: "not run" },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify({
    total: report.total,
    passed: report.passed,
    failed: report.cases.filter((c) => !c.passed),
    impact: report.impact,
    benchmark,
  }),
);
if (report.failed) process.exitCode = 1;
