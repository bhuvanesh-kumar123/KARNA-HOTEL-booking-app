const express = require('express');
const c = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin', 'super_admin'));

router.get('/', c.listInventory);
router.put('/:id', c.updateInventory);
router.put('/:id/restock', c.restock);

module.exports = router;
