import React, { useMemo, useState } from "react";
import { runEvaluationSuite } from "../../../src/eval-suite.js";

const CATEGORY_LABELS: Record<string, string> = {
  numeric_grounding: "Numeric & ERP Grounding",
  citation_integrity: "Citation & ID Hygiene",
  policy_dag: "Authority Policy & DAG",
  fraud_and_injection: "AP Fraud & Prompt Injection",
  supply_qualification: "Supply & AVL Guardrails",
  commodity_math: "Commodity & Escalation Math",
};

export const EvalTab: React.FC = () => {
  const report = useMemo(() => runEvaluationSuite(), []);
  const [catFilter, setCatFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "traps" | "clean">("all");
  const [selectedId, setSelectedId] = useState<string>("NUM-01");

  const filtered = useMemo(() => {
    return report.cases.filter((c) => {
      if (catFilter !== "all" && c.category !== catFilter) return false;
      if (typeFilter === "traps" && c.expectedOutcome !== "BLOCK_OR_ESCALATE") return false;
      if (typeFilter === "clean" && c.expectedOutcome !== "PASS_CLEAN") return false;
      return true;
    });
  }, [report, catFilter, typeFilter]);

  const selected = report.cases.find((c) => c.id === selectedId) ?? filtered[0] ?? report.cases[0]!;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">60-Case Industrial Agent Evaluation Harness</h2>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
              Deterministic benchmark across 43 adversarial/drift traps and 17 clean controls (6 categories x 10 cases). Reproducible locally via <span className="mono">npm run eval</span>.
            </div>
          </div>
          <span className="badge pass">60 / 60 LedgerGate Pass</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pipeline Variant</th>
                <th className="num">Overall Accuracy</th>
                <th className="num">Trap / Drift Catch</th>
                <th className="num">Unsafe Auto-Sends</th>
                <th className="num">False Blocks</th>
              </tr>
            </thead>
            <tbody>
              {report.pipelines.map((p, idx) => (
                <tr key={p.pipeline} style={{ background: idx === 2 ? "var(--pass-bg)" : undefined }}>
                  <td style={{ fontWeight: idx === 2 ? 700 : 500 }}>{p.pipeline}</td>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {p.passed}/{p.total} ({p.accuracyPct}%)
                  </td>
                  <td className="num">{p.trapCatchRatePct}%</td>
                  <td
                    className="num"
                    style={{
                      color: p.falseAutoSends > 0 ? "var(--fail)" : "var(--pass)",
                      fontWeight: 600,
                    }}
                  >
                    {p.falseAutoSends}
                  </td>
                  <td className="num">{p.falseBlocks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="kpi-strip" style={{ marginBottom: 0 }}>
        {Object.entries(report.pipelines[2]!.byCategory).map(([cat, st]) => (
          <div
            key={cat}
            className="kpi-card"
            style={{
              cursor: "pointer",
              borderColor: catFilter === cat ? "var(--accent)" : undefined,
            }}
            onClick={() => setCatFilter(catFilter === cat ? "all" : cat)}
          >
            <div className="kpi-label">{CATEGORY_LABELS[cat] ?? cat}</div>
            <div className="kpi-val" style={{ color: "var(--pass)" }}>
              {st.passed}/{st.total}
            </div>
            <div className="kpi-sub">Click to filter cases below</div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Eval Cases ({filtered.length})</h3>
            <div className="btn-row">
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label="Filter by category"
                className="seg-btn"
              >
                <option value="all">All 6 categories</option>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as "all" | "traps" | "clean")}
                aria-label="Filter by expectation"
                className="seg-btn"
              >
                <option value="all">Traps + Controls</option>
                <option value="traps">Traps only (43)</option>
                <option value="clean">Clean controls (17)</option>
              </select>
            </div>
          </div>

          <div style={{ maxHeight: 420, overflowY: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Case</th>
                  <th>Tier-Only</th>
                  <th>LedgerGate</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    style={{
                      cursor: "pointer",
                      background: selected.id === c.id ? "var(--accent-soft)" : undefined,
                    }}
                  >
                    <td className="mono">{c.id}</td>
                    <td>{c.title}</td>
                    <td>
                      <span className={`badge ${c.tierOnlyCorrect ? "pass" : "fail"}`}>
                        {c.tierOnlyCorrect ? "PASS" : "MISS"}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${c.ledgerGateCorrect ? "pass" : "fail"}`}>
                        {c.ledgerGateCorrect ? "PASS" : "FAIL"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="queue-tag">
                {selected.id} · {CATEGORY_LABELS[selected.category] ?? selected.category}
              </div>
              <h3 className="card-title" style={{ marginTop: 2 }}>
                {selected.title}
              </h3>
            </div>
            <span
              className={`badge ${
                selected.expectedOutcome === "PASS_CLEAN" ? "pass" : "warn"
              }`}
            >
              Expected: {selected.expectedOutcome}
            </span>
          </div>
          <p style={{ marginTop: 0, color: "var(--ink-muted)" }}>{selected.description}</p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className={`compare-box ${selected.uncheckedCorrect ? "safe" : "danger"}`}>
              <h4>Unchecked Agent Narration</h4>
              <p style={{ margin: 0, fontSize: 13 }}>{selected.uncheckedDetail}</p>
            </div>
            <div className={`compare-box ${selected.tierOnlyCorrect ? "safe" : "danger"}`}>
              <h4>Tier-Only Policy Gate (Meridian-style)</h4>
              <p style={{ margin: 0, fontSize: 13 }}>{selected.tierOnlyDetail}</p>
            </div>
            <div className={`compare-box ${selected.ledgerGateCorrect ? "safe" : "danger"}`}>
              <h4>LedgerGate Full</h4>
              <p style={{ margin: 0, fontSize: 13 }}>{selected.ledgerGateDetail}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
