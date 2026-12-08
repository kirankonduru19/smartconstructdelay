const mongoose = require('mongoose');

const MisuseReportSchema = new mongoose.Schema(
  {
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    auditEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuditEvent',
      default: null,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: [2000, 'Report details cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: ['open', 'reviewing', 'resolved'],
      default: 'open',
    },
  },
  { timestamps: true }
);

MisuseReportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('MisuseReport', MisuseReportSchema);
