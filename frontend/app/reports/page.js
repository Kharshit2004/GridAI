"use client";

import { useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { FileText, Download, Calendar, BarChart2, Zap, TrendingDown, IndianRupee } from "lucide-react";

const REPORTS = [
  { id: 1, name: "October 2026 Energy Report", period: "Oct 1–5, 2026", consumption: 68.4, cost: 376, savings: 85, generated: "2026-10-05" },
  { id: 2, name: "September 2026 Energy Report", period: "Sep 1–30, 2026", consumption: 412.1, cost: 2267, savings: 340, generated: "2026-10-01" },
  { id: 3, name: "August 2026 Energy Report", period: "Aug 1–31, 2026", consumption: 498.3, cost: 2741, savings: 210, generated: "2026-09-01" },
  { id: 4, name: "Q2 2026 Summary Report", period: "Apr 1 – Jun 30, 2026", consumption: 1187.2, cost: 6530, savings: 890, generated: "2026-07-01" },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("monthly");

  return (
    <DashboardLayout title="Reports">
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {["monthly", "quarterly", "annual"].map((t) => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeTab === t ? "bg-blue-600 text-white" : "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <button className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Generate Report
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Consumption", value: "412.1 kWh", icon: Zap, color: "text-blue-600" },
            { label: "Total Cost", value: "₹2,267", icon: IndianRupee, color: "text-red-500" },
            { label: "Total Savings", value: "₹340", icon: TrendingDown, color: "text-emerald-600" },
            { label: "Reports Generated", value: REPORTS.length, icon: FileText, color: "text-amber-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
              <p className={`text-xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Monthly Bar Chart Preview */}
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-blue-600" /> Monthly Consumption Trend
          </h3>
          <div className="flex items-end gap-3 h-36">
            {[
              { month: "May", kwh: 380 }, { month: "Jun", kwh: 445 }, { month: "Jul", kwh: 502 },
              { month: "Aug", kwh: 498 }, { month: "Sep", kwh: 412 }, { month: "Oct", kwh: 68 },
            ].map((m) => (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full rounded-t-md bg-blue-500/80 hover:bg-blue-600 transition-all"
                  style={{ height: `${(m.kwh / 502) * 100}%` }} title={`${m.kwh} kWh`} />
                <span className="text-[10px] text-[var(--text-muted)]">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Report List */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" /> Available Reports
            </h3>
          </div>
          <div className="divide-y divide-[var(--border-light)]">
            {REPORTS.map((r) => (
              <div key={r.id} className="flex items-center gap-4 px-4 py-3 hover:bg-[var(--bg-secondary)] transition-colors">
                <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{r.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{r.period} · {r.consumption} kWh · ₹{r.cost} · Saved ₹{r.savings}</p>
                </div>
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-color)] text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors flex-shrink-0">
                  <Download className="w-3.5 h-3.5" /> Export
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
