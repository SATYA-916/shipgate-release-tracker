import { useState } from 'react';

export default function IncidentModal({ releases, onClose, onSubmit }) {
  const [form, setForm] = useState({
    title: '',
    serviceName: '',
    severity: 'sev2',
    status: 'investigating',
    releaseId: '',
    owner: '',
    impactSummary: '',
    initialNote: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        serviceName: form.serviceName.trim(),
        owner: form.owner.trim(),
        releaseId: form.releaseId || null,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="incident-modal-title">
      <div className="modal">
        <h3 id="incident-modal-title">Log Incident</h3>
        {error && <div className="alert-banner">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="inc-title">Incident Title *</label>
              <input
                id="inc-title"
                className="input"
                required
                placeholder="e.g. Elevated 5xx rate on /api/checkout"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="inc-service">Service Name *</label>
              <input
                id="inc-service"
                className="input"
                required
                placeholder="e.g. billing-worker"
                value={form.serviceName}
                onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="inc-owner">Incident Owner *</label>
              <input
                id="inc-owner"
                className="input"
                required
                placeholder="e.g. Kabir Sen"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="inc-severity">Severity</label>
              <select
                id="inc-severity"
                className="select"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                <option value="sev1">SEV-1 (Critical)</option>
                <option value="sev2">SEV-2 (High)</option>
                <option value="sev3">SEV-3 (Moderate)</option>
                <option value="sev4">SEV-4 (Low)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="inc-release">Linked Release (optional)</label>
              <select
                id="inc-release"
                className="select"
                value={form.releaseId}
                onChange={(e) => {
                  const chosen = releases.find((r) => r._id === e.target.value);
                  setForm({
                    ...form,
                    releaseId: e.target.value,
                    serviceName: chosen ? chosen.serviceName : form.serviceName,
                  });
                }}
              >
                <option value="">None</option>
                {releases.map((rel) => (
                  <option key={rel._id} value={rel._id}>
                    {rel.serviceName} {rel.version} ({rel.environment})
                  </option>
                ))}
              </select>
            </div>

            <div className="field full">
              <label htmlFor="inc-impact">Impact Summary</label>
              <textarea
                id="inc-impact"
                className="textarea"
                rows={2}
                placeholder="Who or what is affected..."
                value={form.impactSummary}
                onChange={(e) => setForm({ ...form, impactSummary: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="inc-note">Initial Triage Note</label>
              <input
                id="inc-note"
                className="input"
                placeholder="First observation or mitigation action taken..."
                value={form.initialNote}
                onChange={(e) => setForm({ ...form, initialNote: e.target.value })}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Log Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
