import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'in_review', label: 'In Review' },
  { value: 'ready', label: 'Ready' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'halted', label: 'Halted' },
];

const CATEGORIES = ['Testing', 'Migrations', 'Security', 'Observability', 'Rollback'];

export default function ReleaseInspector({
  release,
  onStatusChange,
  onToggleCheck,
  onAddCheck,
  onDeleteCheck,
  onDeleteRelease,
}) {
  const [newLabel, setNewLabel] = useState('');
  const [newCategory, setNewCategory] = useState('Testing');
  const [submitting, setSubmitting] = useState(false);

  if (!release) {
    return (
      <div className="panel">
        <div className="panel-header">
          <h2>Release Inspector</h2>
        </div>
        <div className="empty-state">
          Select a release from the queue to inspect its readiness gate, rollback runbook, and linked incidents.
        </div>
      </div>
    );
  }

  const categorySummary = CATEGORIES.map((cat) => {
    const items = release.checklist.filter((i) => i.category === cat);
    const done = items.filter((i) => i.completed).length;
    return { cat, total: items.length, done };
  }).filter((row) => row.total > 0);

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
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={() => onDeleteRelease(release._id)}
          title="Delete release"
        >
          <Trash2 size={13} /> Delete
        </button>
      </div>

      <div className="inspector-body">
        <div className="gate-banner">
          <div>
            <div className="section-label">Release Gate Status</div>
            <select
              aria-label="Release gate status"
              className="select"
              value={release.status}
              onChange={(e) => onStatusChange(release._id, e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="section-label">Readiness Score</div>
            <div style={{ fontSize: '24px', fontWeight: 700, lineHeight: 1.1 }}>
              {release.readinessScore}%
            </div>
          </div>
        </div>

        {categorySummary.length > 0 && (
          <div>
            <div className="section-label">Gate Coverage by Category</div>
            <div className="cat-pills">
              {categorySummary.map((row) => (
                <span
                  key={row.cat}
                  className={`cat-pill ${row.done === row.total ? 'done' : ''}`}
                >
                  {row.cat}: {row.done}/{row.total}
                </span>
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
            Pre-Release Checklist ({release.completedChecks}/{release.totalChecks})
          </div>
          <div className="checklist">
            {release.checklist.length === 0 ? (
              <div className="callout-box" style={{ color: 'var(--ink-muted)' }}>
                No checks added yet. Add verification steps below.
              </div>
            ) : (
              release.checklist.map((item) => (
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
              ))
            )}
          </div>

          <form className="inline-form" style={{ marginTop: '10px' }} onSubmit={handleAddCheck}>
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: '180px' }}
              placeholder="Add readiness check (e.g., Verify canary error budget)"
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

        {release.incidents?.length > 0 && (
          <div>
            <div className="section-label">Linked Incidents ({release.incidents.length})</div>
            <div className="checklist">
              {release.incidents.map((inc) => (
                <div className="callout-box" key={inc._id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <strong>{inc.title}</strong>
                    <span className={`badge badge-${inc.status}`}>{inc.status}</span>
                  </div>
                  {inc.impactSummary && (
                    <div style={{ marginTop: '4px', color: 'var(--ink-muted)', fontSize: '12px' }}>
                      {inc.impactSummary}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
