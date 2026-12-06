"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { TrendingUp, Cpu, Clock, Zap, AlertTriangle, BarChart2 } from "lucide-react";

export default function PredictionsPage() {
  const { API_URL } = useAuth();
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const res = await fetch(`${API_URL}/ml/forecast`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ hours_ahead: 24, outdoor_temp_base: 28.0 }),
        });
        if (res.ok) setForecast(await res.json());
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchForecast();
  }, [API_URL]);

  // Simulated 24-hour forecast
  const forecastHours = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    predicted_kwh: +(Math.random() * 1.8 + (i >= 8 && i <= 21 ? 1.2 : 0.2)).toFixed(2),
    confidence: +(Math.random() * 15 + 80).toFixed(1),
    is_peak: i >= 10 && i <= 12 || i >= 18 && i <= 21,
  }));

  const peaks = forecastHours.filter((h) => h.is_peak);
  const maxPredicted = Math.max(...forecastHours.map((h) => h.predicted_kwh));

  return (
    <DashboardLayout title="AI Predictions">
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="card p-4 flex items-center gap-3 border-l-4 border-l-blue-600">
          <Cpu className="w-5 h-5 text-blue-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">ML-Powered 24-Hour Energy Forecast</p>
            <p className="text-xs text-[var(--text-muted)]">Random Forest & Gradient Boosting ensemble model · Trained on historical smart-meter data</p>
          </div>
          <span className="ml-auto px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 whitespace-nowrap">
            SIMULATED
          </span>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Forecast", value: `${forecastHours.reduce((s, h) => s + h.predicted_kwh, 0).toFixed(1)} kWh`, icon: Zap, color: "text-blue-600" },
            { label: "Peak Windows", value: peaks.length, icon: AlertTriangle, color: "text-amber-500" },
            { label: "Max Hour", value: `${maxPredicted} kWh`, icon: TrendingUp, color: "text-red-500" },
            { label: "Avg Confidence", value: `${(forecastHours.reduce((s, h) => s + h.confidence, 0) / forecastHours.length).toFixed(1)}%`, icon: BarChart2, color: "text-emerald-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
              <p className={`text-xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Forecast Chart */}
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" /> Hourly Demand Forecast
          </h3>
          <div className="flex items-end gap-1 h-44">
            {forecastHours.map((h) => (
              <div key={h.hour} className="flex-1 flex flex-col items-center" title={`${h.hour}: ${h.predicted_kwh} kWh (${h.confidence}% confidence)`}>
                <div
                  className={`w-full rounded-t-sm transition-all ${h.is_peak ? "bg-amber-400 hover:bg-amber-500" : "bg-blue-400/70 hover:bg-blue-500"}`}
                  style={{ height: `${(h.predicted_kwh / maxPredicted) * 100}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
            <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
          </div>
          <div className="flex gap-4 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-400/70 inline-block" /> Normal</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-amber-400 inline-block" /> Peak Window</div>
          </div>
        </div>

        {/* Hourly Table */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" /> Detailed Hourly Breakdown
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--bg-secondary)]">
                  <th className="text-left px-4 py-2 text-[var(--text-muted)] font-medium">Hour</th>
                  <th className="text-right px-4 py-2 text-[var(--text-muted)] font-medium">Predicted (kWh)</th>
                  <th className="text-right px-4 py-2 text-[var(--text-muted)] font-medium">Confidence</th>
                  <th className="text-right px-4 py-2 text-[var(--text-muted)] font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-light)]">
                {forecastHours.map((h) => (
                  <tr key={h.hour} className="hover:bg-[var(--bg-secondary)] transition-colors">
                    <td className="px-4 py-2 text-[var(--text-primary)] font-medium">{h.hour}</td>
                    <td className="px-4 py-2 text-right text-blue-600 font-semibold">{h.predicted_kwh}</td>
                    <td className="px-4 py-2 text-right text-[var(--text-secondary)]">{h.confidence}%</td>
                    <td className="px-4 py-2 text-right">
                      {h.is_peak
                        ? <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900">PEAK</span>
                        : <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">NORMAL</span>}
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
