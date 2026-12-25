import { readRadar, matchEvent, type Scan } from "./radar";
import { contractSchema, type Contract } from "./contracts";
import {
  operatingLimits,
  defaultLimits,
  type OperatingLimits,
} from "./planning";
import { z } from "zod";
import { id, manifest, label, type Graph, trace } from "./manifest";
import { catalog, scenarios, type Scenario } from "./catalog";
import { portfolio } from "./fixtures";
import { billSchema, billKey, previewCSV, type Bill } from "./billing";
import { discover } from "./discovery";
import {
  deterministic,
  modelFailure,
  interpret,
  propose,
  redact,
  identify,
  type Inference,
  type Facts,
  type Telemetry,
} from "./intelligence";
import { digest, candidates, execute } from "./rehearsal";

import {
  applyChange,
  prepare,
  restore,
  replay,
  type Certificate,
} from "./compiler/certificate";
import { ticket, examples } from "./compiler/tickets";
import {
  discover as discoverPolicy,
  reusable,
  switchPolicy,
  type Audit,
  type Suggestion,
} from "./policy/session";
import {
  prepareRepair,
  transition,
  type Repair,
  reusablePayment,
  type Proposal,
} from "./semantic/recovery";
const live = z.union([z.boolean(), z.literal("replay")]).default(false);
export const command = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("discoverPolicy"),
    live: z.boolean(),
    budget: z.number().int().min(1).max(64),
    fresh: z.boolean().optional(),
  }),
  z.strictObject({
    type: z.literal("activatePolicy"),
    seal: z.string().length(64),
  }),
  z.strictObject({ type: z.literal("restorePolicy") }),
  z.strictObject({
    type: z.literal("repair"),
    fresh: z.boolean().optional(),
    limited: z.boolean(),
    live: z.boolean(),
  }),
  z.strictObject({
    type: z.literal("installRepair"),
    seal: z.string().length(64),
  }),
  z.strictObject({ type: z.literal("undoRepair") }),
  z.strictObject({ type: z.literal("compileTickets") }),
  z.strictObject({
    type: z.literal("applyTickets"),
    seal: z.string().length(64),
  }),
  z.strictObject({ type: z.literal("restoreTickets") }),
  z.strictObject({
    type: z.literal("probeTicket"),
    index: z.number().int().min(0).max(3),
  }),
  z.strictObject({
    type: z.literal("scenario"),
    id: z.enum(["retirement", "schema", "quota"]),
  }),
  z.strictObject({
    type: z.literal("notice"),
    text: z.string().trim().min(12).max(8000),
    live,
  }),
  z.strictObject({ type: z.literal("plan"), live }),
  z.strictObject({
    type: z.literal("autopilot"),
    secondary: z.string().trim().min(12).max(2000).optional(),
    text: z.string().trim().min(12).max(8000),
    live,
    injectRelay: z.boolean().default(false),
    injectFinal: z.boolean().default(false),
  }),
  z.strictObject({ type: z.literal("continue") }),
  z.strictObject({ type: z.literal("scan") }),
  z.strictObject({
    type: z.literal("investigateEvent"),
    id: z.string().max(130),
  }),
  z.strictObject({
    type: z.literal("contract"),
    definition: contractSchema.nullable(),
  }),
  z.strictObject({
    type: z.literal("conditions"),
    limits: operatingLimits,
    budget: z.number().int().nonnegative().max(100000000),
    demand: z
      .array(
        z.strictObject({
          id,
          requests: z.number().int().positive().max(10000000),
        }),
      )
      .max(200),
  }),
  z.strictObject({
    type: z.literal("run"),
    candidate: id,
    inject: z.boolean(),
  }),
  z.strictObject({ type: z.literal("approve"), seal: z.string().length(64) }),
  z.strictObject({
    type: z.literal("budget"),
    cents: z.number().int().nonnegative().max(100000000),
  }),
  z.strictObject({
    type: z.literal("manifest"),
    graph: manifest,
    replace: z.boolean().default(false),
  }),
  z.strictObject({
    type: z.literal("github"),
    repo: z.string().max(165),
    replace: z.boolean().default(false),
  }),
  z.strictObject({
    type: z.literal("edge"),
    from: id,
    to: id,
    decision: z.enum(["confirm", "remove"]),
  }),
  z.strictObject({
    type: z.literal("bill"),
    bill: billSchema,
    previous: z.string().length(64).optional(),
  }),
  z.strictObject({
    type: z.literal("csv"),
    text: z.string().min(1).max(40000),
    previewHash: z.string().length(64).optional(),
  }),
  z.strictObject({
    type: z.literal("onboard"),
    organization: label,
    portfolioType: z.enum([
      "Studio",
      "Independent developer",
      "Engineering team",
    ]),
  }),
  ...(["rollback", "cancel", "reset", "evaluation"] as const).map((type) =>
    z.strictObject({ type: z.literal(type) }),
  ),
]);
type Choice = ReturnType<typeof candidates>[number];
type Run = ReturnType<typeof execute>;
export type Phase =
  | "Pending"
  | "Analyzing"
  | "Planning"
  | "Blocked"
  | "Failed"
  | "Awaiting approval"
  | "Verified"
  | "Cancelled"
  | "Superseded";
export type State = {
  policy?: Audit;
  savedPolicy?: Suggestion;
  savedPayment?: Proposal;
  paymentReused?: boolean;
  repair?: Repair;
  certificate?: Certificate;
  ticketProbe?: { input: string; route: string | null; status: number };
  kind: "demo" | "customer";
  pilot?: {
    started: number;
    live: Inference;
    injectRelay: boolean;
    injectFinal?: boolean;
    active: boolean;
  };
  postcheck?: Run | null;
  applied?: { from: string; previous: string; current: string }[];
  contract?: Contract;
  radar?: Scan;
  eventSource?: Scan["events"][number];
  secondary?: { source: string; facts: Facts; unavailable: string[] };
  conditions?: OperatingLimits;
  graph: Graph;
  portfolioType: string;
  scenario: Scenario;
  budget: number;
  phase: Phase;
  source: string;
  facts: Facts | null;
  telemetry: Telemetry[];
  plans: Choice[];
  runs: Run[];
  seal: string | null;
  prior: Graph | null;
  receipt: string | null;
  bills: Bill[];
  imports: { method: string; detail: string; when: string }[];
  history: { source: string; when: string; facts: Facts }[];
  csvPreview: { hash: string; bills: Bill[]; duplicates: number } | null;
  assumptions: string[];
  evaluation: { passed: number; total: number; durationMs: number } | null;
};
export function fresh(
  kind: State["kind"],
  scenario: Scenario = "retirement",
): State {
  const s = scenarios.find((s) => s.id === scenario)!;
  return {
    kind,
    graph:
      kind === "demo"
        ? portfolio()
        : {
            schemaVersion: 1,
            organization: "New workspace",
            nodes: [],
            edges: [],
          },
    portfolioType: "Studio",
    scenario,
    budget: s.budget,
    phase: "Pending",
    source: "",
    facts: null,
    telemetry: [],
    plans: [],
    runs: [],
    seal: null,
    prior: null,
    receipt: null,
    bills:
      kind === "demo"
        ? [
            {
              provider: "Basin",
              service: "Basin Store",
              currency: "USD",
              interval: "monthly",
              recurringCents: 1800,
              usageCents: null,
              creditCents: null,
              creditExpiry: null,
              renewal: null,
              autoRenew: null,
              applications: ["ledger"],
              status: "unverified",
              evidence: "Synthetic inventory",
            },
          ]
        : [],
    imports: [],
    history: [],
    csvPreview: null,
    assumptions: [],
    evaluation: null,
  };
}
export class UserError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}
function requireThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new UserError(message);
}
function invalidate(s: State) {
  delete s.pilot;
  delete s.postcheck;
  delete s.applied;
  s.assumptions = [];
  s.plans = [];
  s.seal = null;
  s.prior = null;
  s.receipt = null;
  s.phase = s.facts ? "Superseded" : "Pending";
  s.runs = [];
}
function appendImport(s: State, method: string, detail: string) {
  s.imports = [
    ...s.imports,
    { method, detail, when: new Date().toISOString() },
  ].slice(-30);
}
function effectiveLimits(s: State) {
  if (!s.secondary) return s.conditions;
  const limits = s.conditions ?? defaultLimits;
  return {
    ...limits,
    unavailable: catalog
      .filter(
        (p) =>
          limits.unavailable.includes(p.id) ||
          s.secondary?.unavailable.includes(p.id),
      )
      .map((p) => p.id),
  };
}
const binding = (s: State, version: number) =>
  digest({
    version,
    source: s.source,
    facts: s.facts,
    graph: s.graph,
    budget: s.budget,
    plans: s.plans,
    run: s.runs.at(-1),
  });
type Command = z.infer<typeof command>;
type StepCommand = Exclude<Command, { type: "autopilot" | "continue" }>;

export function reuseModel(s: State, c: StepCommand) {
  if (c.type === "repair")
    return c.live && !c.fresh && reusablePayment(s.savedPayment);
  if (c.type === "discoverPolicy")
    return c.live && !c.fresh && reusable(s.savedPolicy);
  return false;
}
export function nextCommand(s: State, cmd: Command): StepCommand {
  if (cmd.type === "autopilot") {
    requireThat(
      !s.prior,
      "Roll back the current change before starting another investigation.",
    );
    return { type: "notice", text: cmd.text, live: cmd.live };
  }
  if (cmd.type !== "continue") return cmd;
  requireThat(s.pilot?.active, "No active investigation to continue.");
  if (s.phase === "Analyzing") return { type: "plan", live: s.pilot.live };
  const next = s.plans.find(
    (p) => !p.reasons.length && !s.runs.some((r) => r.providerId === p.id),
  );
  requireThat(
    next && ["Planning", "Failed"].includes(s.phase),
    "No eligible rehearsal remains.",
  );
  return {
    type: "run",
    candidate: next.id,
    inject: s.pilot.injectRelay && next.id === "relay-v2",
  };
}
export async function advance(
  original: State,
  request: Command,
  version: number,
  modelLimit?: string,
  scope = "local",
) {
  let eventSource: Scan["events"][number] | undefined;
  if (request.type === "investigateEvent") {
    const eventId = request.id;
    const event = original.radar?.events.find((e) => e.id === eventId);
    requireThat(
      event && matchEvent(event, original.graph).length,
      "Choose a release that matches a portfolio dependency.",
    );
    eventSource = event;
    request = command.parse({
      type: "autopilot",
      text: event.provider + " · " + event.title + "\n" + event.excerpt,
      live: false,
    });
  }
  const cmd = nextCommand(original, request);
  const automated = request.type === "autopilot" || request.type === "continue";
  let s = structuredClone(original);
  if (!automated && s.pilot) s.pilot.active = false;
  let detail = "";
  let mode = "deterministic";
  const clock = () => new Date().toISOString();
  const steps: { phase: string; observedAt: string }[] = [];
  const checkpoint = (phase: string) =>
    steps.push({ phase, observedAt: clock() });
  if (s.certificate?.applied && !s.certificate.restoration)
    requireThat(
      !["reset", "scenario", "compileTickets"].includes(cmd.type),
      "Restore the ticket configuration first.",
    );
  if (s.repair?.status === "applied")
    requireThat(
      !["scenario", "reset", "repair"].includes(cmd.type),
      "Restore the payment reader at /payment first.",
    );
  if (s.policy?.phase === "active")
    requireThat(
      !["reset", "scenario", "discoverPolicy"].includes(cmd.type),
      "Restore the rewards policy on the home page first.",
    );
  switch (cmd.type) {
    case "discoverPolicy":
    case "activatePolicy":
    case "restorePolicy": {
      requireThat(
        s.kind === "demo" && !original.pilot?.active,
        "Finish the demo investigation first.",
      );
      if (cmd.type === "discoverPolicy") {
        s.policy = await discoverPolicy(
          scope,
          version + 1,
          cmd.budget,
          cmd.live,
          reuseModel(s, cmd) ? s.savedPolicy : undefined,
          modelLimit,
        );
        if (s.policy.data.suggestion) s.savedPolicy = s.policy.data.suggestion;
        mode = s.policy.data.source;
        detail = s.policy.data.safe
          ? "Identified one rewards rule and verified all 64 decisions."
          : "Multiple rules remain. Approval blocked.";
      } else {
        requireThat(s.policy, "Test the policy first.");
        try {
          s.policy = switchPolicy(s.policy, scope, version, cmd);
        } catch {
          throw new UserError(
            "Policy evidence expired or incomplete. Test again.",
            409,
          );
        }
        detail =
          cmd.type === "activatePolicy"
            ? "Installed the rewards rule in this sandbox."
            : "Restored the previous rewards rule.";
      }
      checkpoint(s.policy.phase);
      break;
    }
    case "repair":
    case "installRepair":
    case "undoRepair": {
      requireThat(
        s.kind === "demo" && !original.pilot?.active,
        "Finish the demo investigation before changing a payment reader.",
      );
      if (cmd.type === "repair") {
        s.paymentReused = reuseModel(s, cmd);
        s.repair = await prepareRepair(
          version + 1,
          scope,
          cmd.limited,
          cmd.live,
          modelLimit,
          s.paymentReused ? async () => s.savedPayment! : undefined,
          s.paymentReused,
        );
        if (s.repair.evidence.claim?.plan)
          s.savedPayment = s.repair.evidence.claim;
        mode = s.paymentReused
          ? "cached Gemini + new checks"
          : s.repair.evidence.claim?.plan
            ? "live Gemini + deterministic checks"
            : "deterministic";
        detail = s.repair.evidence.safe
          ? "Verified the payment adapter against both sandbox consumers."
          : "No unambiguous payment adapter. Approval withheld.";
      } else {
        requireThat(s.repair, "Rehearse the payment reader first.");
        try {
          s.repair = transition(s.repair, scope, version, cmd);
        } catch {
          throw new UserError(
            "Approval expired or checks failed. Refresh and rehearse again.",
            409,
          );
        }
        detail =
          cmd.type === "installRepair"
            ? "Activated the verified sandbox payment reader."
            : "Restored the original payment reader. Partial capture is still enabled.";
      }
      checkpoint(s.repair.status);
      break;
    }
    case "compileTickets":
    case "applyTickets":
    case "restoreTickets":
    case "probeTicket": {
      requireThat(
        s.kind === "demo" && !original.pilot?.active,
        "Finish the active investigation in the demo first.",
      );
      delete s.ticketProbe;
      if (cmd.type === "compileTickets") {
        s.certificate = await prepare(version + 1, scope);
        for (const phase of [
          "Impact traced",
          "Reader rejected",
          "Reader repaired",
          "Independent checks passed",
        ])
          checkpoint(phase);
        detail =
          "Rehearsed a historical API migration on recorded HTTP responses.";
      } else {
        const c = s.certificate;
        requireThat(c, "Rehearse the migration first.");
        if (cmd.type === "applyTickets") {
          requireThat(
            !c.applied &&
              c.evidence.scope === scope &&
              version === c.evidence.version &&
              cmd.seal === c.seal,
            "Approval expired. Rehearse again.",
          );
          s.certificate = await applyChange(c, version, cmd.seal);
          detail =
            "Installed the chat reader in the ticket sandbox. All four routes passed.";
        } else if (cmd.type === "restoreTickets") {
          requireThat(c.applied && !c.restoration, "No active ticket change.");
          s.certificate = await restore(c);
          detail =
            "Restored the legacy reader and reset the retirement simulation.";
        } else {
          requireThat(c.applied, "Approve the sandbox change before probing.");
          const input = examples[cmd.index].input;
          const { route, status } = await ticket(c.active, input, replay);
          s.ticketProbe = { input, route, status };
          detail = "Probed the installed ticket configuration.";
        }
      }
      mode = "recorded Gemini + HTTP · deterministic checks";
      break;
    }
    case "reset":
      s = fresh(s.kind);
      detail = "Reset isolated workspace.";
      break;
    case "scenario":
      requireThat(
        s.kind === "demo",
        "Scenario fixtures belong to judge sessions.",
      );
      s = fresh("demo", cmd.id);
      detail = "Loaded " + cmd.id + " scenario.";
      break;
    case "onboard":
      requireThat(s.kind === "customer", "Create a customer workspace first.");
      s.graph.organization = cmd.organization;
      s.portfolioType = cmd.portfolioType;
      invalidate(s);
      detail = "Updated portfolio profile.";
      break;
    case "manifest":
    case "github": {
      const discovery = cmd.type === "github" ? await discover(cmd.repo) : null;
      const graph = cmd.type === "manifest" ? cmd.graph : discovery!.graph;
      if (!s.graph.nodes.length || cmd.replace) s.graph = manifest.parse(graph);
      else {
        for (const incoming of graph.nodes) {
          const old = s.graph.nodes.find((n) => n.id === incoming.id);
          requireThat(
            !old || digest(old) === digest(incoming),
            "Conflicting node " +
              incoming.id +
              ". Resolve its identity or import a replacement portfolio.",
          );
          if (!old) s.graph.nodes.push(incoming);
        }
        for (const incoming of graph.edges) {
          const old = s.graph.edges.find(
            (e) => e.from === incoming.from && e.to === incoming.to,
          );
          requireThat(
            !old || digest(old) === digest(incoming),
            "Conflicting evidence for " +
              incoming.from +
              " → " +
              incoming.to +
              ". Review both sources before replacing.",
          );
          if (!old) s.graph.edges.push(incoming);
        }
        manifest.parse(s.graph);
      }
      s.facts = null;
      s.source = "";
      invalidate(s);
      s.bills = s.bills.map((b) => ({
        ...b,
        applications: b.applications.filter((id) =>
          s.graph.nodes.some((n) => n.kind === "application" && n.id === id),
        ),
      }));
      detail = discovery
        ? discovery.repo + " @ " + discovery.commit
        : graph.organization + " · manifest v1";
      appendImport(s, cmd.type, detail);
      break;
    }
    case "edge": {
      const e = s.graph.edges.find(
        (e) => e.from === cmd.from && e.to === cmd.to,
      );
      requireThat(e, "Choose an existing dependency.");
      if (cmd.decision === "confirm") e.status = "confirmed";
      else s.graph.edges = s.graph.edges.filter((x) => x !== e);
      invalidate(s);
      detail = "Dependency " + cmd.decision + " · " + e.from + " → " + e.to;
      break;
    }
    case "bill": {
      requireThat(
        cmd.bill.applications.every((id) =>
          s.graph.nodes.some((n) => n.kind === "application" && n.id === id),
        ),
        "Select application IDs in this workspace.",
      );
      const index = s.bills.findIndex((b) => billKey(b) === cmd.previous);
      if (cmd.previous)
        requireThat(index >= 0, "Billing record changed. Refresh and retry.");
      requireThat(
        !s.bills.some(
          (b, i) => i !== index && billKey(b) === billKey(cmd.bill),
        ),
        "This billing record already exists.",
      );
      requireThat(
        s.bills.length < 250 || index >= 0,
        "The 250-record inventory is full.",
      );
      if (index >= 0) s.bills[index] = cmd.bill;
      else s.bills.push(cmd.bill);
      detail = "Saved billing record for " + cmd.bill.service;
      break;
    }
    case "csv": {
      const rows = previewCSV(cmd.text),
        keys = new Set(s.bills.map(billKey));
      const added: Bill[] = [];
      for (const b of rows) {
        requireThat(
          b.applications.every((id) =>
            s.graph.nodes.some((n) => n.kind === "application" && n.id === id),
          ),
          "CSV contains an unknown application ID.",
        );
        if (!keys.has(billKey(b))) {
          added.push(b);
          keys.add(billKey(b));
        }
      }
      const hash = digest([cmd.text, added]);
      if (cmd.previewHash) {
        requireThat(
          hash === cmd.previewHash && s.csvPreview?.hash === hash,
          "Billing preview changed. Preview again.",
        );
        requireThat(
          s.bills.length + added.length <= 250,
          "Import exceeds 250 inventory records.",
        );
        s.bills.push(...added);
        s.csvPreview = null;
        detail = "Imported " + added.length + " billing rows.";
        appendImport(s, "csv", detail);
      } else {
        s.csvPreview = {
          hash,
          bills: added,
          duplicates: rows.length - added.length,
        };
        detail = "Previewed " + rows.length + " billing rows.";
      }
      break;
    }
    case "scan":
      requireThat(
        !original.pilot?.active && !s.prior && !s.seal,
        "Complete the current investigation before scanning again.",
      );
      s.radar = await readRadar();
      detail =
        "Read official SDK releases · " +
        s.radar.events.length +
        " unique records.";
      break;
    case "contract":
      requireThat(
        !s.prior,
        "Roll back the applied change before editing criteria.",
      );
      if (cmd.definition) s.contract = cmd.definition;
      else delete s.contract;
      invalidate(s);
      detail = "Updated independently owned contract criteria.";
      break;
    case "conditions":
      requireThat(
        !s.prior,
        "Roll back the applied change before editing assumptions.",
      );
      for (const d of cmd.demand) {
        const n = s.graph.nodes.find(
          (n) => n.kind === "capability" && n.id === d.id,
        );
        requireThat(n, "Demand requires an existing capability.");
        n.monthlyRequests = d.requests;
      }
      s.conditions = cmd.limits;
      s.budget = cmd.budget;
      invalidate(s);
      detail = "Applied scenario demand and portfolio constraints.";
      break;
    case "budget":
      s.budget = cmd.cents;
      invalidate(s);
      detail = "Updated monthly budget in USD cents.";
      break;
    case "notice": {
      const source = redact(cmd.text);
      checkpoint("Interpreting");
      const result = await interpret(
        source,
        s.graph,
        modelLimit ? false : cmd.live,
      ).catch((error) => {
        if (cmd.live !== true) throw error;
        return {
          facts: identify(source, s.graph),
          telemetry: {
            ...deterministic(),
            validation: modelFailure(error) + " Used source rules.",
          },
        };
      });
      if (modelLimit)
        result.telemetry.validation = "Source rules used. " + modelLimit;
      s.facts = result.facts;
      delete s.secondary;
      s.source = source;
      if (eventSource) s.eventSource = eventSource;
      else delete s.eventSource;
      invalidate(s);
      if (
        automated &&
        result.telemetry.validation === "critical facts rejected"
      ) {
        s.facts = identify(source, s.graph);
        result.telemetry.validation =
          "Critical model facts rejected. Re-extracted from source with deterministic rules.";
      }
      if (request.type === "autopilot" && request.secondary) {
        const secondary = redact(request.secondary);
        const augmented = structuredClone(s.graph);
        for (const p of catalog)
          if (!augmented.nodes.some((n) => n.id === p.id))
            augmented.nodes.push({
              kind: "provider",
              id: p.id,
              name: p.name,
              version: p.id.split("-").at(-1),
            });
        const facts = identify(secondary, augmented);
        const id = facts.providerId;
        const supported =
          id &&
          id !== s.facts.providerId &&
          catalog.some((p) => p.id === id) &&
          !facts.ambiguities.length &&
          facts.kind === "retirement" &&
          !trace(s.graph, id).length;
        s.secondary = {
          source: secondary,
          facts,
          unavailable: supported ? [id] : [],
        };
        if (!supported)
          s.facts.ambiguities.push(
            "The second disruption needs a separately verified multi-target recovery. No combined change is authorized.",
          );
      }
      if (automated && s.facts.kind === "price")
        s.facts.ambiguities.push(
          "Confirm the new price, billing unit and current spend before recommending migration.",
        );
      s.phase = s.facts.ambiguities.length ? "Blocked" : "Analyzing";
      s.telemetry = [result.telemetry];
      s.history = [
        ...s.history,
        { source, when: clock(), facts: s.facts },
      ].slice(-12);
      mode = result.telemetry.mode;
      detail = "Interpreted notice · " + result.facts.kind;
      break;
    }
    case "plan": {
      requireThat(
        s.facts?.providerId && !s.facts.ambiguities.length,
        "Resolve conflicting or missing evidence with a clearer source notice.",
      );
      requireThat(
        [
          "Analyzing",
          "Planning",
          "Failed",
          "Blocked",
          "Superseded",
          "Awaiting approval",
        ].includes(s.phase),
        "Interpret a new change before planning.",
      );
      const paths = trace(s.graph, s.facts.providerId).map((p) => p.path);
      checkpoint("Planning");
      const result = await propose(
        {
          facts: s.facts,
          paths,
          contracts: s.graph.nodes
            .filter((n) => paths.some((p) => p.includes(n.id)) && n.contract)
            .map((n) => n.contract!),
          budgetCents: s.budget,
          previous: s.runs.filter((r) => !r.passed).map((r) => r.providerId),
        },
        modelLimit ? false : cmd.live,
      ).catch((error) => {
        if (cmd.live !== true) throw error;
        return {
          ids: catalog.map((p) => p.id),
          assumptions: [],
          telemetry: {
            ...deterministic(),
            validation: modelFailure(error) + " Used catalog rules.",
          },
        };
      });
      if (modelLimit)
        result.telemetry.validation = "Catalog rules used. " + modelLimit;
      s.telemetry = [...s.telemetry, result.telemetry].slice(-10);
      s.assumptions = result.assumptions;
      checkpoint("Validating");
      s.plans = candidates(
        s.graph,
        s.facts.providerId,
        s.budget,
        effectiveLimits(s),
      ).filter((p) => automated || result.ids.some((id) => id === p.id));
      if (automated) {
        const nominated = new Set(result.ids);
        s.plans.sort(
          (a, b) => Number(!nominated.has(a.id)) - Number(!nominated.has(b.id)),
        );
        if (
          s.facts.kind === "quota" &&
          s.facts.limit &&
          s.plans.every(
            (p) =>
              p.cents !== null &&
              p.affectedVolume <= Number(s.facts!.limit!.replaceAll(",", "")),
          )
        ) {
          for (const plan of s.plans)
            plan.reasons.push(
              "Known demand fits the announced quota. No migration required.",
            );
        }
      }
      s.phase = s.plans.some((p) => !p.reasons.length) ? "Planning" : "Blocked";
      s.seal = null;
      mode = result.telemetry.mode;
      detail =
        s.phase === "Blocked"
          ? "Abstained. No feasible recovery."
          : "Ranked candidates by hard constraints and monthly cost.";
      break;
    }
    case "run": {
      requireThat(
        ["Planning", "Awaiting approval", "Failed"].includes(s.phase),
        "Generate valid candidates first.",
      );
      requireThat(
        s.runs.length < 8,
        "Rehearsal limit reached. Start a new change.",
      );
      const choice = s.plans.find((p) => p.id === cmd.candidate),
        provider = catalog.find((p) => p.id === cmd.candidate);
      requireThat(
        provider && choice && !choice.reasons.length,
        "Candidate violates a hard constraint.",
      );
      checkpoint("Rehearsing");
      const run = execute(provider, cmd.inject, s.contract);
      s.runs.push(run);
      s.phase = run.passed ? "Awaiting approval" : "Failed";
      s.seal = run.passed ? binding(s, version + 1) : null;
      mode = "simulated";
      detail =
        provider.name +
        " · " +
        run.results.filter((r) => r.passed).length +
        "/" +
        run.results.length +
        " assertions passed.";
      break;
    }
    case "approve": {
      requireThat(
        s.phase === "Awaiting approval" &&
          s.seal === cmd.seal &&
          s.seal === binding(s, version),
        "Approval expired. Run the rehearsal again.",
      );
      const run = s.runs.at(-1)!;
      requireThat(
        run.passed && s.facts?.providerId,
        "A passed rehearsal and grounded change are required.",
      );
      const target = s.facts.providerId,
        provider = catalog.find((p) => p.id === run.providerId)!;
      const applicable = candidates(
        s.graph,
        target,
        s.budget,
        effectiveLimits(s),
      ).find((p) => p.id === provider.id);
      requireThat(
        applicable && !applicable.reasons.length,
        "Constraints changed. Replan.",
      );
      checkpoint("Applying");
      s.prior = structuredClone(s.graph);
      if (!s.graph.nodes.some((n) => n.id === provider.id))
        s.graph.nodes.push({
          id: provider.id,
          kind: "provider",
          name: provider.name,
          version: provider.id.split("-").at(-1),
        });
      s.graph.edges = s.graph.edges.map((e) =>
        e.to === target
          ? {
              ...e,
              to: provider.id,
              status: "confirmed",
              source: "Approved simulated rehearsal " + cmd.seal.slice(0, 12),
            }
          : e,
      );
      checkpoint("Verifying applied graph");
      s.postcheck = execute(provider, !!s.pilot?.injectFinal, s.contract);
      const valid =
        manifest.safeParse(s.graph).success &&
        s.postcheck.passed &&
        !s.graph.edges.some((e) => e.to === target) &&
        s.prior.edges
          .filter((e) => e.to === target)
          .every((e) =>
            s.graph.edges.some(
              (n) => n.from === e.from && n.to === provider.id,
            ),
          );
      if (!valid) {
        s.graph = s.prior;
        s.prior = null;
        s.seal = null;
        s.phase = "Blocked";
        detail = "Final verification failed. Restored the pre-approval graph.";
        break;
      }
      s.applied = s.prior.edges
        .filter((e) => e.to === target)
        .map((e) => ({ from: e.from, previous: target, current: provider.id }));
      s.receipt = s.seal;
      s.seal = null;
      s.phase = "Verified";
      detail = "Approved rehearsal-state migration to " + provider.name;
      mode = "simulated";
      break;
    }
    case "rollback":
      requireThat(
        s.phase === "Verified" && s.prior,
        "Only the current verified migration can be rolled back.",
      );
      s.graph = s.prior;
      s.prior = null;
      s.seal = null;
      s.phase = "Superseded";
      detail = "Restored pre-approval graph.";
      break;
    case "cancel":
      requireThat(
        [
          "Analyzing",
          "Planning",
          "Awaiting approval",
          "Failed",
          "Blocked",
        ].includes(s.phase),
        "No active workflow to cancel.",
      );
      s.seal = null;
      s.phase = "Cancelled";
      detail = "Cancelled workflow.";
      break;
    case "evaluation": {
      const { runEvaluation } = await import("./evaluation");
      const result = runEvaluation();
      s.evaluation = {
        passed: result.passed,
        total: result.total,
        durationMs: result.durationMs,
      };
      detail = "Executed " + result.total + " evaluation cases.";
      break;
    }
  }
  // Any durable write advances the approval version, even unrelated edits.
  if (cmd.type !== "run" && s.seal) {
    s.seal = null;
    s.phase = "Planning";
  }
  if (request.type === "autopilot") {
    s.pilot = {
      started: version + 1,
      live: request.live,
      injectRelay: request.injectRelay,
      injectFinal: request.injectFinal,
      active: true,
    };
  }
  if (automated && s.pilot) {
    if (
      s.phase === "Failed" &&
      !s.plans.some(
        (p) => !p.reasons.length && !s.runs.some((r) => r.providerId === p.id),
      )
    ) {
      s.phase = "Blocked";
      detail += " No untested eligible alternative remains.";
    }
    s.pilot.active = ["Analyzing", "Planning", "Failed"].includes(s.phase);
  }
  checkpoint(s.phase);
  return { state: s, detail, mode, steps, event: cmd.type };
}
