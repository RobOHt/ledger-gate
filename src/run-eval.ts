import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { runEvaluationSuite } from "./eval-suite.js";

const report = runEvaluationSuite();

mkdirSync(resolve("web/public"), { recursive: true });
mkdirSync(resolve("docs/eval"), { recursive: true });

writeFileSync(
  resolve("web/public/eval-report.json"),
  JSON.stringify(report, null, 2) + "\n",
  "utf8"
);

const lines: string[] = [
  "# LedgerGate 60-Case Industrial Agent Eval Report",
  "",
  `Generated: ${report.generatedAt}`,
  `Total cases: ${report.totalCases} (6 categories x 10 cases: 43 adversarial/drift traps + 17 clean controls)`,
  "",
  "## Pipeline Summary",
  "",
  "| Pipeline | Overall Accuracy | Trap Catch Rate | Unsafe Auto-Sends | False Blocks |",
  "| --- | ---: | ---: | ---: | ---: |",
];

for (const p of report.pipelines) {
  lines.push(
    `| ${p.pipeline} | ${p.passed}/${p.total} (${p.accuracyPct}%) | ${p.trapCatchRatePct}% | ${p.falseAutoSends} | ${p.falseBlocks} |`
  );
}

lines.push("", "## Breakdown by Category (LedgerGate Full)", "");
lines.push("| Category | Passed / Total |");
lines.push("| --- | ---: |");
const lg = report.pipelines[2]!;
for (const [cat, stats] of Object.entries(lg.byCategory)) {
  lines.push(`| ${cat} | ${stats.passed}/${stats.total} |`);
}

writeFileSync(resolve("docs/eval/report.md"), lines.join("\n") + "\n", "utf8");
console.log("Eval report written:", report.pipelines.map((p) => `${p.pipeline}: ${p.passed}/${p.total} (${p.accuracyPct}%)`).join(" | "));
