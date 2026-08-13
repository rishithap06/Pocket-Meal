-- ============================================================
-- Campus Eats — Initial Database Schema
-- A no-delivery-fee food ordering app for students
-- ============================================================

-- Students / customers
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,       -- primary login method (OTP-based, common in India)
    email VARCHAR(100) UNIQUE,
    college_name VARCHAR(150),               -- lets you filter/target by campus later
    hostel_or_address TEXT,                  -- delivery address
    password_hash VARCHAR(255),              -- only used if you add email/password login later
    created_at TIMESTAMP DEFAULT NOW()
);

-- Restaurants / tiffin services / mess vendors on the platform
CREATE TABLE restaurants (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    owner_phone VARCHAR(15) NOT NULL,
    address TEXT NOT NULL,
    college_area VARCHAR(150),               -- which campus/area this restaurant serves
    fssai_license_number VARCHAR(50),         -- required by Indian food safety law
    commission_percent DECIMAL(5,2) DEFAULT 10.00,  -- your revenue model lever
    is_open BOOLEAN DEFAULT true,
    is_approved BOOLEAN DEFAULT false,        -- admin must approve before it goes live
    created_at TIMESTAMP DEFAULT NOW()
);

-- Menu items per restaurant
CREATE TABLE menu_items (
    id SERIAL PRIMARY KEY,
    restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(8,2) NOT NULL,
    is_veg BOOLEAN DEFAULT true,
    is_available BOOLEAN DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Delivery partners (student riders, in your model)
CREATE TABLE delivery_partners (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    college_name VARCHAR(150),
    is_available BOOLEAN DEFAULT true,
    is_approved BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Orders
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
    delivery_partner_id INTEGER REFERENCES delivery_partners(id),  -- null until assigned
    status VARCHAR(30) NOT NULL DEFAULT 'placed',
        -- placed -> accepted -> preparing -> out_for_delivery -> delivered -> cancelled
    subtotal DECIMAL(8,2) NOT NULL,          -- sum of item prices
    delivery_fee DECIMAL(8,2) NOT NULL DEFAULT 0.00,  -- always 0 for customers, by design
    platform_commission DECIMAL(8,2) NOT NULL DEFAULT 0.00, -- what you earn from restaurant, tracked internally
    total_amount DECIMAL(8,2) NOT NULL,      -- what the student actually pays
    payment_status VARCHAR(20) DEFAULT 'pending', -- pending / paid / failed / refunded
    payment_method VARCHAR(20),               -- upi / card / cod
    delivery_address TEXT NOT NULL,
    placed_at TIMESTAMP DEFAULT NOW(),
    delivered_at TIMESTAMP
);

-- Items within an order (order line items)
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    price_at_order_time DECIMAL(8,2) NOT NULL  -- snapshot price in case menu price changes later
);

-- Ratings (kept simple for MVP — one rating per order)
CREATE TABLE ratings (
    id SERIAL PRIMARY KEY,
    order_id INTEGER UNIQUE NOT NULL REFERENCES orders(id),
    restaurant_rating INTEGER CHECK (restaurant_rating BETWEEN 1 AND 5),
    delivery_rating INTEGER CHECK (delivery_rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_menu_items_restaurant ON menu_items(restaurant_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_restaurant ON orders(restaurant_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_restaurants_college_area ON restaurants(college_area);
