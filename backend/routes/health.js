const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    message: "RetailIQ Backend is running!",
  });
});


// =====================================================
// TEST DATABASE
// =====================================================

router.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        DATABASE() AS database_name,
        @@hostname AS hostname,
        @@port AS mysql_port
    `);

    res.json({
      message: "MySQL connected successfully!",
      connection: rows,
    });

  } catch (error) {
    console.error("Database Error:", error.message);

    res.status(500).json({
      message: "Database connection failed",
      error: error.message,
    });
  }
});


// =====================================================
// PRODUCTS
// =====================================================

module.exports = router;
