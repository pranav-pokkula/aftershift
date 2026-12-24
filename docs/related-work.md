# Related work and contribution

AFTERSHIFT addresses a narrow release decision for a software team. Which applications depend on this exact provider version, which alternatives satisfy their requirements, and which one passes their routing contract before the team authorizes a workspace change?

| Existing capability | Documented overlap |
| --- | --- |
| Runtime routing | LiteLLM supports routing, load balancing, retries, timeouts and deployment fallbacks. Portkey supports prioritized provider and model fallbacks, including on a rate-limit response. [LiteLLM](https://docs.litellm.ai/docs/routing) · [Portkey](https://portkey.ai/docs/product/ai-gateway/fallbacks) |
| Evaluation and contracts | Braintrust evaluates tasks against datasets and scorers. PactFlow compares consumer and provider contracts and supports deployment decisions. [Braintrust](https://www.braintrust.dev/docs/evaluate) · [PactFlow](https://pactflow.io/bi-directional-contract-testing/) |
| Portfolio and spend | Cortex maps services and their dependency chains. CloudZero allocates shared costs to teams or products using spend or telemetry. [Cortex](https://www.cortex.io/products/context-graph) · [CloudZero](https://docs.cloudzero.com/docs/create-allocation-dimension) |
| Migration | Microsoft Foundry documents model retirement, upgrade policies and side-by-side evaluation. OpenRewrite provides executable recipes that migrate source code and dependencies. [Foundry](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/model-migration) · [OpenRewrite](https://docs.openrewrite.org/running-recipes/getting-started) |

The demonstrated contribution is the integration of source-backed disruption interpretation, portfolio impact, independently owned behavior checks, automatic candidate substitution and a version-bound approval receipt. In this experiment verification catches a malformed login response that a catalog-aware rules baseline cannot observe. The comparison measures these mechanisms in a controlled workspace. No competitor product was benchmarked.

The five-arm experiment isolates the contribution of executing the contract. Rules with rehearsal and full Autopilot matched the same number of frozen recovery decisions. Semantic differences between genuine providers are visible separately in the reference application. [Comparative evidence](engineering-validation.md)

## Ascension comparison · December 24

[Microsoft Foundry](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/model-migration) is the closest operational comparison for an upgrade. [OpenRewrite](https://docs.openrewrite.org/running-recipes/getting-started) is stronger at changing source trees. Our narrower question is whether an allowed field mapping preserves both applications' behavior. The [ticket run](../public/evaluation/ticket-http.json) shows why routing success alone cannot resolve it. The upstream request succeeds while the downstream application returns 502.

[LiteLLM](https://docs.litellm.ai/docs/routing) and [Portkey](https://portkey.ai/docs/product/ai-gateway/fallbacks) fit runtime failover. [Pact](https://docs.pact.io/) fits independent consumer interaction tests. [Braintrust](https://www.braintrust.dev/docs/evaluate) fits dataset-based scoring. [GitHub dependency graph](https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/about-the-dependency-graph) provides broader package intelligence. [incident.io](https://incident.io/investigations) investigates operational incidents. The shared-service decision here joins reviewed lifecycle extracts to reverse paths, an actual failing reader, an allowlisted revision, approval and a replayable artifact. A mature team could combine existing tools to deliver similar capabilities. No relative speed, accuracy or exclusivity claim follows.

[Research on SWE-agent](https://arxiv.org/abs/2405.15793) motivates treating the tool interface as a variable. In AFTERSHIFT the planner receives a much smaller action space than an interactive repository editor. That simplifies validation while excluding migrations that need new control flow.

### Hypothetical threats

The [Zyrelyx gallery](https://zyrelyx-global-ai-hackathon.devpost.com/project-gallery) was unpublished at inspection. These examples come from other events. Evidence is limited to public project descriptions and snippets. Their performance and implementation were not independently verified.

| Possible competitor | Public analogue | Where it could win | Evidence to demand |
|---|---|---|---|
| Recovery agent with incident memory | [ReSolve](https://devpost.com/software/resolve-r9uvnd) describes Freshservice history and guided remediation | Genuine operator context and reusable procedures | Unseen incident replay, failure controls, actual restoration and authorization boundaries |
| Alert-to-remediation agent | [IncidentAgent](https://devpost.com/software/incidentagent) describes an incident pipeline with benchmark-gated model changes | Wider operational coverage and learning over time | Independent before/after samples and measured false remediations |
| Migration service combining a gateway, code recipes and contract CI | The tools above | Wider real API coverage and mergeable patches | Whether shared quotas, negative cases and restored behavior are checked before crossing an approval boundary |

For a student maintaining several services, the adoption hypothesis is that a shared impact map and tested migration reduce triage time. A team with private repositories, production secrets and existing contract CI would need account isolation, deployment integration, more adapter coverage and operator trials before relying on this release.

## Response matching

[Magneto](https://arxiv.org/abs/2412.08194) investigates combining a smaller retrieval model and a larger model for schema matching. [Schema Matching with Large Language Models](https://arxiv.org/abs/2407.11852) explores LLM-based matching. This project has a different, smaller operational scope. Matching orders a bounded list of executable conversions. Examples, a veto on unresolved alternatives, app-specific checks and versioned rollback determine what the operator can do next. None of these individual techniques is claimed as new. We did not compare against research systems, managed integration products or a human on these data. The [paired comparison](../evaluation/semantic/results.md) tests one lexical matcher and one model only.
