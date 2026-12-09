const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/analytics", async (req, res) => {
  try {

    // TOTAL REVENUE + TOTAL UNITS

    const [[summary]] = await db.query(`
      SELECT
        COALESCE(SUM(total_sales), 0) AS total_revenue,
        COALESCE(SUM(quantity), 0) AS total_units
      FROM sales;
    `);


    // TOP PRODUCT

    const [topProductRows] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        SUM(sa.quantity) AS units_sold,
        SUM(sa.total_sales) AS revenue

      FROM sales sa

      JOIN products p
        ON sa.product_id = p.product_id

      GROUP BY
        p.product_id,
        p.product_name

      ORDER BY units_sold DESC, revenue DESC, p.product_id ASC

      LIMIT 1;
    `);


    // BEST STORE

    const [bestStoreRows] = await db.query(`
      SELECT
        s.store_id,
        s.store_name,
        SUM(sa.total_sales) AS revenue

      FROM sales sa

      JOIN stores s
        ON sa.store_id = s.store_id

      GROUP BY
        s.store_id,
        s.store_name

      ORDER BY revenue DESC

      LIMIT 1;
    `);


    // REVENUE BY CATEGORY

    const [categoryRevenue] = await db.query(`
      SELECT
        c.category_name,
        COALESCE(SUM(sa.total_sales), 0) AS revenue

      FROM sales sa

      JOIN products p
        ON sa.product_id = p.product_id

      JOIN category c
        ON p.category_id = c.category_id

      GROUP BY
        c.category_id,
        c.category_name

      ORDER BY revenue DESC;
    `);


    // TOP 5 PRODUCTS

    const [topProducts] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        SUM(sa.quantity) AS units_sold,
        SUM(sa.total_sales) AS revenue

      FROM sales sa

      JOIN products p
        ON sa.product_id = p.product_id

      GROUP BY
        p.product_id,
        p.product_name

      ORDER BY units_sold DESC, revenue DESC, p.product_id ASC

      LIMIT 5;
    `);


    // STORE PERFORMANCE

    const [storePerformance] = await db.query(`
      SELECT
        s.store_id,
        s.store_name,
        SUM(sa.total_sales) AS revenue,
        SUM(sa.quantity) AS units_sold

      FROM sales sa

      JOIN stores s
        ON sa.store_id = s.store_id

      GROUP BY
        s.store_id,
        s.store_name

      ORDER BY revenue DESC;
    `);


    // INVENTORY RISK

    const [inventoryRisk] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        i.current_stock,
        p.reorder_level,
        s.store_name

      FROM inventory i

      JOIN products p
        ON i.product_id = p.product_id

      JOIN stores s
        ON i.store_id = s.store_id

      WHERE
        i.current_stock <= p.reorder_level

      ORDER BY i.current_stock ASC;
    `);


    // SEND ANALYTICS DATA

    res.json({

      total_revenue:
        summary.total_revenue,

      total_units:
        summary.total_units,

      top_product:
        topProductRows.length > 0
          ? topProductRows[0]
          : null,

      best_store:
        bestStoreRows.length > 0
          ? bestStoreRows[0]
          : null,

      category_revenue:
        categoryRevenue,

      top_products:
        topProducts,

      store_performance:
        storePerformance,

      inventory_risk:
        inventoryRisk,

    });

  } catch (error) {

    console.error(
      "Analytics Error:",
      error.message
    );

    res.status(500).json({

      message:
        "Failed to fetch analytics data",

      error:
        error.message,

    });
  }
});

// =====================================================
// ALERTS
// =====================================================

module.exports = router;
