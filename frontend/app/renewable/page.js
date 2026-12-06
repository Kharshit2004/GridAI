"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { Sun, Zap, TrendingUp, Wind, BatteryCharging, BarChart2 } from "lucide-react";

export default function RenewablePage() {
  const { API_URL } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const res = await fetch(`${API_URL}/energy/summary`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setData(await res.json());
      } catch (e) {}
    };
    fetchData();
  }, [API_URL]);

  // Simulated solar generation by hour
  const solarHours = Array.from({ length: 24 }, (_, i) => {
    const isPeak = i >= 9 && i <= 16;
    const val = isPeak ? +(Math.sin(((i - 9) / 7) * Math.PI) * 3.5 + Math.random() * 0.3).toFixed(2) : 0;
    return { hour: `${i}:00`, solar_kw: val };
  });
  const maxSolar = Math.max(...solarHours.map((h) => h.solar_kw), 1);
  const totalSolarKwh = solarHours.reduce((s, h) => s + h.solar_kw, 0).toFixed(1);

  return (
    <DashboardLayout title="Renewable Energy">
      <div className="space-y-6 fade-in">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Solar Generation Today", value: `${totalSolarKwh} kWh`, icon: Sun, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
            { label: "Grid Offset", value: `${Math.min(100, ((+totalSolarKwh / ((data?.total_consumption_kwh || 15))) * 100)).toFixed(0)}%`, icon: Zap, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950/40" },
            { label: "CO₂ Avoided", value: `${(+totalSolarKwh * 0.82).toFixed(1)} kg`, icon: Wind, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
            { label: "Battery SOC", value: "72%", icon: BatteryCharging, color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-950/40" },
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

        {/* Solar Generation Curve */}
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-500" /> Solar Generation Profile (Simulated)
          </h3>
          <div className="flex items-end gap-1 h-44">
            {solarHours.map((h) => (
              <div key={h.hour} className="flex-1 flex flex-col items-center" title={`${h.hour}: ${h.solar_kw} kW`}>
                <div
                  className="w-full rounded-t-sm bg-amber-400/80 hover:bg-amber-500 transition-all"
                  style={{ height: `${(h.solar_kw / maxSolar) * 100}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
            <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
          </div>
        </div>

        {/* Source Breakdown */}
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-blue-600" /> Energy Source Mix
          </h3>
          <div className="space-y-3">
            {[
              { label: "Solar PV", pct: 45, color: "bg-amber-400" },
              { label: "Grid Supply", pct: 42, color: "bg-blue-500" },
              { label: "Battery Storage", pct: 8, color: "bg-violet-500" },
              { label: "Wind (Simulated)", pct: 5, color: "bg-emerald-500" },
            ].map((s) => (
              <div key={s.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)] font-medium">{s.label}</span>
                  <span className="text-[var(--text-primary)] font-semibold">{s.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-hidden">
                  <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
