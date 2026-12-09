const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/alerts", async (req, res) => {
  try {
    const alerts = [];

    // 1. OUT OF STOCK
    const [outOfStock] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        s.store_id,
        s.store_name,
        i.current_stock,
        p.reorder_level
      FROM inventory i
      JOIN products p ON i.product_id = p.product_id
      JOIN stores s ON i.store_id = s.store_id
      WHERE i.current_stock <= 0
      ORDER BY p.product_name;
    `);

    outOfStock.forEach((item) => {
      alerts.push({
        alert_key: `OUT_OF_STOCK:${item.product_id}:${item.store_id}`,
        type: "OUT OF STOCK",
        severity: "CRITICAL",
        title: `${item.product_name} is out of stock`,
        message: `No units are currently available at ${item.store_name}.`,
        product_name: item.product_name,
        store_name: item.store_name,
        current_stock: item.current_stock,
        reorder_level: item.reorder_level
      });
    });

    // 2. LOW STOCK
    const [lowStock] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        s.store_id,
        s.store_name,
        i.current_stock,
        i.safety_stock,
        p.reorder_level
      FROM inventory i
      JOIN products p ON i.product_id = p.product_id
      JOIN stores s ON i.store_id = s.store_id
      WHERE i.current_stock > 0
        AND i.current_stock < p.reorder_level
      ORDER BY i.current_stock ASC;
    `);

    lowStock.forEach((item) => {
      alerts.push({
        alert_key: `LOW_STOCK:${item.product_id}:${item.store_id}`,
        type: "LOW STOCK",
        severity: "HIGH",
        title: `${item.product_name} needs replenishment`,
        message: `Stock at ${item.store_name} has fallen below the reorder level.`,
        product_name: item.product_name,
        store_name: item.store_name,
        current_stock: item.current_stock,
        safety_stock: item.safety_stock,
        reorder_level: item.reorder_level
      });
    });

    // 3. OVERSTOCK
    const [overstock] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        s.store_id,
        s.store_name,
        i.current_stock,
        p.reorder_level,
        p.purchase_price
      FROM inventory i
      JOIN products p ON i.product_id = p.product_id
      JOIN stores s ON i.store_id = s.store_id
      WHERE i.current_stock > p.reorder_level * 4
      ORDER BY i.current_stock DESC;
    `);

    overstock.forEach((item) => {
      const excessValue =
        Number(item.current_stock) * Number(item.purchase_price);

      alerts.push({
        alert_key: `OVERSTOCK:${item.product_id}:${item.store_id}`,
        type: "OVERSTOCK",
        severity: "MEDIUM",
        title: `${item.product_name} is overstocked`,
        message: `Inventory at ${item.store_name} is significantly above the reorder level.`,
        product_name: item.product_name,
        store_name: item.store_name,
        current_stock: item.current_stock,
        reorder_level: item.reorder_level,
        inventory_value: excessValue
      });
    });

    // 4. HIGH SUPPLIER LEAD TIME
    const [highLeadTime] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        s.supplier_name,
        s.average_delivery_days,
        p.lead_time_days
      FROM products p
      JOIN suppliers s ON p.supplier_id = s.supplier_id
      WHERE p.lead_time_days >= 10
        OR s.average_delivery_days >= 10
      ORDER BY p.lead_time_days DESC;
    `);

    highLeadTime.forEach((item) => {
      alerts.push({
        alert_key: `SUPPLIER_DELAY:${item.product_id}`,
        type: "SUPPLIER DELAY RISK",
        severity: "MEDIUM",
        title: `${item.product_name} has a long replenishment cycle`,
        message: `Supplier ${item.supplier_name} has a delivery risk of ${item.average_delivery_days} days.`,
        product_name: item.product_name,
        supplier_name: item.supplier_name,
        lead_time_days: item.lead_time_days,
        average_delivery_days: item.average_delivery_days
      });
    });

    // 5. LOW SUPPLIER RATING
    const [lowRatedSuppliers] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        s.supplier_name,
        s.supplier_rating
      FROM products p
      JOIN suppliers s ON p.supplier_id = s.supplier_id
      WHERE s.supplier_rating < 3.0
      ORDER BY s.supplier_rating ASC;
    `);

    lowRatedSuppliers.forEach((item) => {
      alerts.push({
        alert_key: `SUPPLIER_RISK:${item.product_id}`,
        type: "SUPPLIER RISK",
        severity: "LOW",
        title: `${item.product_name} has a supplier risk`,
        message: `${item.supplier_name} has a supplier rating below 3.0.`,
        product_name: item.product_name,
        supplier_name: item.supplier_name,
        supplier_rating: item.supplier_rating
      });
    });

    // SORT ALERTS BY SEVERITY
    const severityOrder = {
      CRITICAL: 1,
      HIGH: 2,
      MEDIUM: 3,
      LOW: 4
    };

    alerts.sort(
      (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
    );

    // SAVE ALERTS IN MYSQL WITHOUT DUPLICATES
    for (const alert of alerts) {
      await db.query(
        `INSERT IGNORE INTO notifications
        (
          alert_key,
          alert_type,
          severity,
          title,
          message,
          product_name,
          store_name,
          current_stock,
          reorder_level,
          supplier_name
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          alert.alert_key,
          alert.type,
          alert.severity,
          alert.title,
          alert.message,
          alert.product_name || null,
          alert.store_name || null,
          alert.current_stock ?? null,
          alert.reorder_level ?? null,
          alert.supplier_name || null
        ]
      );
    }

    // ALERT SUMMARY
    const summary = {
      total: alerts.length,
      critical: alerts.filter(a => a.severity === "CRITICAL").length,
      high: alerts.filter(a => a.severity === "HIGH").length,
      medium: alerts.filter(a => a.severity === "MEDIUM").length,
      low: alerts.filter(a => a.severity === "LOW").length
    };

    res.json({
      summary,
      alerts
    });

  } catch (error) {
    console.error("Alerts Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch alerts",
      error: error.message
    });
  }
});

module.exports = router;
