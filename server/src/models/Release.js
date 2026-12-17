import mongoose from 'mongoose';

export const CHECKLIST_CATEGORIES = [
  'Migrations',
  'Security',
  'Observability',
  'Testing',
  'Rollback',
];

export const RELEASE_ENVIRONMENTS = ['staging', 'production'];
export const RELEASE_STATUSES = ['draft', 'in_review', 'ready', 'shipped', 'halted'];

const checklistItemSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Checklist item label is required'],
      trim: true,
      maxlength: [140, 'Checklist item label must be 140 characters or fewer'],
    },
    category: {
      type: String,
      enum: {
        values: CHECKLIST_CATEGORIES,
        message: 'Checklist category must be one of: ' + CHECKLIST_CATEGORIES.join(', '),
      },
      default: 'Testing',
    },
    completed: {
      type: Boolean,
      default: false,
    },
    assignee: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: 60,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const auditEntrySchema = new mongoose.Schema(
  {
    actor: { type: String, trim: true, default: 'System', maxlength: 60 },
    action: { type: String, required: true, trim: true, maxlength: 80 },
    detail: { type: String, trim: true, default: '', maxlength: 300 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const releaseSchema = new mongoose.Schema(
  {
    serviceName: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [80, 'Service name must be 80 characters or fewer'],
    },
    version: {
      type: String,
      required: [true, 'Version tag is required'],
      trim: true,
      maxlength: [40, 'Version tag must be 40 characters or fewer'],
    },
    environment: {
      type: String,
      enum: {
        values: RELEASE_ENVIRONMENTS,
        message: 'Environment must be staging or production',
      },
      default: 'staging',
    },
    status: {
      type: String,
      enum: {
        values: RELEASE_STATUSES,
        message: 'Invalid release status',
      },
      default: 'draft',
    },
    owner: {
      type: String,
      required: [true, 'Release owner is required'],
      trim: true,
      maxlength: 60,
    },
    targetDate: {
      type: Date,
      required: [true, 'Target release date is required'],
    },
    summary: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Summary must be 500 characters or fewer'],
    },
    rollbackPlan: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Rollback plan must be 400 characters or fewer'],
    },
    commitSha: {
      type: String,
      trim: true,
      default: '',
      maxlength: 40,
    },
    checklist: {
      type: [checklistItemSchema],
      default: [],
    },
    auditLog: {
      type: [auditEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

releaseSchema.virtual('completedChecks').get(function getCompletedChecks() {
  return Array.isArray(this.checklist)
    ? this.checklist.filter((item) => item.completed).length
    : 0;
});

releaseSchema.virtual('totalChecks').get(function getTotalChecks() {
  return Array.isArray(this.checklist) ? this.checklist.length : 0;
});

releaseSchema.virtual('readinessScore').get(function getReadinessScore() {
  if (!Array.isArray(this.checklist) || !this.checklist.length) return 0;
  const done = this.checklist.filter((item) => item.completed).length;
  return Math.round((done / this.checklist.length) * 100);
});

const Release = mongoose.models.Release || mongoose.model('Release', releaseSchema);

export default Release;
