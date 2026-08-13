const pool = require('../db/pool');

// POST /api/orders
// Body: { restaurant_id, delivery_address, items: [{ menu_item_id, quantity }] }
// This is the core transaction: validate items, calculate total, create the order.
// Note: delivery_fee is always 0 — that's the whole point of this app.
async function placeOrder(req, res) {
  const userId = req.user.id;
  const { restaurant_id, delivery_address, items } = req.body;

  if (!restaurant_id || !delivery_address || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'restaurant_id, delivery_address, and at least one item are required' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN'); // wrap in a transaction — either the whole order saves, or none of it does

    // Look up restaurant to get its commission rate and confirm it's open
    const restaurantResult = await client.query(
      'SELECT commission_percent, is_open, is_approved FROM restaurants WHERE id = $1',
      [restaurant_id]
    );
    const restaurant = restaurantResult.rows[0];

    if (!restaurant || !restaurant.is_approved) {
      throw { status: 404, message: 'Restaurant not found' };
    }
    if (!restaurant.is_open) {
      throw { status: 400, message: 'This restaurant is currently closed' };
    }

    // Fetch current prices for each item server-side — never trust prices from the client
    let subtotal = 0;
    const orderItemsToInsert = [];

    for (const item of items) {
      const menuResult = await client.query(
        'SELECT id, price, is_available FROM menu_items WHERE id = $1 AND restaurant_id = $2',
        [item.menu_item_id, restaurant_id]
      );
      const menuItem = menuResult.rows[0];

      if (!menuItem) {
        throw { status: 400, message: `Menu item ${item.menu_item_id} not found for this restaurant` };
      }
      if (!menuItem.is_available) {
        throw { status: 400, message: `Item ${item.menu_item_id} is currently unavailable` };
      }

      const quantity = item.quantity && item.quantity > 0 ? item.quantity : 1;
      const lineTotal = parseFloat(menuItem.price) * quantity;
      subtotal += lineTotal;

      orderItemsToInsert.push({
        menu_item_id: menuItem.id,
        quantity,
        price_at_order_time: menuItem.price,
      });
    }

    const platformCommission = +(subtotal * (restaurant.commission_percent / 100)).toFixed(2);
    const deliveryFee = 0.0; // always free for students — core to the product
    const totalAmount = +(subtotal + deliveryFee).toFixed(2); // customer pays subtotal only

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, restaurant_id, subtotal, delivery_fee, platform_commission, total_amount, delivery_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, restaurant_id, subtotal.toFixed(2), deliveryFee, platformCommission, totalAmount, delivery_address]
    );
    const order = orderResult.rows[0];

    for (const oi of orderItemsToInsert) {
      await client.query(
        `INSERT INTO order_items (order_id, menu_item_id, quantity, price_at_order_time)
         VALUES ($1, $2, $3, $4)`,
        [order.id, oi.menu_item_id, oi.quantity, oi.price_at_order_time]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({ order, items: orderItemsToInsert });
  } catch (err) {
    await client.query('ROLLBACK');
    const status = err.status || 500;
    const message = err.message || 'Could not place order';
    if (status === 500) console.error(err);
    res.status(status).json({ error: message });
  } finally {
    client.release();
  }
}

// GET /api/orders/my — a student's own order history
async function getMyOrders(req, res) {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `SELECT o.*, r.name AS restaurant_name
       FROM orders o
       JOIN restaurants r ON r.id = o.restaurant_id
       WHERE o.user_id = $1
       ORDER BY o.placed_at DESC`,
      [userId]
    );
    res.json({ orders: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch orders' });
  }
}

// PATCH /api/orders/:id/status
// Body: { status: 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled' }
// Used by restaurant/delivery partner apps to move an order through its lifecycle
const VALID_STATUSES = ['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

async function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  try {
    const deliveredAt = status === 'delivered' ? 'NOW()' : 'delivered_at';
    const result = await pool.query(
      `UPDATE orders SET status = $1, delivered_at = ${status === 'delivered' ? 'NOW()' : 'delivered_at'}
       WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update order status' });
  }
}

module.exports = { placeOrder, getMyOrders, updateOrderStatus };
