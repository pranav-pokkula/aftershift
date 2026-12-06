import { writeFileSync } from "node:fs";
import reference from "../evaluation/public-inventory.json";
import { discover } from "../lib/discovery";
async function main() {
  const rows: ((typeof reference)[number] & {
    observed: string[];
    sources: Awaited<ReturnType<typeof discover>>["sources"];
    ms: number;
    tp: number;
    fp: number;
    fn: number;
    criticalFound: number;
  })[] = [];
  for (const label of reference) {
    const start = performance.now();
    const result = await discover(label.repo, fetch, label.commit);
    const observed = result.graph.nodes
      .filter((n) => n.kind === "provider")
      .map((n) => n.name);
    rows.push({
      ...label,
      observed,
      sources: result.sources,
      ms: performance.now() - start,
      tp: observed.filter((n) => label.expected.includes(n)).length,
      fp: observed.filter((n) => !label.expected.includes(n)).length,
      fn: label.expected.filter((n) => !observed.includes(n)).length,
      criticalFound: label.critical.filter((n) => observed.includes(n)).length,
    });
  }
  const sum = (key: "tp" | "fp" | "fn" | "criticalFound") =>
    rows.reduce((n, r) => n + r[key], 0);
  const tp = sum("tp"),
    fp = sum("fp"),
    fn = sum("fn");
  writeFileSync(
    "public/evaluation/public-inventory.json",
    JSON.stringify(
      {
        scope:
          "Supported SDK signatures in bounded root manifests and configuration",
        tp,
        fp,
        fn,
        precision: tp / (tp + fp),
        recall: tp / (tp + fn),
        f1: (2 * tp) / (2 * tp + fp + fn),
        criticalFound: sum("criticalFound"),
        criticalExpected: reference.flatMap((r) => r.critical).length,
        rows,
      },
      null,
      2,
    ) + "\n",
  );
}
main().catch(() => {
  console.error("Public inventory unavailable");
  process.exitCode = 1;
});
