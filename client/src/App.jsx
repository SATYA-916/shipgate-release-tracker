import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Plus, ShieldAlert } from 'lucide-react';
import { api } from './api/client';
import SummaryStrip from './components/SummaryStrip';
import ReleaseList from './components/ReleaseList';
import ReleaseInspector from './components/ReleaseInspector';
import IncidentList from './components/IncidentList';
import EnvironmentMatrix from './components/EnvironmentMatrix';
import ReleaseModal from './components/ReleaseModal';
import IncidentModal from './components/IncidentModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('releases');
  const [health, setHealth] = useState(null);
  const [summary, setSummary] = useState(null);
  const [matrix, setMatrix] = useState([]);
  const [releases, setReleases] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [incidents, setIncidents] = useState([]);

  const [envFilter, setEnvFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [editingRelease, setEditingRelease] = useState(null);
  const [showIncidentModal, setShowIncidentModal] = useState(false);

  const loadSelectedRelease = useCallback(async (id) => {
    if (!id) {
      setSelectedRelease(null);
      return;
    }
    try {
      const detail = await api.getRelease(id);
      setSelectedRelease(detail);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [healthData, summaryData, matrixData, releaseData, incidentData] = await Promise.all([
        api.getHealth().catch(() => null),
        api.getSummary(),
        api.getMatrix().catch(() => []),
        api.listReleases({
          environment: envFilter,
          status: statusFilter,
          search,
        }),
        api.listIncidents({ search }),
      ]);

      if (healthData) setHealth(healthData);
      setSummary(summaryData);
      setMatrix(matrixData);
      setReleases(releaseData);
      setIncidents(incidentData);

      const nextId =
        releaseData.find((r) => r._id === selectedId)?._id ||
        releaseData[0]?._id ||
        null;
      setSelectedId(nextId);
      await loadSelectedRelease(nextId);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [envFilter, statusFilter, search, selectedId, loadSelectedRelease]);

  useEffect(() => {
    refreshAll();
  }, [envFilter, statusFilter, search]);

  async function handleSelectRelease(id) {
    setSelectedId(id);
    setActiveTab('releases');
    await loadSelectedRelease(id);
  }

  async function handleCreateRelease(payload) {
    const created = await api.createRelease(payload);
    setSelectedId(created._id);
    await refreshAll();
  }

  async function handleEditRelease(payload) {
    await api.updateRelease(editingRelease._id, payload);
    setEditingRelease(null);
    await refreshAll();
  }

  async function handlePromote(id, targetStatus) {
    await api.promoteRelease(id, { targetStatus });
    await refreshAll();
  }

  async function handleToggleCheck(releaseId, itemId, completed) {
    await api.updateChecklistItem(releaseId, itemId, { completed });
    await refreshAll();
  }

  async function handleAddCheck(releaseId, data) {
    await api.addChecklistItem(releaseId, data);
    await refreshAll();
  }

  async function handleDeleteCheck(releaseId, itemId) {
    await api.deleteChecklistItem(releaseId, itemId);
    await refreshAll();
  }

  async function handleDeleteRelease(releaseId) {
    await api.deleteRelease(releaseId);
    setSelectedId(null);
    await refreshAll();
  }

  async function handleCreateIncident(payload) {
    await api.createIncident(payload);
    await refreshAll();
  }

  async function handleUpdateIncidentStatus(id, status) {
    await api.updateIncident(id, { status });
    await refreshAll();
  }

  async function handleAddIncidentNote(id, data) {
    await api.addIncidentNote(id, data);
    await refreshAll();
  }

  async function handleDeleteIncident(id) {
    await api.deleteIncident(id);
    await refreshAll();
  }

  const dbOnline = health?.database === 'connected';

  return (
    <>
      <header className="nav-banner">
        <div className="nav-inner">
          <div className="brand">
            <div className="brand-mark">SG</div>
            <div>
              <h1>
                <span>ShipGate</span>
                <span className={`health-pill ${dbOnline ? '' : 'pending'}`}>
                  <span className="health-dot" />
                  {dbOnline ? 'MongoDB Connected' : 'Connecting API...'}
                </span>
              </h1>
              <p>Release gate policy engine, staging-vs-production matrix &amp; incident triage</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-nav"
              onClick={() => setShowIncidentModal(true)}
            >
              <ShieldAlert size={15} /> Log Incident
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowReleaseModal(true)}
            >
              <Plus size={15} /> New Release
            </button>
          </div>
        </div>
      </header>

      <div className="app-shell">
        <SummaryStrip summary={summary} />

        {summary?.categoryBreakdown?.length > 0 && (
          <div className="panel" style={{ marginBottom: '18px' }}>
            <div className="panel-header">
              <h2>Gate Readiness by Engineering Category</h2>
            </div>
            <div style={{ padding: '14px 18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
              {summary.categoryBreakdown.map((row) => {
                const pct = row.total ? Math.round((row.completed / row.total) * 100) : 0;
                return (
                  <div key={row.category}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 600 }}>
                      <span>{row.category}</span>
                      <span className="mono-tag">{row.completed}/{row.total}</span>
                    </div>
                    <div className="progress-bar" style={{ marginTop: '6px' }}>
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <div className="alert-banner" role="alert">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} /> {error}
            </span>
            <button type="button" className="btn btn-sm" onClick={refreshAll}>
              Retry
            </button>
          </div>
        )}

        <div className="toolbar">
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'releases'}
              className={`tab ${activeTab === 'releases' ? 'active' : ''}`}
              onClick={() => setActiveTab('releases')}
            >
              Release Gates ({releases.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'matrix'}
              className={`tab ${activeTab === 'matrix' ? 'active' : ''}`}
              onClick={() => setActiveTab('matrix')}
            >
              Staging vs Prod Matrix ({matrix.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'incidents'}
              className={`tab ${activeTab === 'incidents' ? 'active' : ''}`}
              onClick={() => setActiveTab('incidents')}
            >
              Incident Triage ({incidents.length})
            </button>
          </div>

          <div className="filters">
            <input
              type="search"
              className="input"
              placeholder="Search service, owner, or version..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {activeTab === 'releases' && (
              <>
                <select
                  aria-label="Filter by environment"
                  className="select"
                  value={envFilter}
                  onChange={(e) => setEnvFilter(e.target.value)}
                >
                  <option value="all">All environments</option>
                  <option value="staging">Staging</option>
                  <option value="production">Production</option>
                </select>
                <select
                  aria-label="Filter by status"
                  className="select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="in_review">In Review</option>
                  <option value="ready">Ready</option>
                  <option value="shipped">Shipped</option>
                  <option value="halted">Halted</option>
                </select>
              </>
            )}
          </div>
        </div>

        {activeTab === 'releases' && (
          <div className="workspace-grid">
            <ReleaseList
              releases={releases}
              selectedId={selectedId}
              onSelect={handleSelectRelease}
              loading={loading}
            />
            <ReleaseInspector
              release={selectedRelease}
              onEdit={(rel) => setEditingRelease(rel)}
              onPromote={handlePromote}
              onToggleCheck={handleToggleCheck}
              onAddCheck={handleAddCheck}
              onDeleteCheck={handleDeleteCheck}
              onDeleteRelease={handleDeleteRelease}
            />
          </div>
        )}

        {activeTab === 'matrix' && (
          <EnvironmentMatrix matrix={matrix} onSelectRelease={handleSelectRelease} />
        )}

        {activeTab === 'incidents' && (
          <IncidentList
            incidents={incidents}
            loading={loading}
            onUpdateStatus={handleUpdateIncidentStatus}
            onAddNote={handleAddIncidentNote}
            onDeleteIncident={handleDeleteIncident}
          />
        )}

        {showReleaseModal && (
          <ReleaseModal
            onClose={() => setShowReleaseModal(false)}
            onSubmit={handleCreateRelease}
          />
        )}
        {editingRelease && (
          <ReleaseModal
            initialRelease={editingRelease}
            onClose={() => setEditingRelease(null)}
            onSubmit={handleEditRelease}
          />
        )}
        {showIncidentModal && (
          <IncidentModal
            releases={releases}
            onClose={() => setShowIncidentModal(false)}
            onSubmit={handleCreateIncident}
          />
        )}
      </div>
    </>
  );
}
