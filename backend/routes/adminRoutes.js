const express = require('express');
const c = require('../controllers/adminController');
const v = require('../validators/orderValidators');
const sv = require('../validators/miscValidators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

const adminOnly = authorize('admin', 'super_admin');
const kitchenOrAdmin = authorize('kitchen_staff', 'admin', 'super_admin');

router.get('/analytics', adminOnly, c.getAnalytics);
router.get('/orders', adminOnly, c.listOrders);
router.put('/orders/:id/status', kitchenOrAdmin, v.updateStatus, validate, c.updateOrderStatus);
router.get('/kitchen/orders', kitchenOrAdmin, c.kitchenOrders);

router.get('/customers', adminOnly, c.listCustomers);
router.put('/customers/:id/toggle', adminOnly, c.toggleCustomer);
router.get('/payments', adminOnly, c.listPayments);

router.get('/staff', adminOnly, c.listStaff);
router.post('/staff', adminOnly, sv.staff, validate, c.createStaff);
router.put('/staff/:id', adminOnly, c.updateStaff);

router.get('/settings', adminOnly, c.getSettings);
router.put('/settings', adminOnly, c.updateSettings);
router.get('/reports', adminOnly, c.getReports);
router.get('/contact-messages', adminOnly, c.listContactMessages);

module.exports = router;
