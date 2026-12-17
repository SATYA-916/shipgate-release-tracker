export const sampleReleases = [
  {
    serviceName: 'auth-gateway',
    version: 'v2.14.0',
    environment: 'production',
    status: 'in_review',
    owner: 'Ananya Rao',
    targetDate: new Date(Date.now() + 1000 * 60 * 60 * 20),
    commitSha: '9c41e82',
    summary:
      'Rotates JWT signing keys to EdDSA with a 48-hour dual-verification window and tightens rate limiting on /oauth/token.',
    rollbackPlan:
      'Toggle AUTH_DUAL_VERIFY_LEGACY=true in parameter store and redeploy v2.13.4 container digest.',
    checklist: [
      {
        label: 'Verify backward compatibility with v2.13 session tokens in staging',
        category: 'Testing',
        completed: true,
        assignee: 'Ananya Rao',
      },
      {
        label: 'Confirm JWKS cache TTL is 5 minutes across edge POPs',
        category: 'Security',
        completed: true,
        assignee: 'Rohan Mehta',
      },
      {
        label: 'Add p99 token-verify latency panel to Auth Grafana board',
        category: 'Observability',
        completed: true,
        assignee: 'Ananya Rao',
      },
      {
        label: 'Dry-run key rotation rollback script against staging cluster',
        category: 'Rollback',
        completed: false,
        assignee: 'Devika Nair',
      },
    ],
  },
  {
    serviceName: 'billing-worker',
    version: 'v1.9.3',
    environment: 'production',
    status: 'halted',
    owner: 'Kabir Sen',
    targetDate: new Date(Date.now() + 1000 * 60 * 60 * 48),
    commitSha: '4f09b11',
    summary:
      'Adds idempotent webhook retries for usage-based invoice sync and indexes invoice_events(org_id, created_at).',
    rollbackPlan:
      'Pause worker queue consumers, revert deployment to v1.9.2, and keep additive index intact.',
    checklist: [
      {
        label: 'Run CONCURRENTLY index migration during off-peak window',
        category: 'Migrations',
        completed: true,
        assignee: 'Kabir Sen',
      },
      {
        label: 'Verify Stripe signature replay guard under burst load',
        category: 'Security',
        completed: true,
        assignee: 'Kabir Sen',
      },
      {
        label: 'Resolve staging dead-letter queue spike on partial refunds',
        category: 'Testing',
        completed: false,
        assignee: 'Meera Iyer',
      },
      {
        label: 'Configure PagerDuty alert on DLQ depth > 25',
        category: 'Observability',
        completed: false,
        assignee: 'Meera Iyer',
      },
    ],
  },
  {
    serviceName: 'web-console',
    version: 'v4.2.0',
    environment: 'staging',
    status: 'ready',
    owner: 'Meera Iyer',
    targetDate: new Date(Date.now() + 1000 * 60 * 60 * 6),
    commitSha: 'e71a20d',
    summary:
      'Ships workspace audit-log CSV export and keyboard navigation fixes for the repository switcher.',
    rollbackPlan:
      'Invalidate CDN distribution and repoint CloudFront alias to previous immutable S3 build artifact.',
    checklist: [
      {
        label: 'Pass Playwright accessibility and keyboard focus smoke suite',
        category: 'Testing',
        completed: true,
        assignee: 'Meera Iyer',
      },
      {
        label: 'Verify Content-Security-Policy headers allow CSV blob download',
        category: 'Security',
        completed: true,
        assignee: 'Rohan Mehta',
      },
      {
        label: 'Confirm Sentry source maps uploaded for build e71a20d',
        category: 'Observability',
        completed: true,
        assignee: 'Meera Iyer',
      },
    ],
  },
  {
    serviceName: 'telemetry-ingest',
    version: 'v3.0.1',
    environment: 'staging',
    status: 'shipped',
    owner: 'Devika Nair',
    targetDate: new Date(Date.now() - 1000 * 60 * 60 * 14),
    commitSha: '1b83c55',
    summary:
      'Reduces batch flush interval from 5s to 2s and drops malformed trace attributes before ClickHouse write.',
    rollbackPlan:
      'Helm rollback telemetry-ingest to revision 41.',
    checklist: [
      {
        label: 'Validate zero dropped valid spans in 30-min soak test',
        category: 'Testing',
        completed: true,
        assignee: 'Devika Nair',
      },
      {
        label: 'Confirm ClickHouse insert CPU stays below 45%',
        category: 'Observability',
        completed: true,
        assignee: 'Devika Nair',
      },
      {
        label: 'Tag release image and verify Helm rollback revision',
        category: 'Rollback',
        completed: true,
        assignee: 'Kabir Sen',
      },
    ],
  },
];

export function buildSampleIncidents(releases) {
  const billing = releases.find((r) => r.serviceName === 'billing-worker');
  const auth = releases.find((r) => r.serviceName === 'auth-gateway');
  const telemetry = releases.find((r) => r.serviceName === 'telemetry-ingest');

  return [
    {
      title: 'Partial refund webhook retries exhausting billing-worker DLQ',
      serviceName: 'billing-worker',
      severity: 'sev2',
      status: 'investigating',
      releaseId: billing ? billing._id : null,
      owner: 'Kabir Sen',
      impactSummary:
        'Staging refund events enter DLQ after 3 attempts when credit_note_id is null on legacy invoices.',
      rootCause: 'Idempotency key builder assumes credit_note_id is always populated.',
      mitigation: 'Production release halted until fallback key uses invoice_id + event_id.',
      timeline: [
        {
          author: 'Kabir Sen',
          note: 'Spotted 18 messages in staging DLQ during soak test; halted v1.9.3 production promotion.',
        },
        {
          author: 'Meera Iyer',
          note: 'Reproduced locally with legacy fixture invoice_0441; preparing schema guard.',
        },
      ],
    },
    {
      title: 'Elevated p95 latency on /oauth/token during JWKS refresh',
      serviceName: 'auth-gateway',
      severity: 'sev3',
      status: 'mitigating',
      releaseId: auth ? auth._id : null,
      owner: 'Ananya Rao',
      impactSummary:
        'Token exchange p95 jumped from 34ms to 190ms for 40 seconds after key cache expiry in staging.',
      rootCause: 'Concurrent incoming requests stampede upstream key store on cache miss.',
      mitigation: 'Adding singleflight request coalescing around JWKS fetch.',
      timeline: [
        {
          author: 'Ananya Rao',
          note: 'Observed latency blip in Grafana staging dashboard after forced key rotation.',
        },
      ],
    },
    {
      title: 'Transient ClickHouse batch timeout under 2s flush cadence',
      serviceName: 'telemetry-ingest',
      severity: 'sev4',
      status: 'resolved',
      releaseId: telemetry ? telemetry._id : null,
      owner: 'Devika Nair',
      impactSummary: 'Three staging ingest pods logged write retries during schema compaction.',
      rootCause: 'Connection pool idle timeout (10s) conflicted with ClickHouse keep-alive.',
      mitigation: 'Aligned pool keep-alive to 30s and verified clean 2-hour soak run.',
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
      timeline: [
        {
          author: 'Devika Nair',
          note: 'Adjusted keep-alive config and confirmed zero retry warnings over 2 hours.',
        },
      ],
    },
  ];
}
