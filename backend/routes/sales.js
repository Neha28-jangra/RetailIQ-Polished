const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/sales", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        sa.sale_id,
        p.product_name,
        s.store_name,
        sa.sale_date,
        sa.quantity,
        sa.unit_price,
        sa.discount,
        sa.total_sales

      FROM sales sa

      JOIN products p
        ON sa.product_id = p.product_id

      JOIN stores s
        ON sa.store_id = s.store_id

      ORDER BY sa.sale_date DESC;
    `);

    res.json(rows);

  } catch (error) {
    console.error("Sales Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch sales",
      error: error.message,
    });
  }
});


// =====================================================
// SALES - POST / RECORD NEW SALE
// =====================================================

router.post("/api/sales", async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      product_id,
      store_id,
      quantity,
      unit_price,
      discount = 0,
    } = req.body;

    // VALIDATION
    if (
      !product_id ||
      !store_id ||
      !quantity ||
      unit_price === undefined
    ) {
      return res.status(400).json({
        message:
          "Product, store, quantity and unit price are required.",
      });
    }

    if (Number(quantity) <= 0) {
      return res.status(400).json({
        message: "Quantity must be greater than 0.",
      });
    }

    if (Number(unit_price) < 0) {
      return res.status(400).json({
        message: "Unit price cannot be negative.",
      });
    }

    if (Number(discount) < 0) {
      return res.status(400).json({
        message: "Discount cannot be negative.",
      });
    }

    // START TRANSACTION
    await connection.beginTransaction();

    // CHECK INVENTORY
    const [inventoryRows] = await connection.query(
      `
      SELECT
        inventory_id,
        current_stock
      FROM inventory
      WHERE product_id = ?
        AND store_id = ?
      FOR UPDATE
      `,
      [product_id, store_id]
    );

    // INVENTORY RECORD NOT FOUND
    if (inventoryRows.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message:
          "Inventory record not found for this product and store.",
      });
    }

    const currentStock =
      Number(inventoryRows[0].current_stock);

    const saleQuantity = Number(quantity);

    // CHECK AVAILABLE STOCK
    if (saleQuantity > currentStock) {
      await connection.rollback();

      return res.status(400).json({
        message:
          `Insufficient stock. Available stock: ${currentStock}.`,
      });
    }

    // CALCULATE TOTAL SALE
    const totalSales = Math.max(
      saleQuantity * Number(unit_price) -
        Number(discount),
      0
    );

    // INSERT SALE
    await connection.query(
      `
      INSERT INTO sales
      (
        product_id,
        store_id,
        sale_date,
        quantity,
        unit_price,
        discount,
        total_sales
      )
      VALUES (?, ?, CURDATE(), ?, ?, ?, ?)
      `,
      [
        product_id,
        store_id,
        saleQuantity,
        Number(unit_price),
        Number(discount),
        totalSales,
      ]
    );

    // UPDATE INVENTORY
    await connection.query(
      `
      UPDATE inventory
      SET current_stock = current_stock - ?,
          last_updated = CURRENT_TIMESTAMP
      WHERE product_id = ?
        AND store_id = ?
      `,
      [saleQuantity, product_id, store_id]
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Sale recorded successfully",
      total_sales: totalSales,
      remaining_stock: currentStock - saleQuantity,
    });

  } catch (error) {
    await connection.rollback();

    console.error("Sales POST Error:", error.message);

    res.status(500).json({
      message: "Failed to record sale",
      error: error.message,
    });

  } finally {
    connection.release();
  }
});
// =====================================================
// SALES - POST / RECORD NEW SALE
// =====================================================

module.exports = router;
