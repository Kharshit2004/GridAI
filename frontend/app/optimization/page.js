"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { Sliders, CheckCircle, XCircle, Clock, TrendingDown, Sparkles, Zap } from "lucide-react";

const STATUS_COLORS = {
  PENDING: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  ACCEPTED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  DISMISSED: "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900",
};

const DEFAULT_RECS = [
  { id: 1, title: "Shift AC usage to off-peak hours", description: "Run your air conditioner between 11 PM – 6 AM to avoid peak tariff. Estimated saving: ₹450/month.", saving_kwh: 45, saving_inr: 450, status: "PENDING", goal: "COST_SAVING" },
  { id: 2, title: "Delay dishwasher to 10 PM", description: "Schedule dishwasher cycles after 10 PM when grid demand is low. Estimated saving: ₹120/month.", saving_kwh: 12, saving_inr: 120, status: "PENDING", goal: "PEAK_SHIFT" },
  { id: 3, title: "Switch to LED lighting", description: "Replace remaining incandescent bulbs with LED equivalents to reduce lighting load by 75%.", saving_kwh: 20, saving_inr: 110, status: "ACCEPTED", goal: "EFFICIENCY" },
  { id: 4, title: "Enable smart standby mode", description: "Set TV and entertainment systems to automatically enter low-power standby after 30 minutes of inactivity.", saving_kwh: 8, saving_inr: 44, status: "DISMISSED", goal: "EFFICIENCY" },
];

export default function OptimizationPage() {
  const { API_URL } = useAuth();
  const [recs, setRecs] = useState(DEFAULT_RECS);
  const [loading, setLoading] = useState(false);
  const [activeGoal, setActiveGoal] = useState("ALL");

  useEffect(() => {
    const fetchRecs = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const res = await fetch(`${API_URL}/optimization/`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          if (data.length > 0) setRecs(data);
        }
      } catch (e) { console.error(e); }
    };
    fetchRecs();
  }, [API_URL]);

  const updateStatus = async (id, status) => {
    try {
      const token = localStorage.getItem("access_token");
      await fetch(`${API_URL}/optimization/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
    } catch (e) {}
    setRecs((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const goals = ["ALL", "COST_SAVING", "PEAK_SHIFT", "EFFICIENCY", "BALANCED"];
  const filtered = activeGoal === "ALL" ? recs : recs.filter((r) => r.goal === activeGoal);
  const totalSavingInr = recs.filter((r) => r.status === "ACCEPTED").reduce((s, r) => s + (r.saving_inr || 0), 0);
  const totalSavingKwh = recs.filter((r) => r.status === "ACCEPTED").reduce((s, r) => s + (r.saving_kwh || 0), 0);

  return (
    <DashboardLayout title="Optimization">
      <div className="space-y-6 fade-in">
        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Recommendations", value: recs.length, icon: Sparkles, color: "text-blue-600" },
            { label: "Accepted", value: recs.filter((r) => r.status === "ACCEPTED").length, icon: CheckCircle, color: "text-emerald-600" },
            { label: "Monthly Savings", value: `₹${totalSavingInr}`, icon: TrendingDown, color: "text-amber-600" },
            { label: "Energy Saved", value: `${totalSavingKwh} kWh`, icon: Zap, color: "text-blue-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
              <p className={`text-xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 flex-wrap">
          {goals.map((g) => (
            <button key={g} onClick={() => setActiveGoal(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeGoal === g ? "bg-blue-600 text-white" : "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
              {g.replace("_", " ")}
            </button>
          ))}
        </div>

        {/* Recommendation Cards */}
        <div className="space-y-4">
          {filtered.map((r) => (
            <div key={r.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Sliders className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{r.title}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">{r.description}</p>
                  </div>
                </div>
                <span className={`flex-shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${STATUS_COLORS[r.status] || STATUS_COLORS.PENDING}`}>
                  {r.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-4 text-xs text-[var(--text-muted)]">
                  <span>💰 ₹{r.saving_inr}/mo</span>
                  <span>⚡ {r.saving_kwh} kWh/mo</span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)]">{r.goal?.replace("_", " ")}</span>
                </div>
                {r.status === "PENDING" && (
                  <div className="flex gap-2">
                    <button onClick={() => updateStatus(r.id, "ACCEPTED")}
                      className="flex items-center gap-1 px-3 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors">
                      <CheckCircle className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button onClick={() => updateStatus(r.id, "DISMISSED")}
                      className="flex items-center gap-1 px-3 py-1 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors">
                      <XCircle className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
