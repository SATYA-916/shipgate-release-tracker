import { useState } from 'react';

const DEFAULT_CHECKLIST_PRESET = [
  { label: 'Run staging smoke tests', category: 'Testing', completed: false },
  { label: 'Verify rollback procedure and artifact tag', category: 'Rollback', completed: false },
  { label: 'Confirm alert dashboards and error budgets', category: 'Observability', completed: false },
];

export default function ReleaseModal({ initialRelease = null, onClose, onSubmit }) {
  const isEditing = Boolean(initialRelease);
  const [form, setForm] = useState({
    serviceName: initialRelease?.serviceName || '',
    version: initialRelease?.version || '',
    environment: initialRelease?.environment || 'staging',
    status: initialRelease?.status || 'draft',
    owner: initialRelease?.owner || '',
    targetDate: initialRelease?.targetDate
      ? new Date(initialRelease.targetDate).toISOString().slice(0, 16)
      : new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    commitSha: initialRelease?.commitSha || '',
    summary: initialRelease?.summary || '',
    rollbackPlan: initialRelease?.rollbackPlan || '',
    useDefaultChecklist: !isEditing,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        serviceName: form.serviceName.trim(),
        version: form.version.trim(),
        environment: form.environment,
        status: form.status,
        owner: form.owner.trim(),
        targetDate: new Date(form.targetDate).toISOString(),
        commitSha: form.commitSha.trim(),
        summary: form.summary.trim(),
        rollbackPlan: form.rollbackPlan.trim(),
      };
      if (!isEditing) {
        payload.checklist = form.useDefaultChecklist
          ? DEFAULT_CHECKLIST_PRESET.map((item) => ({
              ...item,
              assignee: form.owner.trim() || 'Unassigned',
            }))
          : [];
      }
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="release-modal-title">
      <div className="modal">
        <h3 id="release-modal-title">
          {isEditing ? `Edit ${initialRelease.serviceName} ${initialRelease.version}` : 'Schedule New Release'}
        </h3>
        {error && <div className="alert-banner">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="rel-service">Service Name *</label>
              <input
                id="rel-service"
                className="input"
                required
                placeholder="e.g. search-indexer"
                value={form.serviceName}
                onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="rel-version">Version Tag *</label>
              <input
                id="rel-version"
                className="input"
                required
                placeholder="e.g. v1.8.0"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="rel-env">Environment</label>
              <select
                id="rel-env"
                className="select"
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
              >
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="rel-status">Status</label>
              <select
                id="rel-status"
                className="select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="ready">Ready</option>
                <option value="shipped">Shipped</option>
                <option value="halted">Halted</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="rel-owner">Release Owner *</label>
              <input
                id="rel-owner"
                className="input"
                required
                placeholder="e.g. Satya Sampath"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="rel-date">Target Date *</label>
              <input
                id="rel-date"
                type="datetime-local"
                className="input"
                required
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="rel-sha">Commit SHA (optional)</label>
              <input
                id="rel-sha"
                className="input"
                placeholder="e.g. 7a9f31c"
                value={form.commitSha}
                onChange={(e) => setForm({ ...form, commitSha: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="rel-summary">Change Summary</label>
              <textarea
                id="rel-summary"
                className="textarea"
                rows={2}
                placeholder="Key changes included in this deployment..."
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="rel-rollback">Rollback Plan</label>
              <textarea
                id="rel-rollback"
                className="textarea"
                rows={2}
                placeholder="Steps to revert safely if metrics regress..."
                value={form.rollbackPlan}
                onChange={(e) => setForm({ ...form, rollbackPlan: e.target.value })}
              />
            </div>

            {!isEditing && (
              <div className="field full">
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.useDefaultChecklist}
                    onChange={(e) => setForm({ ...form, useDefaultChecklist: e.target.checked })}
                  />
                  <span>Include standard 3-item readiness checklist</span>
                </label>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Release'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
