import { z } from "zod";
const scalar = z.enum(["string", "number", "boolean"]);
const ident = z
  .string()
  .max(80)
  .regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
  .refine((s) => !["__proto__", "constructor", "prototype"].includes(s));
const path = z
  .string()
  .max(240)
  .refine(
    (x) =>
      x.split(".").length <= 6 &&
      x.split(".").every((k) => ident.safeParse(k).success),
  );
const text = z.string().min(1).max(1400);
export const spec = z
  .strictObject({
    id: z.string().min(1).max(90),
    source: z.string().max(500),
    provider: text,
    notice: text,
    fields: z
      .array(z.strictObject({ path, meaning: text, type: scalar }))
      .min(1)
      .max(12),
    targets: z
      .array(z.strictObject({ key: ident, requirement: text, type: scalar }))
      .min(1)
      .max(4),
  })
  .refine(
    (b) =>
      new Set(b.fields.map((f) => f.path)).size === b.fields.length &&
      new Set(b.targets.map((t) => t.key)).size === b.targets.length,
  );
const primitive = z.union([
  z.number().finite(),
  z.string().max(2048),
  z.boolean(),
]);
const example = z.strictObject({
  body: z.record(z.string(), z.unknown()),
  expected: z.record(ident, primitive).nullable(),
});
export const task = spec
  .safeExtend({ examples: z.array(example).min(2).max(8) })
  .superRefine((b, ctx) => {
    for (const e of b.examples) {
      if (
        (e.expected === null) !== (b.examples[0].expected === null) ||
        (e.expected &&
          (Object.keys(e.expected).length !== b.targets.length ||
            b.targets.some((t) => typeof e.expected![t.key] !== t.type)))
      )
        ctx.addIssue({
          code: "custom",
          message: "Inconsistent output contract",
        });
      for (const field of b.fields)
        if (typeof get(e.body, field.path) !== field.type)
          ctx.addIssue({
            code: "custom",
            message: "Wrong fixture type at " + field.path,
          });
    }
  });
export type Task = z.infer<typeof task>;
export type Spec = z.infer<typeof spec>;
export function publicSpec(b: Task): Spec {
  const { id, source, provider, notice, fields, targets } = b;
  return spec.parse({ id, source, provider, notice, fields, targets });
}
const operations = {
  number: [
    "identity",
    "secondsToMs",
    "msToSeconds",
    "centsToUnits",
    "unitsToCents",
  ],
  string: ["identity", "lower", "upper"],
  boolean: ["identity", "negate"],
} as const;
export const op = z.enum([
  "identity",
  "lower",
  "upper",
  "secondsToMs",
  "msToSeconds",
  "centsToUnits",
  "unitsToCents",
  "negate",
]);
const mapping = z.strictObject({ key: ident, path, op });
export type Mapping = z.infer<typeof mapping>;
export type Plan = Mapping[];
export function get(body: unknown, path: string) {
  let v = body;
  for (const key of path.split(".")) {
    if (
      !v ||
      typeof v !== "object" ||
      Array.isArray(v) ||
      !Object.hasOwn(v, key)
    )
      return undefined;
    v = (v as Record<string, unknown>)[key];
  }
  return v;
}
export function compile(b: Spec, raw: unknown): Plan {
  const plan = z.array(mapping).length(b.targets.length).parse(raw);
  return b.targets.map((t) => {
    const m = plan.find((m) => m.key === t.key);
    if (
      !m ||
      !b.fields.some((f) => f.path === m.path && f.type === t.type) ||
      !(operations[t.type] as readonly string[]).includes(m.op)
    )
      throw Error("Unsupported mapping for " + t.key);
    return m;
  });
}
export function projectOne(m: Mapping, body: unknown) {
  const x = primitive.parse(get(body, m.path));
  if (m.op === "identity") return x;
  if (typeof x === "boolean" && m.op === "negate") return !x;
  if (typeof x === "string") {
    if (m.op === "lower") return x.toLowerCase();
    if (m.op === "upper") return x.toUpperCase();
  }
  if (typeof x === "number") {
    let value: number;
    switch (m.op) {
      case "secondsToMs":
        value = x * 1000;
        break;
      case "msToSeconds":
        value = x / 1000;
        break;
      case "centsToUnits":
        value = x / 100;
        break;
      case "unitsToCents":
        value = Math.round(x * 100);
        break;
      default:
        throw Error("Invalid numeric operation");
    }
    if (Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER)
      return value;
  }
  throw Error("Invalid operation or unsafe range");
}
export function execute(b: Spec, plan: unknown, body: unknown) {
  const compiled = compile(b, plan);
  return Object.fromEntries(
    compiled.map((m) => {
      const value = projectOne(m, body);
      if (typeof value !== b.targets.find((t) => t.key === m.key)?.type)
        throw Error("Type drift");
      return [m.key, value];
    }),
  );
}
export function options(b: Spec, t: Spec["targets"][number]): Plan {
  return b.fields
    .filter((f) => f.type === t.type)
    .flatMap((f) =>
      operations[t.type].map((op) => ({ key: t.key, path: f.path, op })),
    );
}
const synonyms: Record<string, string> = {
  ms: "millisecond",
  msec: "millisecond",
  msecs: "millisecond",
  secs: "second",
  sec: "second",
  usd: "dollar",
  dollar: "unit",
  dollars: "unit",
  minor: "cent",
  major: "unit",
  epoch: "unix",
  identifier: "id",
  code: "code",
  label: "name",
  title: "name",
  surname: "family",
  given: "first",
  mail: "email",
  timestamp: "time",
  currency: "currency",
  price: "amount",
  total: "amount",
  sum: "amount",
  city: "town",
  lng: "longitude",
  lon: "longitude",
  lat: "latitude",
  active: "enabled",
  valid: "enabled",
  disabled: "inactive",
  qty: "quantity",
  quantity: "count",
  created: "creation",
  expires: "expiration",
  updated: "modified",
};
function words(s: string) {
  return [
    ...new Set(
      s
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(
          (w) =>
            w.length >= 2 &&
            ![
              "the",
              "of",
              "and",
              "an",
              "is",
              "as",
              "with",
              "for",
              "in",
              "to",
              "this",
              "from",
              "or",
              "that",
              "on",
              "value",
              "field",
            ].includes(w),
        )
        .map((w) => synonyms[w] ?? w.replace(/s$/, "")),
    ),
  ];
}
function overlap(a: string[], b: string[]) {
  return (
    a.filter((w) => b.includes(w)).length /
    Math.sqrt(Math.max(1, a.length * b.length))
  );
}
function preferred(src: string[], dst: string[]): Mapping["op"] {
  const pairs = [
    ["second", "millisecond", "secondsToMs"],
    ["millisecond", "second", "msToSeconds"],
    ["cent", "unit", "centsToUnits"],
    ["unit", "cent", "unitsToCents"],
  ] as const;
  for (const [a, b, k] of pairs)
    if (src.includes(a) && dst.includes(b) && !dst.includes(a)) return k;
  if (dst.some((t) => ["uppercase", "upper"].includes(t))) return "upper";
  if (dst.some((t) => ["lowercase", "lower"].includes(t))) return "lower";
  const negative = (a: string[]) =>
    a.some((w) =>
      [
        "not",
        "inactive",
        "false",
        "blocked",
        "unavailable",
        "hidden",
        "denied",
        "closed",
        "unverified",
      ].includes(w),
    );
  return negative(src) !== negative(dst) ? "negate" : "identity";
}
export function rank(b: Spec, t: Spec["targets"][number]) {
  const req = words(t.requirement + " " + t.key);
  const score = (m: Mapping) => {
    const field = b.fields.find((f) => f.path === m.path)!;
    const src = words(field.meaning + " " + field.path);
    return (
      3 * overlap(req, src) +
      1.5 * overlap(words(t.key), words(field.path)) +
      overlap(words(t.requirement), words(field.meaning)) +
      (preferred(src, req) === m.op ? 1.4 : m.op === "identity" ? 1 : 0)
    );
  };
  return options(b, t)
    .map((m) => ({ m, score: score(m) }))
    .sort((a, c) => c.score - a.score)
    .map((x) => x.m);
}
export function lexical(b: Spec): Plan | null {
  const first = b.targets.map((t) => rank(b, t)[0]);
  return first.every(Boolean) ? compile(b, first) : null;
}
export function matches(m: Mapping, e: Task["examples"][number]) {
  try {
    return e.expected !== null && projectOne(m, e.body) === e.expected[m.key];
  } catch {
    return false;
  }
}
export function testPlan(b: Task, p: Plan | null) {
  return b.examples.map((e) => {
    let actual: ReturnType<typeof execute> | null = null;
    if (p)
      try {
        actual = execute(b, p, e.body);
      } catch {
        actual = null;
      }
    const failed = b.targets
      .filter(
        (t) => !actual || !e.expected || actual[t.key] !== e.expected[t.key],
      )
      .map((t) => t.key);
    return { actual, failed, passed: failed.length === 0 };
  });
}
// Bounded counterexample search. Each target depends on exactly one scalar field.
// A separable scan avoids executing an exponential cross-product of adapters.
export function rehearse(b: Task, prior: Plan | null) {
  const menu = b.targets.map((t) => rank(b, t));
  const attempts: { plan: Plan; failed: string[]; row: number }[] = [];
  const ordered = menu.map((opts, i) => {
    const pick = prior?.[i];
    return pick
      ? [pick, ...opts.filter((m) => m.path !== pick.path || m.op !== pick.op)]
      : opts;
  });
  const pool = ordered.map((a) => a.slice());
  const tested = new Set<number>();
  let probes = 0;
  for (let k = 0; k <= b.examples.length; k++) {
    if (pool.some((a) => !a.length)) break;
    const plan = compile(
      b,
      pool.map((a) => a[0]),
    );
    const results = testPlan(b, plan);
    const row = results.findIndex((x) => !x.passed);
    if (row === -1) {
      const survivors = menu.map((opts) =>
        opts.filter((m) => b.examples.every((e) => matches(m, e))),
      );
      const ambiguous = survivors.flatMap((opts, i) =>
        new Set(opts.map((m) => m.path)).size > 1 ? [b.targets[i].key] : [],
      );
      return {
        attempts,
        probes,
        plan,
        ambiguous,
        survivors,
        accepted: ambiguous.length ? null : plan,
      };
    }
    if (tested.has(row))
      throw Error("Counterexample did not reduce the search space");
    tested.add(row);
    const { failed } = results[row];
    attempts.push({ plan, row, failed });
    for (let i = 0; i < pool.length; i++)
      pool[i] = pool[i].filter((m) => {
        probes++;
        return matches(m, b.examples[row]);
      });
  }
  return {
    attempts,
    probes,
    plan: null,
    accepted: null,
    ambiguous: [] as string[],
    survivors: [] as Plan[],
  };
}
// Smallest subset preserving all exclusions. Multiple transformations may still agree on this sample.
export function witness(b: Task) {
  const menu = b.targets.flatMap((t) => options(b, t));
  const rejected = menu
    .map((m) =>
      b.examples.reduce(
        (mask, e, i) => (matches(m, e) ? mask : mask | (1 << i)),
        0,
      ),
    )
    .filter(Boolean);
  let rows = b.examples.map((_, i) => i);
  for (let mask = 1; mask < 1 << b.examples.length; mask++) {
    const subset = b.examples.map((_, i) => i).filter((i) => mask & (1 << i));
    if (subset.length < rows.length && rejected.every((r) => r & mask))
      rows = subset;
  }
  return { rows, possible: menu.length, excluded: rejected.length };
}
