"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { Activity, Zap, TrendingUp, TrendingDown, Clock, BarChart2 } from "lucide-react";

export default function MonitoringPage() {
  const { API_URL } = useAuth();
  const [timeseries, setTimeseries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("daily");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const [sumRes, tsRes] = await Promise.all([
          fetch(`${API_URL}/energy/summary`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/energy/timeseries`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        if (sumRes.ok) setSummary(await sumRes.json());
        if (tsRes.ok) {
          const tsData = await tsRes.json();
          // Normalize: API may return { data: [...] } or a plain array
          setTimeseries(Array.isArray(tsData) ? tsData : (tsData?.data ?? []));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [API_URL]);

  // Simulated bars for chart visualization
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const simulatedData = hours.map((h) => ({
    hour: `${h}:00`,
    kwh: +(Math.random() * 2 + (h >= 8 && h <= 20 ? 1.5 : 0.3)).toFixed(2),
  }));
  const maxKwh = Math.max(...simulatedData.map((d) => d.kwh));

  return (
    <DashboardLayout title="Energy Monitoring">
      <div className="space-y-6 fade-in">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Today's Usage", value: summary ? `${summary.total_consumption_kwh} kWh` : "–", icon: Zap, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950/40" },
            { label: "Peak Demand", value: summary ? `${summary.peak_demand_kw} kW` : "–", icon: TrendingUp, color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/40" },
            { label: "Avg. Power", value: summary ? `${(summary.avg_power_kw || 1.2).toFixed(2)} kW` : "–", icon: Activity, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
            { label: "Est. Cost Today", value: summary ? `₹${(summary.total_consumption_kwh * 5.5).toFixed(0)}` : "–", icon: BarChart2, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950/40" },
          ].map((k) => (
            <div key={k.label} className="card p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${k.bg} flex items-center justify-center flex-shrink-0`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">{k.label}</p>
                <p className={`text-lg font-bold ${k.color}`}>{k.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Hourly Bar Chart */}
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-blue-600" /> 24-Hour Consumption Profile
            </h3>
            <div className="flex gap-1">
              {["daily", "weekly", "monthly"].map((t) => (
                <button key={t} onClick={() => setActiveTab(t)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${activeTab === t ? "bg-blue-600 text-white" : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-end gap-1 h-40">
            {simulatedData.map((d) => (
              <div key={d.hour} className="flex-1 flex flex-col items-center gap-0.5" title={`${d.hour}: ${d.kwh} kWh`}>
                <div
                  className="w-full rounded-t-sm bg-blue-500/80 hover:bg-blue-600 transition-all cursor-pointer"
                  style={{ height: `${(d.kwh / maxKwh) * 100}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-[var(--text-muted)] px-0.5">
            <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
          </div>
        </div>

        {/* Recent Readings */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" /> Recent Meter Readings
            </h3>
          </div>
          <div className="divide-y divide-[var(--border-light)]">
            {(Array.isArray(timeseries) && timeseries.length > 0 ? timeseries.slice(0, 8) : simulatedData.slice(0, 8)).map((r, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <Zap className="w-4 h-4 text-blue-500" />
                  <span className="text-xs text-[var(--text-secondary)]">{r.hour || r.timestamp || `Reading #${i + 1}`}</span>
                </div>
                <span className="text-xs font-semibold text-[var(--text-primary)]">{r.kwh || r.energy_kwh || "–"} kWh</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
