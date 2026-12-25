import { readFileSync, statSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { z } from "zod";
import {
  brief,
  decode,
  encode,
  masks,
  split,
  survivors,
  type Rule,
} from "../lib/policy/search";
import { translate } from "../lib/policy/model";
import { modelFailure } from "../lib/intelligence";
import { verifyAudit } from "../lib/policy/session";
import { db } from "../lib/postgres";
const rule = z.strictObject({
  required: z.array(z.string()),
  forbidden: z.array(z.string()),
  exceptions: z.array(z.string()),
});
const file = z.strictObject({
  brief,
  examples: z
    .array(
      z.strictObject({
        mask: z.number().int().min(0).max(63),
        allow: z.boolean(),
      }),
    )
    .max(64),
  rule: rule.optional(),
});
function read(path: string) {
  if (!path || statSync(path).size > 50000)
    throw Error("Expected a JSON file up to 50 KB");
  return JSON.parse(readFileSync(path, "utf8"));
}
async function run() {
  const [mode, path, flag] = process.argv.slice(2);
  if (mode === "audit") {
    const verified = verifyAudit(read(path));
    console.log(
      "Consistent sandbox receipt",
      verified.phase,
      verified.data.remaining,
    );
    return;
  }
  if (!["check", "learn"].includes(mode))
    throw Error(
      "Use learn input.json [--live], check tests.json [table.json], or audit receipt.json",
    );
  const data = file.parse(read(path)),
    b = data.brief;
  let pool = survivors(data.examples);
  if (!pool.length) throw Error("No rule fits these observations.");
  if (mode === "check") {
    if (!data.rule || pool.length !== 1 || encode(b, data.rule) !== pool[0])
      throw Error(
        "Expected one matching rule. Collect more observations or repair the mapping.",
      );
    if (flag) {
      const reference = z.array(z.boolean()).length(64).parse(read(flag));
      if (masks.some((m) => reference[m] !== pool[0].answers[m]))
        throw Error("Mismatch with reference table");
    }
    console.log(
      JSON.stringify({
        matched: data.examples.length,
        checkedAll: !!flag,
        decisions: pool[0].answers,
      }),
    );
    return;
  }
  let suggestion: Rule | null = null;
  if (flag === "--live" && pool.length > 1) {
    if (
      process.env.VERCEL ||
      !process.env.DATABASE_URL ||
      process.env.GEMINI_FREE_TIER_CONFIRMED !== "true"
    )
      throw Error("Requires a configured free lab.");
    try {
      const result = await translate(b);
      suggestion = result.plan;
      console.error(
        suggestion
          ? "Model proposal received."
          : "No valid proposal. Using balanced search.",
      );
    } catch (e) {
      console.error(modelFailure(e), "Using balanced search.");
    } finally {
      await db().end();
    }
  }
  const prior = suggestion ? encode(b, suggestion) : null;
  const terminal = createInterface({
    input: process.stdin,
    output: process.stderr,
  });
  try {
    while (pool.length > 1) {
      const mask = split(
        pool,
        prior && pool.includes(prior) ? prior : undefined,
      );
      const flags = b.facts
        .map((f, i) => f.key + "=" + !!(mask & (1 << i)))
        .join(" ");
      const response = (
        await terminal.question(
          pool.length + " possibilities. " + flags + "\nAllow? [y/n/stop] ",
        )
      )
        .trim()
        .toLowerCase();
      if (response === "stop") break;
      if (!["y", "n"].includes(response)) continue;
      const allow = response === "y";
      data.examples.push({ mask, allow });
      pool = pool.filter((c) => c.answers[mask] === allow);
    }
  } finally {
    terminal.close();
  }
  console.log(
    JSON.stringify(
      {
        brief: b,
        examples: data.examples,
        ...(pool.length === 1 ? { rule: decode(b, pool[0]) } : {}),
      },
      null,
      2,
    ),
  );
  if (pool.length !== 1) process.exitCode = 2;
}
run().catch((e) => {
  console.error(
    e instanceof z.ZodError
      ? "Invalid policy file, mask or reference table."
      : e.message,
  );
  process.exitCode = 1;
});
