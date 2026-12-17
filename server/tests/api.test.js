import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import Release from '../src/models/Release.js';
import Incident from '../src/models/Incident.js';

const app = createApp();

beforeAll(async () => {
  await connectDatabase({ useInMemory: true });
}, 120000);

afterAll(async () => {
  await disconnectDatabase();
});

beforeEach(async () => {
  await Incident.deleteMany({});
  await Release.deleteMany({});
});

describe('ShipGate API', () => {
  it('returns healthy status from /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('creates a release, computes readiness score, and toggles checklist items', async () => {
    const createRes = await request(app)
      .post('/api/releases')
      .send({
        serviceName: 'checkout-api',
        version: 'v3.1.0',
        environment: 'production',
        status: 'in_review',
        owner: 'Sana Kapoor',
        targetDate: '2026-12-20T10:00:00.000Z',
        summary: 'Adds idempotency keys on payment capture.',
        checklist: [
          { label: 'Run migration', category: 'Migrations', completed: true },
          { label: 'Verify alert rules', category: 'Observability', completed: false },
        ],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.readinessScore).toBe(50);

    const releaseId = createRes.body._id;
    const secondItemId = createRes.body.checklist[1]._id;

    const toggleRes = await request(app)
      .patch(`/api/releases/${releaseId}/checklist/${secondItemId}`)
      .send({ completed: true });

    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.readinessScore).toBe(100);
    expect(toggleRes.body.completedChecks).toBe(2);
  });

  it('links incidents to releases, updates summary counts, and handles resolution', async () => {
    const releaseRes = await request(app)
      .post('/api/releases')
      .send({
        serviceName: 'edge-proxy',
        version: 'v1.4.2',
        environment: 'staging',
        status: 'halted',
        owner: 'Arjun Patel',
        targetDate: '2026-12-19T14:00:00.000Z',
      });

    const releaseId = releaseRes.body._id;

    const incidentRes = await request(app)
      .post('/api/incidents')
      .send({
        title: '502 errors on websocket upgrade',
        serviceName: 'edge-proxy',
        severity: 'sev2',
        status: 'investigating',
        releaseId,
        owner: 'Arjun Patel',
        initialNote: 'Reproduced on staging canary pod.',
      });

    expect(incidentRes.status).toBe(201);
    expect(incidentRes.body.timeline).toHaveLength(1);

    const summaryRes = await request(app).get('/api/releases/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.halted).toBe(1);
    expect(summaryRes.body.activeIncidents).toBe(1);

    const resolveRes = await request(app)
      .patch(`/api/incidents/${incidentRes.body._id}`)
      .send({ status: 'resolved', rootCause: 'Missing proxy_set_header Connection upgrade.' });

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.status).toBe('resolved');
    expect(resolveRes.body.resolvedAt).toBeTruthy();
  });

  it('rejects invalid input and malformed ObjectIds cleanly', async () => {
    const badRelease = await request(app)
      .post('/api/releases')
      .send({ serviceName: 'broken', targetDate: 'not-a-date' });
    expect(badRelease.status).toBe(400);

    const badId = await request(app).get('/api/releases/not-an-object-id');
    expect(badId.status).toBe(400);

    const missing = await request(app).get('/api/releases/507f1f77bcf86cd799439011');
    expect(missing.status).toBe(404);
  });
});
