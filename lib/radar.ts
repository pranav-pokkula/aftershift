import { z } from "zod";
import type { Graph } from "./manifest";
const sources = [
  { repo: "googleapis/js-genai", provider: "Gemini" },
  { repo: "openai/openai-node", provider: "OpenAI" },
  { repo: "anthropics/anthropic-sdk-typescript", provider: "Anthropic" },
] as const;
export type RadarEvent = {
  id: string;
  provider: string;
  title: string;
  published: string;
  url: string;
  excerpt: string;
};
export type Scan = { at: string; events: RadarEvent[]; failed: string[] };
export function matchEvent(event: RadarEvent, graph: Graph) {
  return graph.nodes
    .filter(
      (n) =>
        n.kind === "provider" &&
        n.name.toLowerCase() === event.provider.toLowerCase(),
    )
    .map((n) => n.id);
}
export async function readRadar(fetcher: typeof fetch = fetch): Promise<Scan> {
  const events = new Map<string, RadarEvent>(),
    failed: string[] = [];
  await Promise.all(
    sources.map(async ({ repo, provider }) => {
      try {
        const r = await fetcher(
          "https://api.github.com/repos/" + repo + "/releases?per_page=3",
          {
            redirect: "error",
            signal: AbortSignal.timeout(4500),
            headers: {
              Accept: "application/vnd.github+json",
              "User-Agent": "AFTERSHIFT-Radar",
            },
            next: { revalidate: 7200 },
          },
        );
        if (!r.ok || !r.body) throw Error();
        const reader = r.body.getReader(),
          chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 120000) {
            await reader.cancel();
            throw Error();
          }
          chunks.push(value);
        }
        const entries = z
          .array(
            z.object({
              id: z.number().int(),
              name: z.string().nullable(),
              tag_name: z.string(),
              published_at: z.iso.datetime(),
              html_url: z.url(),
              body: z.string().nullable(),
              draft: z.boolean(),
              prerelease: z.boolean(),
            }),
          )
          .max(3)
          .parse(JSON.parse(Buffer.concat(chunks).toString()));
        for (const e of entries) {
          if (
            e.draft ||
            e.prerelease ||
            !e.html_url.startsWith(
              "https://github.com/" + repo + "/releases/tag/",
            )
          )
            continue;
          const id = repo + "#" + e.id;
          events.set(id, {
            id,
            provider,
            title: (e.name || e.tag_name).slice(0, 120),
            published: e.published_at,
            url: e.html_url,
            excerpt: (e.body ?? "").slice(0, 700),
          });
        }
      } catch {
        failed.push(provider);
      }
    }),
  );
  return {
    at: new Date().toISOString(),
    events: [...events.values()].sort((a, b) =>
      b.published.localeCompare(a.published),
    ),
    failed: failed.sort(),
  };
}
