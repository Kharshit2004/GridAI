"use client";

import { useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { Network, Activity, AlertTriangle, CheckCircle, Radio, Zap } from "lucide-react";

const GRID_NODES = [
  { id: "SUB-A", name: "Substation Alpha", type: "Substation", voltage: 230.4, current: 42.1, load: 78, freq: 50.02, status: "ONLINE" },
  { id: "SUB-B", name: "Substation Beta", type: "Substation", voltage: 228.9, current: 55.3, load: 92, freq: 49.98, status: "ONLINE" },
  { id: "FDR-A", name: "Feeder Line Alpha", type: "Feeder", voltage: 225.1, current: 28.4, load: 45, freq: 50.00, status: "ONLINE" },
  { id: "FDR-B", name: "Feeder Line Beta", type: "Feeder", voltage: 0, current: 0, load: 0, freq: 0, status: "FAULT" },
  { id: "DST-1", name: "Distribution Node 1", type: "Distribution", voltage: 231.2, current: 33.7, load: 63, freq: 50.01, status: "ONLINE" },
  { id: "HUB-1", name: "Smart Meter Hub", type: "Hub", voltage: 229.8, current: 30.2, load: 55, freq: 49.99, status: "MAINTENANCE" },
  { id: "REN-1", name: "Solar Inverter Bank", type: "Renewable", voltage: 232.0, current: 18.9, load: 38, freq: 50.03, status: "ONLINE" },
];

const STATUS_BADGE = {
  ONLINE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  FAULT: "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900",
  MAINTENANCE: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
};

export default function AdminGridPage() {
  const [filter, setFilter] = useState("ALL");
  const nodes = filter === "ALL" ? GRID_NODES : GRID_NODES.filter((n) => n.status === filter);

  const totalLoad = (GRID_NODES.filter((n) => n.status === "ONLINE").reduce((s, n) => s + n.load, 0) / Math.max(1, GRID_NODES.filter((n) => n.status === "ONLINE").length)).toFixed(1);

  return (
    <DashboardLayout title="Grid Telemetry" adminOnly>
      <div className="space-y-6 fade-in">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Nodes", value: GRID_NODES.length, icon: Network, color: "text-blue-600" },
            { label: "Online", value: GRID_NODES.filter((n) => n.status === "ONLINE").length, icon: CheckCircle, color: "text-emerald-600" },
            { label: "Faults", value: GRID_NODES.filter((n) => n.status === "FAULT").length, icon: AlertTriangle, color: "text-red-500" },
            { label: "Avg Load", value: `${totalLoad}%`, icon: Activity, color: "text-amber-600" },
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

        {/* Filters */}
        <div className="flex gap-2">
          {["ALL", "ONLINE", "FAULT", "MAINTENANCE"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
              {f}
            </button>
          ))}
        </div>

        {/* Grid Telemetry Table */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Radio className="w-4 h-4 text-blue-600" /> Live Grid Telemetry — Simulated
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--bg-secondary)]">
                  <th className="text-left px-4 py-2.5 text-[var(--text-muted)] font-medium">Node</th>
                  <th className="text-left px-4 py-2.5 text-[var(--text-muted)] font-medium">Type</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Voltage (V)</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Current (A)</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Freq (Hz)</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Load</th>
                  <th className="text-right px-4 py-2.5 text-[var(--text-muted)] font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-light)]">
                {nodes.map((n) => (
                  <tr key={n.id} className="hover:bg-[var(--bg-secondary)] transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">{n.name}</p>
                      <p className="text-[var(--text-muted)] font-mono">{n.id}</p>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{n.type}</td>
                    <td className="px-4 py-3 text-right text-[var(--text-secondary)]">{n.voltage > 0 ? n.voltage : "—"}</td>
                    <td className="px-4 py-3 text-right text-[var(--text-secondary)]">{n.current > 0 ? n.current : "—"}</td>
                    <td className="px-4 py-3 text-right text-[var(--text-secondary)]">{n.freq > 0 ? n.freq : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-14 h-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-hidden">
                          <div className={`h-full rounded-full ${n.load > 85 ? "bg-red-500" : n.load > 70 ? "bg-amber-400" : "bg-emerald-500"}`} style={{ width: `${n.load}%` }} />
                        </div>
                        <span className="w-8 text-right text-[var(--text-secondary)]">{n.load}%</span>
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
