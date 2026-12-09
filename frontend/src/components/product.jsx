import { useEffect, useMemo, useState } from "react";
import { API_BASE } from "../config";
import axios from "axios";

const API = API_BASE;

function Products() {
  const [products, setProducts] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [supplierList, setSupplierList] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    product_name: "",
    category_id: "",
    supplier_id: "",
    purchase_price: "",
    selling_price: "",
    reorder_level: "",
    lead_time_days: "",
    shelf_life_days: "",
    status: "Active",
  });

  // =========================================================
  // LOAD PRODUCTS
  // =========================================================

  const loadProducts = async () => {
    try {
      const response = await axios.get(`${API}/api/products`);
      setProducts(response.data);
    } catch (err) {
      console.error("Products error:", err);
      setError("Unable to load products.");
    }
  };

  // =========================================================
  // LOAD CATEGORIES
  // =========================================================

  const loadCategories = async () => {
    try {
      const response = await axios.get(`${API}/api/category`);
      setCategoryList(response.data);
    } catch (err) {
      console.error("Category error:", err);
    }
  };

  // =========================================================
  // LOAD SUPPLIERS
  // =========================================================

  const loadSuppliers = async () => {
    try {
      const response = await axios.get(`${API}/api/suppliers`);
      setSupplierList(response.data);
    } catch (err) {
      console.error("Supplier error:", err);
    }
  };

  // =========================================================
  // INITIAL LOAD
  // =========================================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      await Promise.all([
        loadProducts(),
        loadCategories(),
        loadSuppliers(),
      ]);

      setLoading(false);
    };

    loadData();
  }, []);

  // =========================================================
  // FORM HANDLING
  // =========================================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
    setMessage("");
  };

  const resetForm = () => {
    setFormData({
      product_name: "",
      category_id: "",
      supplier_id: "",
      purchase_price: "",
      selling_price: "",
      reorder_level: "",
      lead_time_days: "",
      shelf_life_days: "",
      status: "Active",
    });
  };

  // =========================================================
  // ADD PRODUCT
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!formData.product_name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (!formData.category_id) {
      setError("Please select a category.");
      return;
    }

    if (!formData.supplier_id) {
      setError("Please select a supplier.");
      return;
    }

    if (
      formData.purchase_price === "" ||
      Number(formData.purchase_price) < 0
    ) {
      setError("Enter a valid purchase price.");
      return;
    }

    if (
      formData.selling_price === "" ||
      Number(formData.selling_price) < 0
    ) {
      setError("Enter a valid selling price.");
      return;
    }

    if (
      formData.reorder_level === "" ||
      Number(formData.reorder_level) < 0
    ) {
      setError("Enter a valid reorder level.");
      return;
    }

    try {
      setSaving(true);

      await axios.post(`${API}/api/products`, {
        product_name: formData.product_name.trim(),
        category_id: Number(formData.category_id),
        supplier_id: Number(formData.supplier_id),
        purchase_price: Number(formData.purchase_price),
        selling_price: Number(formData.selling_price),
        reorder_level: Number(formData.reorder_level),
        lead_time_days: Number(formData.lead_time_days || 0),
        shelf_life_days:
          formData.shelf_life_days === ""
            ? null
            : Number(formData.shelf_life_days),
        status: formData.status,
      });

      setMessage("Product added successfully.");

      resetForm();

      await loadProducts();

      setTimeout(() => {
        setShowForm(false);
        setMessage("");
      }, 1200);
    } catch (err) {
      console.error("Add product error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to add product."
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // FILTER PRODUCTS
  // =========================================================

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const productName =
        product.product_name?.toLowerCase() || "";

      const categoryName =
        product.category_name?.toLowerCase() || "";

      const matchesSearch =
        productName.includes(search.toLowerCase()) ||
        categoryName.includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" ||
        String(product.category_name) === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  // =========================================================
  // PRODUCT METRICS
  // =========================================================

  const totalProducts = products.length;

  const activeProducts = products.filter(
    (product) =>
      String(product.status).toLowerCase() === "active"
  ).length;

  const categories = [
    ...new Set(
      products
        .map((product) => product.category_name)
        .filter(Boolean)
    ),
  ];

  const averageMargin =
    products.length > 0
      ? products.reduce((sum, product) => {
          const purchase =
            Number(product.purchase_price) || 0;

          const selling =
            Number(product.selling_price) || 0;

          return (
            sum +
            (selling > 0
              ? ((selling - purchase) / selling) * 100
              : 0)
          );
        }, 0) / products.length
      : 0;

  // =========================================================
  // CATEGORY ANALYSIS
  // =========================================================

  const categoryData = useMemo(() => {
    const map = {};

    products.forEach((product) => {
      const category =
        product.category_name || "Uncategorized";

      map[category] = (map[category] || 0) + 1;
    });

    return Object.entries(map)
      .map(([name, count]) => ({
        name,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [products]);

  const maxCategoryCount =
    categoryData.length > 0
      ? Math.max(...categoryData.map((item) => item.count))
      : 1;

  // =========================================================
  // PRICE / MARGIN ANALYSIS
  // =========================================================

  const marginProducts = useMemo(() => {
    return products
      .map((product) => {
        const purchase =
          Number(product.purchase_price) || 0;

        const selling =
          Number(product.selling_price) || 0;

        const margin =
          selling > 0
            ? ((selling - purchase) / selling) * 100
            : 0;

        return {
          ...product,
          margin,
        };
      })
      .sort((a, b) => b.margin - a.margin)
      .slice(0, 6);
  }, [products]);

  // =========================================================
  // TOP PRODUCTS BY SELLING PRICE
  // =========================================================

  const priceProducts = useMemo(() => {
    return [...products]
      .sort(
        (a, b) =>
          Number(b.selling_price || 0) -
          Number(a.selling_price || 0)
      )
      .slice(0, 6);
  }, [products]);

  const maxPrice =
    priceProducts.length > 0
      ? Math.max(
          ...priceProducts.map((p) =>
            Number(p.selling_price || 0)
          )
        )
      : 1;

  // =========================================================
  // STATUS
  // =========================================================

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "active") return "status-active";

    if (value === "inactive") return "status-inactive";

    return "status-neutral";
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="products-page">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="page-header">

        <div>
          <div className="eyebrow">
            PRODUCT MANAGEMENT
          </div>

          <h1>Products</h1>

          <p>
            Manage your product catalog, pricing and
            product performance.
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
            : "+ Add Product"}
        </button>

      </div>

      {/* =====================================================
          KPI CARDS
      ===================================================== */}

      <div className="analytics-kpi-grid">

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-icon blue">
            ◈
          </div>

          <div>
            <span>Total Products</span>

            <strong>
              {totalProducts}
            </strong>

            <small>
              Entire catalog
            </small>
          </div>
        </div>

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-icon green">
            ✓
          </div>

          <div>
            <span>Active Products</span>

            <strong>
              {activeProducts}
            </strong>

            <small>
              Currently available
            </small>
          </div>
        </div>

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-icon purple">
            ◫
          </div>

          <div>
            <span>Categories</span>

            <strong>
              {categories.length}
            </strong>

            <small>
              Product segments
            </small>
          </div>
        </div>

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-icon orange">
            %
          </div>

          <div>
            <span>Avg. Margin</span>

            <strong>
              {averageMargin.toFixed(1)}%
            </strong>

            <small>
              Average selling margin
            </small>
          </div>
        </div>

      </div>

      {/* =====================================================
          ADD PRODUCT FORM
      ===================================================== */}

      {showForm && (
        <div className="professional-form-panel">

          <div className="professional-panel-header">

            <div>
              <span className="panel-eyebrow">
                CATALOG MANAGEMENT
              </span>

              <h2>Add New Product</h2>

              <p>
                Add a product to the RetailIQ catalog.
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
                <label>Product Name</label>

                <input
                  type="text"
                  name="product_name"
                  value={formData.product_name}
                  onChange={handleChange}
                  placeholder="e.g. Wireless Headphones"
                />
              </div>

              <div className="form-field">
                <label>Category</label>

                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                >
                  <option value="">
                    Select category
                  </option>

                  {categoryList.map((category) => (
                    <option
                      key={category.category_id}
                      value={category.category_id}
                    >
                      {category.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Supplier</label>

                <select
                  name="supplier_id"
                  value={formData.supplier_id}
                  onChange={handleChange}
                >
                  <option value="">
                    Select supplier
                  </option>

                  {supplierList.map((supplier) => (
                    <option
                      key={supplier.supplier_id}
                      value={supplier.supplier_id}
                    >
                      {supplier.supplier_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Purchase Price</label>

                <input
                  type="number"
                  name="purchase_price"
                  min="0"
                  step="0.01"
                  value={formData.purchase_price}
                  onChange={handleChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>Selling Price</label>

                <input
                  type="number"
                  name="selling_price"
                  min="0"
                  step="0.01"
                  value={formData.selling_price}
                  onChange={handleChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>Reorder Level</label>

                <input
                  type="number"
                  name="reorder_level"
                  min="0"
                  value={formData.reorder_level}
                  onChange={handleChange}
                  placeholder="e.g. 20"
                />
              </div>

              <div className="form-field">
                <label>Lead Time (Days)</label>

                <input
                  type="number"
                  name="lead_time_days"
                  min="0"
                  value={formData.lead_time_days}
                  onChange={handleChange}
                  placeholder="e.g. 7"
                />
              </div>

              <div className="form-field">
                <label>Shelf Life (Days)</label>

                <input
                  type="number"
                  name="shelf_life_days"
                  min="0"
                  value={formData.shelf_life_days}
                  onChange={handleChange}
                  placeholder="Optional"
                />
              </div>

              <div className="form-field">
                <label>Status</label>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="Active">
                    Active
                  </option>

                  <option value="Inactive">
                    Inactive
                  </option>
                </select>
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
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="add-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : "Save Product"}
              </button>

            </div>

          </form>

        </div>
      )}

      {/* =====================================================
          CHARTS
      ===================================================== */}

      {!loading && (
        <div className="professional-chart-grid">

          {/* CATEGORY CHART */}

          <div className="professional-chart-card">

            <div className="chart-card-header">

              <div>
                <span className="panel-eyebrow">
                  CATALOG MIX
                </span>

                <h2>Products by Category</h2>

                <p>
                  Distribution of products across categories.
                </p>
              </div>

              <div className="chart-icon">
                ◫
              </div>

            </div>

            {categoryData.length === 0 ? (
              <div className="chart-empty">
                No category data available.
              </div>
            ) : (
              <div className="horizontal-chart">

                {categoryData.map((item) => (
                  <div
                    className="horizontal-chart-row"
                    key={item.name}
                  >

                    <div className="horizontal-chart-label">
                      <span>{item.name}</span>
                      <strong>{item.count}</strong>
                    </div>

                    <div className="horizontal-chart-track">

                      <div
                        className="horizontal-chart-fill"
                        style={{
                          width: `${
                            (item.count /
                              maxCategoryCount) *
                            100
                          }%`,
                        }}
                      />

                    </div>

                  </div>
                ))}

              </div>
            )}

          </div>

          {/* PRICE CHART */}

          <div className="professional-chart-card">

            <div className="chart-card-header">

              <div>
                <span className="panel-eyebrow">
                  PRICE ANALYSIS
                </span>

                <h2>Top Selling Prices</h2>

                <p>
                  Highest-priced products in the catalog.
                </p>
              </div>

              <div className="chart-icon">
                ₹
              </div>

            </div>

            {priceProducts.length === 0 ? (
              <div className="chart-empty">
                No pricing data available.
              </div>
            ) : (
              <div className="vertical-chart">

                {priceProducts.map((product) => (
                  <div
                    className="vertical-chart-column"
                    key={product.product_id}
                  >

                    <div className="vertical-chart-value">
                      ₹
                      {Number(
                        product.selling_price || 0
                      ).toLocaleString("en-IN")}
                    </div>

                    <div className="vertical-chart-track">

                      <div
                        className="vertical-chart-fill"
                        style={{
                          height: `${
                            (Number(
                              product.selling_price ||
                                0
                            ) /
                              maxPrice) *
                            100
                          }%`,
                        }}
                      />

                    </div>

                    <div
                      className="vertical-chart-label"
                      title={product.product_name}
                    >
                      {product.product_name}
                    </div>

                  </div>
                ))}

              </div>
            )}

          </div>

        </div>
      )}

      {/* =====================================================
          MARGIN PERFORMANCE
      ===================================================== */}

      {!loading && marginProducts.length > 0 && (
        <div className="professional-chart-card margin-analysis-card">

          <div className="chart-card-header">

            <div>
              <span className="panel-eyebrow">
                PROFITABILITY
              </span>

              <h2>Product Margin Performance</h2>

              <p>
                Products ranked by selling margin.
              </p>
            </div>

            <div className="chart-icon">
              %
            </div>

          </div>

          <div className="margin-grid">

            {marginProducts.map((product) => (
              <div
                className="margin-item"
                key={product.product_id}
              >

                <div className="margin-item-top">

                  <strong
                    title={product.product_name}
                  >
                    {product.product_name}
                  </strong>

                  <span>
                    {product.margin.toFixed(1)}%
                  </span>

                </div>

                <div className="margin-track">

                  <div
                    className="margin-fill"
                    style={{
                      width: `${Math.min(
                        Math.max(product.margin, 0),
                        100
                      )}%`,
                    }}
                  />

                </div>

                <div className="margin-prices">

                  <span>
                    Cost ₹
                    {Number(
                      product.purchase_price || 0
                    ).toLocaleString("en-IN")}
                  </span>

                  <span>
                    Sell ₹
                    {Number(
                      product.selling_price || 0
                    ).toLocaleString("en-IN")}
                  </span>

                </div>

              </div>
            ))}

          </div>

        </div>
      )}

      {/* =====================================================
          FILTERS
      ===================================================== */}

      <div className="professional-filter-panel">

        <div className="filter-search">

          <span>⌕</span>

          <input
            type="text"
            placeholder="Search products or categories..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

        </div>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value)
          }
        >
          <option value="All">
            All Categories
          </option>

          {categories.map((category) => (
            <option
              key={category}
              value={category}
            >
              {category}
            </option>
          ))}
        </select>

      </div>

      {/* =====================================================
          PRODUCT TABLE
      ===================================================== */}

      <div className="professional-table-card">

        <div className="table-card-header">

          <div>
            <span className="panel-eyebrow">
              PRODUCT CATALOG
            </span>

            <h2>Product Inventory</h2>
          </div>

          <span className="table-count">
            {filteredProducts.length} products
          </span>

        </div>

        {loading ? (
          <div className="table-message">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="table-message">
            No products found.
          </div>
        ) : (
          <div className="professional-table-wrapper">

            <table className="professional-table">

              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>CATEGORY</th>
                  <th>SUPPLIER</th>
                  <th>PURCHASE</th>
                  <th>SELLING</th>
                  <th>MARGIN</th>
                  <th>REORDER</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>

                {filteredProducts.map((product) => {

                  const purchase =
                    Number(
                      product.purchase_price
                    ) || 0;

                  const selling =
                    Number(
                      product.selling_price
                    ) || 0;

                  const margin =
                    selling > 0
                      ? ((selling - purchase) /
                          selling) *
                        100
                      : 0;

                  return (
                    <tr
                      key={product.product_id}
                    >

                      <td>
                        <div className="product-name-cell">

                          <div className="product-avatar">
                            {product.product_name
                              ?.charAt(0)
                              ?.toUpperCase() || "P"}
                          </div>

                          <div>
                            <strong>
                              {product.product_name}
                            </strong>

                            <small>
                              #{product.product_id}
                            </small>
                          </div>

                        </div>
                      </td>

                      <td>
                        <span className="category-pill">
                          {product.category_name ||
                            "Uncategorized"}
                        </span>
                      </td>

                      <td>
                        {product.supplier_name ||
                          "—"}
                      </td>

                      <td>
                        ₹
                        {purchase.toLocaleString(
                          "en-IN"
                        )}
                      </td>

                      <td>
                        <strong>
                          ₹
                          {selling.toLocaleString(
                            "en-IN"
                          )}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={
                            margin >= 25
                              ? "margin-positive"
                              : margin >= 10
                              ? "margin-average"
                              : "margin-low"
                          }
                        >
                          {margin.toFixed(1)}%
                        </span>
                      </td>

                      <td>
                        {product.reorder_level ??
                          "—"}
                      </td>

                      <td>
                        <span
                          className={`status-pill ${getStatusClass(
                            product.status
                          )}`}
                        >
                          {product.status ||
                            "Unknown"}
                        </span>
                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

      </div>

      <div className="product-count">
        Showing {filteredProducts.length} of{" "}
        {products.length} products
      </div>

    </div>
  );
}

export default Products;