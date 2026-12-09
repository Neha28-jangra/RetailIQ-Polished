
import { useState } from "react";

function getSavedSettings() {
  const savedSettings = localStorage.getItem("retailIQSettings");

  if (!savedSettings) {
    return {
      notifications: true,
      lowStockAlerts: true,
      lowStockThreshold: 10,
      darkMode: false,
    };
  }

  try {
    return JSON.parse(savedSettings);
  } catch (error) {
    console.error("Failed to read saved settings:", error);

    return {
      notifications: true,
      lowStockAlerts: true,
      lowStockThreshold: 10,
      darkMode: false,
    };
  }
}

function Settings() {
  const savedSettings = getSavedSettings();

  const [notifications, setNotifications] = useState(
    savedSettings.notifications ?? true
  );

  const [lowStockAlerts, setLowStockAlerts] = useState(
    savedSettings.lowStockAlerts ?? true
  );

  const [lowStockThreshold, setLowStockThreshold] = useState(
    savedSettings.lowStockThreshold ?? 10
  );

  const [darkMode, setDarkMode] = useState(
    savedSettings.darkMode ?? false
  );

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    const settings = {
      notifications,
      lowStockAlerts,
      lowStockThreshold,
      darkMode,
    };

    localStorage.setItem(
      "retailIQSettings",
      JSON.stringify(settings)
    );

    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2000);
  };

  return (
    <div className="settings-page">

      {/* HEADER */}

      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>
            Manage your RetailIQ application preferences.
          </p>
        </div>
      </div>


      {/* PROFILE */}

      <div className="settings-section">

        <div className="settings-section-header">
          <div>
            <h2>Profile</h2>
            <p>Manage your account information.</p>
          </div>
        </div>

        <div className="profile-settings">

          <div className="settings-avatar">
            R
          </div>

          <div className="profile-info">

            <div className="setting-field">
              <label>Name</label>

              <input
                type="text"
                value="Retail Manager"
                readOnly
              />
            </div>

            <div className="setting-field">
              <label>Role</label>

              <input
                type="text"
                value="Administrator"
                readOnly
              />
            </div>

          </div>

        </div>

      </div>


      {/* NOTIFICATIONS */}

      <div className="settings-section">

        <div className="settings-section-header">
          <div>
            <h2>Notifications</h2>
            <p>
              Control inventory and system notifications.
            </p>
          </div>
        </div>

        <div className="setting-row">

          <div>
            <strong>
              Enable Notifications
            </strong>

            <p>
              Receive notifications about important
              system events.
            </p>
          </div>

          <label className="switch">

            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) =>
                setNotifications(e.target.checked)
              }
            />

            <span className="slider"></span>

          </label>

        </div>


        <div className="setting-row">

          <div>
            <strong>
              Low Stock Alerts
            </strong>

            <p>
              Show alerts when inventory reaches
              the configured threshold.
            </p>
          </div>

          <label className="switch">

            <input
              type="checkbox"
              checked={lowStockAlerts}
              onChange={(e) =>
                setLowStockAlerts(e.target.checked)
              }
            />

            <span className="slider"></span>

          </label>

        </div>

      </div>


      {/* INVENTORY */}

      <div className="settings-section">

        <div className="settings-section-header">
          <div>
            <h2>Inventory</h2>
            <p>
              Configure inventory monitoring preferences.
            </p>
          </div>
        </div>

        <div className="setting-field">

          <label>
            Low Stock Threshold
          </label>

          <input
            type="number"
            min="1"
            value={lowStockThreshold}
            onChange={(e) =>
              setLowStockThreshold(
                Number(e.target.value)
              )
            }
          />

          <small>
            Products below this stock level can be
            monitored as low stock.
          </small>

        </div>

      </div>


      {/* APPEARANCE */}

      <div className="settings-section">

        <div className="settings-section-header">
          <div>
            <h2>Appearance</h2>
            <p>
              Customize the application appearance.
            </p>
          </div>
        </div>

        <div className="setting-row">

          <div>
            <strong>
              Dark Mode
            </strong>

            <p>
              Use a darker interface for the application.
            </p>
          </div>

          <label className="switch">

            <input
              type="checkbox"
              checked={darkMode}
              onChange={(e) =>
                setDarkMode(e.target.checked)
              }
            />

            <span className="slider"></span>

          </label>

        </div>

      </div>


      {/* SAVE BUTTON */}

      <div className="settings-actions">

        {saved && (
          <span className="save-message">
            ✓ Settings saved successfully
          </span>
        )}

        <button
          className="save-settings-button"
          onClick={handleSave}
        >
          Save Settings
        </button>

      </div>

    </div>
  );
}

export default Settings;

