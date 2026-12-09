const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/reorder-recommendations", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        i.inventory_id,
        p.product_id,
        p.product_name,
        c.category_name,
        s.store_id,
        s.store_name,
        i.current_stock,
        i.safety_stock,
        p.reorder_level,
        p.lead_time_days,
        p.purchase_price,
        sup.supplier_id,
        sup.supplier_name,
        sup.average_delivery_days,
        sup.supplier_rating,

        COALESCE(SUM(
          CASE
            WHEN sa.sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
             AND sa.sale_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
            THEN sa.quantity ELSE 0
          END
        ), 0) AS units_sold_30d,

        COALESCE(SUM(
          CASE
            WHEN sa.sale_date >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
             AND sa.sale_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
            THEN sa.quantity ELSE 0
          END
        ), 0) AS units_sold_90d

      FROM inventory i

      JOIN products p
        ON p.product_id = i.product_id

      JOIN category c
        ON p.category_id = c.category_id

      JOIN suppliers sup
        ON p.supplier_id = sup.supplier_id

      JOIN stores s
        ON i.store_id = s.store_id

      LEFT JOIN sales sa
        ON sa.product_id = i.product_id
       AND sa.store_id = i.store_id
       AND sa.sale_date >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
       AND sa.sale_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)

      GROUP BY
        i.inventory_id,
        p.product_id,
        p.product_name,
        c.category_name,
        s.store_id,
        s.store_name,
        i.current_stock,
        i.safety_stock,
        p.reorder_level,
        p.lead_time_days,
        p.purchase_price,
        sup.supplier_id,
        sup.supplier_name,
        sup.average_delivery_days,
        sup.supplier_rating

      ORDER BY
        i.current_stock ASC,
        p.product_name ASC;
    `);

    const recommendations = rows.map((row) => {
      const currentStock = Number(row.current_stock || 0);
      const safetyStock = Number(row.safety_stock || 0);
      const reorderLevel = Number(row.reorder_level || 0);

      const leadTimeDays = Math.max(
        0,
        Number(row.lead_time_days || row.average_delivery_days || 0)
      );

      const units30 = Number(row.units_sold_30d || 0);
      const units90 = Number(row.units_sold_90d || 0);

      const dailyDemand = units90 / 90;
      const leadTimeDemand = dailyDemand * leadTimeDays;

      const calculatedReorderPoint =
        leadTimeDemand + safetyStock;

      const effectiveReorderPoint = Math.max(
        reorderLevel,
        calculatedReorderPoint
      );

      const targetCoverageDays = 14;

      const targetStock = Math.ceil(
        dailyDemand * (leadTimeDays + targetCoverageDays)
        + safetyStock
      );

      const suggestedOrderQuantity = Math.max(
        0,
        targetStock - currentStock
      );

      let recommendationStatus = "HEALTHY";

      if (
        currentStock <= 0 ||
        currentStock <= effectiveReorderPoint
      ) {
        recommendationStatus = "REORDER NOW";
      } else if (currentStock <= targetStock) {
        recommendationStatus = "PLAN REORDER";
      }

      let reason;

      if (units90 === 0) {
        reason =
          currentStock <= reorderLevel
            ? "No sales recorded in the last 90 days; stock is at or below the configured reorder level. Review before ordering."
            : "No sales recorded in the last 90 days. Review demand before placing an order.";

      } else if (recommendationStatus === "REORDER NOW") {
        reason =
          `Current stock is at or below the estimated reorder point of ${Math.ceil(effectiveReorderPoint)} units.`;

      } else if (recommendationStatus === "PLAN REORDER") {
        reason =
          `Stock is below the target level of ${targetStock} units for lead time plus ${targetCoverageDays} days of cover.`;

      } else {
        reason =
          "Current stock is above the calculated target level.";
      }

      return {
        ...row,

        current_stock: currentStock,
        safety_stock: safetyStock,
        reorder_level: reorderLevel,
        lead_time_days: leadTimeDays,

        units_sold_30d: units30,
        units_sold_90d: units90,

        average_daily_demand:
          Number(dailyDemand.toFixed(2)),

        lead_time_demand:
          Number(leadTimeDemand.toFixed(2)),

        calculated_reorder_point:
          Number(effectiveReorderPoint.toFixed(2)),

        target_coverage_days: targetCoverageDays,
        target_stock: targetStock,

        suggested_order_quantity:
          suggestedOrderQuantity,

        estimated_purchase_cost:
          Number(
            (
              suggestedOrderQuantity *
              Number(row.purchase_price || 0)
            ).toFixed(2)
          ),

        recommendation_status: recommendationStatus,
        recommendation_reason: reason,
      };
    });

    res.json(recommendations);

  } catch (error) {
    console.error(
      "Reorder Recommendations Error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to generate reorder recommendations",
      error: error.message,
    });
  }
});


// =====================================================
// SUPPLIERS
// =====================================================

module.exports = router;
