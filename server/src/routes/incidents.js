import { Router } from 'express';
import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import Release from '../models/Release.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

function assertValidId(id, label = 'incident') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} id`, 400);
  }
}

/**
 * GET /api/incidents
 * List incidents with optional status, severity, and search filtering.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, severity, search } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }
    if (severity && severity !== 'all') {
      query.severity = severity;
    }
    if (search && search.trim()) {
      const pattern = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: pattern },
        { serviceName: pattern },
        { owner: pattern },
        { rootCause: pattern },
      ];
    }

    const incidents = await Incident.find(query)
      .populate('releaseId', 'serviceName version environment status')
      .sort({ createdAt: -1 });

    res.json(incidents);
  })
);

/**
 * POST /api/incidents
 * Log a new incident, optionally linking it to a release.
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const {
      title,
      serviceName,
      severity,
      status,
      releaseId,
      owner,
      impactSummary,
      rootCause,
      mitigation,
      initialNote,
    } = req.body;

    let linkedRelease = null;
    if (releaseId) {
      assertValidId(releaseId, 'release');
      linkedRelease = await Release.findById(releaseId);
      if (!linkedRelease) {
        throw new AppError('Referenced release not found', 404);
      }
    }

    const timeline = initialNote?.trim()
      ? [{ author: owner || 'On-call', note: initialNote.trim() }]
      : [];

    const incident = await Incident.create({
      title,
      serviceName: serviceName || linkedRelease?.serviceName,
      severity,
      status,
      releaseId: linkedRelease ? linkedRelease._id : null,
      owner,
      impactSummary,
      rootCause,
      mitigation,
      resolvedAt: status === 'resolved' ? new Date() : null,
      timeline,
    });

    const populated = await incident.populate('releaseId', 'serviceName version environment status');
    res.status(201).json(populated);
  })
);

/**
 * PATCH /api/incidents/:id
 * Update incident status, root cause, mitigation, or severity.
 */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const allowed = ['title', 'severity', 'status', 'owner', 'impactSummary', 'rootCause', 'mitigation'];
    const updates = {};

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.status === 'resolved') {
      updates.resolvedAt = new Date();
    } else if (updates.status && updates.status !== 'resolved') {
      updates.resolvedAt = null;
    }

    const incident = await Incident.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('releaseId', 'serviceName version environment status');

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    res.json(incident);
  })
);

/**
 * POST /api/incidents/:id/timeline
 * Append a chronological response note to an incident.
 */
router.post(
  '/:id/timeline',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    incident.timeline.push({
      author: req.body.author || incident.owner,
      note: req.body.note,
      createdAt: new Date(),
    });

    await incident.save();
    await incident.populate('releaseId', 'serviceName version environment status');
    res.status(201).json(incident);
  })
);

/**
 * DELETE /api/incidents/:id
 * Remove an incident entry.
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    res.json({ deleted: true, id: req.params.id });
  })
);

export default router;
