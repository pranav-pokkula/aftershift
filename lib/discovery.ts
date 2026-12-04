import { z } from "zod";
import type { Graph } from "./manifest";
const repoPattern =
  /^(?:https:\/\/github\.com\/)?([a-z0-9][a-z0-9-]{0,38})\/([\w.-]{1,100})\/?$/i;
export function repository(value: string) {
  const m = repoPattern.exec(value.trim());
  if (!m || [".", ".."].includes(m[2]))
    throw Error("Enter a public github.com owner/repository.");
  return m[1] + "/" + m[2].replace(/\.git$/, "");
}
async function read(path: string, signal: AbortSignal, fetcher: typeof fetch) {
  const res = await fetcher("https://api.github.com/repos/" + path, {
    signal,
    redirect: "error",
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "AFTERSHIFT-discovery",
    },
  });
  if (!res.ok)
    throw Error(
      res.status === 403 || res.status === 429
        ? "GitHub request limit reached. Retry later or import a manifest."
        : "GitHub could not read this public repository.",
    );
  if (!res.body) throw Error("GitHub returned an empty response.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  const reader = res.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 1500000) {
      await reader.cancel();
      throw Error("GitHub metadata exceeds the discovery limit.");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
const signatures = [
  ["openai", "OpenAI"],
  ["@anthropic-ai/sdk", "Anthropic"],
  ["anthropic", "Anthropic"],
  ["@google/genai", "Gemini"],
  ["google-genai", "Gemini"],
  ["stripe", "Stripe"],
  ["@sentry/nextjs", "Sentry"],
  ["@supabase/supabase-js", "Supabase"],
  ["pg", "PostgreSQL"],
] as const;
export async function discover(input: string, fetcher = fetch) {
  const repo = repository(input),
    signal = AbortSignal.timeout(12000);
  const info = await read(repo + "/commits?per_page=1", signal, fetcher),
    commit = z
      .string()
      .regex(/^[0-9a-f]{40}$/)
      .parse(info[0]?.sha);
  const treeId = z
    .string()
    .regex(/^[0-9a-f]{40}$/)
    .parse(info[0]?.commit?.tree?.sha);
  const listing = await read(repo + "/git/trees/" + treeId, signal, fetcher);
  const graph: Graph = {
    schemaVersion: 1,
    organization: repo,
    nodes: [{ id: "imported-app", name: repo, kind: "application" }],
    edges: [],
  };
  const sources: {
    file: string;
    excerpt: string;
    provider: string;
    commit: string;
  }[] = [];
  for (const file of [
    "package.json",
    "requirements.txt",
    "pyproject.toml",
    "package-lock.json",
    "next.config.mjs",
    "src/providers.ts",
  ]) {
    const entry = listing.tree?.find((f: { path: string }) => f.path === file);
    if (
      !entry ||
      entry.mode !== "100644" ||
      entry.type !== "blob" ||
      entry.size > 90000 ||
      !/^[0-9a-f]{40}$/.test(entry.sha)
    )
      continue;
    const blob = await read(repo + "/git/blobs/" + entry.sha, signal, fetcher);
    if (blob.encoding !== "base64" || typeof blob.content !== "string")
      continue;
    const content = Buffer.from(blob.content, "base64").toString("utf8");
    let keys: string[] = [];
    if (file.endsWith(".json")) {
      try {
        const data = JSON.parse(content);
        keys =
          file === "package.json"
            ? Object.keys({
                ...data.dependencies,
                ...data.devDependencies,
                ...data.peerDependencies,
              })
            : Object.keys(data.packages ?? {})
                .filter((k) => k.startsWith("node_modules/"))
                .map((k) => k.slice(13));
      } catch {
        continue;
      }
    }
    for (const [pkg, name] of signatures) {
      const escaped = pkg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const match = file.endsWith(".json")
        ? keys.includes(pkg)
        : file === "requirements.txt"
          ? new RegExp("^\\s*" + escaped + "(?:\\s|[<>=!~;\\[]|$)", "im").test(
              content,
            )
          : file === "pyproject.toml"
            ? new RegExp("[\"']" + escaped + "(?:[\"' >=<!~\\[])", "i").test(
                content,
              )
            : new RegExp(
                "(?:from|require\\()\\s*[\"']" + escaped + "[\"']",
              ).test(content);
      if (!match) continue;
      const id = name.toLowerCase();
      sources.push({ file, excerpt: pkg, provider: id, commit });
      if (graph.nodes.some((n) => n.id === id)) continue;
      graph.nodes.push({ id, name, kind: "provider" });
      graph.edges.push({
        from: "imported-app",
        to: id,
        status: "detected",
        source: repo + "@" + commit + " · " + file + " · " + pkg,
      });
    }
  }
  return { graph, sources, repo, commit };
}
