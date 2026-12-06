import { readFileSync, writeFileSync } from "node:fs";
const methods = ["rules", "llm", "rulesRehearsal", "withoutRehearsal", "full"];
const median = (a) =>
  a.length ? a.toSorted((a, b) => a - b)[Math.floor(a.length / 2)] : null;
const summary = {};
for (const [edition, file] of [
  ["frozen", "five-arm"],
  ["postFix", "five-arm-retest"],
]) {
  const data = JSON.parse(
    readFileSync("public/evaluation/" + file + ".json", "utf8"),
  );
  summary[edition] = {};
  for (const split of ["legacy-confirmation", "development", "confirmation"]) {
    const rows = data.results.filter((r) => r.split === split),
      eligible = rows.filter((r) => r.expected.length);
    const result = {
      n: rows.length,
      distinctNotices: new Set(rows.map((r) => r.notice)).size,
      feasible: eligible.length,
      methods: {},
    };
    for (const m of methods) {
      const tokens = rows
        .flatMap((r) =>
          m === "llm"
            ? [r.llm.usage]
            : m === "full"
              ? r.full.telemetry.map((t) => t.usage)
              : [],
        )
        .filter(Boolean);
      result.methods[m] = {
        correct: rows.filter((r) => r[m].correct).length,
        feasibleCorrect: eligible.filter((r) => r[m].correct).length,
        incorrectNonNull: rows.filter(
          (r) => r[m].selected !== null && !r.expected.includes(r[m].selected),
        ).length,
        unnecessaryAbstentions: eligible.filter((r) => r[m].selected === null)
          .length,
        ...(m === "llm" || m === "full"
          ? {
              reportedTokens: tokens.reduce(
                (n, t) => n + (t.total_tokens ?? 0),
                0,
              ),
              reportedCalls: tokens.length,
            }
          : {}),
        ...(["rulesRehearsal", "full"].includes(m)
          ? {
              verified: rows.filter((r) => r[m].verified).length,
              rolledBack: rows.filter((r) => r[m].rolledBack).length,
              medianInvestigationMs: median(
                rows.map((r) => r[m].investigationMs),
              ),
            }
          : {}),
        ...(m === "llm"
          ? { medianRequestMs: median(rows.map((r) => r.llm.latencyMs)) }
          : {}),
      };
    }
    const labeled = rows.filter((r) => r.expectedFields);
    if (labeled.length) {
      result.extraction = {
        allFiveFieldsExact: labeled.filter((r) =>
          Object.entries(r.expectedFields).every(
            ([k, v]) => r.full.facts[k] === v,
          ),
        ).length,
        rawModelProviderAndKind: labeled.filter((r) =>
          ["providerId", "kind"].every(
            (k) => r.full.telemetry[0].output?.[k] === r.expectedFields[k],
          ),
        ).length,
        modelClaimsGrounded: labeled.filter((r) =>
          r.full.telemetry[0].validation.startsWith("Provider and event"),
        ).length,
        rawModelCorrectKindWhenRulesMissed: labeled.filter(
          (r) =>
            r.full.telemetry[0].output?.kind === r.expectedFields.kind &&
            r.full.facts.kind !== r.expectedFields.kind,
        ).length,
      };
    }
    summary[edition][split] = result;
  }
}
writeFileSync(
  "public/evaluation/comparison-summary.json",
  JSON.stringify(summary, null, 2) + "\n",
);
