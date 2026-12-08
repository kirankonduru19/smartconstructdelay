const AuditEvent = require('../models/AuditEvent');

const writeAuditEvent = async (req, event) => AuditEvent.create({
  ...event,
  ipAddress: req.ip || null,
  userAgent: req.get('user-agent') || null,
});

module.exports = { writeAuditEvent };
