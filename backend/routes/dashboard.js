const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/dashboard", async (req, res) => {
  try {

    // TOTAL PRODUCTS

    const [[products]] =
      await db.query(`
        SELECT
          COUNT(*) AS total_products

        FROM products

        WHERE status = 'Active';
      `);


    // INVENTORY

    const [[inventory]] =
      await db.query(`
        SELECT
          COALESCE(
            SUM(current_stock),
            0
          ) AS total_stock,

          COALESCE(
            SUM(
              current_stock *
              (
                SELECT purchase_price
                FROM products
                WHERE products.product_id =
                      inventory.product_id
              )
            ),
            0
          ) AS inventory_value

        FROM inventory;
      `);


    // LOW STOCK

    const [[lowStock]] =
      await db.query(`
        SELECT
          COUNT(*) AS low_stock

        FROM inventory i

        JOIN products p
          ON i.product_id = p.product_id

        WHERE i.current_stock > 0
          AND i.current_stock < p.reorder_level;
      `);


    // OUT OF STOCK

    const [[outOfStock]] =
      await db.query(`
        SELECT
          COUNT(*) AS out_of_stock

        FROM inventory

        WHERE current_stock <= 0;
      `);


    // SALES

    const [[sales]] =
      await db.query(`
        SELECT
          COUNT(*) AS total_transactions,

          COALESCE(
            SUM(total_sales),
            0
          ) AS total_sales

        FROM sales;
      `);


    // RESPONSE

    res.json({

      total_products:
        products.total_products,

      total_stock:
        inventory.total_stock,

      inventory_value:
        inventory.inventory_value,

      low_stock:
        lowStock.low_stock,

      out_of_stock:
        outOfStock.out_of_stock,

      total_transactions:
        sales.total_transactions,

      total_sales:
        sales.total_sales,
    });


  } catch (error) {

    console.error(
      "Dashboard Error:",
      error.message
    );

    res.status(500).json({

      message:
        "Failed to fetch dashboard data",

      error:
        error.message,
    });
  }
});


// =====================================================
// ANALYTICS
// =====================================================

module.exports = router;
