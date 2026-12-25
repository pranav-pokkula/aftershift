import { z } from "zod";
const key = z
  .string()
  .regex(/^[a-zA-Z]{1,48}$/)
  .refine((k) => !["constructor", "prototype"].includes(k));
export const brief = z
  .strictObject({
    domain: z.string().min(1).max(150),
    policy: z.string().min(1).max(2000),
    facts: z
      .array(z.strictObject({ key, meaning: z.string().min(1).max(450) }))
      .length(6),
  })
  .refine((t) => new Set(t.facts.map((f) => f.key)).size === 6);
export type Brief = z.infer<typeof brief>;
export type Rule = {
  required: string[];
  forbidden: string[];
  exceptions: string[];
};
export type Example = { mask: number; allow: boolean };
export const masks = Array.from({ length: 64 }, (_, i) => i);
export const seed = [0, 63, 21, 42];
export function decide(
  mask: number,
  must: number,
  never: number,
  bypass: number,
) {
  return !!(mask & bypass) || ((mask & must) === must && !(mask & never));
}
type Candidate = {
  must: number;
  never: number;
  bypass: number;
  answers: boolean[];
};
const bits = (n: number) => n.toString(2).replaceAll("0", "").length;
function enumerate() {
  const result: Candidate[] = [];
  for (const must of masks)
    for (const never of masks) {
      if (must & never || bits(must | never) < 2 || bits(must | never) > 4)
        continue;
      for (const bypass of masks) {
        if ((must | never) & bypass || bits(bypass) > 2) continue;
        result.push({
          must,
          never,
          bypass,
          answers: masks.map((m) => decide(m, must, never, bypass)),
        });
      }
    }
  return result;
}
export const universe = enumerate();
export function decode(b: Brief, c: Candidate): Rule {
  const keys = (n: number) =>
    b.facts.filter((_, i) => n & (1 << i)).map((x) => x.key);
  return {
    required: keys(c.must),
    forbidden: keys(c.never),
    exceptions: keys(c.bypass),
  };
}
export function encode(b: Brief, r: Rule) {
  const list = [...r.required, ...r.forbidden, ...r.exceptions];
  if (new Set(list).size !== list.length) throw Error("Repeated condition");
  function set(keys: string[]) {
    return keys.reduce((n, k) => {
      const i = b.facts.findIndex((f) => f.key === k);
      if (i < 0) throw Error("Unknown condition");
      return n | (1 << i);
    }, 0);
  }
  const [must, never, bypass] = [r.required, r.forbidden, r.exceptions].map(
    set,
  );
  const c = universe.find(
    (c) => c.must === must && c.never === never && c.bypass === bypass,
  );
  if (!c) throw Error("Rule outside supported language");
  return c;
}
const synonyms: Record<string, string> = {
  approved: "approve",
  authorized: "approve",
  paid: "pay",
  payment: "pay",
  stopped: "stop",
  cancelled: "cancel",
  canceled: "cancel",
  active: "enable",
  enabled: "enable",
  completed: "complete",
  verified: "verify",
  blocked: "block",
  valid: "current",
  member: "membership",
  opted: "opt",
  received: "receive",
  granted: "grant",
  allowed: "allow",
  requested: "request",
  confirmed: "confirm",
  registered: "register",
  rejected: "reject",
  refunded: "refund",
  reviewed: "review",
  expired: "expire",
  manual: "manually",
  sent: "send",
  purchased: "purchase",
  unpaid: "unpaid",
  required: "require",
  delivered: "deliver",
  published: "publish",
  denied: "deny",
};
function words(s: string) {
  return s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(the|any|all|has|our|this|was|is|its|as|or|of|at|be|only|and|to|are|that|for|in|on|it|an|been|have|must|by|with|when|can|if|may|who|which|will)$/.test(
          w,
        ),
    )
    .map((w) =>
      Object.hasOwn(synonyms, w) ? synonyms[w] : w.replace(/s$/, ""),
    );
}
// Match salient tokens near exception and prohibition cues, downweight common terms.
export function lexicalScores(b: Brief) {
  const dict = b.facts.map((f) => new Set(words(f.key + " " + f.meaning)));
  const parts = b.policy.split(/[.;,!?]|\band\b/i).map(words);
  const scores = dict.map((d, i) => {
    let best = -1,
      sign = 1,
      exception = false;
    for (const part of parts) {
      const shared = part.filter((w) => d.has(w));
      const value =
        shared.reduce(
          (a, w) =>
            a +
            (words(b.facts[i].key).includes(w) ? 2 : 1) /
              dict.filter((x) => x.has(w)).length,
          0,
        ) / Math.sqrt(Math.max(1, part.length * d.size));
      if (value <= best) continue;
      best = value;
      const isNegative = (t: string[]) =>
        t.some((w) =>
          /^(no|never|not|cannot|absent|without|unless|exclude|deny|forbid|reject|block|prevent|stop|prohibit|lack|disqualify|fail|ineligible|except|missing|avoid|neither|invalid|nor)$/.test(
            w,
          ),
        );
      sign = isNegative(part) !== isNegative([...d]) ? -1 : 1;
      exception = part.some((w) =>
        /^(override|bypas|waiver|regardles|always|automatically|alone|sufficient|independently|unconditionally|instead|exception|otherwise|unconditional|anyway|supersede|trump)$/.test(
          w,
        ),
      );
    }
    return { weight: Math.max(0.03, best), sign, exception };
  });
  return universe
    .map((c) => ({
      c,
      score: scores.reduce((sum, { weight, sign, exception }, i) => {
        const bit = 1 << i,
          role = c.must & bit ? 1 : c.never & bit ? -1 : c.bypass & bit ? 2 : 0;
        return (
          sum +
          (!role
            ? 0
            : weight *
                (role === (exception ? 2 : sign)
                  ? 1
                  : role === 2 || exception
                    ? 0.2
                    : -0.55) -
              0.12)
        );
      }, 0),
    }))
    .sort((x, y) => y.score - x.score)
    .map((x) => x.c);
}
export function survivors(samples: Example[]) {
  return universe.filter((c) =>
    samples.every((s) => c.answers[s.mask] === s.allow),
  );
}
export function split(pool: Candidate[], prior?: Candidate) {
  if (pool.length <= 1) throw Error("No remaining question");
  let best = -1,
    mask = -1;
  for (const m of masks) {
    let yes = 0;
    for (const c of pool) if (c.answers[m]) yes++;
    if (!yes || yes === pool.length) continue;
    const gain = prior
      ? prior.answers[m]
        ? pool.length - yes
        : yes
      : Math.min(yes, pool.length - yes);
    if (gain > best) {
      mask = m;
      best = gain;
    }
  }
  if (mask < 0) throw Error("Indistinguishable rules");
  return mask;
}
export function investigate(
  b: Brief,
  initial: Example[],
  answer: (mask: number) => boolean,
  mode: "balanced" | "lexical" | "semantic",
  proposal: Rule | null,
) {
  const order = lexicalScores(b),
    index = new Map(order.map((c, i) => [c, i]));
  let pool = survivors(initial).sort((a, c) => index.get(a)! - index.get(c)!);
  const guess = proposal ? encode(b, proposal) : null;
  const first =
    mode === "semantic" ? guess : mode === "lexical" ? pool[0] : null;
  const steps = [];
  const start = pool.length;
  while (pool.length > 1) {
    const prior = first && pool.includes(first) ? first : undefined;
    const mask = split(pool, prior),
      allow = answer(mask);
    const before = pool.length;
    pool = pool.filter((x) => x.answers[mask] === allow);
    steps.push({ mask, allow, before, after: pool.length });
  }
  return {
    start,
    first: first ? decode(b, first) : null,
    steps,
    rule: pool.length ? decode(b, pool[0]) : null,
  };
}
