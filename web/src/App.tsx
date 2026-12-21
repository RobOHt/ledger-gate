import React, { useState } from "react";
import { CommodityTab } from "./components/CommodityTab.js";
import { EvalTab } from "./components/EvalTab.js";
import { FieldNotesTab } from "./components/FieldNotesTab.js";
import { WorkbenchTab } from "./components/WorkbenchTab.js";

type TabId = "workbench" | "commodity" | "eval" | "notes";

export const App: React.FC = () => {
  const [tab, setTab] = useState<TabId>("workbench");

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand-eyebrow">
            LEDGERGATE · INDUSTRIAL AI WORKFORCE VERIFICATION &amp; AUTHORITY GATE
          </div>
          <h1>Deterministic truth, DAG authority, and eval traps before any agent sends.</h1>
          <p className="topbar-sub">
            Built by Robin Zhong after playing all three Aerium Meridian scenarios and testing
            llm-speed. Verifies outbound agent drafts against Dynamics 365-shaped ERP records,
            enforces parent-child approval ordering and fail-closed thresholds, reprices electrical
            and fabrication quotes on real 2026 FRED &amp; IMF PortWatch feeds, and benchmarks 60
            adversarial industrial cases.
          </p>
        </div>
        <div className="header-badges">
          <span className="meta-pill accent">60/60 Eval Pass · 0 Unsafe Auto-Sends</span>
          <a
            className="meta-pill"
            href="https://github.com/RobOHt/ledger-gate"
            target="_blank"
            rel="noreferrer"
          >
            GitHub: RobOHt/ledger-gate
          </a>
        </div>
      </header>

      <nav className="tabs" role="tablist" aria-label="LedgerGate views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "workbench"}
          className={`tab-btn ${tab === "workbench" ? "active" : ""}`}
          onClick={() => setTab("workbench")}
        >
          Draft &amp; Policy Gate <span className="tab-count">8</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "commodity"}
          className={`tab-btn ${tab === "commodity" ? "active" : ""}`}
          onClick={() => setTab("commodity")}
        >
          Live Commodity &amp; Hormuz Repricer <span className="tab-count">2026 Data</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "eval"}
          className={`tab-btn ${tab === "eval" ? "active" : ""}`}
          onClick={() => setTab("eval")}
        >
          Adversarial Eval Harness <span className="tab-count">60</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "notes"}
          className={`tab-btn ${tab === "notes" ? "active" : ""}`}
          onClick={() => setTab("notes")}
        >
          Field Notes (Meridian &amp; llm-speed) <span className="tab-count">6</span>
        </button>
      </nav>

      <main>
        {tab === "workbench" && <WorkbenchTab />}
        {tab === "commodity" && <CommodityTab />}
        {tab === "eval" && <EvalTab />}
        {tab === "notes" && <FieldNotesTab />}
      </main>

      <footer className="footer-note">
        <span>
          Independent engineering prototype by Robin Zhong. Not affiliated with Aerium / Senchi
          Technologies Inc.
        </span>
        <span>
          Public data sources: IMF &amp; BLS via FRED; UN Global Platform / IMF PortWatch (2026).
        </span>
      </footer>
    </div>
  );
};
