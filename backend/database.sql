-- ============================================================
-- BillMaster Pro - Complete MySQL Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS billmaster;
USE billmaster;

-- ── Users ─────────────────────────────────────────────────────
CREATE TABLE users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role  (role)
);

-- ── Product Categories ─────────────────────────────────────────
CREATE TABLE product_categories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── Products ───────────────────────────────────────────────────
CREATE TABLE products (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  category_id    INT NOT NULL,
  name           VARCHAR(200) NOT NULL,
  description    TEXT,
  barcode        VARCHAR(100) UNIQUE,
  purchase_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  selling_price  DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock_qty      INT NOT NULL DEFAULT 0,
  low_stock_threshold INT DEFAULT 10,
  unit           VARCHAR(20) DEFAULT 'pcs',
  expiry_date    DATE,
  hsn_code       VARCHAR(20),
  gst_rate       DECIMAL(5,2) DEFAULT 5.00,
  is_active      BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE RESTRICT,
  INDEX idx_barcode    (barcode),
  INDEX idx_category   (category_id),
  INDEX idx_expiry     (expiry_date),
  INDEX idx_stock      (stock_qty),
  INDEX idx_active     (is_active)
);

-- ── Customers ──────────────────────────────────────────────────
CREATE TABLE customers (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(150) NOT NULL,
  phone          VARCHAR(20),
  email          VARCHAR(150),
  address        TEXT,
  credit_limit   DECIMAL(10,2) DEFAULT 0,
  credit_balance DECIMAL(10,2) DEFAULT 0,
  is_active      BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_phone  (phone),
  INDEX idx_email  (email)
);

-- ── Invoices ───────────────────────────────────────────────────
CREATE TABLE invoices (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number  VARCHAR(30) NOT NULL UNIQUE,
  customer_id     INT NOT NULL,
  user_id         INT NOT NULL,
  invoice_date    DATE NOT NULL,
  due_date        DATE,
  subtotal        DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount        DECIMAL(10,2) DEFAULT 0,
  cgst            DECIMAL(10,2) DEFAULT 0,
  sgst            DECIMAL(10,2) DEFAULT 0,
  igst            DECIMAL(10,2) DEFAULT 0,
  total_tax       DECIMAL(10,2) DEFAULT 0,
  total_amount    DECIMAL(10,2) NOT NULL DEFAULT 0,
  paid_amount     DECIMAL(10,2) DEFAULT 0,
  due_amount      DECIMAL(10,2) DEFAULT 0,
  payment_mode    ENUM('cash','card','upi','credit','cheque') DEFAULT 'cash',
  payment_status  ENUM('paid','unpaid','partial') DEFAULT 'unpaid',
  gst_type        ENUM('intra','inter') DEFAULT 'intra',
  notes           TEXT,
  pdf_path        VARCHAR(500),
  whatsapp_sent   BOOLEAN DEFAULT FALSE,
  email_sent      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE RESTRICT,
  INDEX idx_invoice_number  (invoice_number),
  INDEX idx_customer        (customer_id),
  INDEX idx_invoice_date    (invoice_date),
  INDEX idx_payment_status  (payment_status)
);

-- ── Invoice Items ──────────────────────────────────────────────
CREATE TABLE invoice_items (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id   INT NOT NULL,
  product_id   INT NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  qty          INT NOT NULL DEFAULT 1,
  unit_price   DECIMAL(10,2) NOT NULL,
  discount     DECIMAL(10,2) DEFAULT 0,
  gst_rate     DECIMAL(5,2) DEFAULT 0,
  gst_amount   DECIMAL(10,2) DEFAULT 0,
  total_price  DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)  ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)  ON DELETE RESTRICT,
  INDEX idx_invoice (invoice_id)
);

-- ── Payments ───────────────────────────────────────────────────
CREATE TABLE payments (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id   INT NOT NULL,
  customer_id  INT NOT NULL,
  amount       DECIMAL(10,2) NOT NULL,
  payment_mode ENUM('cash','card','upi','cheque') DEFAULT 'cash',
  payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reference    VARCHAR(100),
  notes        TEXT,
  recorded_by  INT,
  FOREIGN KEY (invoice_id)  REFERENCES invoices(id)  ON DELETE RESTRICT,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
  FOREIGN KEY (recorded_by) REFERENCES users(id)     ON DELETE SET NULL,
  INDEX idx_invoice  (invoice_id),
  INDEX idx_customer (customer_id),
  INDEX idx_date     (payment_date)
);

-- ── Stock Logs ─────────────────────────────────────────────────
CREATE TABLE stock_logs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  type        ENUM('purchase','sale','adjustment','return','damaged') NOT NULL,
  qty_change  INT NOT NULL,
  qty_before  INT NOT NULL,
  qty_after   INT NOT NULL,
  reference   VARCHAR(100),
  notes       TEXT,
  created_by  INT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id)    ON DELETE SET NULL,
  INDEX idx_product (product_id),
  INDEX idx_type    (type),
  INDEX idx_date    (created_at)
);

-- ── Reports Cache ──────────────────────────────────────────────
CREATE TABLE reports_cache (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  report_type VARCHAR(50) NOT NULL,
  report_date DATE NOT NULL,
  data        JSON,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type_date (report_type, report_date)
);

-- ── Business Settings ──────────────────────────────────────────
CREATE TABLE business_settings (
  id          INT PRIMARY KEY DEFAULT 1,
  name        VARCHAR(200) NOT NULL DEFAULT 'My Store',
  address     TEXT,
  phone       VARCHAR(20),
  email       VARCHAR(150),
  gst_number  VARCHAR(20),
  pan_number  VARCHAR(15),
  logo_path   VARCHAR(500),
  cgst_rate   DECIMAL(5,2) DEFAULT 2.50,
  sgst_rate   DECIMAL(5,2) DEFAULT 2.50,
  igst_rate   DECIMAL(5,2) DEFAULT 5.00,
  currency    VARCHAR(5) DEFAULT 'INR',
  invoice_prefix VARCHAR(10) DEFAULT 'INV',
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Seed Data ──────────────────────────────────────────────────
INSERT INTO business_settings (name, address, phone, email, gst_number, pan_number)
VALUES ('Sri Murugan Stores', '12 Gandhi Street, Chennai - 600001', '9876543210', 'store@email.com', '33AAAAA0000A1Z5', 'AAAAA0000A');

INSERT INTO product_categories (name) VALUES
  ('Grains'), ('Oils'), ('Pulses'), ('Dairy'), ('Spices'), ('Sweeteners'), ('Beverages');

-- Admin user (password: admin123 - bcrypt hash)
INSERT INTO users (name, email, password, role) VALUES
  ('Admin User', 'admin@store.com', '$2b$10$xQJHQGn.OBBfYD3MPuNRv.B/l12PbDPT8oL4VkB8m9EgxKQkAj7Oy', 'admin');
