import { useState } from 'react';
import { MessageSquarePlus, Trash2 } from 'lucide-react';

export default function IncidentList({
  incidents,
  loading,
  onUpdateStatus,
  onAddNote,
  onDeleteIncident,
}) {
  const [noteDrafts, setNoteDrafts] = useState({});

  async function handleNoteSubmit(e, incidentId) {
    e.preventDefault();
    const note = (noteDrafts[incidentId] || '').trim();
    if (!note) return;
    await onAddNote(incidentId, { note });
    setNoteDrafts((prev) => ({ ...prev, [incidentId]: '' }));
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Incident Log ({incidents.length})</h2>
      </div>

      {loading ? (
        <div className="empty-state">Loading incidents...</div>
      ) : incidents.length === 0 ? (
        <div className="empty-state">
          No incidents recorded for the current filter.
        </div>
      ) : (
        <div>
          {incidents.map((incident) => (
            <div className="incident-card" key={incident._id}>
              <div className="release-top">
                <div className="service-title">
                  <span className={`badge badge-${incident.severity}`}>{incident.severity}</span>
                  <span style={{ fontWeight: 700, fontSize: '14px' }}>{incident.title}</span>
                  <span className="mono-tag">{incident.serviceName}</span>
                  {incident.releaseId && (
                    <span className="mono-tag">
                      {incident.releaseId.serviceName} {incident.releaseId.version}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <select
                    aria-label={`Status for ${incident.title}`}
                    className="select"
                    value={incident.status}
                    onChange={(e) => onUpdateStatus(incident._id, e.target.value)}
                  >
                    <option value="investigating">Investigating</option>
                    <option value="mitigating">Mitigating</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeleteIncident(incident._id)}
                    aria-label={`Delete ${incident.title}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {incident.impactSummary && (
                <p className="release-summary" style={{ marginBottom: '6px' }}>
                  <strong>Impact:</strong> {incident.impactSummary}
                </p>
              )}
              {incident.rootCause && (
                <p className="release-summary" style={{ margin: '0 0 6px' }}>
                  <strong>Root cause:</strong> {incident.rootCause}
                </p>
              )}
              {incident.mitigation && (
                <p className="release-summary" style={{ margin: '0 0 8px' }}>
                  <strong>Mitigation:</strong> {incident.mitigation}
                </p>
              )}

              {incident.timeline?.length > 0 && (
                <div className="timeline-list">
                  {incident.timeline.map((entry) => (
                    <div className="timeline-note" key={entry._id}>
                      <strong>{entry.author}:</strong> {entry.note}
                    </div>
                  ))}
                </div>
              )}

              <form
                className="inline-form"
                style={{ marginTop: '10px' }}
                onSubmit={(e) => handleNoteSubmit(e, incident._id)}
              >
                <input
                  type="text"
                  className="input"
                  style={{ flex: 1, minWidth: '220px' }}
                  placeholder="Append response update or post-mortem note..."
                  value={noteDrafts[incident._id] || ''}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [incident._id]: e.target.value }))
                  }
                />
                <button
                  type="submit"
                  className="btn btn-sm"
                  disabled={!(noteDrafts[incident._id] || '').trim()}
                >
                  <MessageSquarePlus size={13} /> Add Note
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
