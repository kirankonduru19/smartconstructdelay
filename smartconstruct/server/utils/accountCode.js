const User = require('../models/User');
const UserCodeCounter = require('../models/UserCodeCounter');

const COUNTER_ID = 'scdp-account-code';
const MAIN_ADMIN_CODE = 'scdp-1000';

const accountCodeExhausted = () => {
  const error = new Error('All SCDP account codes have been assigned.');
  error.statusCode = 503;
  error.code = 'SCDP_ACCOUNT_CODES_EXHAUSTED';
  return error;
};

const allocateAccountCode = async () => {
  try {
    await UserCodeCounter.updateOne(
      { _id: COUNTER_ID },
      { $setOnInsert: { sequence: 0 } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  for (let attempt = 0; attempt < 9999; attempt += 1) {
    const counter = await UserCodeCounter.findOneAndUpdate(
      { _id: COUNTER_ID },
      { $inc: { sequence: 1 } },
      { new: true }
    );
    if (!counter || counter.sequence > 9999) {
      throw accountCodeExhausted();
    }
    if (counter.sequence === 1000) continue;

    const code = `scdp-${String(counter.sequence).padStart(4, '0')}`;
    if (!(await User.exists({ scdpCode: code }))) return code;
  }

  throw accountCodeExhausted();
};

module.exports = { allocateAccountCode, MAIN_ADMIN_CODE };
