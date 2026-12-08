/**
 * Generate and seed high-entropy admin invite tokens into MongoDB.
 * Usage: npm run seed:admin-codes -- --count 10
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const AdminCode = require('../models/AdminCode');
const {
  generateAdminInviteCode,
  hashAdminInviteCode,
} = require('../utils/adminInviteCode');

const run = async () => {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--count' || !/^\d+$/.test(args[1])) {
    throw new Error('Usage: npm run seed:admin-codes -- --count <1-9999>');
  }

  const count = Number(args[1]);
  if (!Number.isSafeInteger(count) || count < 1 || count > 9999) {
    throw new Error('Count must be an integer from 1 to 9999.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  try {
    const legacyCodes = await AdminCode.find({ code: /^SCDP-\d{4}$/i }).select('_id code').lean();
    if (legacyCodes.length > 0) {
      await AdminCode.bulkWrite(
        legacyCodes.map(({ _id, code }) => ({
          updateOne: {
            filter: { _id },
            update: { $set: { code: hashAdminInviteCode(code) } },
          },
        }))
      );
      console.log(`Invalidated and hashed ${legacyCodes.length} legacy four-digit invite code(s).`);
    }

    const codes = Array.from({ length: count }, generateAdminInviteCode);
    await AdminCode.insertMany(
      codes.map((code) => ({ code: hashAdminInviteCode(code) }))
    );
    console.log(`Created ${codes.length} secure, single-use invite code(s):`);
    codes.forEach((code) => console.log(code));
  } finally {
    await mongoose.disconnect();
  }
};

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
