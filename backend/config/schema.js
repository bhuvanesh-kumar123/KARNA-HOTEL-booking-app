/**
 * MySQL / MariaDB schema for KARNA HOTEL.
 *
 * The original project stored MongoDB documents. Each collection is now a
 * relational table; embedded arrays/objects (cart items, order lines, status
 * history, gallery, tags, address, opening hours, social links) live in JSON
 * columns so the API response shapes stay identical for the frontend.
 *
 * IDs remain 24-character hex strings (the same format MongoDB used) so URL
 * parameters, JWT payloads and express-validator's isMongoId() checks keep
 * working unchanged.
 */

const TS = '`created_at` DATETIME(3) NOT NULL, `updated_at` DATETIME(3) NOT NULL';
const ID = '`id` CHAR(24) NOT NULL';

const defs = {
  users: {
    cols: [
      ID,
      '`name` VARCHAR(60) NOT NULL',
      '`email` VARCHAR(191) NOT NULL',
      '`phone` VARCHAR(10) NOT NULL',
      '`password` VARCHAR(255) NOT NULL',
      "`role` ENUM('customer','kitchen_staff','admin','super_admin') NOT NULL DEFAULT 'customer'",
      '`is_active` TINYINT(1) NOT NULL DEFAULT 1',
      "`avatar` VARCHAR(600) NOT NULL DEFAULT ''",
      '`reset_password_token` VARCHAR(128) NULL',
      '`reset_password_expires` DATETIME(3) NULL',
      '`last_login_at` DATETIME(3) NULL',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'UNIQUE KEY `uq_users_email` (`email`)', 'KEY `idx_users_role` (`role`)'],
  },
  categories: {
    cols: [
      ID,
      '`name` VARCHAR(60) NOT NULL',
      '`slug` VARCHAR(80) NOT NULL',
      "`type` ENUM('veg','non_veg','both') NOT NULL DEFAULT 'both'",
      "`description` VARCHAR(300) NOT NULL DEFAULT ''",
      "`image` VARCHAR(600) NOT NULL DEFAULT ''",
      '`sort_order` INT NOT NULL DEFAULT 0',
      '`is_active` TINYINT(1) NOT NULL DEFAULT 1',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'UNIQUE KEY `uq_categories_slug` (`slug`)', 'KEY `idx_categories_sort` (`sort_order`)'],
  },
  products: {
    cols: [
      ID,
      '`name` VARCHAR(100) NOT NULL',
      '`slug` VARCHAR(120) NOT NULL',
      '`description` VARCHAR(1000) NOT NULL',
      '`price` DECIMAL(10,2) NOT NULL',
      '`discount_price` DECIMAL(10,2) NULL',
      "`image` VARCHAR(600) NOT NULL DEFAULT ''",
      '`gallery` JSON NULL',
      '`is_veg` TINYINT(1) NOT NULL',
      '`category_id` CHAR(24) NOT NULL',
      '`is_available` TINYINT(1) NOT NULL DEFAULT 1',
      '`preparation_time` INT NOT NULL DEFAULT 20',
      '`is_bestseller` TINYINT(1) NOT NULL DEFAULT 0',
      '`stock` INT NOT NULL DEFAULT 100',
      '`rating_average` DECIMAL(3,1) NOT NULL DEFAULT 0.0',
      '`rating_count` INT NOT NULL DEFAULT 0',
      '`tags` JSON NULL',
      '`calories` INT NULL',
      TS,
    ],
    keys: [
      'PRIMARY KEY (`id`)',
      'UNIQUE KEY `uq_products_slug` (`slug`)',
      'KEY `idx_products_category` (`category_id`)',
      'KEY `idx_products_veg_avail` (`is_veg`,`is_available`)',
      'KEY `idx_products_bestseller` (`is_bestseller`)',
      'KEY `idx_products_price` (`price`)',
      'KEY `idx_products_name` (`name`)',
    ],
  },
  carts: {
    cols: [
      ID,
      '`user_id` CHAR(24) NOT NULL',
      '`items` JSON NULL',
      '`coupon_id` CHAR(24) NULL',
      '`expires_at` DATETIME(3) NULL',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'UNIQUE KEY `uq_carts_user` (`user_id`)'],
  },
  orders: {
    cols: [
      ID,
      '`order_number` VARCHAR(40) NOT NULL',
      '`user_id` CHAR(24) NOT NULL',
      '`items` JSON NULL',
      '`subtotal` DECIMAL(10,2) NOT NULL',
      '`tax` DECIMAL(10,2) NOT NULL',
      '`delivery_fee` DECIMAL(10,2) NOT NULL',
      '`discount` DECIMAL(10,2) NOT NULL DEFAULT 0',
      '`total` DECIMAL(10,2) NOT NULL',
      "`coupon_code` VARCHAR(30) NOT NULL DEFAULT ''",
      "`status` ENUM('placed','confirmed','preparing','ready','out_for_delivery','delivered','cancelled') NOT NULL DEFAULT 'placed'",
      "`payment_method` ENUM('razorpay','cod') NOT NULL",
      "`payment_status` ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending'",
      '`shipping_address` JSON NULL',
      '`contact_name` VARCHAR(60) NOT NULL',
      '`contact_phone` VARCHAR(10) NOT NULL',
      "`special_instructions` VARCHAR(500) NOT NULL DEFAULT ''",
      '`status_history` JSON NULL',
      '`estimated_delivery` DATETIME(3) NULL',
      '`delivered_at` DATETIME(3) NULL',
      '`cancelled_at` DATETIME(3) NULL',
      "`cancel_reason` VARCHAR(500) NOT NULL DEFAULT ''",
      TS,
    ],
    keys: [
      'PRIMARY KEY (`id`)',
      'UNIQUE KEY `uq_orders_number` (`order_number`)',
      'KEY `idx_orders_user_created` (`user_id`,`created_at`)',
      'KEY `idx_orders_status` (`status`)',
      'KEY `idx_orders_payment_status` (`payment_status`)',
      'KEY `idx_orders_created` (`created_at`)',
    ],
  },
  payments: {
    cols: [
      ID,
      '`order_id` CHAR(24) NOT NULL',
      '`user_id` CHAR(24) NOT NULL',
      "`provider` ENUM('razorpay','cod') NOT NULL",
      '`amount` DECIMAL(10,2) NOT NULL',
      "`currency` VARCHAR(3) NOT NULL DEFAULT 'INR'",
      "`status` ENUM('created','pending','paid','failed','refunded') NOT NULL DEFAULT 'created'",
      "`method` VARCHAR(40) NOT NULL DEFAULT ''",
      "`razorpay_order_id` VARCHAR(100) NOT NULL DEFAULT ''",
      "`razorpay_payment_id` VARCHAR(100) NOT NULL DEFAULT ''",
      "`razorpay_signature` VARCHAR(255) NOT NULL DEFAULT ''",
      "`failure_reason` VARCHAR(500) NOT NULL DEFAULT ''",
      '`paid_at` DATETIME(3) NULL',
      '`refunded_at` DATETIME(3) NULL',
      '`refund_amount` DECIMAL(10,2) NOT NULL DEFAULT 0',
      TS,
    ],
    keys: [
      'PRIMARY KEY (`id`)',
      'KEY `idx_payments_order` (`order_id`)',
      'KEY `idx_payments_user` (`user_id`)',
      'KEY `idx_payments_status` (`status`)',
      'KEY `idx_payments_rzp_order` (`razorpay_order_id`)',
      'KEY `idx_payments_rzp_payment` (`razorpay_payment_id`)',
    ],
  },
  addresses: {
    cols: [
      ID,
      '`user_id` CHAR(24) NOT NULL',
      "`label` VARCHAR(30) NOT NULL DEFAULT 'Home'",
      '`line1` VARCHAR(120) NOT NULL',
      "`line2` VARCHAR(120) NOT NULL DEFAULT ''",
      '`city` VARCHAR(60) NOT NULL',
      '`state` VARCHAR(60) NOT NULL',
      '`pincode` VARCHAR(6) NOT NULL',
      "`landmark` VARCHAR(120) NOT NULL DEFAULT ''",
      '`is_default` TINYINT(1) NOT NULL DEFAULT 0',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'KEY `idx_addresses_user` (`user_id`)'],
  },
  coupons: {
    cols: [
      ID,
      '`code` VARCHAR(20) NOT NULL',
      "`description` VARCHAR(200) NOT NULL DEFAULT ''",
      "`type` ENUM('percentage','flat') NOT NULL",
      '`value` DECIMAL(10,2) NOT NULL',
      '`min_order` DECIMAL(10,2) NOT NULL DEFAULT 0',
      '`max_discount` DECIMAL(10,2) NULL',
      '`starts_at` DATETIME(3) NOT NULL',
      '`expires_at` DATETIME(3) NOT NULL',
      '`usage_limit` INT NOT NULL DEFAULT 0',
      '`used_count` INT NOT NULL DEFAULT 0',
      '`per_user_limit` INT NOT NULL DEFAULT 1',
      '`is_active` TINYINT(1) NOT NULL DEFAULT 1',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'UNIQUE KEY `uq_coupons_code` (`code`)'],
  },
  reviews: {
    cols: [
      ID,
      '`user_id` CHAR(24) NOT NULL',
      '`product_id` CHAR(24) NOT NULL',
      '`order_id` CHAR(24) NULL',
      '`rating` TINYINT NOT NULL',
      "`title` VARCHAR(100) NOT NULL DEFAULT ''",
      '`comment` VARCHAR(1000) NOT NULL',
      "`status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved'",
      TS,
    ],
    keys: [
      'PRIMARY KEY (`id`)',
      'UNIQUE KEY `uq_reviews_user_product` (`user_id`,`product_id`)',
      'KEY `idx_reviews_product` (`product_id`)',
      'KEY `idx_reviews_status` (`status`)',
    ],
  },
  reservations: {
    cols: [
      ID,
      '`user_id` CHAR(24) NULL',
      '`name` VARCHAR(60) NOT NULL',
      '`email` VARCHAR(191) NOT NULL',
      '`phone` VARCHAR(10) NOT NULL',
      '`date` CHAR(10) NOT NULL',
      '`time` CHAR(5) NOT NULL',
      '`guests` INT NOT NULL',
      "`status` ENUM('pending','confirmed','rejected','completed','cancelled') NOT NULL DEFAULT 'pending'",
      "`table_number` VARCHAR(20) NOT NULL DEFAULT ''",
      "`notes` VARCHAR(500) NOT NULL DEFAULT ''",
      TS,
    ],
    keys: [
      'PRIMARY KEY (`id`)',
      'KEY `idx_reservations_slot` (`date`,`time`,`status`)',
      'KEY `idx_reservations_user` (`user_id`)',
    ],
  },
  inventory: {
    cols: [
      ID,
      '`product_id` CHAR(24) NOT NULL',
      '`quantity` INT NOT NULL DEFAULT 0',
      '`low_stock_threshold` INT NOT NULL DEFAULT 10',
      "`unit` VARCHAR(30) NOT NULL DEFAULT 'plates'",
      '`last_restocked_at` DATETIME(3) NULL',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'UNIQUE KEY `uq_inventory_product` (`product_id`)'],
  },
  notifications: {
    cols: [
      ID,
      '`user_id` CHAR(24) NOT NULL',
      '`title` VARCHAR(120) NOT NULL',
      '`message` VARCHAR(500) NOT NULL',
      "`type` ENUM('order','payment','reservation','system','offer') NOT NULL DEFAULT 'system'",
      '`is_read` TINYINT(1) NOT NULL DEFAULT 0',
      "`link` VARCHAR(255) NOT NULL DEFAULT ''",
      TS,
    ],
    keys: [
      'PRIMARY KEY (`id`)',
      'KEY `idx_notifications_user_created` (`user_id`,`created_at`)',
      'KEY `idx_notifications_read` (`is_read`)',
    ],
  },
  restaurant_settings: {
    cols: [
      ID,
      "`name` VARCHAR(120) NOT NULL DEFAULT 'KARNA HOTEL'",
      "`tagline` VARCHAR(200) NOT NULL DEFAULT 'Authentic Indian flavours, served with soul.'",
      "`description` TEXT NULL",
      "`phone` VARCHAR(30) NOT NULL DEFAULT '+91 98765 43210'",
      "`email` VARCHAR(191) NOT NULL DEFAULT 'hello@karnahotel.com'",
      '`address` JSON NULL',
      '`opening_hours` JSON NULL',
      '`tax_rate` DECIMAL(5,2) NOT NULL DEFAULT 5',
      '`delivery_fee` DECIMAL(10,2) NOT NULL DEFAULT 49',
      '`free_delivery_above` DECIMAL(10,2) NOT NULL DEFAULT 999',
      '`min_order` DECIMAL(10,2) NOT NULL DEFAULT 199',
      '`is_open` TINYINT(1) NOT NULL DEFAULT 1',
      "`map_url` VARCHAR(600) NOT NULL DEFAULT ''",
      '`social` JSON NULL',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)'],
  },
  contact_messages: {
    cols: [
      ID,
      '`name` VARCHAR(60) NOT NULL',
      '`email` VARCHAR(191) NOT NULL',
      "`phone` VARCHAR(20) NOT NULL DEFAULT ''",
      '`subject` VARCHAR(120) NOT NULL',
      '`message` TEXT NOT NULL',
      '`is_read` TINYINT(1) NOT NULL DEFAULT 0',
      TS,
    ],
    keys: ['PRIMARY KEY (`id`)', 'KEY `idx_contact_read` (`is_read`)'],
  },
};

const TABLE_NAMES = Object.keys(defs);

const TABLES = TABLE_NAMES.map((name) => {
  const { cols, keys } = defs[name];
  return `CREATE TABLE IF NOT EXISTS \`${name}\` (\n  ${[...cols, ...keys].join(',\n  ')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;
});

module.exports = { TABLES, TABLE_NAMES };
