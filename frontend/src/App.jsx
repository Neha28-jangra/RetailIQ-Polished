import { API_BASE } from "./config";

import { useCallback, useEffect, useState } from "react";
import Products from "./components/product";
import Inventory from "./components/Inventory";
import Sales from "./components/Sales";
import Analytics from "./components/Analytics";
import Alerts from "./components/Alerts";
import Settings from "./components/Settings";
import ReorderRecommendations from "./components/ReorderRecommendations";
import { LayoutDashboard, Package, Boxes, RefreshCcw, TrendingUp, ChartPie, TriangleAlert, Settings as SettingsIcon, Bell } from "lucide-react";
import "./App.css";

const API_URL = API_BASE;

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Dashboard", icon: <LayoutDashboard size={18} /> },
      { name: "Products", icon: <Package size={18} /> },
      { name: "Inventory", icon: <Boxes size={18} /> },
      { name: "Smart Reorder", icon: <RefreshCcw size={18} /> },
    ],
  },
  {
    title: "INSIGHTS",
    items: [
      { name: "Sales", icon: <TrendingUp size={18} /> },
      { name: "Analytics", icon: <ChartPie size={18} /> },
      { name: "Alerts", icon: <TriangleAlert size={18} /> },
    ],
  },
];

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [apiStatus, setApiStatus] = useState("checking");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [alertData, setAlertData] = useState({
    summary: { total: 0, critical: 0, high: 0, medium: 0, low: 0 },
    alerts: [],
  });
  const [alertsLoading, setAlertsLoading] = useState(false);

  const [dashboardData, setDashboardData] = useState({
    total_products: 0,
    total_stock: 0,
    inventory_value: 0,
    low_stock: 0,
    out_of_stock: 0,
    total_transactions: 0,
    total_sales: 0,
  });

  const loadDashboard = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/dashboard`);

      if (!response.ok) {
        throw new Error("Dashboard API request failed");
      }

      const data = await response.json();
      setDashboardData(data);
      setApiStatus("online");
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Dashboard Error:", error);
      setApiStatus("offline");
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/notifications`);

      if (!response.ok) {
        throw new Error("Notifications API request failed");
      }

      const result = await response.json();
      const items = Array.isArray(result.notifications)
        ? result.notifications
        : [];

      setNotifications(items);
      setUnreadCount(
        Number(
          result.unreadCount ??
            items.filter((item) => !Number(item.is_read)).length
        )
      );
    } catch (error) {
      console.error("Load Notifications Error:", error);
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  const markNotificationRead = useCallback(async (notificationId) => {
    if (!notificationId) return;

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${notificationId}/read`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error("Mark notification as read failed");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          Number(item.notification_id) === Number(notificationId)
            ? { ...item, is_read: 1 }
            : item
        )
      );
      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Mark Notification Read Error:", error);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/alerts`);

      if (!response.ok) {
        throw new Error("Alerts API request failed");
      }

      const result = await response.json();

      setAlertData({
        summary: result.summary || {
          total: 0,
          critical: 0,
          high: 0,
          medium: 0,
          low: 0,
        },
        alerts: Array.isArray(result.alerts) ? result.alerts : [],
      });

      // /api/alerts saves the current alerts in the notifications table.
      // Fetch them after the alerts request completes so the dropdown stays in sync.
      await loadNotifications();
    } catch (error) {
      console.error("Notification Error:", error);
    } finally {
      setAlertsLoading(false);
    }
  }, [loadNotifications]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      loadDashboard();
      loadAlerts();
    }, 0);

    const interval = setInterval(() => {
      loadDashboard();
      loadAlerts();
    }, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [loadDashboard, loadAlerts]);

  const alertCount = Number(alertData.summary.total || 0);

  const navigate = (page) => {
    setActivePage(page);
    setMobileMenu(false);
    setNotificationOpen(false);
  };

  const renderPage = () => {
    switch (activePage) {
      case "Products":
        return <Products />;
      case "Inventory":
        return <Inventory />;
      case "Smart Reorder":
        return <ReorderRecommendations />;
      case "Sales":
        return <Sales />;
      case "Analytics":
        return <Analytics />;
      case "Alerts":
        return <Alerts />;
      case "Settings":
        return <Settings />;
      default:
        return (
          <Dashboard
            data={dashboardData}
            alertCount={alertCount}
            apiStatus={apiStatus}
            lastUpdated={lastUpdated}
            onNavigate={navigate}
            onRefresh={loadDashboard}
          />
        );
    }
  };

  return (
    <div className="retail-app">
      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        />
      )}

      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <button className="brand" onClick={() => navigate("Dashboard")}>
          <span className="brand-logo">R</span>
          <span className="brand-name">
            <strong>
              Retail<span>IQ</span>
            </strong>
            <small>SMART RETAIL INTELLIGENCE</small>
          </span>
        </button>

        <div className="workspace-selector">
          <div className="workspace-avatar">G</div>
          <div>
            <strong>General Store</strong>
            <small>Workspace</small>
          </div>
          <span className="workspace-arrow">⌄</span>
        </div>

        <nav className="sidebar-navigation">
          {navigation.map((group) => (
            <div className="navigation-group" key={group.title}>
              <p className="navigation-title">{group.title}</p>

              {group.items.map((item) => (
                <button
                  key={item.name}
                  className={`navigation-item ${
                    activePage === item.name ? "active" : ""
                  }`}
                  onClick={() => navigate(item.name)}
                >
                  <span className="navigation-icon">{item.icon}</span>
                  <span>{item.name}</span>

                  {item.name === "Alerts" && alertCount > 0 && (
                    <span className="navigation-count">{alertCount}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-insight-card">
            <span className="insight-star">✦</span>
            <strong>Smarter retail decisions</strong>
            <p>
              Use your business data to make better inventory decisions.
            </p>
            <button onClick={() => navigate("Smart Reorder")}>
              Explore insights →
            </button>
          </div>

          <button
            className={`navigation-item settings-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => navigate("Settings")}
          >
            <span className="navigation-icon"><SettingsIcon size={18} /></span>
            <span>Settings</span>
          </button>

          <div className="sidebar-profile">
            <div className="profile-avatar">RM</div>
            <div>
              <strong>Retail Manager</strong>
              <small>Administrator</small>
            </div>
            <span className="profile-menu">•••</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open menu"
            >
              ☰
            </button>

            <div className="breadcrumb">
              <span>RetailIQ</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className={`connection-status ${apiStatus}`}>
              <span />
              {apiStatus === "online"
                ? "System connected"
                : apiStatus === "offline"
                ? "API disconnected"
                : "Connecting..."}
            </div>

            <div className="notification-wrapper">
              <button
                className={`notification-button ${
                  notificationOpen ? "notification-active" : ""
                }`}
                onClick={() => {
                  const opening = !notificationOpen;
                  setNotificationOpen(opening);
                  if (opening) loadAlerts();
                }}
                title="Notifications"
                aria-label={`Open notifications, ${unreadCount} unread`}
                aria-expanded={notificationOpen}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="notification-count">{unreadCount}</span>
                )}
              </button>

              {notificationOpen && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <strong>Notifications</strong>
                      <p>{unreadCount} unread · {notifications.length} saved</p>
                    </div>

                    <button
                      onClick={loadAlerts}
                      title="Refresh notifications"
                      aria-label="Refresh notifications"
                    >
                      ↻
                    </button>
                  </div>

                  <div className="notification-summary">
                    <span className="notification-critical">
                      {alertData.summary.critical || 0} Critical
                    </span>
                    <span className="notification-high">
                      {alertData.summary.high || 0} High
                    </span>
                  </div>

                  <div className="notification-list">
                    {alertsLoading || notificationsLoading ? (
                      <p className="notification-empty">
                        Loading notifications...
                      </p>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">
                        <span>✓</span>
                        <strong>All clear!</strong>
                        <p>No saved inventory notifications yet.</p>
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((notification) => {
                        const isRead = Boolean(Number(notification.is_read));
                        const notificationId = notification.notification_id;

                        return (
                          <div
                            className={`notification-item ${String(
                              notification.severity || "low"
                            ).toLowerCase()} ${isRead ? "read" : "unread"}`}
                            key={notificationId}
                          >
                            <span className="notification-severity-dot" />

                            <div className="notification-item-copy">
                              <strong>{notification.title || "Inventory notification"}</strong>
                              <p>{notification.message || ""}</p>
                              <small>
                                {notification.severity || "Info"}
                                {notification.created_at
                                  ? ` · ${new Date(notification.created_at).toLocaleString(
                                      "en-IN",
                                      {
                                        day: "2-digit",
                                        month: "short",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      }
                                    )}`
                                  : ""}
                              </small>
                            </div>

                            {!isRead && (
                              <button
                                className="notification-mark-read"
                                onClick={() => markNotificationRead(notificationId)}
                                title="Mark as read"
                                aria-label={`Mark ${notification.title || "notification"} as read`}
                              >
                                ✓
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <button
                    className="notification-footer"
                    onClick={() => navigate("Alerts")}
                  >
                    View all alerts →
                  </button>
                </div>
              )}

            </div>

            <div className="topbar-date">
              {new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
          </div>
        </header>

        {activePage === "Dashboard" && (
        <div
          className="page-heading"
          onClick={() => notificationOpen && setNotificationOpen(false)}
        >
          <div>
            <span className="page-eyebrow">
              {activePage === "Dashboard"
                ? "BUSINESS OVERVIEW"
                : "RETAIL OPERATIONS"}
            </span>

            <h1>{activePage}</h1>

            <p>
              {activePage === "Dashboard"
                ? "Monitor your inventory, sales and business performance."
                : `Manage and monitor your ${activePage.toLowerCase()} operations.`}
            </p>
          </div>

          {activePage === "Dashboard" && (
            <button
              className="primary-button"
              onClick={() => navigate("Products")}
            >
              + Manage Products
            </button>
          )}
        </div>
        )}

        <div className="page-content">{renderPage()}</div>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} RetailIQ</span>
          <span>Retail operations, made clearer.</span>
          <span>
            <i
              className={
                apiStatus === "online" ? "footer-online" : "footer-offline"
              }
            />
            {apiStatus === "online"
              ? "Backend connected"
              : "Backend connection required"}
          </span>
        </footer>
      </main>
    </div>
  );
}

function Dashboard({
  data,
  alertCount,
  apiStatus,
  lastUpdated,
  onNavigate,
  onRefresh,
}) {
  const stock = Number(data.total_stock || 0);
  const lowStock = Number(data.low_stock || 0);
  const outOfStock = Number(data.out_of_stock || 0);

  const healthyStock = Math.max(0, stock - lowStock - outOfStock);

  const healthyPercentage =
    stock > 0 ? Math.round((healthyStock / stock) * 100) : 0;

  const metrics = [
    {
      label: "Total Products",
      value: Number(data.total_products || 0).toLocaleString("en-IN"),
      description: "Products in catalogue",
      icon: "▦",
      color: "blue",
    },
    {
      label: "Units in Stock",
      value: stock.toLocaleString("en-IN"),
      description: "Across all inventory",
      icon: "▤",
      color: "green",
    },
    {
      label: "Total Revenue",
      value: currency(data.total_sales),
      description: "Recorded sales",
      icon: "₹",
      color: "orange",
    },
    {
      label: "Inventory Alerts",
      value: alertCount.toLocaleString("en-IN"),
      description: "Items needing attention",
      icon: "!",
      color: "red",
    },
  ];

  return (
    <div className="dashboard-page">
      <section className={`system-banner ${apiStatus}`}>
        <div className="system-banner-icon">
          {apiStatus === "online" ? "✓" : "!"}
        </div>

        <div className="system-banner-copy">
          <strong>
            {apiStatus === "online"
              ? "Your workspace is up to date"
              : apiStatus === "offline"
              ? "Backend connection unavailable"
              : "Connecting to RetailIQ..."}
          </strong>

          <p>
            {apiStatus === "online"
              ? "Live business data is being received from your database."
              : "Check that your backend server is running on port 5000."}
          </p>
        </div>

        <div className="system-banner-actions">
          <small>
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Waiting for data"}
          </small>

          <button onClick={onRefresh}>↻ Refresh</button>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <h2>Business Snapshot</h2>
          <p>Your key retail numbers at a glance.</p>
        </div>
        <span className="section-tag">LIVE SUMMARY</span>
      </div>

      <section className="metric-grid">
        {metrics.map((metric) => (
          <article className="metric-card" key={metric.label}>
            <div className="metric-card-header">
              <span>{metric.label}</span>
              <span className={`metric-icon ${metric.color}`}>
                {metric.icon}
              </span>
            </div>

            <strong className="metric-value">{metric.value}</strong>
            <small>{metric.description}</small>
          </article>
        ))}
      </section>

      <section className="dashboard-panels">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">INVENTORY OVERVIEW</span>
              <h3>Stock Health</h3>
              <p>Current condition of your inventory.</p>
            </div>

            <button
              className="text-action"
              onClick={() => onNavigate("Inventory")}
            >
              View Inventory →
            </button>
          </div>

          <div className="stock-health-content">
            <div
              className="stock-donut"
              style={{
                background: `conic-gradient(#16a36a 0 ${healthyPercentage}%, #e9a23b ${healthyPercentage}% ${Math.min(
                  100,
                  healthyPercentage + (stock ? (lowStock / stock) * 100 : 0)
                )}%, #e05252 0 100%)`,
              }}
            >
              <div className="stock-donut-inner">
                <strong>{healthyPercentage}%</strong>
                <span>Healthy</span>
              </div>
            </div>

            <div className="stock-legend">
              <div>
                <span><i className="legend-green" /> Healthy Stock</span>
                <strong>{healthyStock.toLocaleString("en-IN")}</strong>
              </div>

              <div>
                <span><i className="legend-orange" /> Low Stock</span>
                <strong>{lowStock.toLocaleString("en-IN")}</strong>
              </div>

              <div>
                <span><i className="legend-red" /> Out of Stock</span>
                <strong>{outOfStock.toLocaleString("en-IN")}</strong>
              </div>
            </div>
          </div>

          <div className="panel-bottom-stat">
            <div>
              <span>Inventory Valuation</span>
              <strong>{currency(data.inventory_value)}</strong>
            </div>
            <span className="valuation-label">Current value</span>
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">BUSINESS ACTIVITY</span>
              <h3>Operations Summary</h3>
              <p>Recorded activity across your workspace.</p>
            </div>
          </div>

          <div className="operation-row">
            <span className="operation-icon blue">↗</span>
            <div>
              <small>Sales Transactions</small>
              <strong>
                {Number(data.total_transactions || 0).toLocaleString("en-IN")}
              </strong>
            </div>
            <span className="operation-label">Recorded</span>
          </div>

          <div className="operation-row">
            <span className="operation-icon green">₹</span>
            <div>
              <small>Inventory Value</small>
              <strong>{currency(data.inventory_value)}</strong>
            </div>
            <span className="operation-label">Current</span>
          </div>

          <div className="operation-row">
            <span className="operation-icon orange">⟳</span>
            <div>
              <small>Replenishment Planning</small>
              <strong>Smart Reorder</strong>
            </div>
            <button
              className="operation-open"
              onClick={() => onNavigate("Smart Reorder")}
            >
              Open →
            </button>
          </div>

          <div className="reorder-promo">
            <div>
              <strong>Plan your next purchase</strong>
              <p>Review demand-based stock recommendations.</p>
            </div>
            <button onClick={() => onNavigate("Smart Reorder")}>
              View recommendations →
            </button>
          </div>
        </div>
      </section>

      <div className="section-heading quick-heading">
        <div>
          <h2>Quick Access</h2>
          <p>Jump directly to your frequently used tools.</p>
        </div>
      </div>

      <section className="quick-access-grid">
        <QuickAccess
          icon="▦"
          title="Products"
          description="Manage your catalogue"
          onClick={() => onNavigate("Products")}
        />
        <QuickAccess
          icon="▤"
          title="Inventory"
          description="Review stock levels"
          onClick={() => onNavigate("Inventory")}
        />
        <QuickAccess
          icon="↗"
          title="Sales"
          description="Manage transactions"
          onClick={() => onNavigate("Sales")}
        />
        <QuickAccess
          icon="!"
          title="Alerts"
          description="Review inventory risks"
          onClick={() => onNavigate("Alerts")}
        />
      </section>
    </div>
  );
}

function QuickAccess({ icon, title, description, onClick }) {
  return (
    <button className="quick-access-card" onClick={onClick}>
      <span className="quick-access-icon">{icon}</span>
      <span className="quick-access-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <span className="quick-access-arrow">→</span>
    </button>
  );
}

export default App;
