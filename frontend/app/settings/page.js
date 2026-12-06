"use client";

import { useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { Moon, Sun, Bell, Globe, Zap, Save, ToggleLeft, ToggleRight } from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    darkMode: false,
    emailAlerts: true,
    pushNotifications: false,
    peakAlerts: true,
    weeklyReports: true,
    currency: "INR",
    timezone: "Asia/Kolkata",
    tariffRate: "5.50",
    dataRefreshInterval: "30",
  });

  const toggle = (key) => setSettings((s) => ({ ...s, [key]: !s[key] }));
  const update = (key, val) => setSettings((s) => ({ ...s, [key]: val }));

  const ToggleSwitch = ({ enabled, onToggle }) => (
    <button onClick={onToggle} className="flex-shrink-0">
      {enabled ? (
        <ToggleRight className="w-8 h-8 text-blue-600" />
      ) : (
        <ToggleLeft className="w-8 h-8 text-[var(--text-muted)]" />
      )}
    </button>
  );

  return (
    <DashboardLayout title="Settings">
      <div className="space-y-6 max-w-2xl mx-auto fade-in">

        {/* Appearance */}
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Sun className="w-4 h-4 text-blue-600" /> Appearance
          </h3>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Dark Mode</p>
              <p className="text-xs text-[var(--text-muted)]">Switch between light and dark themes</p>
            </div>
            <ToggleSwitch enabled={settings.darkMode} onToggle={() => toggle("darkMode")} />
          </div>
        </div>

        {/* Notifications */}
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" /> Notifications
          </h3>
          {[
            { key: "emailAlerts", label: "Email Alerts", desc: "Receive alerts via email" },
            { key: "pushNotifications", label: "Push Notifications", desc: "Browser push notifications" },
            { key: "peakAlerts", label: "Peak Demand Alerts", desc: "Notify when peak demand is detected" },
            { key: "weeklyReports", label: "Weekly Reports", desc: "Receive weekly energy summary" },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between py-2 border-t border-[var(--border-light)] first:border-0">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
                <p className="text-xs text-[var(--text-muted)]">{desc}</p>
              </div>
              <ToggleSwitch enabled={settings[key]} onToggle={() => toggle(key)} />
            </div>
          ))}
        </div>

        {/* Energy Settings */}
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-600" /> Energy & Billing
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Tariff Rate (₹/kWh)</label>
              <input
                type="number"
                step="0.01"
                value={settings.tariffRate}
                onChange={(e) => update("tariffRate", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Data Refresh (seconds)</label>
              <select
                value={settings.dataRefreshInterval}
                onChange={(e) => update("dataRefreshInterval", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="15">15 seconds</option>
                <option value="30">30 seconds</option>
                <option value="60">1 minute</option>
                <option value="300">5 minutes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Regional */}
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600" /> Regional
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Currency</label>
              <select
                value={settings.currency}
                onChange={(e) => update("currency", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="INR">INR — Indian Rupee (₹)</option>
                <option value="USD">USD — US Dollar ($)</option>
                <option value="EUR">EUR — Euro (€)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Timezone</label>
              <select
                value={settings.timezone}
                onChange={(e) => update("timezone", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+5:30)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
              </select>
            </div>
          </div>
        </div>

        <button className="btn-primary flex items-center gap-2 text-sm">
          <Save className="w-4 h-4" /> Save All Settings
        </button>
      </div>
    </DashboardLayout>
  );
}
