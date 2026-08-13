const express = require('express');
const router = express.Router();
const { placeOrder, getMyOrders, updateOrderStatus } = require('../controllers/orderController');
const { requireAuth } = require('../middleware/auth');

router.post('/', requireAuth, placeOrder);          // student places an order
router.get('/my', requireAuth, getMyOrders);         // student views their history
router.patch('/:id/status', updateOrderStatus);       // restaurant/delivery partner updates status
// ^ In production, lock this to restaurant-owner or delivery-partner auth too.

module.exports = router;
