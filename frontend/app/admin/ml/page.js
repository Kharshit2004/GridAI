"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { useAuth } from "../../../context/AuthContext";
import { Cpu, TrendingUp, BarChart2, CheckCircle, Activity, Zap } from "lucide-react";

const ML_MODELS = [
  {
    name: "Random Forest Regressor",
    task: "Energy Demand Forecast",
    version: "v2.3.1",
    mae: 0.18,
    rmse: 0.24,
    r2: 0.94,
    accuracy: 94.1,
    trained: "2026-09-28",
    status: "ACTIVE",
    features: 12,
    samples: 8640,
  },
  {
    name: "Gradient Boosting Regressor",
    task: "Peak Detection",
    version: "v1.8.0",
    mae: 0.21,
    rmse: 0.29,
    r2: 0.91,
    accuracy: 91.3,
    trained: "2026-09-15",
    status: "ACTIVE",
    features: 8,
    samples: 8640,
  },
  {
    name: "Isolation Forest",
    task: "Anomaly Detection",
    version: "v1.2.4",
    mae: null,
    rmse: null,
    r2: null,
    accuracy: 88.7,
    trained: "2026-09-10",
    status: "ACTIVE",
    features: 6,
    samples: 5000,
  },
  {
    name: "Linear Regression Baseline",
    task: "Cost Estimation",
    version: "v1.0.0",
    mae: 0.41,
    rmse: 0.55,
    r2: 0.78,
    accuracy: 78.2,
    trained: "2026-08-01",
    status: "DEPRECATED",
    features: 4,
    samples: 4320,
  },
];

export default function AdminMLPage() {
  const { API_URL } = useAuth();
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const res = await fetch(`${API_URL}/ml/metrics`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setMetrics(await res.json());
      } catch (e) {}
    };
    fetchMetrics();
  }, [API_URL]);

  return (
    <DashboardLayout title="ML Model Metrics" adminOnly>
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="card p-4 flex items-center gap-3 border-l-4 border-l-blue-600">
          <Cpu className="w-5 h-5 text-blue-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">ML Pipeline — Model Registry</p>
            <p className="text-xs text-[var(--text-muted)]">All models trained offline on benchmark smart-meter datasets · No live training</p>
          </div>
          <span className="ml-auto px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 whitespace-nowrap">
            {ML_MODELS.filter((m) => m.status === "ACTIVE").length} ACTIVE
          </span>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Models", value: ML_MODELS.length, color: "text-blue-600" },
            { label: "Best Accuracy", value: `${Math.max(...ML_MODELS.map((m) => m.accuracy))}%`, color: "text-emerald-600" },
            { label: "Best R² Score", value: `${Math.max(...ML_MODELS.filter((m) => m.r2 !== null).map((m) => m.r2))}`, color: "text-amber-600" },
            { label: "Total Samples", value: `${(ML_MODELS.reduce((s, m) => s + m.samples, 0) / 1000).toFixed(1)}K`, color: "text-violet-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
              <p className={`text-xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Model Cards */}
        <div className="space-y-4">
          {ML_MODELS.map((m) => (
            <div key={m.name} className={`card p-5 space-y-4 ${m.status === "DEPRECATED" ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center flex-shrink-0">
                    <Cpu className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{m.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{m.task} · {m.version} · Trained {m.trained}</p>
                  </div>
                </div>
                <span className={`flex-shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${m.status === "ACTIVE" ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900" : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900"}`}>
                  {m.status}
                </span>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Accuracy", value: `${m.accuracy}%`, color: m.accuracy > 90 ? "text-emerald-600" : m.accuracy > 80 ? "text-amber-600" : "text-red-500" },
                  { label: "R² Score", value: m.r2 !== null ? m.r2 : "N/A", color: "text-blue-600" },
                  { label: "MAE", value: m.mae !== null ? m.mae : "N/A", color: "text-[var(--text-primary)]" },
                  { label: "RMSE", value: m.rmse !== null ? m.rmse : "N/A", color: "text-[var(--text-primary)]" },
                ].map((stat) => (
                  <div key={stat.label} className="text-center p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <p className="text-[10px] text-[var(--text-muted)] mb-1">{stat.label}</p>
                    <p className={`text-sm font-bold ${stat.color}`}>{stat.value}</p>
                  </div>
                ))}
              </div>

              {/* Accuracy Bar */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-muted)]">Accuracy</span>
                  <span className="font-semibold text-[var(--text-primary)]">{m.accuracy}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${m.accuracy > 90 ? "bg-emerald-500" : m.accuracy > 80 ? "bg-amber-400" : "bg-red-500"}`}
                    style={{ width: `${m.accuracy}%` }}
                  />
                </div>
              </div>

              <div className="flex gap-4 text-xs text-[var(--text-muted)]">
                <span>📊 {m.features} features</span>
                <span>🗃 {m.samples.toLocaleString()} training samples</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
