"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import {
  Zap,
  TrendingDown,
  Sun,
  IndianRupee,
  Activity,
  AlertTriangle,
  Sparkles,
  Layers,
  ArrowUpRight,
  Clock,
  Radio,
  BarChart2,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import SmartMeterPanel from "../../components/SmartMeterPanel";
import EnergyDataEntry from "../../components/EnergyDataEntry";

export default function ConsumerDashboard() {
  const [activeChartTab, setActiveChartTab] = useState("daily"); // daily | weekly | monthly | cost | renewable | peak
  const [dataSource, setDataSource] = useState("Simulated Smart Meter");
  
  const { API_URL } = useAuth();
  const [summary, setSummary] = useState(null);
  const [timeseries, setTimeseries] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [optimizations, setOptimizations] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [sourceError, setSourceError] = useState("");
  const [ingestionRevision, setIngestionRevision] = useState(0);

  const fetchOptimizations = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      const resp = await fetch(`${API_URL}/optimization/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.length === 0) {
          // Trigger generation if empty
          const genResp = await fetch(`${API_URL}/optimization/generate`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ goal: "BALANCED" })
          });
          if (genResp.ok) {
            const genData = await genResp.json();
            setOptimizations(genData.created_recommendations || []);
          }
        } else {
          setOptimizations(data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch optimizations:", err);
    }
  };

  const handleAcceptOptimization = async (id) => {
    try {
      const token = localStorage.getItem("access_token");
      const resp = await fetch(`${API_URL}/optimization/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: "ACCEPTED", user_note: "Scheduled automatically" })
      });
      if (resp.ok) {
        setOptimizations(prev => prev.map(o => o.id === id ? { ...o, status: "ACCEPTED" } : o));
      }
    } catch (err) {
      console.error("Failed to update optimization:", err);
    }
  };

  const [alerts, setAlerts] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [livePower, setLivePower] = useState(null);

  const fetchAlerts = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      const resp = await fetch(`${API_URL}/alerts/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resp.ok) {
        setAlerts(await resp.json());
      }
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        setSourceError("");

        if (dataSource === "Simulated Smart Meter") {
          const params = new URLSearchParams({ meter_id: process.env.NEXT_PUBLIC_SMART_METER_ID || "SM001", limit: "500" });
          const meterResp = await fetch(`${API_URL}/smartmeters/recent?${params}`, {
            headers: { Authorization: `Bearer ${token}` }, cache: "no-store"
          });
          if (!meterResp.ok) throw new Error(`Smart-meter API returned ${meterResp.status}`);
          const meterData = await meterResp.json();
          if (!Array.isArray(meterData)) throw new Error("Smart-meter API returned invalid data");
          const readings = meterData.slice().reverse();
          const cutoff = Date.now() - 24 * 60 * 60 * 1000;
          const lastDay = readings.filter((reading) => new Date(reading.timestamp).getTime() >= cutoff);
          const first = lastDay[0];
          const latest = lastDay[lastDay.length - 1];
          const energy = first && latest ? Math.max(0, latest.energy_kwh - first.energy_kwh) : 0;
          const peak = lastDay.reduce((max, reading) => Math.max(max, reading.power_kw || 0), 0);
          setSummary({ total_consumption_kwh: energy, estimated_cost: energy * 7.5, peak_demand_kw: peak });
          setTimeseries({
            history: lastDay.slice(-12).map((reading) => ({
              timestamp: new Date(reading.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              value: reading.power_kw || 0,
            })),
            prediction: [],
          });
          setLivePower(latest?.power_kw ?? null);
        } else {
          const energySource = dataSource === "CSV Data Ingestion" ? "CSV" : "MANUAL";
          const sourceQuery = `?source=${energySource}`;

          // Fetch summary and chart data for the selected ingestion source.
          const sumResp = await fetch(`${API_URL}/energy/summary${sourceQuery}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (sumResp.ok) setSummary(await sumResp.json());

          const tsResp = await fetch(`${API_URL}/energy/timeseries${sourceQuery}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (tsResp.ok) setTimeseries(await tsResp.json());
          setLivePower(null);
        }

        // Fetch ML Forecast & Peak Detection
        const mlResp = await fetch(`${API_URL}/ml/forecast`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ hours_ahead: 12, outdoor_temp_base: 24.0 })
        });
        if (mlResp.ok) setForecast(await mlResp.json());

        await fetchOptimizations();
        await fetchAlerts();

      } catch (err) {
        setSourceError(err.message || "Could not load data for the selected source.");
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();

    // Setup Real-time WebSocket connection
    let ws = null;
    try {
      const token = localStorage.getItem("access_token");
      const wsUrl = (API_URL || "http://localhost:8000/api")
        .replace("http://", "ws://")
        .replace("https://", "wss://")
        .replace("/api", "");

      ws = new WebSocket(`${wsUrl}/ws/energy/live?token=${token || ''}`);

      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === "TELEMETRY_UPDATE") {
            const data = payload.data;
            const sourceByType = { CSV: "CSV Data Ingestion", MANUAL: "Manual Log Input", SIMULATED: "Simulated Smart Meter" };
            if (sourceByType[data.source] === dataSource) {
              if (data.power_kw) setLivePower(data.power_kw);
              setSummary(prev => prev ? {
                ...prev,
                total_consumption_kwh: +(prev.total_consumption_kwh + (data.energy_kwh || 0)).toFixed(2),
                peak_demand_kw: Math.max(prev.peak_demand_kw || 0, data.power_kw || 0)
              } : prev);
            }
          } else if (payload.type === "NEW_ALERT") {
            setAlerts(prev => [
              {
                id: Date.now(),
                title: payload.data.title,
                message: payload.data.message,
                severity: payload.data.severity,
                created_at: new Date().toISOString()
              },
              ...prev
            ]);
          }
        } catch (e) {
          // ignore non-json messages like pong
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
      };
    } catch (wsErr) {
      console.error("WebSocket connection failed:", wsErr);
    }

    // Auto-refresh fallback every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => {
      clearInterval(interval);
      if (ws) ws.close();
    };
  }, [API_URL, dataSource, ingestionRevision]);

  return (
    <DashboardLayout title="Consumer Energy Dashboard">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Top Header & Data Source Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Active Energy Feed
              </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white">
                {dataSource === "Simulated Smart Meter" ? "SMART METER" : dataSource === "CSV Data Ingestion" ? "CSV DATA" : "MANUAL DATA"}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {dataSource === "Simulated Smart Meter"
                ? "Telemetry feed from the selected smart meter via MQTT and FastAPI."
                : `Dashboard data filtered to ${dataSource === "CSV Data Ingestion" ? "CSV imports" : "manual entries"}.`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
              Active Source:
            </label>
            <select
              value={dataSource}
              onChange={(e) => {
                setLoadingData(true);
                setDataSource(e.target.value);
              }}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-600"
            >
              <option value="Simulated Smart Meter">Simulated Smart Meter (Virtual Feed)</option>
              <option value="CSV Data Ingestion">CSV Batch Upload</option>
              <option value="Manual Log Input">Manual Log Entry</option>
              <option value="Physical Meter (Future)" disabled>Physical Authorized Meter (Unavailable)</option>
            </select>
          </div>
        </div>

        {sourceError && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200" role="alert">
            Could not load {dataSource} data: {sourceError}
          </div>
        )}

        {dataSource !== "Simulated Smart Meter" && (
          <EnergyDataEntry
            source={dataSource}
            apiUrl={API_URL}
            onSaved={() => {
              setLoadingData(true);
              setIngestionRevision((revision) => revision + 1);
            }}
          />
        )}

        {/* ===================== MAIN 6 STAT CARDS ===================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {/* 1. Current Consumption */}
          <div className="card p-4 space-y-2 bg-[var(--bg-primary)] relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <span className="text-xs text-[var(--text-muted)] font-medium">Current Power</span>
              <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600">
                <Zap className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[var(--text-primary)] relative z-10">
              {livePower !== null ? `${livePower} kW` : (loadingData ? "..." : `${timeseries?.history?.length > 0 ? timeseries.history[timeseries.history.length - 1].value : 0} kW`)}
            </p>
            <div className="flex items-center gap-1.5 relative z-10">
              {wsConnected && (
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
                </span>
              )}
              <span className="text-[10px] text-blue-600 font-medium">
                {wsConnected ? "Live WebSocket Stream" : "Latest Reading"}
              </span>
            </div>
          </div>

          {/* 2. Today's Consumption */}
          <div className="card p-4 space-y-2 bg-[var(--bg-primary)] relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <span className="text-xs text-[var(--text-muted)] font-medium">Today&apos;s Energy</span>
              <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600">
                <Activity className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[var(--text-primary)] relative z-10">
              {loadingData ? "..." : summary?.total_consumption_kwh || 0} kWh
            </p>
            <span className="text-[10px] text-[var(--text-secondary)] relative z-10">Last 24 Hours</span>
          </div>

          {/* 3. Today's Cost */}
          <div className="card p-4 space-y-2 bg-[var(--bg-primary)] relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <span className="text-xs text-[var(--text-muted)] font-medium">Today&apos;s Cost</span>
              <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600">
                <IndianRupee className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-blue-600 relative z-10">
              ₹{loadingData ? "..." : summary?.estimated_cost || 0}
            </p>
            <span className="text-[10px] text-[var(--text-secondary)] relative z-10">Est. 24h total</span>
          </div>

          {/* 4. Peak Demand */}
          <div className="card p-4 space-y-2 bg-[var(--bg-primary)] relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <span className="text-xs text-[var(--text-muted)] font-medium">Peak Demand</span>
              <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600">
                <TrendingDown className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[var(--text-primary)] relative z-10">
              {loadingData ? "..." : summary?.peak_demand_kw || 0} kW
            </p>
            <span className="text-[10px] text-[var(--text-muted)] relative z-10">Max in 24h</span>
          </div>

          {/* 5. Renewable Usage */}
          <div className="card p-4 space-y-2 bg-[var(--bg-primary)]">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-muted)] font-medium">Solar Coverage</span>
              <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600">
                <Sun className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-blue-600">36.2%</p>
            <span className="text-[10px] text-[var(--text-secondary)]">1.85 kW Generation</span>
          </div>

          {/* 6. Carbon Emissions */}
          <div className="card p-4 space-y-2 bg-[var(--bg-primary)]">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-muted)] font-medium">Est. Carbon</span>
              <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600">
                <Radio className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[var(--text-primary)]">15.1 kg</p>
            <span className="text-[10px] text-[var(--text-muted)]">CO₂ equivalent today</span>
          </div>
        </div>

        {dataSource === "Simulated Smart Meter" && <SmartMeterPanel />}

        {/* ===================== CHARTS SECTION ===================== */}
        <div className="card p-6 bg-[var(--bg-primary)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-color)]">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Energy Analytics & Demand Trends
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Comparative views across daily intervals, costs, and renewable generation
              </p>
            </div>

            {/* Chart View Switcher */}
            <div className="flex flex-wrap gap-1 p-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]">
              {[
                { id: "daily", label: "Daily Consumption" },
                { id: "weekly", label: "Weekly" },
                { id: "monthly", label: "Monthly" },
                { id: "cost", label: "Energy Cost (₹)" },
                { id: "renewable", label: "Renewable (kW)" },
                { id: "peak", label: "Peak Demand" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveChartTab(tab.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    activeChartTab === tab.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-blue-600"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chart Graphic Area (Strictly Black, Blue, and White SVG) */}
          <div className="space-y-4">
            <div className="h-64 w-full flex items-end justify-between gap-2 pt-8 px-2 border-b border-l border-[var(--border-color)]">
              {/* Combine history and prediction for the chart */}
              {!loadingData && [...(timeseries?.history || []), ...(timeseries?.prediction || [])].map((item, idx) => {
                const maxVal = Math.max(...[...(timeseries?.history || []), ...(timeseries?.prediction || [])].map(d => d.value), 1);
                const heightPercent = Math.min((item.value / maxVal) * 100, 100);
                const isPrediction = idx >= (timeseries?.history?.length || 0);
                
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                    <div className="opacity-0 group-hover:opacity-100 absolute -top-8 px-2 py-1 bg-black text-white text-[10px] rounded shadow-md pointer-events-none transition-opacity whitespace-nowrap z-20">
                      {item.value} kW {isPrediction ? '(Est)' : ''}
                    </div>
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full max-w-[42px] rounded-t-sm transition-all duration-300 ${
                        isPrediction
                          ? "bg-blue-400/50 dark:bg-blue-800/50 border border-blue-400 border-dashed" // dashed for prediction
                          : heightPercent > 80
                          ? "bg-blue-700"
                          : heightPercent > 50
                          ? "bg-blue-600"
                          : "bg-blue-400 dark:bg-blue-800"
                      } hover:brightness-110`}
                    />
                    <span className="text-[10px] text-[var(--text-muted)] font-medium">
                      {item.timestamp}
                    </span>
                  </div>
                );
              })}
              
              {loadingData && (
                <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Loading chart data...
                </div>
              )}
              {(!loadingData && (!timeseries || (timeseries.history.length === 0 && timeseries.prediction.length === 0))) && (
                <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                  No energy data available for charting.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-2">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-blue-600"></span>
                  Consumption / Load (kW)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-blue-400 dark:bg-blue-800"></span>
                  Baseline Demand
                </span>
              </div>
              <span>Interval: 3-Hour Aggregations</span>
            </div>
          </div>
        </div>

        {/* ===================== LOWER 4 SECTIONS ===================== */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* AI Recommendations */}
          <div className="card p-6 bg-[var(--bg-primary)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  AI Optimization Recommendations
                </h3>
              </div>
              <Link href="/optimization" className="text-xs text-blue-600 font-semibold hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {optimizations.length > 0 ? (
                optimizations.slice(0, 3).map((opt) => (
                  <div key={opt.id} className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {opt.title}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600 text-white font-semibold">
                        {opt.estimated_cost_saving_inr ? `Save ₹${opt.estimated_cost_saving_inr}` : "Optimal"}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {opt.recommendation}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {opt.estimated_carbon_reduction_kg ? `Reduction: ${opt.estimated_carbon_reduction_kg} kg CO₂` : "Grid-friendly"}
                      </span>
                      {opt.status === "ACCEPTED" ? (
                        <span className="text-[10px] text-blue-600 font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950">
                          ✓ Accepted
                        </span>
                      ) : (
                        <button
                          onClick={() => handleAcceptOptimization(opt.id)}
                          className="px-2.5 py-1 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                        >
                          Accept
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-xs text-[var(--text-muted)] text-center">
                  Loading intelligent recommendations...
                </div>
              )}
            </div>
          </div>

          {/* Prediction Summary & Smart Grid Status */}
          <div className="space-y-6">
            {/* Prediction Summary */}
            <div className="card p-6 bg-[var(--bg-primary)] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Prediction Summary
                  </h3>
                </div>
                <Link href="/predictions" className="text-xs text-blue-600 font-semibold hover:underline">
                  Full Predictions
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 border border-[var(--border-color)] rounded-lg bg-[var(--bg-secondary)]">
                  <span className="text-[10px] text-[var(--text-muted)]">Next 1 Hour (ML)</span>
                  <p className="text-base font-bold text-[var(--text-primary)] mt-0.5">
                    {forecast?.forecast?.[0]?.predicted_energy_kwh ? `${forecast.forecast[0].predicted_energy_kwh} kWh` : "2.62 kWh"}
                  </p>
                  <span className="text-[10px] text-blue-600">Model: Random Forest</span>
                </div>

                <div className="p-3 border border-[var(--border-color)] rounded-lg bg-[var(--bg-secondary)]">
                  <span className="text-[10px] text-[var(--text-muted)]">Next 12 Hours Forecast</span>
                  <p className="text-base font-bold text-[var(--text-primary)] mt-0.5">
                    {forecast?.summary?.total_predicted_kwh ? `${forecast.summary.total_predicted_kwh} kWh` : "28.4 kWh"}
                  </p>
                  <span className="text-[10px] text-blue-600">
                    {forecast?.summary?.peak_hours_count ? `${forecast.summary.peak_hours_count} Peak Periods` : "Confidence: 92.1%"}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)] italic">
                {forecast?.summary?.peak_demand_kw 
                  ? `Machine Learning model predicts peak demand of ${forecast.summary.peak_demand_kw} kW. ${forecast.summary.total_solar_estimate_kwh > 0 ? `Estimated solar generation: ${forecast.summary.total_solar_estimate_kwh} kWh.` : ''}`
                  : "Expected consumption is driven by historical evening usage and temperature cyclical load forecasts."}
              </p>
            </div>

            {/* Smart Grid Status */}
            <div className="card p-6 bg-[var(--bg-primary)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Simulated Smart Grid Health
                </h3>
                <span className="text-xs text-blue-600 font-semibold">98.4% Stable</span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]">
                  <span className="text-[10px] text-[var(--text-muted)] block">Voltage</span>
                  <span className="text-xs font-bold text-[var(--text-primary)]">230.4 V</span>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]">
                  <span className="text-[10px] text-[var(--text-muted)] block">Frequency</span>
                  <span className="text-xs font-bold text-[var(--text-primary)]">50.02 Hz</span>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]">
                  <span className="text-[10px] text-[var(--text-muted)] block">Grid Faults</span>
                  <span className="text-xs font-bold text-blue-600">0 Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ===================== RECENT ALERTS LIST ===================== */}
        <div className="card p-6 bg-[var(--bg-primary)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Recent Alerts & Notifications
              </h3>
            </div>
            <Link href="/alerts" className="text-xs text-blue-600 font-semibold hover:underline">
              Manage Alerts
            </Link>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {alerts.length > 0 ? (
              alerts.slice(0, 4).map((alt) => (
                <div key={alt.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {alt.title}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                        alt.severity === "WARNING" || alt.severity === "CRITICAL"
                          ? "bg-blue-600 text-white"
                          : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                      }`}>
                        {alt.severity}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {alt.message}
                    </p>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] whitespace-nowrap">
                    {new Date(alt.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-4 text-xs text-[var(--text-muted)] text-center">
                No active alerts. Grid running within nominal parameters.
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
