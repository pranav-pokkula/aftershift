import { z } from "zod";
import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { brief, encode, investigate, seed, masks } from "../lib/policy/search";
import { translate } from "../lib/policy/model";
import { modelFailure } from "../lib/intelligence";
import { quotaContext } from "../lib/model-quota";
import { digest } from "../lib/rehearsal";
import { db } from "../lib/postgres";
const corpus = z
  .array(
    brief.safeExtend({
      id: z.string(),
      required: z.array(z.string()),
      forbidden: z.array(z.string()),
      exceptions: z.array(z.string()),
      supported: z.boolean(),
    }),
  )
  .length(20);
async function run() {
  const [input, out] = process.argv.slice(2);
  if (
    !input ||
    !out ||
    existsSync(out) ||
    process.env.GEMINI_MODEL !== "gemini-3.5-flash-lite" ||
    process.env.GEMINI_FREE_TIER_CONFIRMED !== "true" ||
    process.env.VERCEL
  )
    throw Error("Use a confirmed free local lab and a new output");
  const cases = corpus.parse(JSON.parse(readFileSync(input, "utf8")));
  if (
    cases.filter((t) => t.supported).length !== 18 ||
    new Set(cases.map((t) => t.id)).size !== 20
  )
    throw Error("Counts");
  for (const t of cases) if (t.supported) encode(t, t);
  for (const trial of [1, 2])
    for (const [i, t] of cases.entries()) {
      const b = brief.parse({
        domain: t.domain,
        policy: t.policy,
        facts: t.facts,
      });
      let model = null,
        error = null;
      try {
        model = await translate(b);
      } catch (e) {
        error = modelFailure(e);
      }
      const proposed = model?.plan ?? null;
      const id = t.id;
      const record = { id, trial, input: digest(t), model, error };
      if (!t.supported) {
        appendFileSync(
          out,
          JSON.stringify({
            ...record,
            abstention: !!model && !model.invalid && !model.plan,
          }) + "\n",
        );
      } else {
        const target = encode(b, t);
        const initial = seed.map((mask) => ({
          mask,
          allow: target.answers[mask],
        }));
        function arm(mode: "balanced" | "lexical" | "semantic") {
          const trace = investigate(
            b,
            initial,
            (m) => target.answers[m],
            mode,
            mode === "semantic" ? proposed : null,
          );
          const test = trace.first ? encode(b, trace.first) : null;
          const exact = test === target;
          const unseen = masks.filter(
            (m) => !seed.includes(m) && test?.answers[m] === target.answers[m],
          ).length;
          if (!trace.rule || encode(b, trace.rule) !== target)
            throw Error("Wrong identification");
          return { ...trace, exact, unseen };
        }
        appendFileSync(
          out,
          JSON.stringify({
            ...record,
            initial,
            balanced: arm("balanced"),
            lexical: arm("lexical"),
            semantic: arm("semantic"),
          }) + "\n",
        );
      }
      console.log(trial, i + 1, error ?? "response");
    }
}
quotaContext
  .run({ lane: "lab", bulk: true }, run)
  .catch((e) => {
    console.error(
      e instanceof z.ZodError
        ? e.issues.map((x) => [x.path, x.code])
        : e.message,
    );
    process.exitCode = 1;
  })
  .finally(() => db().end());
