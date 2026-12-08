const express = require('express');
const {
  protect,
  authorize,
  requireMainRoleManager,
  restrictNonMainRoleManager,
} = require('../middleware/authMiddleware');
const {
  getUsers,
  updateUserRole,
  getMainAdminMonitoring,
  createMisuseReport,
  updateMisuseReport,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin', 'role_manager'), restrictNonMainRoleManager);
router.get('/users', getUsers);
router.put('/users/:id', updateUserRole);
router.get('/monitoring', requireMainRoleManager, getMainAdminMonitoring);
router.post('/misuse-reports', requireMainRoleManager, createMisuseReport);
router.put('/misuse-reports/:id', requireMainRoleManager, updateMisuseReport);

module.exports = router;
