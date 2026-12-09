const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/inventory", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        i.inventory_id,
        p.product_id,
        p.product_name,
        s.store_id,
        s.store_name,
        i.current_stock,
        i.safety_stock,
        p.reorder_level,
        i.last_updated,

        CASE
          WHEN i.current_stock <= 0
            THEN 'OUT OF STOCK'

          WHEN i.current_stock < p.reorder_level
            THEN 'LOW STOCK'

          WHEN i.current_stock > p.reorder_level * 4
            THEN 'OVERSTOCK'

          ELSE 'NORMAL'
        END AS stock_status

      FROM inventory i

      JOIN products p
        ON i.product_id = p.product_id

      JOIN stores s
        ON i.store_id = s.store_id

      ORDER BY i.current_stock ASC;
    `);

    res.json(rows);

  } catch (error) {
    console.error("Inventory Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch inventory",
      error: error.message,
    });
  }
});


// =====================================================
// SALES - GET
// =====================================================

module.exports = router;
