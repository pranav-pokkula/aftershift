import { createServer } from "node:http";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { z } from "zod";
import { catalog } from "../lib/catalog";
import { simulate, executeService } from "../lib/rehearsal";
const request = z.strictObject({
  message: z.string().max(200),
  condition: z.enum(["steady", "busy", "offline"]),
  attempt: z.number().int().min(1).max(2),
});
async function main() {
  // Ephemeral, loopback-only fixture. The public application exposes no network adapter selector.
  const server = createServer(async (req, res) => {
    const provider = catalog.find((p) => "/" + p.id === req.url);
    if (!provider || req.method !== "POST") {
      res.writeHead(404).end();
      return;
    }
    try {
      const chunks = [];
      let bytes = 0;
      for await (const part of req) {
        bytes += part.length;
        if (bytes > 1024) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(part);
      }
      const input = request.parse(JSON.parse(Buffer.concat(chunks).toString()));
      if (input.condition === "offline") {
        const timer = setTimeout(() => res.writeHead(503).end(), 300);
        res.on("close", () => clearTimeout(timer));
        return;
      }
      const response = simulate(provider, input, false);
      res
        .writeHead(response.status, { "content-type": "application/json" })
        .end(JSON.stringify(response.body));
    } catch {
      res.writeHead(400).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
  const reports = [];
  try {
    for (const provider of catalog) {
      const result = await executeService(provider, async (input) => {
        try {
          const response = await fetch(origin + "/" + provider.id, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(input),
            signal: AbortSignal.timeout(
              input.condition === "offline" ? 75 : 2000,
            ),
          });
          return { status: response.status, body: await response.json() };
        } catch (error) {
          if (error instanceof Error && error.name === "TimeoutError")
            throw Error("timeout");
          throw error;
        }
      });
      reports.push(result);
    }
    if (
      reports.some(
        (r) => r.passed !== ["relay-v2", "cedar-v3"].includes(r.providerId),
      )
    )
      throw Error("Unexpected HTTP contract outcome");
    writeFileSync(
      "public/evaluation/reference-http.json",
      JSON.stringify(reports, null, 2) + "\n",
    );
    console.log(
      reports.map(({ providerId, passed, durationMs }) => ({
        providerId,
        passed,
        durationMs,
      })),
    );
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
