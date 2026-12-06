"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { Network, Radio, Zap, Activity, AlertTriangle, CheckCircle } from "lucide-react";

const GRID_NODES = [
  { id: "N-01", name: "Substation Alpha", voltage: 230.4, load: 78, status: "ONLINE" },
  { id: "N-02", name: "Substation Beta", voltage: 228.9, load: 92, status: "ONLINE" },
  { id: "N-03", name: "Feeder Line A", voltage: 225.1, load: 45, status: "ONLINE" },
  { id: "N-04", name: "Feeder Line B", voltage: 0, load: 0, status: "FAULT" },
  { id: "N-05", name: "Distribution Node", voltage: 231.2, load: 63, status: "ONLINE" },
  { id: "N-06", name: "Smart Meter Hub", voltage: 229.8, load: 55, status: "MAINTENANCE" },
];

export default function GridPage() {
  const { API_URL } = useAuth();
  const [gridData, setGridData] = useState(GRID_NODES);
  const [filter, setFilter] = useState("ALL");

  const stats = {
    online: gridData.filter((n) => n.status === "ONLINE").length,
    fault: gridData.filter((n) => n.status === "FAULT").length,
    maintenance: gridData.filter((n) => n.status === "MAINTENANCE").length,
    avgLoad: (gridData.filter((n) => n.status === "ONLINE").reduce((s, n) => s + n.load, 0) / Math.max(1, gridData.filter((n) => n.status === "ONLINE").length)).toFixed(1),
  };

  const STATUS_BADGE = {
    ONLINE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
    FAULT: "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900",
    MAINTENANCE: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  };

  const filtered = filter === "ALL" ? gridData : gridData.filter((n) => n.status === filter);

  return (
    <DashboardLayout title="Smart Grid">
      <div className="space-y-6 fade-in">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Online Nodes", value: stats.online, icon: CheckCircle, color: "text-emerald-600" },
            { label: "Fault Nodes", value: stats.fault, icon: AlertTriangle, color: "text-red-500" },
            { label: "Maintenance", value: stats.maintenance, icon: Radio, color: "text-amber-500" },
            { label: "Avg Grid Load", value: `${stats.avgLoad}%`, icon: Activity, color: "text-blue-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4 flex items-center gap-3">
              <k.icon className={`w-6 h-6 ${k.color} flex-shrink-0`} />
              <div>
                <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
                <p className={`text-xl font-bold ${k.color}`}>{k.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          {["ALL", "ONLINE", "FAULT", "MAINTENANCE"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
              {f}
            </button>
          ))}
        </div>

        {/* Grid Nodes Table */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Network className="w-4 h-4 text-blue-600" /> Grid Topology — Simulated Telemetry
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--bg-secondary)]">
                  <th className="text-left px-4 py-2.5 text-[var(--text-muted)] font-medium">Node ID</th>
                  <th className="text-left px-4 py-2.5 text-[var(--text-muted)] font-medium">Name</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Voltage (V)</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Load (%)</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-light)]">
                {filtered.map((n) => (
                  <tr key={n.id} className="hover:bg-[var(--bg-secondary)] transition-colors">
                    <td className="px-4 py-3 font-mono text-[var(--text-muted)]">{n.id}</td>
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{n.name}</td>
                    <td className="px-4 py-3 text-right text-[var(--text-secondary)]">{n.voltage > 0 ? `${n.voltage} V` : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-hidden">
                          <div className={`h-full rounded-full ${n.load > 85 ? "bg-red-500" : n.load > 70 ? "bg-amber-400" : "bg-emerald-500"}`} style={{ width: `${n.load}%` }} />
                        </div>
                        <span className="text-[var(--text-secondary)] w-8 text-right">{n.load}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${STATUS_BADGE[n.status]}`}>{n.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
