import { digest } from "../rehearsal";
import type { Brief } from "./engine";
export const bulletin = [
  {
    source: "https://openai.com/index/gpt-4-api-general-availability/",
    excerpt:
      "text-davinci-003`) will need to manually upgrade their integration by January 4, 2024 by specifying `gpt-3.5-turbo-instruct",
  },
  {
    source: "https://developers.openai.com/api/docs/deprecations",
    excerpt:
      "Jan 4, 2024 | text-davinci-003 | gpt-3.5-turbo-instruct | Jul 6, 2023",
  },
  {
    source:
      "https://help.openai.com/en/articles/7042661-moving-from-completions-to-chat-completions-in-the-openai-api",
    excerpt:
      "Instead of sending a single prompt string, you send a list of message objects as your input.",
  },
];
// The two lifecycle sources describe the same vendor. Only reviewed excerpts are executable inputs.
export function corroborate(b: Brief, docs = bulletin) {
  if (docs.length !== 3 || new Set(docs.map((x) => x.source)).size !== 3)
    throw Error("Missing corroboration");
  const dates = docs.slice(0, 2).map(({ excerpt }) => {
    const date = excerpt.match(/Jan(?:uary)? \d{1,2}, \d{4}/)?.[0];
    if (
      !date ||
      !excerpt.includes(b.id) ||
      !excerpt.includes("gpt-3.5-turbo-instruct")
    )
      throw Error("Unsupported lifecycle claim");
    return new Date(date + " UTC").toISOString().slice(0, 10);
  });
  if (
    dates[0] !== dates[1] ||
    !b.notice.includes(dates[0]) ||
    b.source !== docs[0].source ||
    digest(docs) !== digest(bulletin) ||
    !docs[2].excerpt.includes("list of message objects")
  )
    throw Error("Conflicting or unreviewed evidence");
  return {
    effective: dates[0],
    affectedVersion: b.id,
    documents: docs.map((d) => ({ ...d, hash: digest(d) })),
    claims: {
      retirement: [0, 1],
      replacement: [0, 1],
      request: [2],
      reader: "Observed Qwen chat JSON in the associated HTTP capture",
    },
  };
}
