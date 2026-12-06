import { writeFileSync } from "node:fs";
import { discover } from "../lib/discovery";
type Case = {
  name: string;
  files: Record<string, string>;
  expected: string[];
  critical: string[];
};
const cases: Case[] = [
  {
    name: "studio",
    files: {
      "package.json": '{"dependencies":{"openai":"1","pg":"8","stripe":"2"}}',
    },
    expected: ["OpenAI", "PostgreSQL", "Stripe"],
    critical: ["PostgreSQL"],
  },
  {
    name: "inference",
    files: {
      "requirements.txt": "anthropic>=1\ngoogle-genai==1\nopenai-extra==1",
    },
    expected: ["Anthropic", "Gemini"],
    critical: ["Anthropic"],
  },
  {
    name: "one-provider-two-files",
    files: {
      "package.json": '{"devDependencies":{"@sentry/nextjs":"10"}}',
      "package-lock.json": '{"packages":{"node_modules/@sentry/nextjs":{}}}',
    },
    expected: ["Sentry"],
    critical: [],
  },
  {
    name: "transitive-sdk",
    files: {
      "package-lock.json":
        '{"packages":{"node_modules/@supabase/supabase-js":{},"node_modules/stripe-mock":{}}}',
    },
    expected: ["Supabase"],
    critical: ["Supabase"],
  },
  {
    name: "no-evidence",
    files: {
      "README.md": "We are considering Stripe and OpenAI.",
      "package.json":
        '{"name":"stripe","description":"openai","dependencies":{"pg-tools":"2"}}',
    },
    expected: [],
    critical: [],
  },
  {
    name: "python-project",
    files: {
      "pyproject.toml":
        '[project]\ndependencies = ["openai>=1","google-genai"]',
    },
    expected: ["OpenAI", "Gemini"],
    critical: ["Gemini"],
  },
  {
    name: "peer-dependencies",
    files: {
      "package.json":
        '{"peerDependencies":{"@anthropic-ai/sdk":"*","@google/genai":"*"}}',
    },
    expected: ["Anthropic", "Gemini"],
    critical: ["Gemini"],
  },
  {
    name: "read-only-config",
    files: { "next.config.mjs": "import sdk from '@sentry/nextjs';" },
    expected: ["Sentry"],
    critical: ["Sentry"],
  },
];
async function main() {
  const rows: (Case & {
    observed: string[];
    latencyMs: number;
    TP: number;
    FP: number;
    FN: number;
    criticalFound: number;
  })[] = [];
  for (const c of cases) {
    const files = Object.entries(c.files),
      sha = "a".repeat(40);
    const fetcher: typeof fetch = async (url) => {
      const u = String(url);
      if (u.includes("/commits?"))
        return Response.json([{ sha, commit: { tree: { sha } } }]);
      if (u.includes("/git/trees/"))
        return Response.json({
          tree: files.map(([path, body], i) => ({
            path,
            mode: "100644",
            type: "blob",
            sha: (i + 1).toString(16).padStart(40, "0"),
            size: Buffer.byteLength(body),
          })),
        });
      const i = parseInt(u.split("/").pop()!, 16) - 1;
      return Response.json({
        encoding: "base64",
        content: Buffer.from(files[i][1]).toString("base64"),
      });
    };
    const start = performance.now();
    const result = await discover("fixture/" + c.name, fetcher);
    const observed = result.graph.nodes
      .filter((n) => n.kind === "provider")
      .map((n) => n.name);
    rows.push({
      ...c,
      observed,
      latencyMs: performance.now() - start,
      TP: observed.filter((p) => c.expected.includes(p)).length,
      FP: observed.filter((p) => !c.expected.includes(p)).length,
      FN: c.expected.filter((p) => !observed.includes(p)).length,
      criticalFound: c.critical.filter((p) => observed.includes(p)).length,
    });
  }
  const sum = (key: "TP" | "FP" | "FN" | "criticalFound") =>
    rows.reduce((s, r) => s + r[key], 0);
  const tp = sum("TP"),
    fp = sum("FP"),
    fn = sum("FN");
  const summary = {
    repositories: rows.length,
    tp,
    fp,
    fn,
    precision: tp / (tp + fp),
    recall: tp / (tp + fn),
    f1: (2 * tp) / (2 * tp + fp + fn),
    criticalFound: sum("criticalFound"),
    criticalExpected: cases.reduce((s, c) => s + c.critical.length, 0),
  };
  writeFileSync(
    "public/evaluation/discovery.json",
    JSON.stringify(
      {
        scope: "Synthetic pinned GitHub responses; SDK evidence only",
        summary,
        rows,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(summary);
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
