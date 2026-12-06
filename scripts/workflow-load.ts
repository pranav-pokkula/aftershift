import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
  getView,
  mutate,
  openSession,
  removeSession,
  runForSession,
} from "../lib/store";
import { scenarios } from "../lib/catalog";
async function main() {
  const db = new URL(process.env.DATABASE_URL ?? "");
  if (
    process.env.VERCEL ||
    !(
      ["localhost", "127.0.0.1"].includes(db.hostname) ||
      db.searchParams.get("host")?.startsWith("/")
    )
  )
    throw Error("Use a local database.");
  const batch = randomUUID(),
    runs = [];
  for (const concurrency of [1, 2, 4]) {
    const sessions = await Promise.all(
      Array.from({ length: concurrency }, () =>
        openSession("demo", "bounded-benchmark-" + batch),
      ),
    );
    try {
      const rows = await Promise.all(
        sessions.map(async ({ token, result }, i) => {
          const start = performance.now();
          const v = await mutate(token, {
            workspace: result.id,
            version: 0,
            operation: randomUUID(),
            command: {
              type: "autopilot",
              text: scenarios[0].notice,
              live: false,
              injectRelay: false,
              injectFinal: false,
            },
          });
          await runForSession(token, result.id, v.state.pilot!.started);
          const done = await getView(token, result.id);
          let isolated = true;
          if (concurrency > 1) {
            try {
              await getView(token, sessions[(i + 1) % concurrency].result.id);
              isolated = false;
            } catch (e) {
              isolated =
                !!e &&
                typeof e === "object" &&
                "status" in e &&
                e.status === 401;
            }
          }
          if (
            !isolated ||
            !done.state.seal ||
            done.state.receipt ||
            done.state.pilot?.active
          )
            throw Error("Isolation or terminal state failed");
          return {
            ms: performance.now() - start,
            phase: done.state.phase,
            steps: done.version,
            isolated,
          };
        }),
      );
      runs.push({ concurrency, rows });
    } finally {
      await Promise.all(
        sessions.map((s) => removeSession(s.token, s.result.id)),
      );
    }
  }
  writeFileSync(
    "public/evaluation/workflow-load.json",
    JSON.stringify(
      {
        mode: "Local PostgreSQL, deterministic, complete initiation to awaiting approval, including isolation read",
        runs,
      },
      null,
      2,
    ) + "\n",
  );
}
main().catch(() => {
  console.error("Local load benchmark failed");
  process.exitCode = 1;
});
