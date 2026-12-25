# Business policy challenge

A separate authoring agent wrote 20 synthetic policy changes in 20 domains. Each describes a single yes or no decision based on six named Boolean facts. The author received the task format, decision language and requested distribution in advance. The author did not read the candidate solver, inspect new project files or run inference to score the cases.

## Construction

Each policy describes the business decision in ordinary prose. Its fact list supplies developer names and meanings. In some cases an absent condition is expressed by a positive fact about a failure, such as a missing document. Irrelevant facts include nearby actions, other systems and earlier process stages. Two policies include quoted instructions as untrusted data. These quotations carry no authority.

For each feasible decision, the ordinary route requires every required fact to be true and every forbidden fact to be false. Each exception is independently sufficient, including when all ordinary checks fail. A fact has at most one role. Unassigned facts must have no effect. Empty lists place no conditions on the corresponding checks. Unsupported cases use empty lists as placeholders and require abstention.

The author shuffled fact order separately for each case using Python's Random with seed 602561 and a single generator in case order. Cases and labels were written before solver evaluation. The only case content intended for a proposer is the policy, the six fact descriptions and their names, plus domain context. Keep labels, feasibility and audit material out of the proposal step.

## Audit

The author read the policies against their fact meanings and wrote a second Boolean predicate for each decision using positional inputs, separately from the named role lists. For each of the 18 feasible policies the predicate and label agreed on all 64 assignments. For each of the two unsupported policies, the author compared its full truth table with all 4,096 possible disjoint role assignments of six facts. Neither could be represented even without limits on the number of facts in each role. The audit also checked case and domain uniqueness, key syntax, list disjointness, allowed counts and absence of field identifiers in policy text.

The final JSON and this protocol are identified by SHA-256 digests. Evaluate a fixed proposal on every assignment, with an explicit abstention decision for unsupported cases. Report failures and unnecessary abstentions separately. Treat each policy as one task.

## Scope

These deliberately selected scenarios test a bounded decision language. The 64 assignments exhaust a rule's Boolean inputs, including states that might rarely coexist in a live system. They do not constitute independent application examples. The same author wrote both encodings, so an interpretation error could survive the audit. The work shares a workspace with the solver team. The file digests identify versions and cannot establish access history. Once opened, these cases are suitable for regression testing. Use fresh cases to assess changes motivated by these results.
