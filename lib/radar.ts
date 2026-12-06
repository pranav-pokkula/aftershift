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
  published: string | null;
  model?: string;
  earliestShutdown?: string;
  url: string;
  excerpt: string;
};
export type Scan = { at: string; events: RadarEvent[]; failed: string[] };
export function matchEvent(event: RadarEvent, graph: Graph) {
  return graph.nodes
    .filter(
      (n) =>
        n.kind === "provider" &&
        n.name.toLowerCase() === event.provider.toLowerCase() &&
        (!event.model || !n.version || n.version.toLowerCase() === event.model),
    )
    .map((n) => n.id);
}
async function readOfficial(
  fetcher: typeof fetch,
  url: string,
  accept: string,
) {
  const r = await fetcher(url, {
    redirect: "error",
    signal: AbortSignal.timeout(4500),
    headers: { Accept: accept, "User-Agent": "AFTERSHIFT-Radar" },
    next: { revalidate: 7200 },
  });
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
  return Buffer.concat(chunks).toString("utf8");
}
async function googleBulletins(
  fetcher: typeof fetch,
  feed: "changelog" | "deprecations",
) {
  const url = "https://aistudio.google.com/docs/" + feed,
    text = await readOfficial(fetcher, url, "text/markdown");
  const events: RadarEvent[] = [];
  if (feed === "changelog") {
    const sections = [
      ...text.matchAll(
        /^## ([A-Z][a-z]+ \d{1,2}, \d{4}) +\{% id="([0-9-]+)" %\}\s*$/gm,
      ),
    ];
    for (const [i, m] of sections.slice(0, 3).entries()) {
      const excerpt = text
        .slice(m.index + m[0].length, sections[i + 1]?.index)
        .trim()
        .slice(0, 700);
      events.push({
        id: "changelog:" + m[2],
        provider: "Gemini",
        published: new Date(m[1] + " UTC").toISOString(),
        title: "API release notes · " + m[1],
        url: url + "#" + m[2],
        excerpt,
      });
    }
  } else {
    for (const m of text.matchAll(
      /^  \* `(gemini-[a-z0-9.-]+)`\s*\n  \* [^\n]*\n  \* (?:Earliest )?([A-Z][a-z]+ \d{1,2}, \d{4})\s*$/gm,
    )) {
      const iso = new Date(m[2] + " UTC").toISOString().slice(0, 10);
      if (iso < new Date().toISOString().slice(0, 10)) continue;
      events.push({
        id: "lifecycle:" + m[1] + ":" + iso,
        provider: "Gemini",
        model: m[1],
        earliestShutdown: iso,
        published: null,
        title: m[1] + " · earliest shutdown " + iso,
        url,
        excerpt: m[0].trim(),
      });
      if (events.length === 5) break;
    }
  }
  if (!events.length) throw Error("No dated notices parsed");
  return events;
}
export async function readRadar(fetcher: typeof fetch = fetch): Promise<Scan> {
  const events = new Map<string, RadarEvent>(),
    failed: string[] = [];
  await Promise.all([
    ...sources.map(async ({ repo, provider }) => {
      try {
        const body = await readOfficial(
          fetcher,
          "https://api.github.com/repos/" + repo + "/releases?per_page=3",
          "application/vnd.github+json",
        );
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
          .parse(JSON.parse(body));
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
    ...(["changelog", "deprecations"] as const).map(async (feed) => {
      try {
        for (const event of await googleBulletins(fetcher, feed))
          events.set(event.id, event);
      } catch {
        failed.push("Gemini " + feed);
      }
    }),
  ]);
  return {
    at: new Date().toISOString(),
    events: [...events.values()].sort((a, b) =>
      (b.published ?? b.earliestShutdown ?? "").localeCompare(
        a.published ?? a.earliestShutdown ?? "",
      ),
    ),
    failed: failed.sort(),
  };
}
