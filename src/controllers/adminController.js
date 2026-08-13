const pool = require('../db/pool');

// GET /api/admin/restaurants — shows ALL restaurants, approved or not
// (the public /api/restaurants endpoint only shows approved ones)
async function listAllRestaurants(req, res) {
  try {
    const result = await pool.query(
      'SELECT * FROM restaurants ORDER BY is_approved ASC, created_at DESC'
    );
    res.json({ restaurants: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch restaurants' });
  }
}

// PATCH /api/admin/restaurants/:id/approve
// Body: { is_approved: true/false }
async function setRestaurantApproval(req, res) {
  const { id } = req.params;
  const { is_approved } = req.body;

  try {
    const result = await pool.query(
      'UPDATE restaurants SET is_approved = $1 WHERE id = $2 RETURNING *',
      [is_approved, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    res.json({ restaurant: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update restaurant' });
  }
}

// GET /api/admin/orders — every order across the whole platform
async function listAllOrders(req, res) {
  try {
    const result = await pool.query(
      `SELECT o.*, r.name AS restaurant_name, u.name AS student_name, u.phone AS student_phone
       FROM orders o
       JOIN restaurants r ON r.id = o.restaurant_id
       JOIN users u ON u.id = o.user_id
       ORDER BY o.placed_at DESC`
    );
    res.json({ orders: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch orders' });
  }
}

// GET /api/admin/stats — quick summary numbers for the dashboard
async function getStats(req, res) {
  try {
    const [restaurants, orders, revenue] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM restaurants WHERE is_approved = true'),
      pool.query('SELECT COUNT(*) FROM orders'),
      pool.query('SELECT COALESCE(SUM(platform_commission), 0) AS total FROM orders'),
    ]);

    res.json({
      approved_restaurants: parseInt(restaurants.rows[0].count, 10),
      total_orders: parseInt(orders.rows[0].count, 10),
      total_commission_earned: parseFloat(revenue.rows[0].total),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch stats' });
  }
}

module.exports = { listAllRestaurants, setRestaurantApproval, listAllOrders, getStats };
