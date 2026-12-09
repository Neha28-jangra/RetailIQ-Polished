const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/products", async (req, res) => {
  try {

    const [rows] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        c.category_name,
        s.supplier_name,
        p.purchase_price,
        p.selling_price,
        p.reorder_level,
        p.lead_time_days,
        p.shelf_life_days,
        p.status

      FROM products p

      JOIN category c
        ON p.category_id = c.category_id

      JOIN suppliers s
        ON p.supplier_id = s.supplier_id

      ORDER BY p.product_id;
    `);

    res.json(rows);

  } catch (error) {

    console.error("Products Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
});


// =====================================================
// PRODUCTS - POST / ADD NEW PRODUCT
// =====================================================

// =====================================================
// ADD PRODUCT
// =====================================================

// =====================================================
// ADD NEW PRODUCT
// =====================================================

router.post("/api/products", async (req, res) => {
  try {
    const {
      product_name,
      category_id,
      supplier_id,
      purchase_price,
      selling_price,
      reorder_level,
      lead_time_days,
      shelf_life_days,
      status,
    } = req.body;

    if (
      !product_name ||
      !category_id ||
      !supplier_id ||
      purchase_price === undefined ||
      selling_price === undefined ||
      reorder_level === undefined ||
      lead_time_days === undefined ||
      shelf_life_days === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all product details.",
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO products
      (
        product_name,
        category_id,
        supplier_id,
        purchase_price,
        selling_price,
        reorder_level,
        lead_time_days,
        shelf_life_days,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        product_name,
        Number(category_id),
        Number(supplier_id),
        Number(purchase_price),
        Number(selling_price),
        Number(reorder_level),
        Number(lead_time_days),
        Number(shelf_life_days),
        status || "Active",
      ]
    );

    res.status(201).json({
      message: "Product added successfully",
      product_id: result.insertId,
    });

  } catch (error) {
    console.error("ADD PRODUCT ERROR:", error);

    res.status(500).json({
      message: "Failed to add product",
      error: error.message,
    });
  }
});



// =====================================================
// INVENTORY
// =====================================================

module.exports = router;
