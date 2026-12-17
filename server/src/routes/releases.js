import { Router } from 'express';
import mongoose from 'mongoose';
import Release from '../models/Release.js';
import Incident from '../models/Incident.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

function assertValidId(id, label = 'release') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} id`, 400);
  }
}

/**
 * GET /api/releases/summary
 * Returns aggregate release readiness metrics and active incident count.
 */
router.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const [releases, activeIncidents] = await Promise.all([
      Release.find().lean({ virtuals: true }),
      Incident.countDocuments({ status: { $ne: 'resolved' } }),
    ]);

    const totalReleases = releases.length;
    const readyToShip = releases.filter((r) => r.status === 'ready').length;
    const halted = releases.filter((r) => r.status === 'halted').length;
    const shipped = releases.filter((r) => r.status === 'shipped').length;
    const averageReadiness = totalReleases
      ? Math.round(
          releases.reduce((sum, r) => {
            const total = r.checklist?.length || 0;
            const done = (r.checklist || []).filter((item) => item.completed).length;
            return sum + (total ? Math.round((done / total) * 100) : 0);
          }, 0) / totalReleases
        )
      : 0;

    res.json({
      totalReleases,
      readyToShip,
      halted,
      shipped,
      averageReadiness,
      activeIncidents,
    });
  })
);

/**
 * GET /api/releases
 * List releases with optional environment, status, and text search filters.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { environment, status, search } = req.query;
    const query = {};

    if (environment && environment !== 'all') {
      query.environment = environment;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search && search.trim()) {
      const pattern = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { serviceName: pattern },
        { version: pattern },
        { owner: pattern },
        { summary: pattern },
      ];
    }

    const releases = await Release.find(query).sort({ targetDate: 1, createdAt: -1 });
    const releaseIds = releases.map((r) => r._id);
    const openIncidents = await Incident.aggregate([
      { $match: { releaseId: { $in: releaseIds }, status: { $ne: 'resolved' } } },
      { $group: { _id: '$releaseId', count: { $sum: 1 } } },
    ]);
    const incidentMap = new Map(openIncidents.map((row) => [String(row._id), row.count]));

    const payload = releases.map((doc) => {
      const obj = doc.toJSON();
      obj.openIncidentCount = incidentMap.get(String(doc._id)) || 0;
      return obj;
    });

    res.json(payload);
  })
);

/**
 * GET /api/releases/:id
 * Fetch a single release along with its linked incidents.
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const release = await Release.findById(req.params.id);
    if (!release) {
      throw new AppError('Release not found', 404);
    }

    const incidents = await Incident.find({ releaseId: release._id }).sort({ createdAt: -1 });
    res.json({
      ...release.toJSON(),
      incidents,
    });
  })
);

/**
 * POST /api/releases
 * Create a new release with optional initial checklist items.
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const {
      serviceName,
      version,
      environment,
      status,
      owner,
      targetDate,
      summary,
      rollbackPlan,
      commitSha,
      checklist,
    } = req.body;

    if (!targetDate || Number.isNaN(Date.parse(targetDate))) {
      throw new AppError('A valid targetDate is required', 400);
    }

    const release = await Release.create({
      serviceName,
      version,
      environment,
      status,
      owner,
      targetDate: new Date(targetDate),
      summary,
      rollbackPlan,
      commitSha,
      checklist: Array.isArray(checklist) ? checklist : [],
    });

    res.status(201).json(release.toJSON());
  })
);

/**
 * PATCH /api/releases/:id
 * Update release metadata or status.
 */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const allowedFields = [
      'serviceName',
      'version',
      'environment',
      'status',
      'owner',
      'targetDate',
      'summary',
      'rollbackPlan',
      'commitSha',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          field === 'targetDate' ? new Date(req.body[field]) : req.body[field];
      }
    }

    if (updates.targetDate && Number.isNaN(updates.targetDate.getTime())) {
      throw new AppError('Invalid targetDate value', 400);
    }

    const release = await Release.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!release) {
      throw new AppError('Release not found', 404);
    }

    res.json(release.toJSON());
  })
);

/**
 * DELETE /api/releases/:id
 * Delete a release and clear releaseId references on linked incidents.
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const release = await Release.findByIdAndDelete(req.params.id);
    if (!release) {
      throw new AppError('Release not found', 404);
    }

    await Incident.updateMany({ releaseId: release._id }, { $set: { releaseId: null } });
    res.json({ deleted: true, id: req.params.id });
  })
);

/**
 * POST /api/releases/:id/checklist
 * Append a new readiness check item to a release.
 */
router.post(
  '/:id/checklist',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    const release = await Release.findById(req.params.id);
    if (!release) {
      throw new AppError('Release not found', 404);
    }

    release.checklist.push({
      label: req.body.label,
      category: req.body.category || 'Testing',
      completed: Boolean(req.body.completed),
      assignee: req.body.assignee || release.owner,
      updatedAt: new Date(),
    });

    await release.save();
    res.status(201).json(release.toJSON());
  })
);

/**
 * PATCH /api/releases/:id/checklist/:itemId
 * Toggle or edit an existing checklist item.
 */
router.patch(
  '/:id/checklist/:itemId',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    assertValidId(req.params.itemId, 'checklist item');

    const release = await Release.findById(req.params.id);
    if (!release) {
      throw new AppError('Release not found', 404);
    }

    const item = release.checklist.id(req.params.itemId);
    if (!item) {
      throw new AppError('Checklist item not found', 404);
    }

    if (req.body.completed !== undefined) {
      item.completed = Boolean(req.body.completed);
    }
    if (req.body.label !== undefined) {
      item.label = req.body.label;
    }
    if (req.body.category !== undefined) {
      item.category = req.body.category;
    }
    if (req.body.assignee !== undefined) {
      item.assignee = req.body.assignee;
    }
    item.updatedAt = new Date();

    await release.save();
    res.json(release.toJSON());
  })
);

/**
 * DELETE /api/releases/:id/checklist/:itemId
 * Remove a checklist item from a release.
 */
router.delete(
  '/:id/checklist/:itemId',
  asyncHandler(async (req, res) => {
    assertValidId(req.params.id);
    assertValidId(req.params.itemId, 'checklist item');

    const release = await Release.findById(req.params.id);
    if (!release) {
      throw new AppError('Release not found', 404);
    }

    const item = release.checklist.id(req.params.itemId);
    if (!item) {
      throw new AppError('Checklist item not found', 404);
    }

    item.deleteOne();
    await release.save();
    res.json(release.toJSON());
  })
);

export default router;
