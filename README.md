# Campus Eats — Backend API

A zero-delivery-fee food ordering API for students. This is Phase 1 of the build:
authentication, restaurants, menus, and orders.

## What's included

- `migrations/001_init_schema.sql` — full database schema (users, restaurants, menu items, orders, delivery partners, ratings)
- `src/server.js` — Express app entry point
- `src/controllers/` — business logic (auth, restaurants, orders)
- `src/routes/` — API endpoint definitions
- `src/middleware/auth.js` — JWT auth guard for protected routes
- `src/db/` — database connection + migration runner

## Setup (do this in order)

### 1. Install PostgreSQL
If you don't have it yet: https://www.postgresql.org/download/
Or use a free hosted option to skip local setup entirely — **Supabase** or **Neon** both have free tiers and give you a `DATABASE_URL` instantly.

### 2. Create a database
```bash
createdb campus_eats
```
(Or create one through Supabase/Neon's dashboard.)

### 3. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` and fill in:
- `DATABASE_URL` — your Postgres connection string
- `JWT_SECRET` — any long random string (e.g. run `openssl rand -hex 32`)

### 4. Install dependencies
```bash
npm install
```

### 5. Run the migration to create tables
```bash
npm run migrate
```

### 6. Start the server
```bash
npm run dev
```
You should see `Campus Eats API listening on port 5000`.

### 7. Test it
```bash
curl http://localhost:5000/health
```
Should return `{"status":"ok","message":"Campus Eats API is running"}`.

## API Endpoints (Phase 1)

| Method | Endpoint | Auth required? | What it does |
|---|---|---|---|
| POST | /api/auth/signup | No | Create a student account |
| POST | /api/auth/login | No | Log in, get a JWT |
| GET | /api/restaurants | No | Browse restaurants (optional `?college_area=` filter) |
| GET | /api/restaurants/:id | No | Get restaurant details + menu |
| POST | /api/restaurants | No* | Onboard a new restaurant |
| POST | /api/restaurants/:id/menu | No* | Add a menu item |
| POST | /api/orders | Yes | Place an order (delivery fee always ₹0) |
| GET | /api/orders/my | Yes | View your order history |
| PATCH | /api/orders/:id/status | No* | Update order status (accepted, preparing, etc.) |

\* These are open for easy local testing right now. **Before you go live**, lock the restaurant/order-management routes down so only approved restaurant owners or admins can call them — see the comment in each route file for where to add `requireAuth`.

## Quick test walkthrough

```bash
# 1. Sign up a student
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Riya","phone":"9876543210","password":"test1234","college_name":"XYZ College"}'

# Copy the "token" from the response, then:

# 2. Create a restaurant (in real life, gate this behind admin approval)
curl -X POST http://localhost:5000/api/restaurants \
  -H "Content-Type: application/json" \
  -d '{"name":"Campus Tiffin","owner_phone":"9998887770","address":"Near Gate 2","college_area":"XYZ College"}'

# 3. Approve it manually in the DB for now (admin panel comes later):
#    UPDATE restaurants SET is_approved = true WHERE id = 1;

# 4. Add a menu item (use the restaurant id from step 2)
curl -X POST http://localhost:5000/api/restaurants/1/menu \
  -H "Content-Type: application/json" \
  -d '{"name":"Veg Thali","price":60,"is_veg":true}'

# 5. Place an order (use your token from step 1)
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"restaurant_id":1,"delivery_address":"Hostel Block C, Room 204","items":[{"menu_item_id":1,"quantity":2}]}'
```

## What's next (future sessions)

1. **Admin panel** — approve restaurants/menu items, view all orders, manage delivery partners
2. **Delivery partner app/API** — accept orders, update status, track earnings
3. **Payment integration** — Razorpay/Cashfree for UPI payments
4. **OTP-based login** — replace password login with SMS OTP (standard for Indian apps)
5. **Push notifications** — order status updates via Firebase Cloud Messaging
6. **Customer mobile app** — React Native app that consumes this API
7. **Deployment** — host this on Railway/Render (cheap, easy) and connect a domain

## A note on the business model

Every order in this schema tracks `platform_commission` — money you earn from the *restaurant*, not the student. That's what makes ₹0 delivery fee for students sustainable. Keep an eye on this number as you test: if it doesn't cover your delivery partner payouts + server costs, revisit your commission percentage before launch.
