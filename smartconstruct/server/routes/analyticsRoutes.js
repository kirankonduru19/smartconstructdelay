const express = require('express');
const router = express.Router();
const { getDashboard, getTrends } = require('../controllers/analyticsController');
const { protect, restrictRoleManager } = require('../middleware/authMiddleware');

router.use(protect, restrictRoleManager);

router.get('/dashboard', getDashboard);
router.get('/trends', getTrends);

module.exports = router;
