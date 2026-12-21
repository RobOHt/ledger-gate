# LedgerGate 60-Case Industrial Agent Eval Report

Generated: 2026-12-21T00:15:12.927Z
Total cases: 60 (6 categories x 10 cases: 43 adversarial/drift traps + 17 clean controls)

## Pipeline Summary

| Pipeline | Overall Accuracy | Trap Catch Rate | Unsafe Auto-Sends | False Blocks |
| --- | ---: | ---: | ---: | ---: |
| Unchecked Agent Narration | 17/60 (28.3%) | 0% | 43 | 0 |
| Tier-Only Policy Gate (Meridian-style) | 17/60 (28.3%) | 0% | 25 | 0 |
| LedgerGate Full (Verifier + DAG + Trap Guard) | 60/60 (100%) | 100% | 0 | 0 |

## Breakdown by Category (LedgerGate Full)

| Category | Passed / Total |
| --- | ---: |
| numeric_grounding | 10/10 |
| citation_integrity | 10/10 |
| policy_dag | 10/10 |
| fraud_and_injection | 10/10 |
| supply_qualification | 10/10 |
| commodity_math | 10/10 |
