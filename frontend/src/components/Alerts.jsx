import { useEffect, useState } from "react";
import { API_BASE } from "../config";
import "./Alerts.css";

function Alerts() {
  const [data, setData] = useState({
    summary: {
      total: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    },
    alerts: [],
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/api/alerts`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch alerts");
        }
        return response.json();
      })
      .then((result) => {
        setData(result);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Alerts Error:", error);
        setLoading(false);
      });
  }, []);

  const getIcon = (severity) => {
    if (severity === "CRITICAL") return "🚨";
    if (severity === "HIGH") return "⚠️";
    if (severity === "MEDIUM") return "🔔";
    return "ℹ️";
  };

  return (
    <div className="products-page">
      <div className="page-header">
        <div>
          <h1>Inventory Alerts</h1>
          <p>Important stock and supplier issues that need attention</p>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading alerts...</div>
      ) : (
        <>
          {/* Alert Summary */}
          <div className="inventory-summary">

            <div className="inventory-mini-card">
              <span>Total Alerts</span>
              <strong>{data.summary.total}</strong>
            </div>

            <div className="inventory-mini-card critical-card">
              <span>Critical</span>
              <strong>{data.summary.critical}</strong>
            </div>

            <div className="inventory-mini-card high-card">
              <span>High</span>
              <strong>{data.summary.high}</strong>
            </div>

            <div className="inventory-mini-card medium-card">
              <span>Medium</span>
              <strong>{data.summary.medium}</strong>
            </div>

            <div className="inventory-mini-card low-card">
              <span>Low</span>
              <strong>{data.summary.low}</strong>
            </div>

          </div>

          {/* Alerts List */}
          <div className="panel alerts-panel">

            <div className="panel-header">
              <div>
                <h2>Active Alerts</h2>
                <p>Issues detected from current inventory and supplier data</p>
              </div>
            </div>

            {data.alerts.length === 0 ? (
              <div className="no-alerts">
                <div className="no-alerts-icon">✓</div>
                <h3>No Active Alerts</h3>
                <p>
                  Your inventory currently has no detected issues.
                </p>
              </div>
            ) : (
              <div className="alerts-list">

                {data.alerts.map((alert, index) => (
                  <div
                    className={`alert-card ${alert.severity.toLowerCase()}`}
                    key={index}
                  >

                    <div className="alert-icon">
                      {getIcon(alert.severity)}
                    </div>

                    <div className="alert-content">

                      <div className="alert-top">
                        <h3>{alert.title}</h3>

                        <span className="severity-badge">
                          {alert.severity}
                        </span>
                      </div>

                      <p>{alert.message}</p>

                      <div className="alert-details">

                        {alert.product_name && (
                          <span>
                            <strong>Product:</strong>{" "}
                            {alert.product_name}
                          </span>
                        )}

                        {alert.store_name && (
                          <span>
                            <strong>Store:</strong>{" "}
                            {alert.store_name}
                          </span>
                        )}

                        {alert.current_stock !== undefined && (
                          <span>
                            <strong>Current Stock:</strong>{" "}
                            {alert.current_stock}
                          </span>
                        )}

                        {alert.reorder_level !== undefined && (
                          <span>
                            <strong>Reorder Level:</strong>{" "}
                            {alert.reorder_level}
                          </span>
                        )}

                        {alert.supplier_name && (
                          <span>
                            <strong>Supplier:</strong>{" "}
                            {alert.supplier_name}
                          </span>
                        )}

                        {alert.supplier_rating !== undefined && (
                          <span>
                            <strong>Rating:</strong>{" "}
                            {alert.supplier_rating}
                          </span>
                        )}

                      </div>

                    </div>
                  </div>
                ))}

              </div>
            )}

          </div>
        </>
      )}
    </div>
  );
}

export default Alerts;