const mongoose = require('mongoose');

const AuditEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: [
        'login.success',
        'login.failed',
        'role.updated',
        'user.deleted',
        'project.created',
        'project.updated',
        'project.deleted',
        'misuse.reported',
        'misuse.report.updated',
      ],
    },
    actorUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorCode: { type: String, default: null },
    actorEmail: { type: String, default: null },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    targetCode: { type: String, default: null },
    targetEmail: { type: String, default: null },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    projectName: { type: String, default: null },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { timestamps: true }
);

AuditEventSchema.index({ createdAt: -1 });
AuditEventSchema.index({ eventType: 1, createdAt: -1 });

module.exports = mongoose.model('AuditEvent', AuditEventSchema);
