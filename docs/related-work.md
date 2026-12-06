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
