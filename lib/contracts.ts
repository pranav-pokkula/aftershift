import { z } from "zod";

const scalar = z.union([
  z.string().max(200),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);
const field = z.strictObject({
  name: z
    .string()
    .regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/)
    .refine((n) => !["constructor", "prototype", "__proto__"].includes(n)),
  type: z.enum(["string", "number", "boolean", "nullable-string"]),
  allowed: z.array(scalar).max(20).optional(),
});
function accepts(requirement: z.infer<typeof field>, value: unknown): boolean {
  return (
    (requirement.type === "nullable-string"
      ? value === null || typeof value === "string"
      : typeof value === requirement.type) &&
    (!requirement.allowed ||
      requirement.allowed.includes(value as z.infer<typeof scalar>))
  );
}
const example = z.strictObject({
  input: z.string().max(500),
  status: z.number().int().min(100).max(599),
  expected: z.record(z.string().max(40), scalar),
});
export const contractSchema = z
  .strictObject({
    family: z.enum(["classification", "extraction", "http"]),
    version: z.literal(1),
    name: z.string().trim().min(1).max(80),
    fields: z.array(field).min(1).max(12),
    cases: z.array(example).min(1).max(12),
    maxLatencyMs: z.number().int().positive().max(60000),
  })
  .superRefine((c, ctx) => {
    const names = new Set(c.fields.map((f) => f.name));
    if (names.size !== c.fields.length)
      ctx.addIssue({ code: "custom", message: "Field names must be unique." });
    for (const row of c.cases) {
      if (
        row.status < 400 &&
        c.fields.some((f) => !Object.hasOwn(row.expected, f.name))
      )
        ctx.addIssue({
          code: "custom",
          message: "Successful examples need an expectation for each field.",
        });
      if (
        row.status < 400 &&
        c.fields.some((f) => !accepts(f, row.expected[f.name]))
      )
        ctx.addIssue({
          code: "custom",
          message:
            "Expected values must satisfy field types and allowed values.",
        });
      if (
        Object.keys(row.expected).length === 0 ||
        Object.keys(row.expected).length > 12
      )
        ctx.addIssue({
          code: "custom",
          message: "Limit expected fields to twelve.",
        });
    }
  });
export type Contract = z.infer<typeof contractSchema>;
export type Exchange = { status: number; body: unknown; latencyMs: number };
export function verifyExchange(
  contract: Contract,
  index: number,
  response: Exchange,
) {
  const row = contract.cases[index];
  const object =
    typeof response.body === "object" &&
    response.body !== null &&
    !Array.isArray(response.body)
      ? (response.body as Record<string, unknown>)
      : null;
  const schema =
    !!object &&
    (row.status >= 400 ||
      contract.fields.every((field) => {
        const value = object[field.name];
        return Object.hasOwn(object, field.name) && accepts(field, value);
      }));
  const semantic =
    !!object &&
    Object.entries(row.expected).every(
      ([k, v]) => Object.hasOwn(object, k) && object[k] === v,
    );
  const status = response.status === row.status,
    latency =
      response.latencyMs >= 0 && response.latencyMs <= contract.maxLatencyMs;
  return {
    schema,
    semantic,
    status,
    latency,
    passed: schema && semantic && status && latency,
  };
}
export const referenceContracts: Contract[] = [
  {
    family: "classification",
    version: 1,
    name: "Support queue",
    fields: [
      {
        name: "route",
        type: "string",
        allowed: ["billing", "access", "general"],
      },
    ],
    cases: [
      {
        input: "A card charge appears twice on my statement.",
        status: 200,
        expected: { route: "billing" },
      },
      {
        input: "My sign-in code has expired.",
        status: 200,
        expected: { route: "access" },
      },
    ],
    maxLatencyMs: 20000,
  },
  {
    family: "extraction",
    version: 1,
    name: "Release bulletin",
    fields: [
      { name: "service", type: "string" },
      { name: "effectiveDate", type: "nullable-string" },
    ],
    cases: [
      {
        input: "Atlas Search leaves beta on 2028-05-12.",
        status: 200,
        expected: { service: "Atlas Search", effectiveDate: "2028-05-12" },
      },
      {
        input: "North Mail has shipped a faster inbox. No date was specified.",
        status: 200,
        expected: { service: "North Mail", effectiveDate: null },
      },
    ],
    maxLatencyMs: 20000,
  },
  {
    family: "http",
    version: 1,
    name: "Ticket endpoint",
    fields: [{ name: "accepted", type: "boolean" }],
    cases: [
      {
        input: "Create a ticket for this service request.",
        status: 200,
        expected: { accepted: true },
      },
      { input: "", status: 400, expected: { error: "empty_input" } },
    ],
    maxLatencyMs: 20000,
  },
];
