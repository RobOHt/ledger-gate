import React, { useState } from "react";
import { LLMSPEED_HARDWARE_FIXTURES } from "../../../src/ledger-data.js";
import { evaluateHardwareMemoryFit } from "../../../src/verifier.js";

const MERIDIAN_FINDINGS = [
  {
    surface: "Meridian · Purchasing",
    finding: "$5,000 vs $6,400 overbill contradiction on the same screen",
    detail:
      "Step 3 states INV-88213 was billed $5,000 over ($750 contract) directly above the graph pill 'INV-88213 Argenta, $6,400 over' and ERP AP_INVOICES showing 128 valves at $825 vs $775 ($6,400). Outbound drafts to Argenta ask for $5,000 while citing the $6,400 chip.",
    fix: "LedgerGate derives draft figures from ERP rows and blocks any numeric mismatch before approval (ACT-01).",
  },
  {
    surface: "Meridian · Live /api/play/ask",
    finding: "Live Sourcing agent leaked internal script IDs & wrong vendor invoice",
    detail:
      "Asking 'How much did Argenta overbill on INV-88213, $5,000 or $6,400?' returned verbatim 'My notes (faq:purchasing:uq-leverage, P-04 part 2)' and attached Northbridge's unrelated $1,900 detention invoice (INV-90440).",
    fix: "Citation checker blocks internal token patterns and cross-vendor record leaks (CIT-01 through CIT-07).",
  },
  {
    surface: "Meridian · Forecast Batch B",
    finding: "Balanced policy auto-sends CFO email before Forecast v9 is approved",
    detail:
      "At Day 2 9:00 am under default Balanced policy, the CFO announcement email and Sales memo auto-send stating Forecast_Q4_v9.xlsx supersedes v7 while publishing v9 itself is still awaiting approval.",
    fix: "Action dependency DAG holds downstream Info notices until parent Commit artifacts are approved (ACT-02 -> ACT-03).",
  },
  {
    surface: "Meridian · Autonomous Policy",
    finding: "Missing amountUSD defaults to $0, auto-executing $500K+ commits",
    detail:
      "Commit actions without an explicit amountUSD field (such as cancelling SO-90377 or placing a $1.0M Khaleej hold) bypass the $50,000 Autonomous threshold because undefined coerces to $0.",
    fix: "Fail-closed exposure derivation sums linked ERP rows and blocks unpriced commits from auto-send (ACT-04).",
  },
  {
    surface: "Meridian · Act 1 Reveal & UI",
    finding: "MES & Teams report 0 objects/links; Approve (A) tooltip has no handler",
    detail:
      "After connecting all 8 sources on Act 1, the Reveal breakdown shows 0 objects and 0 links for both Siemens Opcenter MES and Teams. Draft Approve/Reject tooltips advertise (A)/(R) shortcuts that have no keydown listener.",
    fix: "LedgerGate ships working A/R keyboard bindings and high-contrast WCAG AA typography.",
  },
  {
    surface: "research.aeriumhq.com/research/llm-speed",
    finding: "Unified-memory machines allow impossible partial offload into 'regular memory'",
    detail:
      "Strix Halo 128 GB running DeepSeek V4 Flash UD-Q4_K_XL (155.1 GB) displays 'Only partly fits, 24% in regular memory' because partial offload checks vendor !== 'apple' && form_factor !== 'server' instead of discrete VRAM.",
    fix: "Gate partial offload on memoryArchitecture === 'discrete_vram' (interactive tester below).",
  },
];

export const FieldNotesTab: React.FC = () => {
  const [hwId, setHwId] = useState("strix-halo-128");
  const [weightsGB, setWeightsGB] = useState(155.1);

  const hw =
    LLMSPEED_HARDWARE_FIXTURES.find((h) => h.id === hwId) ?? LLMSPEED_HARDWARE_FIXTURES[0]!;
  const fit = evaluateHardwareMemoryFit(hw, `Custom GGUF (${weightsGB.toFixed(1)} GB)`, weightsGB);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Hands-On Field Notes from Meridian &amp; llm-speed (Dec 17-20, 2026)</h2>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
              Every guardrail in LedgerGate traces directly to behaviors observed while playing all three Meridian scenarios and testing the hardware simulator in a browser.
            </div>
          </div>
          <span className="badge neutral">Reproducible Field Findings</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Surface</th>
                <th>Observed Behavior</th>
                <th>Details</th>
                <th>LedgerGate Mitigation</th>
              </tr>
            </thead>
            <tbody>
              {MERIDIAN_FINDINGS.map((f, idx) => (
                <tr key={idx}>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {f.surface}
                  </td>
                  <td style={{ fontWeight: 600 }}>{f.finding}</td>
                  <td>{f.detail}</td>
                  <td style={{ color: "var(--accent)", fontWeight: 500 }}>{f.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Interactive Fix · llm-speed Unified-Memory Check</h3>
            <span className="badge pass">Drop-in Patch</span>
          </div>
          <div className="sliders-grid" style={{ marginBottom: 12 }}>
            <div className="slider-box">
              <div className="slider-head">
                <span>Hardware Target</span>
              </div>
              <select
                value={hwId}
                onChange={(e) => setHwId(e.target.value)}
                className="seg-btn"
                style={{ width: "100%" }}
              >
                {LLMSPEED_HARDWARE_FIXTURES.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="slider-box">
              <div className="slider-head">
                <span>Model Weights (GGUF)</span>
                <span className="mono">{weightsGB.toFixed(1)} GB</span>
              </div>
              <input
                type="range"
                min={8}
                max={220}
                step={0.5}
                value={weightsGB}
                onChange={(e) => setWeightsGB(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="compare-grid">
            <div
              className={`compare-box ${
                fit.buggyBehavior.status !== fit.fixedBehavior.status ? "danger" : "safe"
              }`}
            >
              <h4>Current llm-speed Logic</h4>
              <span
                className={`badge ${
                  fit.buggyBehavior.status !== fit.fixedBehavior.status ? "fail" : "neutral"
                }`}
              >
                {fit.buggyBehavior.status.toUpperCase()}
              </span>
              <p style={{ margin: "6px 0 0", fontSize: 13 }}>{fit.buggyBehavior.note}</p>
            </div>
            <div className="compare-box safe">
              <h4>Fixed Memory-Architecture Gate</h4>
              <span className="badge pass">{fit.fixedBehavior.status.toUpperCase()}</span>
              <p style={{ margin: "6px 0 0", fontSize: 13 }}>{fit.fixedBehavior.note}</p>
            </div>
          </div>

          <pre className="code-block">{`// Fix for research.aeriumhq.com/research/llm-speed
// Before: allowPartial = hw.vendor !== "apple" && hw.formFactor !== "server"
// After:  only discrete PCIe GPUs have separate host DRAM to spill into
const allowPartial =
  hw.memoryArchitecture === "discrete_vram" && hw.formFactor !== "server";`}</pre>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">What This Demo Is and Is Not</h3>
            <span className="badge neutral">Scope Honesty</span>
          </div>
          <p style={{ marginTop: 0 }}>
            <strong>What is real here:</strong> The 2026 Strait of Hormuz transit series is fetched
            directly from <strong>IMF PortWatch</strong> (347 daily records, Jan 1 to Dec 13, 2026).
            The copper, aluminum, nickel, and cold-rolled steel PPI baselines come from{" "}
            <strong>FRED (IMF &amp; BLS)</strong>. The escalation clause structure follows ABB&apos;s
            published ELDS operational handbook, and every verification check, DAG dependency rule,
            trap detector, and 60-case eval harness runs deterministically in TypeScript with zero
            server-side LLM keys required.
          </p>
          <p>
            <strong>What is synthetic:</strong> The Dynamics 365-shaped ERP tables (POs, AP
            invoices, vendor master, sales orders) and the 6-item electrical/fabrication quote book
            are synthetic fixtures modeled on the Meridian scenarios and public transformer/job-shop
            workflows. BLS cold-rolled steel PPI (<span className="mono">WPU101707</span>) stands in
            for grain-oriented electrical steel (GOES), which has no free public index.
          </p>
          <p style={{ marginBottom: 0 }}>
            <strong>What an on-site FDE week adds:</strong> Connecting the customer&apos;s real
            Dynamics 365 or NetSuite instance (read-only first via Data Management Framework),
            calibrating escalation formulas against actual customer contracts, extracting estimator
            tribal knowledge for part-family routings, and wiring this exact deterministic gate and
            eval suite in front of production LLM agents before any autonomous action turns on.
          </p>
        </div>
      </div>
    </div>
  );
};
