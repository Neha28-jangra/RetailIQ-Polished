import { useEffect, useMemo, useState } from "react";
import { API_BASE } from "../config";
import axios from "axios";

const API = API_BASE;

function Sales() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);

  const [search, setSearch] = useState("");
  const [storeFilter, setStoreFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    product_id: "",
    store_id: "",
    quantity: "",
    unit_price: "",
    discount: "0",
  });

  // =========================================================
  // FETCH SALES
  // =========================================================

  const fetchSales = async () => {
    try {
      const response = await axios.get(
        `${API}/api/sales`
      );

      setSales(response.data);
    } catch (err) {
      console.error("Sales error:", err);
      setError("Failed to load sales.");
    }
  };

  // =========================================================
  // FETCH PRODUCTS
  // =========================================================

  const fetchProducts = async () => {
    try {
      const response = await axios.get(
        `${API}/api/products`
      );

      setProducts(response.data);
    } catch (err) {
      console.error("Products error:", err);
      setError("Failed to load products.");
    }
  };

  // =========================================================
  // FETCH STORES
  // =========================================================

  const fetchStores = async () => {
    try {
      const response = await axios.get(
        `${API}/api/stores`
      );

      setStores(response.data);
    } catch (err) {
      console.error("Stores error:", err);
      setError("Failed to load stores.");
    }
  };

  // =========================================================
  // INITIAL LOAD
  // =========================================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      await Promise.all([
        fetchSales(),
        fetchProducts(),
        fetchStores(),
      ]);

      setLoading(false);
    };

    loadData();
  }, []);

  // =========================================================
  // PRODUCT CHANGE
  // =========================================================

  const handleProductChange = (e) => {
    const productId = e.target.value;

    const selectedProduct = products.find(
      (product) =>
        String(product.product_id) ===
        String(productId)
    );

    setFormData({
      ...formData,
      product_id: productId,
      unit_price: selectedProduct
        ? selectedProduct.selling_price
        : "",
    });

    setError("");
    setMessage("");
  };

  // =========================================================
  // FORM CHANGE
  // =========================================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
    setMessage("");
  };

  // =========================================================
  // CALCULATE FORM TOTAL
  // =========================================================

  const quantity = Number(
    formData.quantity || 0
  );

  const unitPrice = Number(
    formData.unit_price || 0
  );

  const discount = Number(
    formData.discount || 0
  );

  const calculatedTotal = Math.max(
    quantity * unitPrice - discount,
    0
  );

  // =========================================================
  // RECORD SALE
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!formData.product_id) {
      setError("Please select a product.");
      return;
    }

    if (!formData.store_id) {
      setError("Please select a store.");
      return;
    }

    if (
      !formData.quantity ||
      Number(formData.quantity) <= 0
    ) {
      setError(
        "Quantity must be greater than 0."
      );
      return;
    }

    if (Number(formData.unit_price) < 0) {
      setError(
        "Unit price cannot be negative."
      );
      return;
    }

    if (Number(formData.discount) < 0) {
      setError(
        "Discount cannot be negative."
      );
      return;
    }

    if (
      Number(formData.discount) >
      quantity * unitPrice
    ) {
      setError(
        "Discount cannot be greater than the total sale amount."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await axios.post(
        `${API}/api/sales`,
        {
          product_id: Number(
            formData.product_id
          ),
          store_id: Number(
            formData.store_id
          ),
          quantity: Number(
            formData.quantity
          ),
          unit_price: Number(
            formData.unit_price
          ),
          discount: Number(
            formData.discount
          ),
        }
      );

      setMessage(
        `Sale #${response.data.sale_id} recorded successfully. Stock updated from ${response.data.previous_stock} to ${response.data.new_stock}.`
      );

      setFormData({
        product_id: "",
        store_id: "",
        quantity: "",
        unit_price: "",
        discount: "0",
      });

      await fetchSales();

      setTimeout(() => {
        setShowForm(false);
        setMessage("");
      }, 1600);
    } catch (err) {
      console.error(
        "Record sale error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Failed to record sale."
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // FILTER SALES
  // =========================================================

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {

      const productName =
        sale.product_name?.toLowerCase() ||
        "";

      const storeName =
        sale.store_name?.toLowerCase() ||
        "";

      const searchValue =
        search.toLowerCase();

      const matchesSearch =
        productName.includes(searchValue) ||
        storeName.includes(searchValue) ||
        String(
          sale.sale_id
        ).includes(searchValue);

      const matchesStore =
        storeFilter === "All" ||
        sale.store_name === storeFilter;

      return (
        matchesSearch &&
        matchesStore
      );
    });
  }, [
    sales,
    search,
    storeFilter,
  ]);

  // =========================================================
  // SALES KPIs
  // =========================================================

  const totalRevenue = filteredSales.reduce(
    (sum, sale) =>
      sum +
      Number(
        sale.total_sales || 0
      ),
    0
  );

  const totalUnits = filteredSales.reduce(
    (sum, sale) =>
      sum +
      Number(
        sale.quantity || 0
      ),
    0
  );

  const totalTransactions =
    filteredSales.length;

  const averageSale =
    totalTransactions > 0
      ? totalRevenue /
        totalTransactions
      : 0;

  // =========================================================
  // REVENUE BY DATE
  // =========================================================

  const revenueByDate = useMemo(() => {

    const map = {};

    sales.forEach((sale) => {

      const rawDate =
        sale.sale_date;

      if (!rawDate) return;

      const date = new Date(
        rawDate
      );

      if (
        Number.isNaN(
          date.getTime()
        )
      ) {
        return;
      }

      const key =
        date.toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "short",
          }
        );

      map[key] =
        (map[key] || 0) +
        Number(
          sale.total_sales || 0
        );
    });

    return Object.entries(map)
      .slice(-10)
      .map(([date, revenue]) => ({
        date,
        revenue,
      }));

  }, [sales]);

  const maxDailyRevenue =
    revenueByDate.length > 0
      ? Math.max(
          ...revenueByDate.map(
            (item) => item.revenue
          )
        )
      : 1;

  // =========================================================
  // SALES BY PRODUCT
  // =========================================================

  const productSales = useMemo(() => {

    const map = {};

    sales.forEach((sale) => {

      const product =
        sale.product_name ||
        "Unknown";

      map[product] =
        (map[product] || 0) +
        Number(
          sale.total_sales || 0
        );
    });

    return Object.entries(map)
      .map(([name, revenue]) => ({
        name,
        revenue,
      }))
      .sort(
        (a, b) =>
          b.revenue - a.revenue
      )
      .slice(0, 6);

  }, [sales]);

  const maxProductRevenue =
    productSales.length > 0
      ? Math.max(
          ...productSales.map(
            (item) =>
              item.revenue
          )
        )
      : 1;

  // =========================================================
  // SALES BY STORE
  // =========================================================

  const storeSales = useMemo(() => {

    const map = {};

    sales.forEach((sale) => {

      const store =
        sale.store_name ||
        "Unknown";

      map[store] =
        (map[store] || 0) +
        Number(
          sale.total_sales || 0
        );
    });

    return Object.entries(map)
      .map(([name, revenue]) => ({
        name,
        revenue,
      }))
      .sort(
        (a, b) =>
          b.revenue - a.revenue
      )
      .slice(0, 6);

  }, [sales]);

  const maxStoreRevenue =
    storeSales.length > 0
      ? Math.max(
          ...storeSales.map(
            (item) =>
              item.revenue
          )
        )
      : 1;

  // =========================================================
  // TOP PRODUCT
  // =========================================================

  const topProduct =
    productSales.length > 0
      ? productSales[0]
      : null;

  // =========================================================
  // TOP STORE
  // =========================================================

  const topStore =
    storeSales.length > 0
      ? storeSales[0]
      : null;

  // =========================================================
  // FORMAT CURRENCY
  // =========================================================

  const formatCurrency = (value) => {
    return `₹${Number(
      value || 0
    ).toLocaleString("en-IN", {
      maximumFractionDigits: 0,
    })}`;
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="products-page">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="page-header">

        <div>
          <div className="eyebrow">
            SALES INTELLIGENCE
          </div>

          <h1>Sales</h1>

          <p>
            Monitor revenue, transactions and
            sales performance across your business.
          </p>
        </div>

        <button
          className="add-button"
          onClick={() => {
            setShowForm(!showForm);
            setError("");
            setMessage("");
          }}
        >
          {showForm
            ? "✕ Close"
            : "+ Record Sale"}
        </button>

      </div>

      {/* ===================================================
          KPI CARDS
      =================================================== */}

      <div className="analytics-kpi-grid">

        <div className="analytics-kpi-card">

          <div className="analytics-kpi-icon green">
            ₹
          </div>

          <div>
            <span>Total Revenue</span>

            <strong>
              {formatCurrency(
                totalRevenue
              )}
            </strong>

            <small>
              From filtered transactions
            </small>
          </div>

        </div>

        <div className="analytics-kpi-card">

          <div className="analytics-kpi-icon blue">
            #
          </div>

          <div>
            <span>Transactions</span>

            <strong>
              {totalTransactions}
            </strong>

            <small>
              Completed sales
            </small>
          </div>

        </div>

        <div className="analytics-kpi-card">

          <div className="analytics-kpi-icon purple">
            ◈
          </div>

          <div>
            <span>Units Sold</span>

            <strong>
              {totalUnits.toLocaleString(
                "en-IN"
              )}
            </strong>

            <small>
              Total quantity sold
            </small>
          </div>

        </div>

        <div className="analytics-kpi-card">

          <div className="analytics-kpi-icon orange">
            ↗
          </div>

          <div>
            <span>Average Sale</span>

            <strong>
              {formatCurrency(
                averageSale
              )}
            </strong>

            <small>
              Revenue per transaction
            </small>
          </div>

        </div>

      </div>

      {/* ===================================================
          RECORD SALE FORM
      =================================================== */}

      {showForm && (
        <div className="professional-form-panel">

          <div className="professional-panel-header">

            <div>
              <span className="panel-eyebrow">
                TRANSACTION MANAGEMENT
              </span>

              <h2>Record New Sale</h2>

              <p>
                Record a transaction and update
                inventory automatically.
              </p>
            </div>

            <button
              className="close-panel-button"
              onClick={() => {
                setShowForm(false);
                setError("");
                setMessage("");
              }}
            >
              ×
            </button>

          </div>

          <form onSubmit={handleSubmit}>

            <div className="professional-form-grid">

              <div className="form-field">

                <label>
                  Product
                </label>

                <select
                  name="product_id"
                  value={
                    formData.product_id
                  }
                  onChange={
                    handleProductChange
                  }
                >

                  <option value="">
                    Select product
                  </option>

                  {products.map(
                    (product) => (
                      <option
                        key={
                          product.product_id
                        }
                        value={
                          product.product_id
                        }
                      >
                        {
                          product.product_name
                        }
                      </option>
                    )
                  )}

                </select>

              </div>

              <div className="form-field">

                <label>
                  Store
                </label>

                <select
                  name="store_id"
                  value={
                    formData.store_id
                  }
                  onChange={
                    handleChange
                  }
                >

                  <option value="">
                    Select store
                  </option>

                  {stores.map(
                    (store) => (
                      <option
                        key={
                          store.store_id
                        }
                        value={
                          store.store_id
                        }
                      >
                        {
                          store.store_name
                        }
                      </option>
                    )
                  )}

                </select>

              </div>

              <div className="form-field">

                <label>
                  Quantity
                </label>

                <input
                  type="number"
                  name="quantity"
                  min="1"
                  value={
                    formData.quantity
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="Enter quantity"
                />

              </div>

              <div className="form-field">

                <label>
                  Unit Price
                </label>

                <input
                  type="number"
                  name="unit_price"
                  min="0"
                  step="0.01"
                  value={
                    formData.unit_price
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="Selling price"
                />

              </div>

              <div className="form-field">

                <label>
                  Discount
                </label>

                <input
                  type="number"
                  name="discount"
                  min="0"
                  step="0.01"
                  value={
                    formData.discount
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="Discount amount"
                />

              </div>

              <div className="form-field">

                <label>
                  Total Sale
                </label>

                <div className="calculated-total">
                  {formatCurrency(
                    calculatedTotal
                  )}
                </div>

              </div>

            </div>

            {error && (
              <div className="form-alert error">
                {error}
              </div>
            )}

            {message && (
              <div className="form-alert success">
                {message}
              </div>
            )}

            <div className="form-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setShowForm(false)
                }
              >
                Cancel
              </button>

              <button
                type="submit"
                className="add-button"
                disabled={saving}
              >
                {saving
                  ? "Recording..."
                  : "Record Sale"}
              </button>

            </div>

          </form>

        </div>
      )}

      {/* ===================================================
          REVENUE TREND
      =================================================== */}

      {!loading && (
        <div className="professional-chart-card revenue-trend-card">

          <div className="chart-card-header">

            <div>
              <span className="panel-eyebrow">
                REVENUE PERFORMANCE
              </span>

              <h2>Revenue Trend</h2>

              <p>
                Revenue generated across recent
                sales dates.
              </p>
            </div>

            {topProduct && (
              <div className="chart-highlight">

                <span>
                  Top Product
                </span>

                <strong>
                  {topProduct.name}
                </strong>

              </div>
            )}

          </div>

          {revenueByDate.length === 0 ? (
            <div className="chart-empty">
              No sales data available yet.
            </div>
          ) : (
            <div className="revenue-chart">

              <div className="revenue-bars">

                {revenueByDate.map(
                  (item) => {

                    const height =
                      Math.max(
                        (item.revenue /
                          maxDailyRevenue) *
                          100,
                        5
                      );

                    return (
                      <div
                        className="revenue-bar-column"
                        key={item.date}
                      >

                        <div className="revenue-bar-value">
                          {formatCurrency(
                            item.revenue
                          )}
                        </div>

                        <div className="revenue-bar-track">

                          <div
                            className="revenue-bar-fill"
                            style={{
                              height: `${height}%`,
                            }}
                          />

                        </div>

                        <span>
                          {item.date}
                        </span>

                      </div>
                    );
                  }
                )}

              </div>

            </div>
          )}

        </div>
      )}

      {/* ===================================================
          PRODUCT + STORE CHARTS
      =================================================== */}

      {!loading && (
        <div className="professional-chart-grid">

          {/* PRODUCT PERFORMANCE */}

          <div className="professional-chart-card">

            <div className="chart-card-header">

              <div>
                <span className="panel-eyebrow">
                  PRODUCT PERFORMANCE
                </span>

                <h2>Sales by Product</h2>

                <p>
                  Top products by generated revenue.
                </p>
              </div>

              <div className="chart-icon">
                ◈
              </div>

            </div>

            {productSales.length === 0 ? (
              <div className="chart-empty">
                No product sales data available.
              </div>
            ) : (
              <div className="horizontal-chart">

                {productSales.map(
                  (item) => (
                    <div
                      className="horizontal-chart-row"
                      key={item.name}
                    >

                      <div className="horizontal-chart-label">

                        <span
                          title={
                            item.name
                          }
                        >
                          {item.name}
                        </span>

                        <strong>
                          {formatCurrency(
                            item.revenue
                          )}
                        </strong>

                      </div>

                      <div className="horizontal-chart-track">

                        <div
                          className="horizontal-chart-fill sales-fill"
                          style={{
                            width: `${
                              (item.revenue /
                                maxProductRevenue) *
                              100
                            }%`,
                          }}
                        />

                      </div>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

          {/* STORE PERFORMANCE */}

          <div className="professional-chart-card">

            <div className="chart-card-header">

              <div>
                <span className="panel-eyebrow">
                  STORE PERFORMANCE
                </span>

                <h2>Sales by Store</h2>

                <p>
                  Revenue contribution by store.
                </p>
              </div>

              <div className="chart-icon">
                ▣
              </div>

            </div>

            {storeSales.length === 0 ? (
              <div className="chart-empty">
                No store sales data available.
              </div>
            ) : (
              <div className="horizontal-chart">

                {storeSales.map(
                  (item) => (
                    <div
                      className="horizontal-chart-row"
                      key={item.name}
                    >

                      <div className="horizontal-chart-label">

                        <span
                          title={
                            item.name
                          }
                        >
                          {item.name}
                        </span>

                        <strong>
                          {formatCurrency(
                            item.revenue
                          )}
                        </strong>

                      </div>

                      <div className="horizontal-chart-track">

                        <div
                          className="horizontal-chart-fill store-fill"
                          style={{
                            width: `${
                              (item.revenue /
                                maxStoreRevenue) *
                              100
                            }%`,
                          }}
                        />

                      </div>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </div>
      )}

      {/* ===================================================
          BUSINESS INSIGHTS
      =================================================== */}

      {!loading && (
        <div className="sales-insight-grid">

          <div className="sales-insight-card">

            <div className="insight-icon">
              ★
            </div>

            <div>
              <span>
                TOP PRODUCT
              </span>

              <strong>
                {topProduct
                  ? topProduct.name
                  : "No data"}
              </strong>

              <p>
                {topProduct
                  ? `${formatCurrency(
                      topProduct.revenue
                    )} revenue`
                  : "Record sales to generate insights."}
              </p>
            </div>

          </div>

          <div className="sales-insight-card">

            <div className="insight-icon">
              ▣
            </div>

            <div>
              <span>
                TOP STORE
              </span>

              <strong>
                {topStore
                  ? topStore.name
                  : "No data"}
              </strong>

              <p>
                {topStore
                  ? `${formatCurrency(
                      topStore.revenue
                    )} revenue`
                  : "No store performance data."}
              </p>
            </div>

          </div>

          <div className="sales-insight-card">

            <div className="insight-icon">
              ↗
            </div>

            <div>
              <span>
                SALES COVERAGE
              </span>

              <strong>
                {stores.length}
              </strong>

              <p>
                Stores available for transactions
              </p>
            </div>

          </div>

        </div>
      )}

      {/* ===================================================
          FILTERS
      =================================================== */}

      <div className="professional-filter-panel">

        <div className="filter-search">

          <span>
            ⌕
          </span>

          <input
            type="text"
            placeholder="Search product, store or sale ID..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

        </div>

        <select
          value={storeFilter}
          onChange={(e) =>
            setStoreFilter(e.target.value)
          }
        >

          <option value="All">
            All Stores
          </option>

          {stores.map(
            (store) => (
              <option
                key={store.store_id}
                value={store.store_name}
              >
                {store.store_name}
              </option>
            )
          )}

        </select>

      </div>

      {/* ===================================================
          TRANSACTION TABLE
      =================================================== */}

      <div className="professional-table-card">

        <div className="table-card-header">

          <div>
            <span className="panel-eyebrow">
              TRANSACTION HISTORY
            </span>

            <h2>Sales Transactions</h2>
          </div>

          <span className="table-count">
            {filteredSales.length} transactions
          </span>

        </div>

        {loading ? (
          <div className="table-message">
            Loading sales...
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="table-message">
            No sales found.
          </div>
        ) : (
          <div className="professional-table-wrapper">

            <table className="professional-table">

              <thead>

                <tr>
                  <th>SALE ID</th>
                  <th>PRODUCT</th>
                  <th>STORE</th>
                  <th>DATE</th>
                  <th>QTY</th>
                  <th>UNIT PRICE</th>
                  <th>DISCOUNT</th>
                  <th>TOTAL</th>
                </tr>

              </thead>

              <tbody>

                {filteredSales.map(
                  (sale) => (
                    <tr
                      key={
                        sale.sale_id
                      }
                    >

                      <td>
                        <span className="sale-id">
                          #
                          {
                            sale.sale_id
                          }
                        </span>
                      </td>

                      <td>

                        <div className="product-name-cell">

                          <div className="product-avatar sales-avatar">
                            {sale.product_name
                              ?.charAt(
                                0
                              )
                              ?.toUpperCase() ||
                              "S"}
                          </div>

                          <div>

                            <strong>
                              {
                                sale.product_name
                              }
                            </strong>

                            <small>
                              Product transaction
                            </small>

                          </div>

                        </div>

                      </td>

                      <td>
                        {
                          sale.store_name ||
                          "—"
                        }
                      </td>

                      <td>
                        {sale.sale_date
                          ? new Date(
                              sale.sale_date
                            ).toLocaleDateString(
                              "en-IN"
                            )
                          : "—"}
                      </td>

                      <td>
                        <strong>
                          {
                            sale.quantity
                          }
                        </strong>
                      </td>

                      <td>
                        {formatCurrency(
                          sale.unit_price
                        )}
                      </td>

                      <td>
                        {formatCurrency(
                          sale.discount
                        )}
                      </td>

                      <td>
                        <strong className="revenue-cell">
                          {formatCurrency(
                            sale.total_sales
                          )}
                        </strong>
                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

      <div className="product-count">
        Showing{" "}
        {filteredSales.length}{" "}
        of{" "}
        {sales.length} transactions
      </div>

    </div>
  );
}

export default Sales;