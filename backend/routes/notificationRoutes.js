const express = require('express');
const c = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', c.listNotifications);
router.put('/read-all', c.markAllRead);
router.put('/:id/read', c.markRead);
router.delete('/:id', c.deleteNotification);

module.exports = router;
