"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { Bell, AlertTriangle, Info, CheckCircle, XCircle, Trash2 } from "lucide-react";

const SEVERITY_CONFIG = {
  HIGH: { label: "HIGH", color: "text-red-600", bg: "bg-red-50 dark:bg-red-950/40", border: "border-red-200 dark:border-red-900", icon: AlertTriangle },
  MEDIUM: { label: "MEDIUM", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950/40", border: "border-amber-200 dark:border-amber-900", icon: AlertTriangle },
  LOW: { label: "LOW", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950/40", border: "border-blue-200 dark:border-blue-900", icon: Info },
  INFO: { label: "INFO", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950/40", border: "border-emerald-200 dark:border-emerald-900", icon: CheckCircle },
};

const DEFAULT_ALERTS = [
  { id: 1, title: "Peak Demand Detected", message: "Power consumption exceeded 3.2 kW between 10–11 AM. Consider deferring high-load appliances.", severity: "HIGH", is_read: false, created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString() },
  { id: 2, title: "Monthly Budget Threshold", message: "You've consumed 75% of your monthly energy budget. Current usage: ₹1,230 of ₹1,600 budget.", severity: "MEDIUM", is_read: false, created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString() },
  { id: 3, title: "Optimization Opportunity", message: "Shifting your laundry cycle to 11 PM could save ₹85 this month based on your usage pattern.", severity: "LOW", is_read: true, created_at: new Date(Date.now() - 1000 * 3600 * 5).toISOString() },
  { id: 4, title: "System Health Check", message: "All smart meter connections are active. Data pipeline running normally.", severity: "INFO", is_read: true, created_at: new Date(Date.now() - 1000 * 3600 * 24).toISOString() },
  { id: 5, title: "Grid Voltage Anomaly", message: "Minor voltage fluctuation detected (±3.2V). Grid is operating within safe parameters.", severity: "MEDIUM", is_read: false, created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString() },
];

function timeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function AlertsPage() {
  const { API_URL } = useAuth();
  const [alerts, setAlerts] = useState(DEFAULT_ALERTS);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const res = await fetch(`${API_URL}/alerts/`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          if (data.length > 0) setAlerts(data);
        }
      } catch (e) {}
    };
    fetchAlerts();
  }, [API_URL]);

  const markRead = (id) => setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
  const dismiss = (id) => setAlerts((prev) => prev.filter((a) => a.id !== id));
  const markAllRead = () => setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));

  const unreadCount = alerts.filter((a) => !a.is_read).length;
  const filtered = filter === "ALL" ? alerts : filter === "UNREAD" ? alerts.filter((a) => !a.is_read) : alerts.filter((a) => a.severity === filter);

  return (
    <DashboardLayout title="Alerts">
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Alert Centre</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-500 text-white">{unreadCount}</span>
            )}
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5" /> Mark all read
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {["ALL", "UNREAD", "HIGH", "MEDIUM", "LOW", "INFO"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
              {f}
            </button>
          ))}
        </div>

        {/* Alert List */}
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="card p-10 text-center text-[var(--text-muted)] text-sm">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
              No alerts found.
            </div>
          )}
          {filtered.map((a) => {
            const cfg = SEVERITY_CONFIG[a.severity] || SEVERITY_CONFIG.INFO;
            const Icon = cfg.icon;
            return (
              <div key={a.id} className={`card p-4 flex items-start gap-4 ${!a.is_read ? "border-l-4 border-l-blue-600" : ""}`}>
                <div className={`w-9 h-9 rounded-lg ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-4 h-4 ${cfg.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm font-semibold text-[var(--text-primary)] ${!a.is_read ? "font-bold" : ""}`}>{a.title}</p>
                    <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold border ${cfg.bg} ${cfg.color} ${cfg.border}`}>{cfg.label}</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">{a.message}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-2">{timeAgo(a.created_at)}</p>
                </div>
                <div className="flex flex-col gap-1">
                  {!a.is_read && (
                    <button onClick={() => markRead(a.id)} className="p-1.5 rounded-md text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors" title="Mark as read">
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => dismiss(a.id)} className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors" title="Dismiss">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
