import { API_BASE } from "../config";


import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = `${API_BASE}/api`;

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 1,
  });

const formatDate = (value) => {
  if (!value) return "—";

  // Avoid timezone shifts when MySQL returns YYYY-MM-DD.
  const dateText = String(value).slice(0, 10);
  const parts = dateText.split("-");

  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  return "—";
};

function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [movement, setMovement] = useState("All");
  const [sortBy, setSortBy] = useState("risk");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const fetchInventoryData = async () => {
    setLoading(true);
    setError("");

    try {
      const [inventoryResponse, salesResponse] = await Promise.all([
        axios.get(`${API}/inventory`),
        axios.get(`${API}/sales`),
      ]);

      if (!Array.isArray(inventoryResponse.data)) {
        throw new Error("Invalid inventory response from server.");
      }

      if (!Array.isArray(salesResponse.data)) {
        throw new Error("Invalid sales response from server.");
      }

      setInventory(inventoryResponse.data);
      setSales(salesResponse.data);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error("Inventory intelligence error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load inventory intelligence."
      );
    } finally {
      setLoading(false);
    }
  };

  // Initial load: wait for the API response before updating React state.
  // This avoids the set-state-in-effect ESLint warning.
  useEffect(() => {
    let isActive = true;

    const loadInitialInventoryData = async () => {
      try {
        const [inventoryResponse, salesResponse] = await Promise.all([
          axios.get(`${API}/inventory`),
          axios.get(`${API}/sales`),
        ]);

        if (!Array.isArray(inventoryResponse.data)) {
          throw new Error("Invalid inventory response from server.");
        }

        if (!Array.isArray(salesResponse.data)) {
          throw new Error("Invalid sales response from server.");
        }

        if (isActive) {
          setInventory(inventoryResponse.data);
          setSales(salesResponse.data);
          setLastRefreshed(new Date());
          setError("");
        }
      } catch (err) {
        console.error("Inventory intelligence error:", err);

        if (isActive) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load inventory intelligence."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadInitialInventoryData();

    return () => {
      isActive = false;
    };
  }, []);

  // --------------------------------------------------
  // SALES VELOCITY AND INVENTORY INTELLIGENCE
  // --------------------------------------------------

  const intelligence = useMemo(() => {
    const now = new Date();
    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const dateDaysAgo = (days) => {
      const date = new Date(today);
      date.setDate(date.getDate() - days);
      return date;
    };

    const date30 = dateDaysAgo(30);
    const date90 = dateDaysAgo(90);

    const salesMap = new Map();

    sales.forEach((sale) => {
      const key = `${sale.product_name}__${sale.store_name}`;

      if (!salesMap.has(key)) {
        salesMap.set(key, {
          units30: 0,
          units90: 0,
          transactions30: 0,
          lastSale: null,
        });
      }

      const entry = salesMap.get(key);
      const saleDate = new Date(
        `${String(sale.sale_date).slice(0, 10)}T00:00:00`
      );

      if (Number.isNaN(saleDate.getTime())) return;

      const quantity = Number(sale.quantity || 0);

      if (saleDate >= date90 && saleDate <= today) {
        entry.units90 += quantity;

        if (!entry.lastSale || saleDate > entry.lastSale) {
          entry.lastSale = saleDate;
        }
      }

      if (saleDate >= date30 && saleDate <= today) {
        entry.units30 += quantity;
        entry.transactions30 += 1;
      }
    });

    const rows = inventory.map((item) => {
      const key = `${item.product_name}__${item.store_name}`;
      const salesData = salesMap.get(key) || {
        units30: 0,
        units90: 0,
        transactions30: 0,
        lastSale: null,
      };

      const stock = Number(item.current_stock || 0);
      const units30 = salesData.units30;
      const units90 = salesData.units90;

      const dailyVelocity = units30 / 30;
      const daysCover =
        dailyVelocity > 0 ? stock / dailyVelocity : null;

      const movementStatus =
        units90 === 0
          ? "NON-MOVING"
          : dailyVelocity === 0
            ? "NO RECENT SALES"
            : "ACTIVE";

      return {
        ...item,
        current_stock: stock,
        units30,
        units90,
        dailyVelocity,
        daysCover,
        movementStatus,
        lastSale: salesData.lastSale,
      };
    });

    const positiveVelocities = rows
      .filter((item) => item.dailyVelocity > 0)
      .map((item) => item.dailyVelocity)
      .sort((a, b) => a - b);

    const medianVelocity =
      positiveVelocities.length > 0
        ? positiveVelocities[
            Math.floor(positiveVelocities.length / 2)
          ]
        : 0;

    const enrichedRows = rows.map((item) => {
      let movementType = "SLOW-MOVING";

      if (item.units90 === 0) {
        movementType = "NON-MOVING";
      } else if (
        medianVelocity > 0 &&
        item.dailyVelocity >= medianVelocity * 1.5
      ) {
        movementType = "FAST-MOVING";
      } else if (
        medianVelocity > 0 &&
        item.dailyVelocity > medianVelocity * 0.5
      ) {
        movementType = "MODERATE";
      }

      let riskLevel = "NORMAL";

      if (item.current_stock <= 0) {
        riskLevel = "CRITICAL";
      } else if (item.stock_status === "LOW STOCK") {
        riskLevel = "HIGH";
      } else if (
        item.daysCover !== null &&
        item.daysCover <= 7
      ) {
        riskLevel = "HIGH";
      } else if (
        item.daysCover !== null &&
        item.daysCover <= 15
      ) {
        riskLevel = "MEDIUM";
      } else if (item.stock_status === "OVERSTOCK") {
        riskLevel = "EXCESS";
      }

      return {
        ...item,
        movementType,
        riskLevel,
      };
    });

    return {
      rows: enrichedRows,
      medianVelocity,
    };
  }, [inventory, sales]);

  // --------------------------------------------------
  // SUMMARY METRICS
  // --------------------------------------------------

  const summary = useMemo(() => {
    const rows = intelligence.rows;

    return {
      totalRecords: rows.length,
      totalUnits: rows.reduce(
        (sum, item) => sum + item.current_stock,
        0
      ),
      healthy: rows.filter(
        (item) => item.stock_status === "NORMAL"
      ).length,
      lowStock: rows.filter(
        (item) => item.stock_status === "LOW STOCK"
      ).length,
      outOfStock: rows.filter(
        (item) => item.stock_status === "OUT OF STOCK"
      ).length,
      overstock: rows.filter(
        (item) => item.stock_status === "OVERSTOCK"
      ).length,
      fastMoving: rows.filter(
        (item) => item.movementType === "FAST-MOVING"
      ).length,
      nonMoving: rows.filter(
        (item) => item.movementType === "NON-MOVING"
      ).length,
      highRisk: rows.filter(
        (item) =>
          item.riskLevel === "CRITICAL" ||
          item.riskLevel === "HIGH"
      ).length,
    };
  }, [intelligence]);

  // --------------------------------------------------
  // FILTER AND SORT
  // --------------------------------------------------

  const filteredInventory = useMemo(() => {
    const query = search.toLowerCase().trim();

    let result = intelligence.rows.filter((item) => {
      const searchMatch =
        String(item.product_name || "")
          .toLowerCase()
          .includes(query) ||
        String(item.store_name || "")
          .toLowerCase()
          .includes(query);

      const statusMatch =
        status === "All" || item.stock_status === status;

      const movementMatch =
        movement === "All" ||
        item.movementType === movement;

      return searchMatch && statusMatch && movementMatch;
    });

    result = [...result];

    if (sortBy === "risk") {
      const priority = {
        CRITICAL: 1,
        HIGH: 2,
        MEDIUM: 3,
        EXCESS: 4,
        NORMAL: 5,
      };

      result.sort(
        (a, b) =>
          priority[a.riskLevel] - priority[b.riskLevel]
      );
    } else if (sortBy === "stock-low") {
      result.sort(
        (a, b) => a.current_stock - b.current_stock
      );
    } else if (sortBy === "velocity") {
      result.sort(
        (a, b) => b.dailyVelocity - a.dailyVelocity
      );
    } else if (sortBy === "days-cover") {
      result.sort(
        (a, b) =>
          (a.daysCover ?? Infinity) -
          (b.daysCover ?? Infinity)
      );
    }

    return result;
  }, [intelligence, search, status, movement, sortBy]);

  const getStatusClass = (value) => {
    return String(value || "")
      .toLowerCase()
      .replaceAll(" ", "-");
  };

  const getRiskClass = (value) => {
    return String(value || "").toLowerCase();
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="ri-page">
      <style>{`
        .ri-page {
          color: #172033;
          width: 100%;
          padding-bottom: 30px;
        }
        .ri-heading {
          display:flex;
          justify-content:space-between;
          align-items:flex-start;
          gap:16px;
          margin-bottom:24px;
          flex-wrap:wrap;
        }
        .ri-heading h1 {
          font-size:26px;
          font-weight:750;
          margin:0 0 7px;
          letter-spacing:-.6px;
        }
        .ri-heading p {
          color:#778196;
          margin:0;
          font-size:13px;
        }
        .ri-heading-actions {
          display:flex;
          gap:10px;
          align-items:center;
          flex-wrap:wrap;
        }
        .ri-refresh {
          border:1px solid #dce2ec;
          background:#fff;
          color:#26344d;
          border-radius:9px;
          padding:10px 15px;
          font-weight:650;
          cursor:pointer;
        }
        .ri-refresh:hover {
          background:#f3f6fb;
        }
        .ri-refresh:disabled {
          opacity:.6;
          cursor:wait;
        }
        .ri-updated {
          font-size:11px;
          color:#8993a5;
        }
        .ri-section-title {
          font-size:15px;
          font-weight:750;
          margin:25px 0 13px;
          color:#202c40;
        }
        .ri-kpis {
          display:grid;
          grid-template-columns:repeat(4,minmax(0,1fr));
          gap:14px;
        }
        .ri-kpi {
          background:#fff;
          border:1px solid #e7ebf2;
          border-radius:13px;
          padding:17px;
          min-width:0;
          box-shadow:0 2px 8px rgba(22,34,55,.025);
        }
        .ri-kpi-label {
          color:#7c8799;
          font-size:12px;
          font-weight:600;
        }
        .ri-kpi-value {
          font-size:25px;
          font-weight:780;
          margin-top:9px;
          letter-spacing:-.5px;
          color:#1b2940;
        }
        .ri-kpi-note {
          color:#929bad;
          font-size:11px;
          margin-top:5px;
        }
        .ri-kpi.accent-blue { border-top:3px solid #4779db; }
        .ri-kpi.accent-green { border-top:3px solid #20a477; }
        .ri-kpi.accent-orange { border-top:3px solid #e9a23b; }
        .ri-kpi.accent-red { border-top:3px solid #df5d66; }
        .ri-insight-grid {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:14px;
        }
        .ri-insight {
          background:#fff;
          border:1px solid #e7ebf2;
          border-radius:12px;
          padding:16px;
        }
        .ri-insight-top {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:8px;
        }
        .ri-insight-title {
          font-size:12px;
          color:#758196;
          font-weight:650;
        }
        .ri-insight-value {
          font-size:23px;
          font-weight:760;
          margin-top:9px;
          color:#202d43;
        }
        .ri-insight-description {
          font-size:11px;
          color:#929bad;
          margin-top:4px;
          line-height:1.5;
        }
        .ri-dot {
          width:9px;
          height:9px;
          border-radius:50%;
          background:#4779db;
        }
        .ri-dot.orange { background:#e9a23b; }
        .ri-dot.red { background:#df5d66; }
        .ri-dot.green { background:#20a477; }
        .ri-toolbar {
          display:flex;
          gap:10px;
          flex-wrap:wrap;
          align-items:center;
          background:#fff;
          border:1px solid #e7ebf2;
          border-radius:12px;
          padding:13px;
          margin-bottom:12px;
        }
        .ri-search {
          flex:1;
          min-width:190px;
        }
        .ri-search input,
        .ri-toolbar select {
          width:100%;
          height:39px;
          border:1px solid #dfe5ee;
          background:#fff;
          color:#344158;
          border-radius:8px;
          padding:0 11px;
          outline:none;
          font-size:12px;
        }
        .ri-search input:focus,
        .ri-toolbar select:focus {
          border-color:#7095e0;
          box-shadow:0 0 0 3px rgba(71,121,219,.1);
        }
        .ri-filter {
          width:160px;
        }
        .ri-table-wrap {
          background:#fff;
          border:1px solid #e7ebf2;
          border-radius:12px;
          overflow:auto;
        }
        .ri-table {
          width:100%;
          border-collapse:collapse;
          min-width:1050px;
          font-size:12px;
        }
        .ri-table th {
          background:#f7f9fc;
          color:#778297;
          text-align:left;
          padding:14px 13px;
          font-size:10px;
          letter-spacing:.45px;
          text-transform:uppercase;
          white-space:nowrap;
          border-bottom:1px solid #e8edf4;
        }
        .ri-table td {
          padding:14px 13px;
          border-bottom:1px solid #edf0f5;
          color:#48556b;
          white-space:nowrap;
        }
        .ri-table tbody tr:hover {
          background:#fafbfd;
        }
        .ri-table tbody tr:last-child td {
          border-bottom:0;
        }
        .ri-product {
          color:#25334b;
          font-weight:700;
        }
        .ri-subtext {
          display:block;
          color:#9aa3b2;
          font-size:10px;
          margin-top:4px;
        }
        .ri-pill {
          display:inline-flex;
          align-items:center;
          padding:5px 8px;
          border-radius:20px;
          font-size:10px;
          font-weight:750;
          letter-spacing:.1px;
        }
        .ri-pill.normal,
        .ri-pill.active,
        .ri-pill.moderate {
          color:#16835f;
          background:#e8f7f0;
        }
        .ri-pill.low-stock,
        .ri-pill.medium,
        .ri-pill.slow-moving {
          color:#a86b13;
          background:#fff4df;
        }
        .ri-pill.out-of-stock,
        .ri-pill.critical,
        .ri-pill.high,
        .ri-pill.non-moving {
          color:#c33e4a;
          background:#ffeaec;
        }
        .ri-pill.overstock,
        .ri-pill.excess {
          color:#6550b6;
          background:#f0edff;
        }
        .ri-pill.no-recent-sales {
          color:#69758a;
          background:#eef1f5;
        }
        .ri-stock {
          font-weight:750;
          color:#25334b;
        }
        .ri-meter {
          width:75px;
          height:5px;
          background:#edf0f5;
          border-radius:10px;
          overflow:hidden;
          margin-top:5px;
        }
        .ri-meter span {
          display:block;
          height:100%;
          background:#4d83df;
          border-radius:10px;
        }
        .ri-empty,
        .ri-loading,
        .ri-error {
          padding:35px 18px;
          text-align:center;
          color:#8490a2;
          font-size:13px;
        }
        .ri-error {
          background:#fff0f1;
          border:1px solid #f5c9ce;
          color:#a83d48;
          border-radius:10px;
          margin-bottom:15px;
        }
        .ri-footnote {
          color:#929bad;
          font-size:11px;
          line-height:1.6;
          margin-top:12px;
        }
        .ri-table-footer {
          display:flex;
          justify-content:space-between;
          gap:10px;
          flex-wrap:wrap;
          padding:12px 3px;
          color:#8993a5;
          font-size:11px;
        }
        @media(max-width:1100px) {
          .ri-kpis { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .ri-insight-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        @media(max-width:650px) {
          .ri-kpis { grid-template-columns:1fr 1fr; gap:9px; }
          .ri-kpi { padding:13px; }
          .ri-kpi-value { font-size:21px; }
          .ri-insight-grid { grid-template-columns:1fr; }
          .ri-filter { width:100%; }
          .ri-heading h1 { font-size:23px; }
        }
      `}</style>

      <div className="ri-heading">
        <div>
          <h1>Inventory Intelligence</h1>
          <p>
            Monitor stock health, product movement and inventory
            risk across your stores.
          </p>
        </div>

        <div className="ri-heading-actions">
          {lastRefreshed && (
            <span className="ri-updated">
              Updated {lastRefreshed.toLocaleTimeString("en-IN")}
            </span>
          )}

          <button
            className="ri-refresh"
            onClick={fetchInventoryData}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh Data"}
          </button>
        </div>
      </div>

      {error && <div className="ri-error">{error}</div>}

      <div className="ri-kpis">
        <div className="ri-kpi accent-blue">
          <div className="ri-kpi-label">Inventory Records</div>
          <div className="ri-kpi-value">
            {formatNumber(summary.totalRecords)}
          </div>
          <div className="ri-kpi-note">
            Product and store combinations
          </div>
        </div>

        <div className="ri-kpi accent-green">
          <div className="ri-kpi-label">Total Available Units</div>
          <div className="ri-kpi-value">
            {formatNumber(summary.totalUnits)}
          </div>
          <div className="ri-kpi-note">
            Combined current stock
          </div>
        </div>

        <div className="ri-kpi accent-orange">
          <div className="ri-kpi-label">Low Stock Records</div>
          <div className="ri-kpi-value">
            {formatNumber(summary.lowStock)}
          </div>
          <div className="ri-kpi-note">
            Below product reorder level
          </div>
        </div>

        <div className="ri-kpi accent-red">
          <div className="ri-kpi-label">Critical Stock Records</div>
          <div className="ri-kpi-value">
            {formatNumber(summary.outOfStock)}
          </div>
          <div className="ri-kpi-note">
            Currently out of stock
          </div>
        </div>
      </div>

      <h2 className="ri-section-title">
        Inventory Intelligence Overview
      </h2>

      <div className="ri-insight-grid">
        <div className="ri-insight">
          <div className="ri-insight-top">
            <span className="ri-insight-title">
              Fast-Moving Products
            </span>
            <span className="ri-dot green" />
          </div>
          <div className="ri-insight-value">
            {formatNumber(summary.fastMoving)}
          </div>
          <div className="ri-insight-description">
            Higher sales velocity compared with the median
            active inventory record.
          </div>
        </div>

        <div className="ri-insight">
          <div className="ri-insight-top">
            <span className="ri-insight-title">
              Non-Moving Products
            </span>
            <span className="ri-dot orange" />
          </div>
          <div className="ri-insight-value">
            {formatNumber(summary.nonMoving)}
          </div>
          <div className="ri-insight-description">
            No recorded sales in the last 90 days.
          </div>
        </div>

        <div className="ri-insight">
          <div className="ri-insight-top">
            <span className="ri-insight-title">
              High Stock-Risk Records
            </span>
            <span className="ri-dot red" />
          </div>
          <div className="ri-insight-value">
            {formatNumber(summary.highRisk)}
          </div>
          <div className="ri-insight-description">
            Out of stock, below reorder level or
            estimated cover of 7 days or less.
          </div>
        </div>
      </div>

      <h2 className="ri-section-title">
        Stock Movement & Risk Analysis
      </h2>

      <div className="ri-toolbar">
        <div className="ri-search">
          <input
            type="text"
            placeholder="Search product or store..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="ri-filter">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="All">All Stock Status</option>
            <option value="NORMAL">Healthy</option>
            <option value="LOW STOCK">Low Stock</option>
            <option value="OUT OF STOCK">Out of Stock</option>
            <option value="OVERSTOCK">Overstock</option>
          </select>
        </div>

        <div className="ri-filter">
          <select
            value={movement}
            onChange={(e) => setMovement(e.target.value)}
          >
            <option value="All">All Movement Types</option>
            <option value="FAST-MOVING">Fast Moving</option>
            <option value="MODERATE">Moderate</option>
            <option value="SLOW-MOVING">Slow Moving</option>
            <option value="NON-MOVING">Non-Moving</option>
          </select>
        </div>

        <div className="ri-filter">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="risk">Sort: Highest Risk</option>
            <option value="stock-low">Sort: Lowest Stock</option>
            <option value="velocity">Sort: Highest Sales</option>
            <option value="days-cover">Sort: Lowest Days Cover</option>
          </select>
        </div>
      </div>

      <div className="ri-table-wrap">
        {loading ? (
          <div className="ri-loading">
            Analysing inventory and sales records...
          </div>
        ) : filteredInventory.length === 0 ? (
          <div className="ri-empty">
            No inventory records match your filters.
          </div>
        ) : (
          <table className="ri-table">
            <thead>
              <tr>
                <th>Product / Store</th>
                <th>Current Stock</th>
                <th>Stock Status</th>
                <th>Units Sold (30D)</th>
                <th>Daily Velocity</th>
                <th>Days of Cover</th>
                <th>Movement</th>
                <th>Risk Level</th>
                <th>Last Updated</th>
              </tr>
            </thead>

            <tbody>
              {filteredInventory.map((item) => (
                <tr key={item.inventory_id}>
                  <td>
                    <span className="ri-product">
                      {item.product_name}
                    </span>
                    <span className="ri-subtext">
                      {item.store_name}
                    </span>
                  </td>

                  <td>
                    <span className="ri-stock">
                      {formatNumber(item.current_stock)}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`ri-pill ${getStatusClass(
                        item.stock_status
                      )}`}
                    >
                      {item.stock_status}
                    </span>
                  </td>

                  <td>{formatNumber(item.units30)}</td>

                  <td>
                    {formatNumber(item.dailyVelocity)}
                    <span className="ri-subtext">Units / day</span>
                  </td>

                  <td>
                    {item.daysCover === null
                      ? "—"
                      : `${formatNumber(item.daysCover)} days`}
                  </td>

                  <td>
                    <span
                      className={`ri-pill ${getStatusClass(
                        item.movementType
                      )}`}
                    >
                      {item.movementType}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`ri-pill ${getRiskClass(
                        item.riskLevel
                      )}`}
                    >
                      {item.riskLevel}
                    </span>
                  </td>

                  <td>{formatDate(item.last_updated)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="ri-table-footer">
        <span>
          Showing {filteredInventory.length} of{" "}
          {intelligence.rows.length} inventory records
        </span>
        <span>
          Sales analysis uses the previous 30 and 90 days.
        </span>
      </div>

      <p className="ri-footnote">
        Intelligence methodology: Daily sales velocity is calculated
        as units sold in the last 30 days divided by 30. Days of
        cover estimates how long current stock may last at that
        rate. Fast-moving products are identified relative to the
        median positive sales velocity. Non-moving means no sales
        were recorded in the last 90 days. These are analytical
        indicators, not guaranteed demand forecasts.
      </p>
    </div>
  );
}

export default Inventory;

