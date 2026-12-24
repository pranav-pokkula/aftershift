import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { db } from "../lib/postgres";
import {
  getView,
  mutate,
  openSession,
  runForSession,
  removeSession,
} from "../lib/store";
import { scenarios } from "../lib/catalog";
const target = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
const local = target && ["localhost", "127.0.0.1"].includes(target.hostname);
test(
  "abandoned worker claim expires, concurrent successors resume once and cannot approve",
  { skip: !local },
  async () => {
    const { token, result } = await openSession(
      "demo",
      "worker-test-" + randomUUID(),
    );
    try {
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
      const started = v.state.pilot!.started;
      // Reconstruct the durable state left by a worker killed immediately after acquiring a lease.
      const key = createHash("sha256")
        .update("investigation:" + v.id + ":" + started)
        .digest("hex");
      await db().query(
        "INSERT INTO aftershift_admissions VALUES($1,now()+interval '55 seconds',1)",
        [key],
      );
      await runForSession(token, v.id, started);
      assert.equal((await getView(token, v.id)).version, v.version);
      await db().query(
        "UPDATE aftershift_admissions SET expires_at=now()-interval '1 second' WHERE bucket=$1",
        [key],
      );
      await Promise.all([
        runForSession(token, v.id, started),
        runForSession(token, v.id, started),
      ]);
      const recovered = await getView(token, v.id);
      assert.equal(recovered.state.phase, "Awaiting approval");
      assert.equal(recovered.state.prior, null);
      assert.deepEqual(
        recovered.state.runs.map((r) => r.passed),
        [false, true],
      );
      await runForSession(token, v.id, started);
      assert.equal((await getView(token, v.id)).version, recovered.version);
    } finally {
      await removeSession(token, result.id);
      await db().end();
    }
  },
);
