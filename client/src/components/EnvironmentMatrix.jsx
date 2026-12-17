export default function EnvironmentMatrix({ matrix, onSelectRelease }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Service Environment Matrix (Staging vs Production)</h2>
      </div>
      {matrix.length === 0 ? (
        <div className="empty-state">No services tracked yet.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: 'var(--surface-muted)', textAlign: 'left' }}>
                <th style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>Service</th>
                <th style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>Staging</th>
                <th style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>Production</th>
              </tr>
            </thead>
            <tbody>
              {matrix.map((row) => (
                <tr key={row.serviceName} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 700 }}>{row.serviceName}</td>
                  {['staging', 'production'].map((env) => {
                    const cell = row[env];
                    if (!cell) {
                      return (
                        <td key={env} style={{ padding: '14px 16px', color: 'var(--ink-faint)' }}>
                          No active deployment
                        </td>
                      );
                    }
                    return (
                      <td key={env} style={{ padding: '14px 16px' }}>
                        <button
                          type="button"
                          onClick={() => onSelectRelease(cell._id)}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            background: 'var(--surface)',
                            padding: '8px 12px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            width: '100%',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span className="mono-tag">{cell.version}</span>
                            <span className={`badge badge-${cell.status}`}>{cell.status.replace('_', ' ')}</span>
                          </div>
                          <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--ink-muted)' }}>
                            Readiness: <strong>{cell.readinessScore}%</strong> · {cell.owner}
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
