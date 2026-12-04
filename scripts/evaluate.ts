import { arch, platform } from "node:os";
import { writeFileSync } from "node:fs";
import { runEvaluation } from "../lib/evaluation";
import { trace, type Graph } from "../lib/manifest";

function benchmark(branches: number) {
  const graph: Graph = {
    schemaVersion: 1,
    organization: "Benchmark",
    nodes: [{ id: "root", name: "Root", kind: "provider" }],
    edges: [],
  };
  for (let i = 0; i < branches; i++) {
    const app = "app-" + i,
      cap = "cap-" + i;
    graph.nodes.push(
      { id: app, name: app, kind: "application" },
      { id: cap, name: cap, kind: "capability" },
    );
    graph.edges.push(
      { from: app, to: cap, status: "confirmed", source: "synthetic" },
      { from: cap, to: "root", status: "confirmed", source: "synthetic" },
    );
  }
  for (let i = 0; i < 3; i++) trace(graph, "root");
  const samplesMs: number[] = [];
  for (let i = 0; i < 21; i++) {
    const start = performance.now();
    const count = trace(graph, "root").length;
    samplesMs.push(performance.now() - start);
    if (count !== branches * 2)
      throw Error("Unexpected traversal cardinality.");
  }
  const ordered = [...samplesMs].sort((a, b) => a - b);
  return {
    nodes: graph.nodes.length,
    edges: graph.edges.length,
    depth: 2,
    warmup: 3,
    samplesMs,
    medianMs: ordered[10],
    p95Ms: ordered[19],
  };
}
const suite = runEvaluation();
const artifact = {
  version: 1,
  runtime: { node: process.version, os: platform(), arch: arch() },
  suite,
  traversal: [8, 32, 96, 512, 2048].map(benchmark),
};
const output = process.argv[2];
if (output) writeFileSync(output, JSON.stringify(artifact, null, 2) + "\n");
console.log(
  JSON.stringify(
    {
      mode: suite.mode,
      passed: suite.passed,
      total: suite.total,
      groups: suite.groups,
      impact: suite.impact,
      rehearsals: suite.rehearsals,
      traversal: artifact.traversal.map(({ nodes, medianMs }) => ({
        nodes,
        medianMs,
      })),
      failures: suite.cases.filter((c) => !c.passed),
    },
    null,
    2,
  ),
);
if (suite.failed) process.exitCode = 1;
