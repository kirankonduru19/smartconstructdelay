require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const { allocateAccountCode, MAIN_ADMIN_CODE } = require('../utils/accountCode');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  try {
    const mainAdmin = await User.findOne({ mainRoleManager: true }).select('+mainRoleManager');
    if (mainAdmin) {
      const codeOwner = await User.findOne({ scdpCode: MAIN_ADMIN_CODE });
      if (codeOwner && !codeOwner._id.equals(mainAdmin._id)) {
        throw new Error(`${MAIN_ADMIN_CODE} is already assigned to another account; resolve this before migration.`);
      }
      if (mainAdmin.scdpCode !== MAIN_ADMIN_CODE) {
        mainAdmin.scdpCode = MAIN_ADMIN_CODE;
        await mainAdmin.save({ validateBeforeSave: false });
      }
    }

    const users = await User.find({
      $or: [{ scdpCode: { $exists: false } }, { scdpCode: null }],
    }).select('+mainRoleManager').sort({ createdAt: 1, _id: 1 });
    let updated = 0;
    for (const user of users) {
      if (user.mainRoleManager) continue;
      user.scdpCode = await allocateAccountCode();
      await user.save({ validateBeforeSave: false });
      updated += 1;
    }

    console.log(`Assigned account codes to ${updated} existing account(s).`);
    if (mainAdmin) console.log(`Main admin account code: ${MAIN_ADMIN_CODE}`);
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((error) => {
  console.error('Account code migration failed:', error);
  process.exitCode = 1;
});
