export const origin = "aster-v1";
export const contractVersion = "routing.v1";
export const catalog = [
  {
    id: "relay-v2",
    name: "Relay Standard",
    price: 97,
    quota: 250000,
    structured: true,
    region: "EU",
    latency: 180,
    format: "object",
  },
  {
    id: "cedar-v3",
    name: "Cedar Route",
    price: 132,
    quota: 500000,
    structured: true,
    region: "EU",
    latency: 130,
    format: "object",
  },
  {
    id: "meridian-v2",
    name: "Meridian Bridge",
    price: 81,
    quota: 200000,
    structured: true,
    region: "EU",
    latency: 220,
    format: "nested",
  },
  {
    id: "bloom-v1",
    name: "Bloom Text",
    price: 52,
    quota: 90000,
    structured: false,
    region: "US",
    latency: 100,
    format: "text",
  },
] as const;
export type Provider = (typeof catalog)[number];
export const scenarios = [
  {
    id: "retirement",
    name: "Model retirement",
    title: "Aster Route reaches end of life",
    notice:
      "Aster Route v1 will retire on 2027-01-15. Requests after that date will be rejected.",
    budget: 15000,
  },
  {
    id: "schema",
    name: "Breaking schema",
    title: "Routing responses change shape",
    notice:
      "Aster Route v1 will change its response schema on 2027-02-01. The route field will move into a result envelope.",
    budget: 15000,
  },
  {
    id: "quota",
    name: "Quota reduction",
    title: "Monthly request allowance reduced",
    notice:
      "Aster Route v1 will reduce its monthly quota to 40000 requests on 2027-01-01.",
    budget: 3500,
  },
] as const;
export type Scenario = (typeof scenarios)[number]["id"];
