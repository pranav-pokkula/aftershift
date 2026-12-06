import { interpret, propose } from "../lib/intelligence";
import { portfolio } from "../lib/fixtures";
import { scenarios } from "../lib/catalog";
import { trace } from "../lib/manifest";
async function main() {
  const graph = portfolio(),
    scenario = scenarios[2];
  const observation = await interpret(scenario.notice, graph, true);
  const paths = trace(graph, "aster-v1").map((p) => p.path);
  const planning = await propose(
    {
      facts: observation.facts,
      paths,
      contracts: ["routing.v1", "routing.v1"],
      budgetCents: scenario.budget,
      previous: [],
    },
    true,
  );
  console.log(
    JSON.stringify(
      { scenario: scenario.id, interpreter: observation, planner: planning },
      null,
      2,
    ),
  );
}
main().catch((error) => {
  if (error instanceof Error)
    console.error(
      /^Model service returned HTTP [\w (),.-]+$/.test(error.message)
        ? error.message
        : error.name,
    );
  console.error(
    "Model smoke request failed. Check the local server or confirmed free Gemini configuration.",
  );
  process.exitCode = 1;
});
