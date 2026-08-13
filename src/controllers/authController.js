const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// Generates a signed JWT for a logged-in user
function generateToken(user) {
  return jwt.sign(
    { id: user.id, phone: user.phone, role: 'student' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/signup
// NOTE: For launch, replace this with OTP-based phone verification
// (via MSG91/Twilio) instead of a password — it's the standard,
// frictionless login pattern for Indian consumer apps.
async function signup(req, res) {
  const { name, phone, email, college_name, hostel_or_address, password } = req.body;

  if (!name || !phone || !password) {
    return res.status(400).json({ error: 'name, phone, and password are required' });
  }

  try {
    const existing = await pool.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this phone number already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, phone, email, college_name, hostel_or_address, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, phone, email, college_name, hostel_or_address`,
      [name, phone, email || null, college_name || null, hostel_or_address || null, passwordHash]
    );

    const user = result.rows[0];
    const token = generateToken(user);

    res.status(201).json({ user, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong creating your account' });
  }
}

// POST /api/auth/login
async function login(req, res) {
  const { phone, password } = req.body;

  if (!phone || !password) {
    return res.status(400).json({ error: 'phone and password are required' });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE phone = $1', [phone]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid phone number or password' });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid phone number or password' });
    }

    const token = generateToken(user);
    delete user.password_hash; // never send the hash back to the client

    res.json({ user, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong logging you in' });
  }
}

module.exports = { signup, login };
