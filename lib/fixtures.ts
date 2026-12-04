import { type Graph } from "./manifest";
import { origin } from "./catalog";
export function portfolio(): Graph {
  return {
    schemaVersion: 1,
    organization: "Ternworks Studio",
    nodes: [
      { id: "folio", name: "Folio Desk", kind: "application" },
      { id: "postbox", name: "Postbox", kind: "application" },
      { id: "ledger", name: "Ledger Lane", kind: "application" },
      {
        id: "triage",
        name: "Ticket triage",
        kind: "capability",
        contract: "routing.v1",
        monthlyRequests: 48000,
      },
      {
        id: "inbox",
        name: "Inbox routing",
        kind: "capability",
        contract: "routing.v1",
        monthlyRequests: 32000,
      },
      { id: "archive", name: "Archive lookup", kind: "capability" },
      { id: origin, name: "Aster Route", kind: "provider", version: "v1" },
      { id: "basin", name: "Basin Store", kind: "provider", version: "v4" },
    ],
    edges: [
      ["folio", "triage"],
      ["postbox", "inbox"],
      ["ledger", "archive"],
      ["triage", origin],
      ["inbox", origin],
      ["archive", "basin"],
    ].map(([from, to]) => ({
      from,
      to,
      status: "confirmed",
      source: "Synthetic application manifest · Ternworks Studio",
    })),
  };
}
