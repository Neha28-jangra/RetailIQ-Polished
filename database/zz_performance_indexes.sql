-- Run once AFTER importing the table files.
-- Speeds up the 30/90-day demand queries used by Smart Reorder, Inventory and Analytics.
USE retail_inventory_db;
CREATE INDEX idx_sales_product_store_date ON sales (product_id, store_id, sale_date);
CREATE INDEX idx_sales_date ON sales (sale_date);
CREATE INDEX idx_notifications_read ON notifications (is_read, created_at);
