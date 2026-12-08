const mongoose = require('mongoose');

/**
 * AdminCode — stores SHA-256 hashes of single-use SCDP invite tokens.
 * Each code can be used exactly once to create an admin account.
 */
const AdminCodeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      match: [/^[a-f0-9]{64}$/, 'Invite code must be stored as a SHA-256 hash'],
    },
    used: {
      type: Boolean,
      default: false,
    },
    usedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: String,
      default: 'system',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminCode', AdminCodeSchema);
