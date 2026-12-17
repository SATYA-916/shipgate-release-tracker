import { useState } from 'react';
import { CheckCircle2, Download, Pencil, Plus, ShieldCheck, Trash2, XCircle } from 'lucide-react';

const CATEGORIES = ['Testing', 'Migrations', 'Security', 'Observability', 'Rollback'];

export default function ReleaseInspector({
  release,
  onEdit,
  onPromote,
  onToggleCheck,
  onAddCheck,
  onDeleteCheck,
  onDeleteRelease,
}) {
  const [newLabel, setNewLabel] = useState('');
  const [newCategory, setNewCategory] = useState('Testing');
  const [submitting, setSubmitting] = useState(false);
  const [gateError, setGateError] = useState('');

  if (!release) {
    return (
      <div className="panel">
        <div className="panel-header">
          <h2>Release Gate Inspector</h2>
        </div>
        <div className="empty-state">
          Select a release from the queue to inspect policy checks, rollback runbook, audit trail, and linked incidents.
        </div>
      </div>
    );
  }

  const gate = release.gateEvaluation;

  async function handlePromote(targetStatus) {
    setGateError('');
    try {
      await onPromote(release._id, targetStatus);
    } catch (err) {
      setGateError(err.message);
    }
  }

  function exportSignOff() {
    const lines = [
      `# ShipGate Release Sign-Off: ${release.serviceName} ${release.version}`,
      `- Environment: ${release.environment}`,
      `- Status: ${release.status}`,
      `- Owner: ${release.owner}`,
      `- Readiness Score: ${release.readinessScore}% (${release.completedChecks}/${release.totalChecks})`,
      `- Commit SHA: ${release.commitSha || 'N/A'}`,
      ``,
      `## Automated Policy Checks`,
      ...(gate?.checks || []).map(
        (c) => `- [${c.passed ? 'PASS' : 'BLOCK'}] ${c.name}: ${c.detail}`
      ),
      ``,
      `## Rollback Runbook`,
      release.rollbackPlan || 'None provided',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${release.serviceName}-${release.version}-signoff.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddCheck(e) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setSubmitting(true);
    try {
      await onAddCheck(release._id, {
        label: newLabel.trim(),
        category: newCategory,
        assignee: release.owner,
      });
      setNewLabel('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span>{release.serviceName}</span>
          <span className="mono-tag">{release.version}</span>
          {release.commitSha && <span className="mono-tag">@{release.commitSha}</span>}
        </h2>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button type="button" className="btn btn-sm" onClick={() => onEdit(release)}>
            <Pencil size={13} /> Edit
          </button>
          <button type="button" className="btn btn-sm" onClick={exportSignOff}>
            <Download size={13} /> Sign-Off .MD
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDeleteRelease(release._id)}
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>

      <div className="inspector-body">
        <div className="gate-banner">
          <div>
            <div className="section-label">Gate Promotion Pipeline</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
              {['in_review', 'ready', 'shipped', 'halted'].map((target) => (
                <button
                  key={target}
                  type="button"
                  className={`btn btn-sm ${release.status === target ? 'btn-primary' : ''}`}
                  onClick={() => handlePromote(target)}
                >
                  {target === 'ready' || target === 'shipped' ? <ShieldCheck size={12} /> : null}
                  {target.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="section-label">Readiness</div>
            <div style={{ fontSize: '24px', fontWeight: 700, lineHeight: 1.1 }}>
              {release.readinessScore}%
            </div>
          </div>
        </div>

        {gateError && (
          <div className="alert-banner" style={{ marginBottom: 0 }}>
            {gateError}
          </div>
        )}

        {gate && (
          <div>
            <div className="section-label">
              Automated Gate Policy Checks ({gate.canPromote ? 'Eligible for Promotion' : `${gate.blockerCount} Blocker(s)`})
            </div>
            <div className="checklist">
              {gate.checks.map((chk) => (
                <div
                  key={chk.id}
                  className="callout-box"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    background: chk.passed ? 'var(--ok-bg)' : chk.blocking ? 'var(--danger-bg)' : 'var(--warn-bg)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {chk.passed ? (
                      <CheckCircle2 size={15} color="var(--ok)" />
                    ) : (
                      <XCircle size={15} color={chk.blocking ? 'var(--danger)' : 'var(--warn)'} />
                    )}
                    <div>
                      <strong style={{ fontSize: '12.5px' }}>{chk.name}</strong>
                      <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>{chk.detail}</div>
                    </div>
                  </div>
                  <span className="mono-tag">{chk.passed ? 'PASS' : chk.blocking ? 'BLOCK' : 'WARN'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {release.rollbackPlan && (
          <div>
            <div className="section-label">Rollback Runbook</div>
            <div className="callout-box">{release.rollbackPlan}</div>
          </div>
        )}

        <div>
          <div className="section-label">
            Verification Checks ({release.completedChecks}/{release.totalChecks})
          </div>
          <div className="checklist">
            {release.checklist.map((item) => (
              <div className="check-item" key={item._id}>
                <label className="check-main">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => onToggleCheck(release._id, item._id, !item.completed)}
                  />
                  <div>
                    <div className={`check-label ${item.completed ? 'done' : ''}`}>
                      {item.label}
                    </div>
                    <div className="check-sub">
                      {item.category} · {item.assignee || release.owner}
                    </div>
                  </div>
                </label>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onDeleteCheck(release._id, item._id)}
                  aria-label={`Remove ${item.label}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          <form className="inline-form" style={{ marginTop: '10px' }} onSubmit={handleAddCheck}>
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: '180px' }}
              placeholder="Add verification check..."
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
            />
            <select
              className="select"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button type="submit" className="btn" disabled={submitting || !newLabel.trim()}>
              <Plus size={14} /> Add
            </button>
          </form>
        </div>

        {release.auditLog?.length > 0 && (
          <div>
            <div className="section-label">Server Audit Trail</div>
            <div className="timeline-list">
              {release.auditLog.slice(0, 6).map((entry) => (
                <div className="timeline-note" key={entry._id}>
                  <span className="mono-tag">{entry.action}</span>{' '}
                  <strong>{entry.actor}:</strong> {entry.detail}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
