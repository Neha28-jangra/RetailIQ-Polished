import { useCallback, useEffect, useMemo, useState } from "react";
import { API_BASE } from "../config";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import "./AnalyticsReorderCharts.css";
const API_URL = API_BASE;

const STATUS_COLORS = {
  "REORDER NOW": "#e05252",
  "PLAN REORDER": "#e6a23c",
  HEALTHY: "#16a36a",
};

const number = (value) =>
  Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <section className={`riq-chart-card ${className}`}>
      <div className="riq-chart-heading">
        <div><h3>{title}</h3><p>{subtitle}</p></div>
      </div>
      {children}
    </section>
  );
}

function ReorderRecommendations() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [filter, setFilter] = useState("ALL");

  const fetchRecommendations = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/reorder-recommendations`);

      if (!response.ok) {
        throw new Error("Failed to load reorder recommendations.");
      }

      const data = await response.json();

      setRecommendations(Array.isArray(data) ? data : []);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Reorder recommendations error:", err);
      setError(err.message || "Unable to load reorder recommendations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(fetchRecommendations, 0);
    const interval = window.setInterval(fetchRecommendations, 60000);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [fetchRecommendations]);

  const summary = useMemo(() => {
    const reorderNow = recommendations.filter(
      (item) => item.recommendation_status === "REORDER NOW"
    ).length;

    const planReorder = recommendations.filter(
      (item) => item.recommendation_status === "PLAN REORDER"
    ).length;

    const healthy = recommendations.filter(
      (item) => item.recommendation_status === "HEALTHY"
    ).length;

    return {
      total: recommendations.length,
      reorderNow,
      planReorder,
      healthy,
      estimatedCost: recommendations.reduce(
        (sum, item) => sum + Number(item.estimated_purchase_cost || 0),
        0
      ),
      totalSuggested: recommendations.reduce(
        (sum, item) => sum + Number(item.suggested_order_quantity || 0),
        0
      ),
    };
  }, [recommendations]);

  const filteredRecommendations = useMemo(() => {
    if (filter === "ALL") return recommendations;

    return recommendations.filter(
      (item) => item.recommendation_status === filter
    );
  }, [recommendations, filter]);

  const statusData = [
    {
      name: "Reorder now",
      value: summary.reorderNow,
      color: STATUS_COLORS["REORDER NOW"],
    },
    {
      name: "Plan reorder",
      value: summary.planReorder,
      color: STATUS_COLORS["PLAN REORDER"],
    },
    {
      name: "Healthy",
      value: summary.healthy,
      color: STATUS_COLORS.HEALTHY,
    },
  ].filter((item) => item.value > 0);

  const quantityData = recommendations
    .filter((item) => Number(item.suggested_order_quantity || 0) > 0)
    .slice()
    .sort(
      (a, b) =>
        Number(b.suggested_order_quantity || 0) -
        Number(a.suggested_order_quantity || 0)
    )
    .slice(0, 8)
    .map((item) => ({
      name: item.product_name || "Product",
      quantity: Number(item.suggested_order_quantity || 0),
      store: item.store_name || "",
    }));

  const stockVsReorderData = recommendations
    .filter((item) => item.recommendation_status !== "HEALTHY")
    .slice()
    .sort(
      (a, b) =>
        Number(b.calculated_reorder_point || 0) - Number(b.current_stock || 0) -
        (Number(a.calculated_reorder_point || 0) - Number(a.current_stock || 0))
    )
    .slice(0, 8)
    .map((item) => ({
      name: item.product_name || "Product",
      current: Number(item.current_stock || 0),
      reorder: Number(item.calculated_reorder_point || 0),
    }));

  if (loading) {
    return (
      <div className="riq-data-state">
        Calculating stock recommendations…
      </div>
    );
  }

  if (error && !recommendations.length) {
    return (
      <div className="riq-data-state riq-data-error">
        <strong>Unable to load recommendations</strong>
        <p>{error}</p>
        <button onClick={fetchRecommendations}>Try again</button>
      </div>
    );
  }

  return (
    <div className="riq-insights-page">
      <div className="riq-insights-toolbar">
        <div>
          <span className="riq-section-kicker">INVENTORY INTELLIGENCE</span>
          <h2>Smart Reorder</h2>
          <p>
            Know what needs ordering, how much stock to replenish, and the
            estimated purchase value.
          </p>
        </div>

        <div className="riq-refresh-group">
          <span>
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Live API data"}
          </span>
          <button onClick={fetchRecommendations}>↻ Refresh</button>
        </div>
      </div>

      {error && (
        <div className="riq-inline-warning">
          {error} Showing the last successfully loaded data.
        </div>
      )}

      <section className="riq-insight-kpis riq-reorder-kpis">
        <article className="riq-insight-kpi">
          <span>Products analysed</span>
          <strong>{number(summary.total)}</strong>
          <small>Product-store records</small>
        </article>

        <article className="riq-insight-kpi is-critical">
          <span>Reorder now</span>
          <strong>{number(summary.reorderNow)}</strong>
          <small>Immediate attention</small>
        </article>

        <article className="riq-insight-kpi is-warning">
          <span>Plan reorder</span>
          <strong>{number(summary.planReorder)}</strong>
          <small>Prepare upcoming orders</small>
        </article>

        <article className="riq-insight-kpi is-healthy">
          <span>Healthy stock</span>
          <strong>{number(summary.healthy)}</strong>
          <small>Above target stock</small>
        </article>

        <article className="riq-insight-kpi">
          <span>Estimated order cost</span>
          <strong>{currency(summary.estimatedCost)}</strong>
          <small>Indicative purchase value</small>
        </article>
      </section>

      <div className="riq-insight-grid">
        <ChartCard
          title="Stock recommendation mix"
          subtitle="How inventory records are distributed across recommendation statuses."
        >
          {statusData.length ? (
            <div className="riq-risk-chart-wrap">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={94}
                    paddingAngle={4}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => number(value)} />
                </PieChart>
              </ResponsiveContainer>

              <div className="riq-risk-total">
                <strong>{number(summary.total)}</strong>
                <span>records reviewed</span>
              </div>

              <div className="riq-pie-legend">
                {statusData.map((entry) => (
                  <span key={entry.name}>
                    <i style={{ background: entry.color }} />
                    {entry.name}: <b>{entry.value}</b>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="riq-chart-empty">
              No recommendation records returned by the API.
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Suggested order quantities"
          subtitle="Top products by number of units recommended for replenishment."
        >
          {quantityData.length ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={quantityData}
                layout="vertical"
                margin={{ top: 8, right: 18, left: 12, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#edf1f6"
                />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={112}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                />
                <Tooltip formatter={(value) => `${number(value)} units`} />
                <Bar
                  dataKey="quantity"
                  name="Suggested quantity"
                  fill="#3157d5"
                  radius={[0, 7, 7, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="riq-chart-empty">
              No products currently have a suggested order quantity.
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Current stock vs reorder point"
          subtitle="Compare current stock with the calculated reorder threshold."
        >
          {stockVsReorderData.length ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={stockVsReorderData}
                margin={{ top: 12, right: 12, left: 4, bottom: 48 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#edf1f6"
                />
                <XAxis
                  dataKey="name"
                  angle={-20}
                  textAnchor="end"
                  interval={0}
                  height={68}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                />
                <YAxis tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip formatter={(value) => `${number(value)} units`} />
                <Legend />
                <Bar
                  dataKey="current"
                  name="Current stock"
                  fill="#e6a23c"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="reorder"
                  name="Reorder point"
                  fill="#3157d5"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="riq-chart-empty">
              No products are currently below their reorder point.
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Replenishment at a glance"
          subtitle="A short summary to support purchase planning."
        >
          <div className="riq-reorder-summary-list">
            <div>
              <span>Total units suggested</span>
              <strong>{number(summary.totalSuggested)} units</strong>
            </div>
            <div>
              <span>Records needing action</span>
              <strong>{number(summary.reorderNow + summary.planReorder)}</strong>
            </div>
            <div>
              <span>Estimated purchase value</span>
              <strong>{currency(summary.estimatedCost)}</strong>
            </div>
            <div>
              <span>Coverage target used</span>
              <strong>Lead time + 14 days</strong>
            </div>
          </div>

          <p className="riq-small-explainer">
            The reorder point considers average daily demand, supplier lead
            time and safety stock. Suggested quantities aim to cover lead time
            plus 14 days.
          </p>
        </ChartCard>
      </div>

      <section className="riq-chart-card riq-full-chart-card">
        <div className="riq-chart-heading riq-table-toolbar">
          <div>
            <h3>Product reorder recommendations</h3>
            <p>
              Review the suggested quantity and estimated cost before placing
              an order.
            </p>
          </div>

          <div className="riq-filter-tabs">
            {["ALL", "REORDER NOW", "PLAN REORDER", "HEALTHY"].map((value) => (
              <button
                key={value}
                className={filter === value ? "active" : ""}
                onClick={() => setFilter(value)}
              >
                {value === "ALL"
                  ? "All"
                  : value === "REORDER NOW"
                  ? "Reorder now"
                  : value === "PLAN REORDER"
                  ? "Plan reorder"
                  : "Healthy"}
              </button>
            ))}
          </div>
        </div>

        {filteredRecommendations.length ? (
          <div className="riq-simple-table-wrap">
            <table className="riq-simple-table riq-reorder-table">
              <thead>
                <tr>
                  <th>Product / category</th>
                  <th>Store</th>
                  <th>Current stock</th>
                  <th>Daily demand</th>
                  <th>Reorder point</th>
                  <th>Suggested order</th>
                  <th>Estimated cost</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecommendations.map((item) => (
                  <tr key={item.inventory_id}>
                    <td>
                      <strong>{item.product_name}</strong>
                      <small>{item.category_name}</small>
                    </td>
                    <td>{item.store_name}</td>
                    <td>{number(item.current_stock)}</td>
                    <td>{number(item.average_daily_demand)}</td>
                    <td>{number(item.calculated_reorder_point)}</td>
                    <td>
                      <strong className="riq-order-quantity">
                        {number(item.suggested_order_quantity)}
                      </strong>
                    </td>
                    <td>{currency(item.estimated_purchase_cost)}</td>
                    <td>
                      <span
                        className={`riq-condition ${
                          item.recommendation_status === "REORDER NOW"
                            ? "critical"
                            : item.recommendation_status === "PLAN REORDER"
                            ? "warning"
                            : "healthy"
                        }`}
                      >
                        {item.recommendation_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="riq-chart-empty">
            No records match this filter.
          </div>
        )}
      </section>

      <div className="riq-advisory-note">
        <strong>Decision support only</strong>
        <p>
          Recommendations are advisory. RetailIQ does not change stock
          quantities or place purchase orders automatically. Review demand,
          supplier availability and budget before ordering.
        </p>
      </div>

      <p className="riq-chart-footnote">
        Charts use live records returned by <code>/api/reorder-recommendations</code>.
        Estimated cost is calculated by the backend from suggested quantity
        and product purchase price.
      </p>
    </div>
  );
}

export default ReorderRecommendations;