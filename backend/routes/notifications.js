const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/api/notifications", async (req, res) => {
  try {
    const [notifications] = await db.query(`
      SELECT *
      FROM notifications
      ORDER BY created_at DESC
    `);

    const [countResult] = await db.query(`
      SELECT COUNT(*) AS unreadCount
      FROM notifications
      WHERE is_read = FALSE
    `);

    res.json({
      success: true,
      unreadCount: countResult[0].unreadCount,
      notifications
    });

  } catch (error) {
    console.error("Fetch Notifications Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message
    });
  }
});


// =====================================================
// MARK A SINGLE NOTIFICATION AS READ
// =====================================================

router.patch("/api/notifications/:id/read", async (req, res) => {
  try {
    const notificationId = req.params.id;

    const [result] = await db.query(
      `UPDATE notifications
       SET is_read = TRUE,
           read_at = CURRENT_TIMESTAMP
       WHERE notification_id = ?`,
      [notificationId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.json({
      success: true,
      message: "Notification marked as read"
    });

  } catch (error) {
    console.error("Mark as Read Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to mark notification as read",
      error: error.message
    });
  }
});



// ------------------START SERVER-------------------------------

module.exports = router;
