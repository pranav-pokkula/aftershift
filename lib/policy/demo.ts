import { brief, type Rule } from "./search";
export const rewards = brief.parse({
  domain: "Store credit · Award 80 reward points?",
  policy:
    "Award points to members on purchases of at least $60, unless the order was refunded. A goodwill pass earns points regardless of spend, membership or refunds.",
  facts: [
    { key: "minimum", meaning: "Order total is at least $60" },
    { key: "refunded", meaning: "The buyer has received a refund" },
    { key: "member", meaning: "The customer belongs to the loyalty program" },
    { key: "wrapped", meaning: "Gift wrapping selected" },
    { key: "express", meaning: "Express shipping selected" },
    { key: "goodwill", meaning: "A support agent issued a goodwill pass" },
  ],
});
export const legacy: Rule = {
  required: ["member", "minimum"],
  forbidden: [],
  exceptions: ["goodwill"],
};
export function describeMask(mask: number) {
  return rewards.facts
    .filter((_, i) => (mask & (1 << i)) !== 0)
    .map((f) => f.key);
}
export const labels = [
  "$80 order",
  "Refunded",
  "Member",
  "Gift wrap",
  "Express",
  "Goodwill pass",
];
