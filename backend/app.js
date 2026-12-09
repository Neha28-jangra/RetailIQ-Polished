const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

// Each module owns its own endpoints (full /api/... paths are kept inside the files).
app.use(require("./routes/health"));
app.use(require("./routes/products"));
app.use(require("./routes/inventory"));
app.use(require("./routes/sales"));
app.use(require("./routes/reference"));
app.use(require("./routes/reorder"));
app.use(require("./routes/dashboard"));
app.use(require("./routes/analytics"));
app.use(require("./routes/alerts"));
app.use(require("./routes/notifications"));

// Unknown API route
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Last-resort error handler so the server never leaks a stack trace
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

module.exports = app;
