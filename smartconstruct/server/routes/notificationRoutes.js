const express = require('express');
const router  = express.Router();
const {
  getNotifications, markRead, deleteNotification, getUnreadCount,
} = require('../controllers/notificationController');
const { protect, restrictRoleManager } = require('../middleware/authMiddleware');

router.use(protect, restrictRoleManager);

router.get('/',        getNotifications);
router.get('/count',   getUnreadCount);
router.put('/read',    markRead);
router.delete('/:id',  deleteNotification);

module.exports = router;
