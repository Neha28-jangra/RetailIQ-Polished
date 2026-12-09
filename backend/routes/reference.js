const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/category", async (req, res) => {
  try {

    const [rows] = await db.query(`
      SELECT
        category_id,
        category_name

      FROM category

      ORDER BY category_name;
    `);

    res.json(rows);

  } catch (error) {

    console.error(
      "Categories Error:",
      error.message
    );

    res.status(500).json({
      message:
        "Failed to fetch categories",

      error:
        error.message,
    });
  }
});


// =====================================================
// SMART REORDER RECOMMENDATIONS
// =====================================================


router.get("/api/suppliers", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        supplier_id,
        supplier_name,
        city,
        state,
        contact_email,
        average_delivery_days,
        supplier_rating

      FROM suppliers

      ORDER BY supplier_name;
    `);

    res.json(rows);

  } catch (error) {
    console.error(
      "Suppliers Error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to fetch suppliers",
      error: error.message,
    });
  }
});


// =====================================================
// STORES
// =====================================================

// =====================================================
// STORES - COMPLETE ROUTE
// =====================================================

router.get("/api/stores", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        store_id,
        store_name,
        city,
        state,
        opening_date

      FROM stores

      ORDER BY store_name;
    `);

    res.json(rows);

  } catch (error) {
    console.error(
      "Stores Error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to fetch stores",
      error: error.message,
    });
  }
});


// =====================================================
// DASHBOARD
// =====================================================

module.exports = router;
