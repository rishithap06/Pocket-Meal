const pool = require('../db/pool');

// GET /api/restaurants?college_area=XYZ
// Lists approved, open restaurants — the main browse screen for students
async function listRestaurants(req, res) {
  const { college_area } = req.query;

  try {
    let query = `SELECT id, name, address, college_area, is_open, created_at
                 FROM restaurants WHERE is_approved = true`;
    const params = [];

    if (college_area) {
      params.push(college_area);
      query += ` AND college_area = $${params.length}`;
    }

    query += ' ORDER BY is_open DESC, name ASC';

    const result = await pool.query(query, params);
    res.json({ restaurants: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch restaurants' });
  }
}

// GET /api/restaurants/:id  — restaurant details + full menu
async function getRestaurantWithMenu(req, res) {
  const { id } = req.params;

  try {
    const restaurantResult = await pool.query(
      'SELECT * FROM restaurants WHERE id = $1 AND is_approved = true',
      [id]
    );

    if (restaurantResult.rows.length === 0) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    const menuResult = await pool.query(
      'SELECT id, name, description, price, is_veg, is_available, image_url FROM menu_items WHERE restaurant_id = $1 ORDER BY is_available DESC, name ASC',
      [id]
    );

    res.json({
      restaurant: restaurantResult.rows[0],
      menu: menuResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch restaurant details' });
  }
}

// POST /api/restaurants  — onboard a new restaurant (starts unapproved until admin reviews)
async function createRestaurant(req, res) {
  const { name, owner_phone, address, college_area, fssai_license_number, commission_percent } = req.body;

  if (!name || !owner_phone || !address) {
    return res.status(400).json({ error: 'name, owner_phone, and address are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO restaurants (name, owner_phone, address, college_area, fssai_license_number, commission_percent)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, owner_phone, address, college_area || null, fssai_license_number || null, commission_percent || 10.0]
    );

    res.status(201).json({
      restaurant: result.rows[0],
      note: 'Restaurant created. It will not appear to students until an admin approves it.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create restaurant' });
  }
}

// POST /api/restaurants/:id/menu  — add a menu item
async function addMenuItem(req, res) {
  const { id } = req.params;
  const { name, description, price, is_veg, image_url } = req.body;

  if (!name || price === undefined) {
    return res.status(400).json({ error: 'name and price are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO menu_items (restaurant_id, name, description, price, is_veg, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [id, name, description || null, price, is_veg !== false, image_url || null]
    );

    res.status(201).json({ menu_item: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not add menu item' });
  }
}

module.exports = { listRestaurants, getRestaurantWithMenu, createRestaurant, addMenuItem };
