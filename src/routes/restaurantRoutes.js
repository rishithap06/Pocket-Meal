const express = require('express');
const router = express.Router();
const {
  listRestaurants,
  getRestaurantWithMenu,
  createRestaurant,
  addMenuItem,
} = require('../controllers/restaurantController');

// Public — browsing doesn't require login, keeps friction low for students
router.get('/', listRestaurants);
router.get('/:id', getRestaurantWithMenu);

// These should be locked down to admin/restaurant-owner auth before launch —
// left open here for easy local testing. See auth middleware for how to add requireAuth.
router.post('/', createRestaurant);
router.post('/:id/menu', addMenuItem);

module.exports = router;
