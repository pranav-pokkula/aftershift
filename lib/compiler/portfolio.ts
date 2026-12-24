import { z } from "zod";
const count = z.number().int().min(1).max(100000);
const job = z.strictObject({
  app: z.string().min(1),
  demand: count,
  allowed: z.array(z.string()).min(1).max(4),
  risk: count,
});
const supplier = z.strictObject({
  id: z.string().min(1),
  quota: count,
  unit: count,
});
const problem = z.strictObject({
  budget: count,
  jobs: z.array(job).min(1).max(8),
  providers: z.array(supplier).min(1).max(4),
});
export type Problem = z.infer<typeof problem>;
export function solve(raw: Problem) {
  const { jobs, providers, budget } = problem.parse(raw);
  if (
    new Set(jobs.map((x) => x.app)).size !== jobs.length ||
    new Set(providers.map((x) => x.id)).size !== providers.length
  )
    throw Error("Ambiguous inventory");
  providers.sort((a, b) => a.unit - b.unit || a.id.localeCompare(b.id));
  // Low downstream exposure first. Each assignment also records its undo key.
  jobs.sort((a, b) => a.risk - b.risk || a.app.localeCompare(b.app));
  const choices = jobs.map((j) =>
    providers.filter((p) => j.allowed.includes(p.id)),
  );
  function assess(ids: number[]) {
    const usage = new Map<string, number>();
    let cost = 0;
    const order = [];
    for (const [i, id] of ids.entries()) {
      const p = choices[i][id],
        j = jobs[i];
      if (!p) return null;
      cost += p.unit * j.demand;
      usage.set(p.id, (usage.get(p.id) ?? 0) + j.demand);
      if (usage.get(p.id)! > p.quota || cost > budget) return null;
      order.push({ app: j.app, to: p.id, checkpoint: i });
    }
    return { cost, order, undo: order.slice().reverse() };
  }
  let best: ReturnType<typeof assess> = null;
  function visit(ids: number[]) {
    const partial = assess(ids);
    if (!partial || (best && partial.cost >= best.cost)) return;
    if (ids.length === jobs.length) {
      best = partial;
      return;
    }
    choices[ids.length].forEach((_, i) => visit([...ids, i]));
  }
  visit([]);
  return {
    greedy: assess(jobs.map(() => 0)),
    optimal: best as ReturnType<typeof assess>,
  };
}
export const sample: Problem = {
  jobs: [
    { app: "desk", demand: 3, allowed: ["shared", "backup"], risk: 1 },
    { app: "inbox", demand: 3, allowed: ["shared", "backup"], risk: 2 },
  ],
  providers: [
    { id: "shared", quota: 4, unit: 1 },
    { id: "backup", quota: 3, unit: 2 },
  ],
  budget: 9,
};
