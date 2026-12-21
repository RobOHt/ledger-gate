import React, { useMemo, useState } from "react";
import { COMMODITY_FEEDS, QUOTE_BOOK } from "../../../src/ledger-data.js";
import { PORTWATCH_META, PORTWATCH_WEEKLY } from "../../../src/portwatch-data.js";
import { repriceQuoteBook } from "../../../src/verifier.js";

export const CommodityTab: React.FC = () => {
  const [copperPct, setCopperPct] = useState(0);
  const [steelPct, setSteelPct] = useState(0);
  const [aluminumPct, setAluminumPct] = useState(0);
  const [brakeSlowdownPct, setBrakeSlowdownPct] = useState(14);
  const [selectedQuoteId, setSelectedQuoteId] = useState("Q-5101");

  const results = useMemo(() => {
    return repriceQuoteBook(QUOTE_BOOK, COMMODITY_FEEDS, {
      copperPct,
      steelPct,
      aluminumPct,
      nickelPct: 0,
      pressBrake3SlowdownPct: brakeSlowdownPct,
    }).sort((a, b) => b.marginErosionPctPts - a.marginErosionPctPts);
  }, [copperPct, steelPct, aluminumPct, brakeSlowdownPct]);

  const selected = results.find((r) => r.quote.quoteId === selectedQuoteId) ?? results[0]!;

  const totalMarginAtRisk = useMemo(
    () =>
      results.reduce((acc, r) => {
        const origMargin = r.quote.quotedPriceUSD - r.quote.baselineCostUSD;
        const currMargin = r.quote.quotedPriceUSD - r.newCostUSD;
        return acc + Math.max(0, origMargin - currMargin);
      }, 0),
    [results]
  );

  const totalRecoverable = useMemo(
    () =>
      results.reduce((acc, r) => acc + Math.max(0, r.recommendedPriceUSD - r.quote.quotedPriceUSD), 0),
    [results]
  );

  // SVG path for real 2026 IMF PortWatch Strait of Hormuz weekly vessel transits
  const chartW = 680;
  const chartH = 170;
  const maxVal = 115;
  const xFor = (i: number) => 36 + (i / Math.max(1, PORTWATCH_WEEKLY.length - 1)) * (chartW - 56);
  const yFor = (v: number) => chartH - 28 - (Math.min(v, maxVal) / maxVal) * (chartH - 44);
  const linePath = PORTWATCH_WEEKLY.map(
    (pt, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(pt.avgTotal).toFixed(1)}`
  ).join(" ");
  const areaPath = `${linePath} L ${xFor(PORTWATCH_WEEKLY.length - 1).toFixed(1)} ${chartH - 28} L ${xFor(0).toFixed(1)} ${chartH - 28} Z`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="kpi-strip" style={{ marginBottom: 0 }}>
        {Object.values(COMMODITY_FEEDS).map((c) => {
          const pctFromBase = ((c.latestValue - c.baselineValue) / c.baselineValue) * 100;
          return (
            <div key={c.id} className="kpi-card">
              <div className="kpi-label">{c.name}</div>
              <div className="kpi-val">
                {c.unit.startsWith("USD")
                  ? `$${c.latestValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                  : c.latestValue.toFixed(1)}
              </div>
              <div className="kpi-sub">
                <span style={{ color: "var(--fail)", fontWeight: 600 }}>
                  +{pctFromBase.toFixed(1)}%
                </span>{" "}
                since Apr 2026 ·{" "}
                <a href={c.sourceUrl} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>
                  FRED {c.id}
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Transformer, Switchgear &amp; Fabrication Quote Repricer (ABB Formula + Press Brake 3 Telemetry)
            </h2>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
              Propagates real 2026 FRED metals/PPI baselines, user shock scenarios, and Press Brake 3 cycle slowdown into open quotes while honoring ABB +/-2% deadbands and contract caps.
            </div>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setCopperPct(0);
                setSteelPct(0);
                setAluminumPct(0);
                setBrakeSlowdownPct(14);
              }}
            >
              Oct/Nov 2026 + Brake 3 (+14%)
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setCopperPct(15);
                setSteelPct(10);
                setAluminumPct(12);
                setBrakeSlowdownPct(14);
              }}
            >
              Stress Shock (+15% Cu, +10% St)
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setCopperPct(-14);
                setSteelPct(-5);
                setAluminumPct(-12);
                setBrakeSlowdownPct(0);
              }}
            >
              Inside +/-2% Deadband
            </button>
          </div>
        </div>

        <div className="sliders-grid">
          <div className="slider-box">
            <div className="slider-head">
              <span>Additional Copper Shock</span>
              <span className="mono">{copperPct >= 0 ? `+${copperPct}%` : `${copperPct}%`}</span>
            </div>
            <input
              type="range"
              min={-20}
              max={30}
              value={copperPct}
              onChange={(e) => setCopperPct(Number(e.target.value))}
            />
          </div>
          <div className="slider-box">
            <div className="slider-head">
              <span>Cold-Rolled Steel / GOES Proxy</span>
              <span className="mono">{steelPct >= 0 ? `+${steelPct}%` : `${steelPct}%`}</span>
            </div>
            <input
              type="range"
              min={-15}
              max={25}
              value={steelPct}
              onChange={(e) => setSteelPct(Number(e.target.value))}
            />
          </div>
          <div className="slider-box">
            <div className="slider-head">
              <span>Additional Aluminum Shock</span>
              <span className="mono">{aluminumPct >= 0 ? `+${aluminumPct}%` : `${aluminumPct}%`}</span>
            </div>
            <input
              type="range"
              min={-20}
              max={30}
              value={aluminumPct}
              onChange={(e) => setAluminumPct(Number(e.target.value))}
            />
          </div>
          <div className="slider-box">
            <div className="slider-head">
              <span>Press Brake 3 PLC Slowdown</span>
              <span className="mono">+{brakeSlowdownPct}% cycle time</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              value={brakeSlowdownPct}
              onChange={(e) => setBrakeSlowdownPct(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="btn-row" style={{ marginBottom: 12 }}>
          <span className="badge fail">
            Unrecovered Margin at Risk: ${totalMarginAtRisk.toLocaleString()}
          </span>
          <span className="badge pass">
            Contractually Recoverable via Requote: ${totalRecoverable.toLocaleString()}
          </span>
          <span className="mono" style={{ color: "var(--ink-muted)" }}>
            Note: No free public GOES index exists; BLS WPU101707 is used as the USACE core-steel proxy.
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Quote</th>
                <th>Customer &amp; Product</th>
                <th className="num">Quoted</th>
                <th className="num">Live Cost</th>
                <th className="num">Margin Erosion</th>
                <th className="num">Brake 3 Delta</th>
                <th className="num">Verified Requote</th>
                <th>Flags</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr
                  key={r.quote.quoteId}
                  onClick={() => setSelectedQuoteId(r.quote.quoteId)}
                  style={{
                    cursor: "pointer",
                    background:
                      selected.quote.quoteId === r.quote.quoteId ? "var(--accent-soft)" : undefined,
                  }}
                >
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {r.quote.quoteId}
                  </td>
                  <td>
                    <strong>{r.quote.customer}</strong>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                      {r.quote.productFamily} · {r.quote.description}
                    </div>
                  </td>
                  <td className="num">${r.quote.quotedPriceUSD.toLocaleString()}</td>
                  <td className="num">${r.newCostUSD.toLocaleString()}</td>
                  <td
                    className="num"
                    style={{
                      color: r.marginErosionPctPts >= 2 ? "var(--fail)" : "var(--pass)",
                      fontWeight: 600,
                    }}
                  >
                    {r.marginErosionPctPts > 0
                      ? `-${r.marginErosionPctPts.toFixed(1)} pts`
                      : `+${Math.abs(r.marginErosionPctPts).toFixed(1)} pts`}
                  </td>
                  <td className="num">
                    {r.brakeSlowdownCostUSD > 0 ? `+$${r.brakeSlowdownCostUSD.toLocaleString()}` : "$0"}
                  </td>
                  <td className="num" style={{ fontWeight: 700, color: "var(--accent)" }}>
                    ${r.recommendedPriceUSD.toLocaleString()}
                  </td>
                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {r.expired && <span className="badge fail">EXPIRED</span>}
                      {r.revisionMismatch && (
                        <span className="badge warn">
                          REV {r.quote.currentRev} vs {r.quote.matchedHistoryRev}
                        </span>
                      )}
                      {r.quote.surchargeCapPct !== null && (
                        <span className="badge neutral">{r.quote.surchargeCapPct}% CAP</span>
                      )}
                      {!r.deadbandTriggered && (
                        <span className="badge pass">INSIDE +/-{r.quote.deadbandPct}%</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              Verified Requote Breakdown · {selected.quote.quoteId} ({selected.quote.customer})
            </h3>
            <span className={`badge ${selected.requiresRequote ? "warn" : "pass"}`}>
              {selected.requiresRequote ? "REQUOTE REQUIRED" : "PRICE HOLDS"}
            </span>
          </div>
          <p className="mono" style={{ margin: "0 0 10px", color: "var(--accent)" }}>
            {selected.formulaSummary}
          </p>
          {selected.revisionMismatch && (
            <div className="trap-card">
              <h5>Drawing Revision Mismatch ({selected.quote.currentRev} vs matched history {selected.quote.matchedHistoryRev})</h5>
              <p>{selected.quote.historyRevDeltaNote} Estimator must confirm routing before release.</p>
            </div>
          )}
          <div className="draft-box">
            <div className="draft-field">
              <strong>To:</strong>
              {selected.quote.customer} Procurement
            </div>
            <div className="draft-field">
              <strong>Subject:</strong>
              Revised Quote {selected.quote.quoteId} ({selected.quote.currentRev}): $
              {selected.recommendedPriceUSD.toLocaleString()}
            </div>
            <div className="draft-body">
              {`Following updated IMF/BLS commodity indices (${selected.cappedEscalationPct >= 0 ? "+" : ""}${selected.cappedEscalationPct.toFixed(2)}% contract escalation${selected.quote.surchargeCapPct !== null ? `, capped at ${selected.quote.surchargeCapPct}% per customer agreement` : ""})${selected.brakeSlowdownCostUSD > 0 ? ` and updated Press Brake 3 routing cost (+$${selected.brakeSlowdownCostUSD.toLocaleString()})` : ""}, the updated price for ${selected.quote.description} is $${selected.recommendedPriceUSD.toLocaleString()} (rebuilt margin ${selected.rebuiltMarginPct.toFixed(1)}% vs eroded ${selected.currentMarginPct.toFixed(1)}%). Valid for 30 days pending estimator sign-off.`}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Real 2026 Chokepoint Feed · Strait of Hormuz</h3>
              <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                {PORTWATCH_META.source} · {PORTWATCH_META.dailyRecordCount} daily records (
                {PORTWATCH_META.dateRange})
              </div>
            </div>
            <span className="badge fail">-98% transit collapse</span>
          </div>
          <div className="chart-box">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" role="img" aria-label="Strait of Hormuz weekly vessel transits 2026">
              <defs>
                <linearGradient id="hormuzFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b42318" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#b42318" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 50, 100].map((tick) => (
                <g key={tick}>
                  <line
                    x1={36}
                    x2={chartW - 20}
                    y1={yFor(tick)}
                    y2={yFor(tick)}
                    stroke="#dcd6c9"
                    strokeDasharray="3 3"
                  />
                  <text x={30} y={yFor(tick) + 4} textAnchor="end" fontSize="10" fill="#524e46">
                    {tick}
                  </text>
                </g>
              ))}
              <path d={areaPath} fill="url(#hormuzFill)" />
              <path d={linePath} fill="none" stroke="#b42318" strokeWidth="2.2" />
              <text x={38} y={chartH - 8} fontSize="10" fill="#524e46">
                Jan 2026 (74-116/day)
              </text>
              <text x={155} y={24} fontSize="10.5" fontWeight="600" fill="#b42318">
                Mar 1-2 collapse (20 -&gt; 4/day)
              </text>
              <text x={chartW - 20} y={chartH - 8} textAnchor="end" fontSize="10" fill="#524e46">
                Dec 2026 (1-2/day)
              </text>
            </svg>
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--ink-muted)" }}>
            Real AIS transit counts drop from <strong>116 vessels/day (Feb 25)</strong> to{" "}
            <strong>20 (Mar 1)</strong> and <strong>1-4/day through Dec 13, 2026</strong>. In
            LedgerGate, this signal automatically joins against open POs and Tier-2 mill
            certificates (catching Baltic PO-44811&apos;s 80% Gulf origin and computing the exact
            $1,765,000 exposure sum).
          </p>
        </div>
      </div>
    </div>
  );
};
