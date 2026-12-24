import { execute, task, type Plan } from "./adapter";

export const original: Plan = [
  { key: "total", path: "amount", op: "centsToUnits" },
];
export function charge(amount: number, amount_captured: number) {
  return { amount, amount_captured, amount_refunded: 0 };
}
export const sample = task.parse({
  id: "partial-capture-v1",
  provider: "Stripe Charge · USD only",
  source: "https://docs.stripe.com/api/charges/object",
  notice:
    "A checkout integration now allows partial capture. Read each Charge for a completed purchase. Output the payment before any refunds. The changed behavior is a hypothetical integration change.",
  fields: [
    {
      path: "amount",
      meaning: "Total initially intended for collection, in cents.",
      type: "number",
    },
    {
      path: "amount_captured",
      meaning:
        "Funds collected in cents. May fall short of the original authorization.",
      type: "number",
    },
    {
      path: "amount_refunded",
      meaning: "Cents subsequently returned to the buyer.",
      type: "number",
    },
  ],
  targets: [
    {
      key: "total",
      requirement:
        "Total in US dollars that the buyer actually paid at checkout, before returns.",
      type: "number",
    },
  ],
  examples: [
    { body: charge(2000, 2000), expected: { total: 20 } },
    { body: charge(6500, 6500), expected: { total: 65 } },
    { body: charge(8000, 4200), expected: { total: 42 } },
    {
      body: { ...charge(9017, 7015), amount_refunded: 350 },
      expected: { total: 70.15 },
    },
  ],
});
export function consumers(plan: Plan, body: unknown) {
  const { total } = execute(sample, plan, body);
  if (
    typeof total !== "number" ||
    total < 0 ||
    !Number.isSafeInteger(Math.round(total * 100))
  )
    throw Error("Invalid USD total");
  return { receipt: total.toFixed(2), perk: total >= 60 };
}
