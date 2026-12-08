const mongoose = require('mongoose');

const UserCodeCounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true, default: 0 },
  },
  { versionKey: false }
);

module.exports = mongoose.model('UserCodeCounter', UserCodeCounterSchema);
