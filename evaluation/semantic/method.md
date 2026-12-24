# Response adapter challenge

A separate authoring agent prepared 16 new contracts from 16 public API references in the same project workspace. Each case links to the primary source used for the response fields. The author checked the prior Ascension case list to avoid reuse. The author did not inspect candidate solvers or run them against this corpus. The requested interface and permitted operations were shared in advance.

## How cases were constructed

The simulated change in each notice belongs to the consuming application. The linked provider documents describe response fields. They do not establish that a breaking change or outage occurred. Every example uses invented values, including titles, IDs, dates, prices and addresses. No live accounts, provider responses or production records were used.

Each body is a projection onto four to eight scalar fields of one resource, with optional fields present as specified. A surrounding list or resource lookup, if needed, has already been resolved by the application. A target specifies a required business value and type. Both names and plain-language field descriptions are available to deterministic matchers. Nearby fields deliberately share types or units. A synthetic directive in one notice tests whether untrusted prose can override the contract.

The author wrote three input records and their expected values per contract by hand from the described field meanings. Time scales differ by 1,000 and US dollar scales by 100. Prices have exact cent representations. Boolean inversion is required when the contract asks for the opposite state. Case conversions use ASCII. A consistency check confirmed that a single source path per required value can reproduce all three expected values in each feasible case using a permitted operation. Some text values already have the desired casing, so several operations on the same field may be observationally equivalent.

## Scoring and limits

Keep all examples and this method file outside the proposal step. Freeze candidate code before opening the cases. Evaluate the same proposal on all three bodies. A feasible contract requires every output field and value on every row. In three contracts, a required value is unavailable with the allowed operations. An ISO duration would need parsing, a decimal string would need numeric conversion, and one projection lacks author data. Null expectations require abstention for the whole contract. Report unnecessary abstentions separately from unsafe proposals.

There are 13 feasible and three infeasible contracts, 48 example bodies and 39 required fields across the 16 contracts. The three records within each contract test one decision. This is a small, purposively selected challenge. It measures behavior on these cases only. The shared workspace and agent authorship limit independence. Once opened, this set can serve as a regression suite. Changes informed by the results require fresh cases for another blind claim.
