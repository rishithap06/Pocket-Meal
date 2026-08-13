const express = require('express');
const router = express.Router();
const {
  listAllRestaurants,
  setRestaurantApproval,
  listAllOrders,
  getStats,
} = require('../controllers/adminController');

// NOTE: These routes have no login protection yet — anyone with the URL
// can access them right now. That's fine for local testing on your own
// laptop, but before you deploy this online, add a proper admin login
// (a simple version: one hardcoded admin password checked via requireAuth
// + requireRole('admin') from your existing middleware/auth.js).

router.get('/restaurants', listAllRestaurants);
router.patch('/restaurants/:id/approve', setRestaurantApproval);
router.get('/orders', listAllOrders);
router.get('/stats', getStats);

module.exports = router;
