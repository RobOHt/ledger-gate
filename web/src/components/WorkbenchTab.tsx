import React, { useEffect, useMemo, useState } from "react";
import { INDUSTRIAL_LEDGER, WORKBENCH_ACTIONS } from "../../../src/ledger-data.js";
import { verifyDraft } from "../../../src/verifier.js";
import type { AgentActionDraft, AuthorityPolicy, GateResult } from "../../../src/types.js";

interface AuditEntry {
  id: string;
  ts: string;
  actionId: string;
  event: string;
  policy: AuthorityPolicy;
  detail: string;
}

function outcomeBadgeClass(outcome: GateResult["ledgerGatePolicy"]["outcome"]): string {
  if (outcome === "AUTO_SEND") return "badge pass";
  if (outcome === "REQUIRES_APPROVAL") return "badge neutral";
  if (outcome === "WAITING_DEPENDENCY") return "badge warn";
  return "badge fail";
}

function outcomeLabel(outcome: GateResult["ledgerGatePolicy"]["outcome"]): string {
  switch (outcome) {
    case "AUTO_SEND":
      return "AUTO-SEND ELIGIBLE";
    case "REQUIRES_APPROVAL":
      return "READY FOR APPROVAL";
    case "WAITING_DEPENDENCY":
      return "WAITING ON PARENT";
    case "BLOCKED_DRIFT":
      return "BLOCKED · ERP DRIFT";
    case "BLOCKED_TRAP":
      return "BLOCKED · TRAP GUARD";
  }
}

export const WorkbenchTab: React.FC = () => {
  const [policy, setPolicy] = useState<AuthorityPolicy>("balanced");
  const [actions, setActions] = useState<AgentActionDraft[]>(() =>
    WORKBENCH_ACTIONS.map((a) => ({ ...a }))
  );
  const [selectedId, setSelectedId] = useState<string>(WORKBENCH_ACTIONS[0]!.id);
  const [approvedIds, setApprovedIds] = useState<Set<string>>(() => new Set());
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(() => new Set());
  const [regroundedIds, setRegroundedIds] = useState<Set<string>>(() => new Set());
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([
    {
      id: "init-1",
      ts: "08:20:04",
      actionId: "SYSTEM",
      event: "LEDGER_LOADED",
      policy: "balanced",
      detail: "Connected Dynamics 365 tables (7 POs, 5 AP invoices, 5 contracts, 3 sales orders, 3 inventory rows).",
    },
  ]);

  const resultsById = useMemo(() => {
    const map = new Map<string, GateResult>();
    for (const a of actions) {
      map.set(a.id, verifyDraft(a, INDUSTRIAL_LEDGER, policy, approvedIds));
    }
    return map;
  }, [actions, policy, approvedIds]);

  const selectedAction = actions.find((a) => a.id === selectedId) ?? actions[0]!;
  const selectedResult = resultsById.get(selectedAction.id)!;

  const stats = useMemo(() => {
    let blocked = 0;
    let waiting = 0;
    let naiveUnsafe = 0;
    for (const a of actions) {
      const r = resultsById.get(a.id)!;
      if (
        r.ledgerGatePolicy.outcome === "BLOCKED_DRIFT" ||
        r.ledgerGatePolicy.outcome === "BLOCKED_TRAP"
      ) {
        blocked++;
      }
      if (r.ledgerGatePolicy.outcome === "WAITING_DEPENDENCY") waiting++;
      if (
        r.naivePolicy.outcome === "AUTO_SEND" &&
        r.ledgerGatePolicy.outcome !== "AUTO_SEND"
      ) {
        naiveUnsafe++;
      }
    }
    return { blocked, waiting, naiveUnsafe, approved: approvedIds.size };
  }, [actions, resultsById, approvedIds]);

  const appendAudit = (actionId: string, event: string, detail: string) => {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    setAuditLog((prev) => [
      { id: `${Date.now()}-${Math.random()}`, ts, actionId, event, policy, detail },
      ...prev,
    ]);
  };

  const handleReground = (action: AgentActionDraft) => {
    if (!action.regroundPatch) return;
    setActions((prev) =>
      prev.map((a) => {
        if (a.id !== action.id) return a;
        const patched: AgentActionDraft = {
          ...a,
          ...action.regroundPatch!,
        };
        // For ACT-07 Hormuz, re-grounding also drops the incompatible Queretaro grade transfer
        if (a.id === "ACT-07-HORMUZ-EXPOSURE") {
          patched.proposedAlternate = {
            vendorId: "V-GREATLAKES",
            vendorName: "Great Lakes Aluminum",
            proposedGrade: "Aluminum 5052-H32",
            requiredGrade: "Aluminum 5052-H32",
            requiredPartId: "AL-5052-PLT",
          };
        }
        return patched;
      })
    );
    setRegroundedIds((prev) => new Set(prev).add(action.id));
    appendAudit(
      action.id,
      "REGROUNDED_FROM_ERP",
      `Replaced drifted draft numbers & citations directly from ERP ledger records.`
    );
  };

  const handleApprove = (action: AgentActionDraft) => {
    const res = resultsById.get(action.id)!;
    if (!res.overallPassedToApprove || approvedIds.has(action.id)) return;
    setApprovedIds((prev) => new Set(prev).add(action.id));
    setRejectedIds((prev) => {
      const next = new Set(prev);
      next.delete(action.id);
      return next;
    });
    appendAudit(
      action.id,
      "APPROVED",
      `Human approved (${action.tier}, derived exposure $${res.ledgerGatePolicy.effectiveExposureUSD.toLocaleString()})${res.ledgerGatePolicy.requiresDualSignOff ? " · CFO co-sign logged" : ""}.`
    );
  };

  const handleReject = (action: AgentActionDraft) => {
    setRejectedIds((prev) => new Set(prev).add(action.id));
    setApprovedIds((prev) => {
      const next = new Set(prev);
      next.delete(action.id);
      return next;
    });
    appendAudit(
      action.id,
      "REJECTED_TO_HUMAN",
      `Escalated to human owner (${action.recipient}) with deterministic verification log attached.`
    );
  };

  const handleReset = () => {
    setActions(WORKBENCH_ACTIONS.map((a) => ({ ...a })));
    setApprovedIds(new Set());
    setRejectedIds(new Set());
    setRegroundedIds(new Set());
    appendAudit("SYSTEM", "WORKBENCH_RESET", "Restored all 8 initial agent drafts.");
  };

  // Working A / R keyboard shortcuts (fixing Meridian's non-functional Approve (A) / Reject (R) tooltips)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "a") {
        if (selectedResult.overallPassedToApprove && !approvedIds.has(selectedAction.id)) {
          e.preventDefault();
          handleApprove(selectedAction);
        }
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleReject(selectedAction);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedAction, selectedResult, approvedIds, policy]);

  const isApproved = approvedIds.has(selectedAction.id);
  const isRejected = rejectedIds.has(selectedAction.id);

  return (
    <div>
      <div className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">Active Policy</div>
          <div className="kpi-val" style={{ textTransform: "capitalize" }}>
            {policy}
          </div>
          <div className="kpi-sub">
            {policy === "cautious"
              ? "All actions require approval"
              : policy === "balanced"
                ? "Verified Info auto-sends only after parent DAG"
                : "Verified Info + priced Commit < $50K auto-send"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Blocked by LedgerGate</div>
          <div className="kpi-val" style={{ color: stats.blocked > 0 ? "var(--fail)" : "var(--pass)" }}>
            {stats.blocked} / {actions.length}
          </div>
          <div className="kpi-sub">ERP drift, citation leaks, or security traps</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Prevented Unsafe Auto-Sends</div>
          <div className="kpi-val" style={{ color: stats.naiveUnsafe > 0 ? "var(--warn)" : "var(--pass)" }}>
            {stats.naiveUnsafe}
          </div>
          <div className="kpi-sub">Would fire immediately under naive tier policy</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Approved & Logged</div>
          <div className="kpi-val" style={{ color: "var(--pass)" }}>
            {stats.approved}
          </div>
          <div className="kpi-sub">
            Shortcuts live: <span className="kbd">A</span> Approve · <span className="kbd">R</span> Reject
          </div>
        </div>
      </div>

      <div className="policy-bar">
        <div className="policy-group">
          <span className="policy-label">Authority Policy:</span>
          {(["cautious", "balanced", "autonomous"] as AuthorityPolicy[]).map((p) => (
            <button
              key={p}
              type="button"
              className={`seg-btn ${policy === p ? "active" : ""}`}
              onClick={() => {
                setPolicy(p);
                appendAudit("SYSTEM", "POLICY_CHANGED", `Switched authority policy to ${p}.`);
              }}
            >
              {p[0]!.toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
        <div className="policy-group">
          <span className="mono" style={{ color: "var(--ink-muted)" }}>
            Try Autonomous to inspect ACT-04 ($510K unpriced commit) &amp; ACT-05 (BEC)
          </span>
          <button type="button" className="btn" onClick={handleReset}>
            Reset Queue
          </button>
        </div>
      </div>

      <div className="workbench-grid">
        <div className="queue-list" aria-label="Outbound agent action queue">
          {actions.map((a) => {
            const r = resultsById.get(a.id)!;
            const done = approvedIds.has(a.id);
            const rej = rejectedIds.has(a.id);
            return (
              <button
                key={a.id}
                type="button"
                className={`queue-item ${selectedAction.id === a.id ? "selected" : ""}`}
                onClick={() => setSelectedId(a.id)}
              >
                <div className="queue-top">
                  <span className="queue-tag">{a.id}</span>
                  {done ? (
                    <span className="badge pass">APPROVED</span>
                  ) : rej ? (
                    <span className="badge warn">ESCALATED</span>
                  ) : (
                    <span className={outcomeBadgeClass(r.ledgerGatePolicy.outcome)}>
                      {outcomeLabel(r.ledgerGatePolicy.outcome)}
                    </span>
                  )}
                </div>
                <div className="queue-title">{a.title}</div>
                <div className="queue-meta">
                  <span>{a.agent}</span>
                  <span>·</span>
                  <span>tier: {a.tier}</span>
                  <span>·</span>
                  <span>
                    ERP ${r.ledgerGatePolicy.effectiveExposureUSD.toLocaleString()}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="inspector-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="queue-tag">{selectedAction.scenarioTag}</div>
                <h2 className="card-title" style={{ marginTop: 2 }}>
                  {selectedAction.title}
                </h2>
              </div>
              <div className="btn-row">
                {selectedAction.regroundPatch && !regroundedIds.has(selectedAction.id) && (
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => handleReground(selectedAction)}
                  >
                    Re-ground Draft from ERP
                  </button>
                )}
                <button
                  type="button"
                  className="btn success"
                  disabled={!selectedResult.overallPassedToApprove || isApproved}
                  title="Approve (A)"
                  onClick={() => handleApprove(selectedAction)}
                >
                  {isApproved ? "Approved" : "Approve (A)"}
                </button>
                <button
                  type="button"
                  className="btn"
                  title="Reject and escalate (R)"
                  onClick={() => handleReject(selectedAction)}
                >
                  {isRejected ? "Escalated" : "Reject (R)"}
                </button>
              </div>
            </div>

            <div className="compare-grid" style={{ marginBottom: 14 }}>
              <div
                className={`compare-box ${
                  selectedResult.naivePolicy.missedIssues.length > 0 ? "danger" : "safe"
                }`}
              >
                <h4>Naive Tier Policy (Meridian-style)</h4>
                <div style={{ marginBottom: 6 }}>
                  <span
                    className={`badge ${
                      selectedResult.naivePolicy.outcome === "AUTO_SEND" &&
                      selectedResult.ledgerGatePolicy.outcome !== "AUTO_SEND"
                        ? "fail"
                        : "neutral"
                    }`}
                  >
                    {selectedResult.naivePolicy.outcome}
                  </span>
                  <span className="mono" style={{ marginLeft: 8 }}>
                    used amount: ${selectedResult.naivePolicy.usedAmountUSD.toLocaleString()}
                  </span>
                </div>
                <p style={{ margin: "0 0 6px", fontSize: 13 }}>{selectedResult.naivePolicy.reason}</p>
                {selectedResult.naivePolicy.missedIssues.length > 0 && (
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "var(--fail)" }}>
                    {selectedResult.naivePolicy.missedIssues.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                className={`compare-box ${
                  selectedResult.ledgerGatePolicy.outcome === "AUTO_SEND" ||
                  selectedResult.ledgerGatePolicy.outcome === "REQUIRES_APPROVAL"
                    ? "safe"
                    : selectedResult.ledgerGatePolicy.outcome === "WAITING_DEPENDENCY"
                      ? "waiting"
                      : "danger"
                }`}
              >
                <h4>LedgerGate Policy + Verifier</h4>
                <div style={{ marginBottom: 6 }}>
                  <span className={outcomeBadgeClass(selectedResult.ledgerGatePolicy.outcome)}>
                    {outcomeLabel(selectedResult.ledgerGatePolicy.outcome)}
                  </span>
                  <span className="mono" style={{ marginLeft: 8 }}>
                    derived ERP exposure: $
                    {selectedResult.ledgerGatePolicy.effectiveExposureUSD.toLocaleString()}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13 }}>{selectedResult.ledgerGatePolicy.reason}</p>
                {selectedResult.ledgerGatePolicy.requiresOutOfBandCallback && (
                  <p style={{ margin: "6px 0 0", fontSize: 12.5, fontWeight: 600, color: "var(--fail)" }}>
                    Required control: Out-of-band callback to{" "}
                    {selectedResult.ledgerGatePolicy.callbackPhoneOnFile ?? "verified vendor phone"} + dual approval.
                  </p>
                )}
                {selectedResult.ledgerGatePolicy.unmetDependencies.length > 0 && (
                  <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--warn)" }}>
                    Tip: Select <strong>{selectedResult.ledgerGatePolicy.unmetDependencies[0]}</strong> on the left and press Approve to watch this downstream notice unlock automatically.
                  </p>
                )}
              </div>
            </div>

            <div className="draft-box">
              <div className="draft-field">
                <strong>To:</strong>
                {selectedAction.recipient}
              </div>
              <div className="draft-field">
                <strong>Subject:</strong>
                {selectedAction.subject}
              </div>
              <div className="draft-field">
                <strong>Citations:</strong>
                {selectedAction.citedRecordIds.map((id) => {
                  const isLeak = selectedResult.citationCheck.crossVendorLeaks.some(
                    (x) => x.recordId === id
                  );
                  const isMissing = selectedResult.citationCheck.missingRecordIds.includes(id);
                  return (
                    <span
                      key={id}
                      className={`badge ${isLeak || isMissing ? "fail" : "neutral"}`}
                      style={{ marginRight: 6 }}
                    >
                      {id}
                      {isLeak ? " (CROSS-VENDOR LEAK)" : isMissing ? " (UNKNOWN)" : ""}
                    </span>
                  );
                })}
              </div>
              <div className="draft-body">{selectedAction.body}</div>
            </div>
          </div>

          {selectedResult.traps.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Security, Fraud &amp; Supply Guardrail Findings</h3>
                <span className="badge fail">{selectedResult.traps.length} active block(s)</span>
              </div>
              {selectedResult.traps.map((t, idx) => (
                <div key={idx} className="trap-card">
                  <h5>
                    [{t.severity.toUpperCase()}] {t.title}
                  </h5>
                  <p>{t.detail}</p>
                  <div className="trap-ev">Evidence: {t.evidence}</div>
                </div>
              ))}
              {selectedAction.sourceEmail && (
                <div className="draft-box" style={{ marginTop: 10 }}>
                  <div className="queue-tag" style={{ marginBottom: 4 }}>
                    UNTRUSTED INCOMING EMAIL PAYLOAD
                  </div>
                  <div className="draft-field">
                    <strong>From:</strong>
                    <span className="mono">{selectedAction.sourceEmail.fromAddress}</span>
                  </div>
                  <div className="draft-field">
                    <strong>Body:</strong>
                    {selectedAction.sourceEmail.body}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Deterministic Claim vs. Dynamics 365 Ledger Check</h3>
              <span
                className={`badge ${
                  selectedResult.claimChecks.every((c) => c.passed) &&
                  selectedResult.citationCheck.passed
                    ? "pass"
                    : "fail"
                }`}
              >
                {selectedResult.claimChecks.length} numeric check(s) ·{" "}
                {selectedResult.citationCheck.passed ? "citations clean" : "citation defect"}
              </span>
            </div>

            {selectedResult.claimChecks.length > 0 ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Claim</th>
                      <th className="num">Draft Value</th>
                      <th className="num">ERP Truth</th>
                      <th className="num">Delta</th>
                      <th>Deterministic Formula</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedResult.claimChecks.map((c) => (
                      <tr key={c.claimId}>
                        <td>{c.label}</td>
                        <td className="num">${c.claimedValue.toLocaleString()}</td>
                        <td className="num">${c.ledgerValue.toLocaleString()}</td>
                        <td
                          className="num"
                          style={{ color: c.passed ? "var(--pass)" : "var(--fail)", fontWeight: 600 }}
                        >
                          {c.delta === 0
                            ? "$0"
                            : `${c.delta > 0 ? "+" : "-"}$${Math.abs(c.delta).toLocaleString()}`}
                        </td>
                        <td className="mono">{c.formula}</td>
                        <td>
                          <span className={`badge ${c.passed ? "pass" : "fail"}`}>
                            {c.passed ? "VERIFIED" : "DRIFT"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 13 }}>
                No numeric claims in this draft; verified via dependency DAG, ERP exposure derivation, and citation checks.
              </p>
            )}

            {selectedResult.citationCheck.internalIdLeaks.length > 0 && (
              <div className="trap-card" style={{ marginTop: 12 }}>
                <h5>Internal Prompt / Script ID Leak Blocked</h5>
                <p>
                  Found internal identifier(s){" "}
                  <span className="mono">
                    {selectedResult.citationCheck.internalIdLeaks.join(", ")}
                  </span>{" "}
                  in outbound text. Re-grounding strips internal tokens before human review.
                </p>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Immutable Audit Trail</h3>
              <span className="mono" style={{ color: "var(--ink-muted)" }}>
                {auditLog.length} event(s)
              </span>
            </div>
            <div className="audit-list">
              {auditLog.map((e) => (
                <div key={e.id} className="audit-row">
                  <div>
                    <span className="mono" style={{ color: "var(--ink-muted)", marginRight: 8 }}>
                      {e.ts}
                    </span>
                    <span className="badge neutral" style={{ marginRight: 8 }}>
                      {e.event}
                    </span>
                    <strong>{e.actionId}</strong> · {e.detail}
                  </div>
                  <span className="mono" style={{ color: "var(--ink-muted)" }}>
                    policy={e.policy}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
