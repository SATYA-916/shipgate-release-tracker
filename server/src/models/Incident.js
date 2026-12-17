import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['sev1', 'sev2', 'sev3', 'sev4'];
export const INCIDENT_STATUSES = ['investigating', 'mitigating', 'resolved'];

const timelineEntrySchema = new mongoose.Schema(
  {
    author: {
      type: String,
      required: [true, 'Timeline author is required'],
      trim: true,
      maxlength: 60,
    },
    note: {
      type: String,
      required: [true, 'Timeline note is required'],
      trim: true,
      maxlength: 400,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: [140, 'Incident title must be 140 characters or fewer'],
    },
    serviceName: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: 80,
    },
    severity: {
      type: String,
      enum: {
        values: INCIDENT_SEVERITIES,
        message: 'Severity must be sev1, sev2, sev3, or sev4',
      },
      default: 'sev3',
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be investigating, mitigating, or resolved',
      },
      default: 'investigating',
    },
    releaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Release',
      default: null,
    },
    owner: {
      type: String,
      required: [true, 'Incident owner is required'],
      trim: true,
      maxlength: 60,
    },
    impactSummary: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    mitigation: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Incident = mongoose.models.Incident || mongoose.model('Incident', incidentSchema);

export default Incident;
