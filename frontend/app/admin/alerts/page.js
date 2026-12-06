"use client";

import { useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { AlertTriangle, CheckCircle, Clock, Trash2, Bell } from "lucide-react";

const SYSTEM_ALERTS = [
  { id: 1, node: "SUB-B", type: "Overload", message: "Substation Beta operating at 92% capacity. Recommend load shedding.", severity: "HIGH", timestamp: new Date(Date.now() - 900000).toISOString(), resolved: false },
  { id: 2, node: "FDR-B", type: "Line Fault", message: "Feeder Line Beta is offline. Automatic rerouting activated via Ring Bus.", severity: "HIGH", timestamp: new Date(Date.now() - 3600000).toISOString(), resolved: false },
  { id: 3, node: "HUB-1", type: "Maintenance", message: "Smart Meter Hub scheduled for firmware update. Expected downtime: 2 hours.", severity: "MEDIUM", timestamp: new Date(Date.now() - 7200000).toISOString(), resolved: false },
  { id: 4, node: "DST-1", type: "Voltage Dip", message: "Minor voltage anomaly detected (−1.8V). Within safe operating range.", severity: "LOW", timestamp: new Date(Date.now() - 18000000).toISOString(), resolved: true },
  { id: 5, node: "REN-1", type: "Generation Dip", message: "Solar generation dropped 30% due to cloud cover. Grid compensating.", severity: "LOW", timestamp: new Date(Date.now() - 86400000).toISOString(), resolved: true },
];

const SEV_CONFIG = {
  HIGH: "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900",
  MEDIUM: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  LOW: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900",
};

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function AdminAlertsPage() {
  const [alerts, setAlerts] = useState(SYSTEM_ALERTS);
  const [filter, setFilter] = useState("ALL");

  const resolve = (id) => setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, resolved: true } : a));
  const remove = (id) => setAlerts((prev) => prev.filter((a) => a.id !== id));

  const filtered = filter === "ALL" ? alerts : filter === "ACTIVE" ? alerts.filter((a) => !a.resolved) : alerts.filter((a) => a.severity === filter);

  return (
    <DashboardLayout title="Alerts & Faults" adminOnly>
      <div className="space-y-6 fade-in">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Faults", value: alerts.length, color: "text-blue-600" },
            { label: "Active", value: alerts.filter((a) => !a.resolved).length, color: "text-red-500" },
            { label: "Resolved", value: alerts.filter((a) => a.resolved).length, color: "text-emerald-600" },
            { label: "High Severity", value: alerts.filter((a) => a.severity === "HIGH").length, color: "text-amber-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
              <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {["ALL", "ACTIVE", "HIGH", "MEDIUM", "LOW"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
              {f}
            </button>
          ))}
        </div>

        {/* Alert List */}
        <div className="space-y-3">
          {filtered.map((a) => (
            <div key={a.id} className={`card p-4 flex items-start gap-4 ${!a.resolved ? "border-l-4 border-l-red-500" : "opacity-60"}`}>
              <div className={`w-9 h-9 rounded-lg ${SEV_CONFIG[a.severity]?.split(" ").slice(0, 2).join(" ")} flex items-center justify-center flex-shrink-0`}>
                <AlertTriangle className={`w-4 h-4 ${a.severity === "HIGH" ? "text-red-600" : a.severity === "MEDIUM" ? "text-amber-600" : "text-blue-600"}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{a.type}</p>
                    <p className="text-[10px] font-mono text-[var(--text-muted)]">Node: {a.node}</p>
                  </div>
                  <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold border ${SEV_CONFIG[a.severity]}`}>{a.severity}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{a.message}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1"><Clock className="w-3 h-3" /> {timeAgo(a.timestamp)}</span>
                  {a.resolved && <span className="text-[10px] text-emerald-600 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Resolved</span>}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                {!a.resolved && (
                  <button onClick={() => resolve(a.id)} className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors" title="Mark resolved">
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => remove(a.id)} className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors" title="Remove">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
