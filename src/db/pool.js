// Central database connection pool.
// Every file that needs to talk to Postgres imports this instead of
// creating its own connection — keeps things efficient and consistent.

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Unexpected database error on idle client', err);
  process.exit(-1);
});

module.exports = pool;
