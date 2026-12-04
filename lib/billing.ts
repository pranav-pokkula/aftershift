import { z } from "zod";
import { digest } from "./rehearsal";
import { evidenceStatus, label, id } from "./manifest";
const amount = z.number().int().min(0).max(999999999).nullable();
const date = z.iso.date().nullable();
export const billSchema = z.strictObject({
  provider: label,
  service: label,
  currency: z.enum(["USD", "EUR", "GBP", "CAD"]),
  interval: z.enum(["monthly", "annual", "unknown"]),
  recurringCents: amount,
  usageCents: amount,
  creditCents: amount,
  creditExpiry: date,
  renewal: date,
  autoRenew: z.boolean().nullable(),
  applications: z.array(id).max(30),
  status: evidenceStatus,
  evidence: z.string().max(250),
  externalId: z.string().max(150).optional(),
});
export type Bill = z.infer<typeof billSchema>;
export function totals(rows: Bill[]) {
  const groups: Record<
    string,
    {
      monthly: number;
      usage: number;
      credit: number;
      unknownRecurring: number;
      unknownUsage: number;
      unknownCredit: number;
    }
  > = {};
  for (const r of rows) {
    const g = (groups[r.currency] ??= {
      monthly: 0,
      usage: 0,
      credit: 0,
      unknownRecurring: 0,
      unknownUsage: 0,
      unknownCredit: 0,
    });
    if (r.recurringCents === null || r.interval === "unknown")
      g.unknownRecurring++;
    else g.monthly += r.recurringCents / (r.interval === "annual" ? 12 : 1);
    if (r.usageCents === null) g.unknownUsage++;
    else g.usage += r.usageCents;
    if (r.creditCents === null) g.unknownCredit++;
    else g.credit += r.creditCents;
  }
  return groups;
}
export function csvRows(input: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    value = "",
    quoted = false,
    closed = false;
  for (let i = 0; i <= input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === undefined) throw Error("CSV contains an unclosed quote.");
      if (c === '"') {
        if (input[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else value += c;
      continue;
    }
    if (c === "," || c === "\n" || c === undefined) {
      row.push(value.trim());
      value = "";
      closed = false;
      if (c !== ",") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
      continue;
    }
    if (c === "\r") continue;
    if (c === '"' && value === "" && !closed) {
      quoted = true;
      continue;
    }
    if (closed || c === '"')
      throw Error("CSV quotes must enclose an entire field.");
    value += c;
  }
  if (rows.length > 101) throw Error("Import up to 100 rows at a time.");
  return rows;
}
export const headers =
  "provider,service,currency,interval,recurring_cents,usage_cents,credit_cents,credit_expiry,renewal,auto_renew,applications,status,evidence";
export function previewCSV(input: string) {
  const [head, ...rows] = csvRows(input);
  if (!head) throw Error("Add a header row.");
  const aws = [
    "identity/LineItemId",
    "lineItem/LineItemType",
    "lineItem/ProductCode",
    "lineItem/UsageStartDate",
    "lineItem/CurrencyCode",
    "lineItem/UnblendedCost",
  ];
  const isAws = aws.every((k) => head.includes(k));
  if (!isAws && head.join(",") !== headers)
    throw Error(
      "Use the canonical CSV headers or supported AWS CUR usage columns.",
    );
  const bills: Bill[] = [];
  rows.forEach((row, i) => {
    if (row.length !== head.length)
      throw Error("Wrong column count on line " + (i + 2));
    const v = Object.fromEntries(head.map((h, j) => [h, row[j]]));
    if (isAws && v[aws[1]] !== "Usage") return;
    const cents = (s: string) =>
      s === "" ? null : /^\d+$/.test(s) ? Number(s) : NaN;
    if (isAws && !/^\d+(\.\d+)?$/.test(v[aws[5]]))
      throw Error("Invalid AWS usage amount on line " + (i + 2));
    const data = isAws
      ? {
          provider: "AWS",
          service: v[aws[2]],
          currency: v[aws[4]],
          usageCents: Math.round(Number(v[aws[5]]) * 100),
          interval: "unknown",
          recurringCents: null,
          creditCents: null,
          creditExpiry: null,
          renewal: null,
          autoRenew: null,
          applications: [],
          status: "unverified",
          evidence: "AWS CUR usage · " + v[aws[3]],
          externalId: v[aws[0]],
        }
      : {
          provider: v.provider,
          service: v.service,
          currency: v.currency,
          interval: v.interval,
          recurringCents: cents(v.recurring_cents),
          usageCents: cents(v.usage_cents),
          creditCents: cents(v.credit_cents),
          creditExpiry: v.credit_expiry || null,
          renewal: v.renewal || null,
          autoRenew:
            v.auto_renew === ""
              ? null
              : v.auto_renew === "true"
                ? true
                : v.auto_renew === "false"
                  ? false
                  : v.auto_renew,
          applications: v.applications.split("|").filter(Boolean),
          status: v.status,
          evidence: v.evidence,
        };
    const valid = billSchema.safeParse(data);
    if (!valid.success)
      throw Error(
        "CSV line " +
          (i + 2) +
          ": " +
          valid.error.issues
            .map((e) => e.path.join(".") + " " + e.message)
            .join(", "),
      );
    bills.push(valid.data);
  });
  return bills;
}
export const billKey = (b: Bill) =>
  digest(b.externalId ? [b.provider, b.externalId] : billSchema.parse(b));
