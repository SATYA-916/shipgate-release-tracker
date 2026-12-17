/**
 * Evaluate automated deployment gate policies for a release and its linked incidents.
 */
export function evaluateReleaseGate(release, linkedIncidents = []) {
  const checklist = Array.isArray(release.checklist) ? release.checklist : [];
  const total = checklist.length;
  const completed = checklist.filter((item) => item.completed).length;
  const score = total > 0 ? Math.round((completed / total) * 100) : 0;

  const openBlockingIncidents = linkedIncidents.filter(
    (inc) => inc.status !== 'resolved' && ['sev1', 'sev2'].includes(inc.severity)
  );
  const openMinorIncidents = linkedIncidents.filter(
    (inc) => inc.status !== 'resolved' && ['sev3', 'sev4'].includes(inc.severity)
  );

  const hasRollbackPlan = Boolean(release.rollbackPlan && release.rollbackPlan.trim().length >= 15);
  const hasCommitSha = Boolean(release.commitSha && release.commitSha.trim().length >= 5);

  const checks = [
    {
      id: 'checklist_complete',
      name: 'Pre-Release Checklist',
      passed: total > 0 && score === 100,
      blocking: true,
      detail:
        total === 0
          ? 'No readiness checks defined yet'
          : `${completed}/${total} checks verified (${score}%)`,
    },
    {
      id: 'no_blocking_incidents',
      name: 'No Open SEV-1 / SEV-2 Incidents',
      passed: openBlockingIncidents.length === 0,
      blocking: true,
      detail:
        openBlockingIncidents.length === 0
          ? openMinorIncidents.length > 0
            ? `Clear of SEV-1/2 (${openMinorIncidents.length} minor SEV-3/4 open)`
            : 'Zero open blocking incidents'
          : `${openBlockingIncidents.length} active SEV-1/2 incident(s) blocking promotion`,
    },
    {
      id: 'rollback_runbook',
      name: 'Rollback Runbook Present',
      passed: hasRollbackPlan,
      blocking: true,
      detail: hasRollbackPlan
        ? 'Rollback procedure documented'
        : 'Rollback runbook must be at least 15 characters',
    },
    {
      id: 'commit_sha',
      name: 'Commit SHA Traceability',
      passed: hasCommitSha,
      blocking: false,
      detail: hasCommitSha
        ? `Pinned to commit ${release.commitSha}`
        : 'Recommended: pin a commit SHA before production ship',
    },
  ];

  const blockers = checks.filter((c) => c.blocking && !c.passed);
  return {
    canPromote: blockers.length === 0,
    blockerCount: blockers.length,
    checks,
  };
}
