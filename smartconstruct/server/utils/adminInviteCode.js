const crypto = require('crypto');

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ADMIN_INVITE_CODE_PATTERN = /^SCDP-(?:[A-HJ-NP-Z2-9]{4}-){4}[A-HJ-NP-Z2-9]{4}$/i;

const generateAdminInviteCode = () => {
  const randomBytes = crypto.randomBytes(20);
  const characters = Array.from(randomBytes, (byte) => INVITE_ALPHABET[byte & 31]);
  const groups = characters.join('').match(/.{4}/g);
  return `SCDP-${groups.join('-')}`;
};

const hashAdminInviteCode = (code) =>
  crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');

module.exports = {
  ADMIN_INVITE_CODE_PATTERN,
  generateAdminInviteCode,
  hashAdminInviteCode,
};
