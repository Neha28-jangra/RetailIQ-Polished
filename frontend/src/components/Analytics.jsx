import { useCallback, useEffect, useMemo, useState } from "react";
import { API_BASE } from "../config";
import axios from "axios";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import "./AnalyticsReorderCharts.css";

const API_URL = API_BASE;

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const number = (value) => Number(value || 0).toLocaleString("en-IN");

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

function EmptyChart({ message = "No records available for this chart." }) {
  return <div className="riq-chart-empty">{message}</div>;
}

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadAnalytics = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/analytics`);
      setAnalytics(response.data);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Analytics error:", err);
      setError("Analytics data could not be loaded. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadAnalytics, 0);
    const interval = window.setInterval(loadAnalytics, 60000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [loadAnalytics]);

  const chartData = useMemo(() => {
    if (!analytics) return { categories: [], products: [], stores: [], risks: [] };

    return {
      categories: (analytics.category_revenue || []).map((item) => ({
        name: item.category_name || "Uncategorised",
        revenue: Number(item.revenue || 0),
      })),
      products: (analytics.top_products || []).map((item) => ({
        name: item.product_name || "Product",
        units: Number(item.units_sold || 0),
        revenue: Number(item.revenue || 0),
      })),
      stores: (analytics.store_performance || []).map((item) => ({
        name: item.store_name || "Store",
        revenue: Number(item.revenue || 0),
        units: Number(item.units_sold || 0),
      })),
      risks: [
        {
          name: "Out of stock",
          value: (analytics.inventory_risk || []).filter(
            (item) => Number(item.current_stock || 0) <= 0
          ).length,
        },
        {
          name: "At/below reorder level",
          value: (analytics.inventory_risk || []).filter(
            (item) => Number(item.current_stock || 0) > 0
          ).length,
        },
      ].filter((item) => item.value > 0),
    };
  }, [analytics]);

  if (loading) {
    return <div className="riq-data-state">Loading business analytics…</div>;
  }

  if (error && !analytics) {
    return (
      <div className="riq-data-state riq-data-error">
        <strong>Unable to load analytics</strong>
        <p>{error}</p>
        <button onClick={loadAnalytics}>Try again</button>
      </div>
    );
  }

  const totalRevenue = Number(analytics?.total_revenue || 0);
  const totalUnits = Number(analytics?.total_units || 0);
  const riskCount = (analytics?.inventory_risk || []).length;

  return (
    <div className="riq-insights-page">
      <div className="riq-insights-toolbar">
        <div>
          <span className="riq-section-kicker">PERFORMANCE INTELLIGENCE</span>
          <h2>Business Analytics</h2>
          <p>
            Understand what sells, where revenue comes from, and which stock
            needs attention.
          </p>
        </div>

        <div className="riq-refresh-group">
          <span>
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Live database data"}
          </span>
          <button onClick={loadAnalytics}>↻ Refresh</button>
        </div>
      </div>

      {error && (
        <div className="riq-inline-warning">
          {error} Showing the last successfully loaded data.
        </div>
      )}

      <section className="riq-insight-kpis">
        <article className="riq-insight-kpi">
          <span>Total revenue</span>
          <strong>{currency(totalRevenue)}</strong>
          <small>Revenue recorded in sales</small>
        </article>

        <article className="riq-insight-kpi">
          <span>Units sold</span>
          <strong>{number(totalUnits)}</strong>
          <small>Total quantity sold</small>
        </article>

        <article className="riq-insight-kpi">
          <span>Top-selling product</span>
          <strong className="riq-kpi-text">
            {analytics?.top_product?.product_name || "—"}
          </strong>
          <small>{number(analytics?.top_product?.units_sold)} units sold</small>
        </article>

        <article className="riq-insight-kpi">
          <span>Best-performing store</span>
          <strong className="riq-kpi-text">
            {analytics?.best_store?.store_name || "—"}
          </strong>
          <small>{currency(analytics?.best_store?.revenue)} revenue</small>
        </article>
      </section>

      <div className="riq-insight-grid">
        <ChartCard
          title="Revenue by category"
          subtitle="Which product categories contribute the most revenue?"
        >
          {chartData.categories.length ? (
            <ResponsiveContainer width="100%" height={290}>
              <BarChart
                data={chartData.categories}
                margin={{ top: 12, right: 12, left: 4, bottom: 45 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6" />
                <XAxis
                  dataKey="name"
                  angle={-22}
                  textAnchor="end"
                  interval={0}
                  height={65}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <YAxis
                  tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  width={82}
                />
                <Tooltip formatter={(value) => currency(value)} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#3157d5"
                  radius={[7, 7, 0, 0]}
                  maxBarSize={54}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </ChartCard>

        <ChartCard
          title="Top-selling products"
          subtitle="Ranked by units sold, with revenue shown on hover."
        >
          {chartData.products.length ? (
            <ResponsiveContainer width="100%" height={290}>
              <BarChart
                data={chartData.products}
                layout="vertical"
                margin={{ top: 8, right: 18, left: 12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf1f6" />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={112}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                />
                <Tooltip
                  formatter={(value, name) =>
                    name === "Units sold" ? number(value) : currency(value)
                  }
                />
                <Bar
                  dataKey="units"
                  name="Units sold"
                  fill="#16a36a"
                  radius={[0, 7, 7, 0]}
                  maxBarSize={25}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </ChartCard>

        <ChartCard
          title="Store performance"
          subtitle="Compare revenue generated by each store."
        >
          {chartData.stores.length ? (
            <ResponsiveContainer width="100%" height={290}>
              <BarChart
                data={chartData.stores}
                margin={{ top: 12, right: 12, left: 4, bottom: 45 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6" />
                <XAxis
                  dataKey="name"
                  angle={-20}
                  textAnchor="end"
                  interval={0}
                  height={62}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <YAxis
                  tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  width={82}
                />
                <Tooltip formatter={(value) => currency(value)} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#8b5cf6"
                  radius={[7, 7, 0, 0]}
                  maxBarSize={54}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </ChartCard>

        <ChartCard
          title="Inventory risk overview"
          subtitle="Items in the analytics risk list, grouped by stock condition."
        >
          {chartData.risks.length ? (
            <div className="riq-risk-chart-wrap">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={chartData.risks}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={4}
                  >
                    {chartData.risks.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={index === 0 ? "#e05252" : "#e6a23c"}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => number(value)} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>

              <div className="riq-risk-total">
                <strong>{number(riskCount)}</strong>
                <span>items flagged</span>
              </div>
            </div>
          ) : (
            <EmptyChart message="No inventory risk records were returned by the API." />
          )}
        </ChartCard>
      </div>

      <ChartCard
        title="Inventory items requiring attention"
        subtitle="A concise list of products at or below their configured reorder level."
        className="riq-full-chart-card"
      >
        {riskCount ? (
          <div className="riq-simple-table-wrap">
            <table className="riq-simple-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Store</th>
                  <th>Current stock</th>
                  <th>Reorder level</th>
                  <th>Condition</th>
                </tr>
              </thead>

              <tbody>
                {(analytics.inventory_risk || []).slice(0, 8).map((item, index) => {
                  const out = Number(item.current_stock || 0) <= 0;

                  return (
                    <tr key={`${item.product_id}-${item.store_name}-${index}`}>
                      <td>{item.product_name}</td>
                      <td>{item.store_name}</td>
                      <td>{number(item.current_stock)}</td>
                      <td>{number(item.reorder_level)}</td>
                      <td>
                        <span className={`riq-condition ${out ? "critical" : "warning"}`}>
                          {out ? "Out of stock" : "At/below reorder level"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyChart message="No inventory risks found." />}
      </ChartCard>

      <p className="riq-chart-footnote">
        All figures are calculated from records returned by your RetailIQ
        analytics API. No sample values are used.
      </p>
    </div>
  );
}

export default Analytics;