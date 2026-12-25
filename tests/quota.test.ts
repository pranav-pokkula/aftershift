import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, randomBytes } from "node:crypto";
import { Client } from "pg";
import { quotaContext, quotaGate, geminiModels } from "../lib/model-quota";
import { db } from "../lib/postgres";
const location = process.env.DATABASE_URL
  ? new URL(process.env.DATABASE_URL)
  : null;
const local =
  !!location &&
  (["127.0.0.1", "localhost"].includes(location.hostname) ||
    location.searchParams.get("host")?.startsWith("/"));
test(
  "PostgreSQL serializes concurrent quota claims, reserves judge capacity and enforces cooldown and rolling windows",
  { skip: !local },
  async () => {
    const connectionString = location!.toString(),
      admin = new Client({ connectionString });
    const schema = "aftershift_quota_test_" + randomBytes(12).toString("hex");
    await admin.connect();
    try {
      await admin.query("CREATE SCHEMA " + schema);
      await admin.query(
        "CREATE TABLE " +
          schema +
          ".aftershift_admissions (LIKE public.aftershift_admissions INCLUDING ALL)",
      );
      const scoped = new URL(connectionString);
      scoped.searchParams.set("options", "-c search_path=" + schema);
      process.env.DATABASE_URL = scoped.toString();
      const m = geminiModels.routine;
      const scopedAttempt = (id: string) =>
        quotaContext.run({ lane: "lab", workspace: id }, () =>
          quotaGate.reserve(m, 1000),
        );
      const attempts = await Promise.allSettled(
        Array.from({ length: 7 }, () => scopedAttempt("same")),
      );
      assert.equal(attempts.filter((a) => a.status === "fulfilled").length, 4);
      await assert.rejects(scopedAttempt("same"), /Workspace busy/);
      await scopedAttempt("other");
      assert.equal(
        (
          await admin.query(
            "SELECT count(*)::int n FROM " + schema + ".aftershift_admissions",
          )
        ).rows[0].n,
        10,
      );
      await admin.query(
        "UPDATE " +
          schema +
          ".aftershift_admissions SET expires_at=expires_at-interval '65 seconds'",
      );
      await scopedAttempt("same");
      await admin.query(
        "UPDATE " +
          schema +
          ".aftershift_admissions SET expires_at=expires_at-interval '25 hours'",
      );

      const reserve = () =>
        quotaContext.run({ lane: "lab" }, () => quotaGate.reserve(m, 1000));
      const simultaneous = await Promise.allSettled(
        Array.from({ length: 9 }, reserve),
      );
      assert.equal(
        simultaneous.filter((r) => r.status === "fulfilled").length,
        7,
      );
      await quotaContext.run({ lane: "judge" }, () =>
        quotaGate.reserve(m, 1000),
      );
      await admin.query(
        "UPDATE " +
          schema +
          ".aftershift_admissions SET expires_at=expires_at-interval '2 minutes'",
      );
      await reserve();
      await quotaGate.cool(m, 90);
      await assert.rejects(reserve, /cooling down/);
      const prefix = createHash("sha256")
        .update("aftershift-model-ledger/v1/" + geminiModels.review + "/lab")
        .digest("hex")
        .slice(0, 24);
      for (let i = 0; i < 3; i++)
        await admin.query(
          "INSERT INTO " +
            schema +
            ".aftershift_admissions VALUES($1,now()+interval '23 hours',1000)",
          [prefix + randomBytes(20).toString("hex")],
        );
      await assert.rejects(
        () =>
          quotaContext.run({ lane: "lab" }, () =>
            quotaGate.reserve(geminiModels.review, 1000),
          ),
        /daily allocation/,
      );
    } finally {
      await db().end();
      process.env.DATABASE_URL = connectionString;
      await admin.query("DROP SCHEMA " + schema + " CASCADE");
      await admin.end();
    }
  },
);
