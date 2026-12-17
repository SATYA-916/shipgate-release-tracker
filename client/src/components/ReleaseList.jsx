import { AlertTriangle, Calendar, User } from 'lucide-react';

function formatStatus(status) {
  return status.replace('_', ' ');
}

function formatDate(dateString) {
  if (!dateString) return 'No date';
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ReleaseList({ releases, selectedId, onSelect, loading }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Release Queue ({releases.length})</h2>
      </div>

      {loading ? (
        <div className="empty-state">Loading releases...</div>
      ) : releases.length === 0 ? (
        <div className="empty-state">
          No releases match the current filters. Create a release to start tracking readiness.
        </div>
      ) : (
        <div>
          {releases.map((release) => (
            <div
              key={release._id}
              className={`release-row ${selectedId === release._id ? 'selected' : ''}`}
              onClick={() => onSelect(release._id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(release._id);
                }
              }}
            >
              <div className="release-top">
                <div className="service-title">
                  <span className="service-name">{release.serviceName}</span>
                  <span className="mono-tag">{release.version}</span>
                  <span className={`badge badge-${release.environment}`}>
                    {release.environment}
                  </span>
                </div>
                <span className={`badge badge-${release.status}`}>
                  {formatStatus(release.status)}
                </span>
              </div>

              {release.summary && <p className="release-summary">{release.summary}</p>}

              <div className="release-meta">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <User size={12} /> {release.owner}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} /> {formatDate(release.targetDate)}
                  </span>
                  {release.openIncidentCount > 0 && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: 'var(--danger)',
                        fontWeight: 600,
                      }}
                    >
                      <AlertTriangle size={12} /> {release.openIncidentCount} open incident
                    </span>
                  )}
                </div>

                <div className="progress-wrap">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${release.readinessScore || 0}%` }}
                    />
                  </div>
                  <span className="mono-tag">
                    {release.completedChecks}/{release.totalChecks}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
