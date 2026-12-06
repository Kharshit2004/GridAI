"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Gauge, Radio, RefreshCw, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const METER_ID = process.env.NEXT_PUBLIC_SMART_METER_ID || "SM001";
const REFRESH_INTERVAL_MS = 5000;
const FRESH_READING_MS = 30000;
const INSIGHTS_REFRESH_INTERVAL_MS = 60000;

function formatValue(value, digits = 2) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(digits)
    : "—";
}

function getMeterStatus(reading) {
  if (!reading) return { label: "No data", color: "text-[var(--text-muted)]", dot: "bg-gray-400" };
  const timestamp = new Date(reading.timestamp).getTime();
  if (!Number.isFinite(timestamp)) return { label: "Unknown", color: "text-amber-600", dot: "bg-amber-500" };
  if (Date.now() - timestamp <= FRESH_READING_MS) {
    return { label: "Online", color: "text-emerald-600", dot: "bg-emerald-500" };
  }
  return { label: "Stale data", color: "text-amber-600", dot: "bg-amber-500" };
}

function Metric({ label, value, unit, icon: Icon }) {
  return (
    <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium text-[var(--text-muted)]">{label}</span>
        <Icon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
      </div>
      <p className="text-lg font-bold text-[var(--text-primary)]">
        {value} <span className="text-[10px] font-medium text-[var(--text-secondary)]">{unit}</span>
      </p>
    </div>
  );
}

export default function SmartMeterPanel() {
  const { API_URL } = useAuth();
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [insights, setInsights] = useState(null);
  const [insightsError, setInsightsError] = useState("");

  const fetchReadings = useCallback(async (signal) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setError("Sign in to view smart-meter readings.");
      setLoading(false);
      return;
    }

    try {
      const params = new URLSearchParams({ meter_id: METER_ID, limit: "24" });
      const response = await fetch(`${API_URL}/smartmeters/recent?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
        cache: "no-store",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || `Smart-meter API returned ${response.status}`);
      }
      const data = await response.json();
      setReadings(Array.isArray(data) ? data.slice().reverse() : []);
      setLastUpdated(new Date());
      setError("");
    } catch (fetchError) {
      if (fetchError.name !== "AbortError") {
        setError(fetchError.message || "Could not connect to the smart-meter API.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [API_URL]);

  const fetchInsights = useCallback(async (signal) => {
    const token = localStorage.getItem("access_token");
    if (!token) return;
    try {
      const response = await fetch(
        `${API_URL}/smartmeters/${encodeURIComponent(METER_ID)}/insights?hours_ahead=24`,
        { headers: { Authorization: `Bearer ${token}` }, signal, cache: "no-store" },
      );
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || `Meter insights API returned ${response.status}`);
      }
      setInsights(await response.json());
      setInsightsError("");
    } catch (fetchError) {
      if (fetchError.name !== "AbortError") {
        setInsightsError(fetchError.message || "Could not load meter analytics.");
      }
    }
  }, [API_URL]);

  useEffect(() => {
    const controller = new AbortController();
    const initialFetch = setTimeout(() => fetchReadings(controller.signal), 0);
    const interval = setInterval(() => fetchReadings(controller.signal), REFRESH_INTERVAL_MS);
    return () => {
      controller.abort();
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchReadings]);

  useEffect(() => {
    const controller = new AbortController();
    const initialFetch = setTimeout(() => fetchInsights(controller.signal), 0);
    const interval = setInterval(
      () => fetchInsights(controller.signal),
      INSIGHTS_REFRESH_INTERVAL_MS,
    );
    return () => {
      controller.abort();
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchInsights]);

  const current = readings.length ? readings[readings.length - 1] : null;
  const status = getMeterStatus(current);
  const chartReadings = readings.slice(-12);
  const maxPower = Math.max(...chartReadings.map((reading) => reading.power_kw || 0), 0.1);
  const forecastPoints = insights?.forecast?.slice(0, 12) || [];
  const maxForecastPower = Math.max(...forecastPoints.map((point) => point.predicted_power_kw || 0), 0.1);
  const visibleAnomalies = insights?.anomalies?.slice(-3).reverse() || [];

  return (
    <section className="card space-y-5 bg-[var(--bg-primary)] p-5 sm:p-6" aria-labelledby="smart-meter-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h3 id="smart-meter-heading" className="text-sm font-bold text-[var(--text-primary)]">
              Smart Meter · {METER_ID}
            </h3>
            <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${status.color}`}>
              <span className={`h-2 w-2 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Live telemetry from the FastAPI smart-meter service
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
          {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Radio className="h-3.5 w-3.5" />}
          <span>
            {loading && !current
              ? "Loading readings…"
              : lastUpdated
                ? `Checked ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                : "Waiting for data"}
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200" role="status">
          {error} {current ? "Showing the last available reading." : ""}
        </div>
      )}

      {!loading && !error && !current && (
        <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 text-center text-xs text-[var(--text-secondary)]">
          No readings are available for this meter yet. Start the simulator and check the broker connection.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Metric label="Current power" value={formatValue(current?.power_kw, 3)} unit="kW" icon={Zap} />
        <Metric label="Total energy" value={formatValue(current?.energy_kwh, 3)} unit="kWh" icon={Activity} />
        <Metric label="Voltage" value={formatValue(current?.voltage, 1)} unit="V" icon={Gauge} />
        <Metric label="Current" value={formatValue(current?.current, 2)} unit="A" icon={Zap} />
        <Metric label="Frequency" value={formatValue(current?.frequency, 2)} unit="Hz" icon={Activity} />
        <Metric label="Power factor" value={formatValue(current?.power_factor, 3)} unit="PF" icon={Radio} />
      </div>

      <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-[var(--text-primary)]">Recent power consumption</h4>
            <p className="text-[10px] text-[var(--text-muted)]">Latest meter samples · kW</p>
          </div>
          {current && <span className="text-[10px] text-[var(--text-muted)]">{chartReadings.length} readings</span>}
        </div>
        {chartReadings.length ? (
          <div className="flex h-36 items-end gap-2 border-b border-l border-[var(--border-color)] px-2 pb-1 pt-3" role="img" aria-label={`Recent smart meter power consumption, with ${chartReadings.length} readings`}>
            {chartReadings.map((reading) => {
              const height = Math.max((Math.max(reading.power_kw || 0, 0) / maxPower) * 100, 3);
              const time = new Date(reading.timestamp);
              return (
                <div key={reading.id} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                  <span className="pointer-events-none absolute -top-6 z-10 whitespace-nowrap rounded bg-black px-2 py-1 text-[9px] text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
                    {formatValue(reading.power_kw, 3)} kW · {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                  <div
                    className="w-full max-w-8 rounded-t-sm bg-blue-500 transition-all hover:bg-blue-700"
                    style={{ height: `${height}%` }}
                    title={`${formatValue(reading.power_kw, 3)} kW`}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-36 items-center justify-center border-b border-l border-[var(--border-color)] text-xs text-[var(--text-muted)]">
            {loading ? "Loading chart data…" : "No chart data available."}
          </div>
        )}
        <div className="mt-2 flex justify-between pl-2 text-[9px] text-[var(--text-muted)]">
          {chartReadings.length > 0 && <>
            <span>{new Date(chartReadings[0].timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            <span>{new Date(chartReadings[chartReadings.length - 1].timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
          </>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-primary)]">Meter-trained forecast</h4>
              <p className="text-[10px] text-[var(--text-muted)]">Model fitted from this meter&apos;s stored hourly readings</p>
            </div>
            <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${insights?.forecast_ready ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"}`}>
              {insights?.forecast_ready ? "Ready" : "Collecting history"}
            </span>
          </div>
          {insights?.forecast_ready ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Next 24h energy</span>
                  <p className="text-lg font-bold text-[var(--text-primary)]">{formatValue(insights.forecast_total_kwh, 2)} <span className="text-xs font-medium">kWh</span></p>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Predicted peak</span>
                  <p className="text-lg font-bold text-[var(--text-primary)]">{formatValue(insights.predicted_peak_demand_kw, 2)} <span className="text-xs font-medium">kW</span></p>
                  {insights.predicted_peak_at && <span className="text-[9px] text-[var(--text-muted)]">{new Date(insights.predicted_peak_at).toLocaleString()}</span>}
                </div>
              </div>
              <div className="mt-4 flex h-20 items-end gap-1 border-b border-l border-[var(--border-color)] px-1 pt-2" role="img" aria-label="Forecast power demand for the next 12 hours">
                {forecastPoints.map((point, index) => (
                  <div key={point.timestamp} className="group relative flex h-full min-w-0 flex-1 items-end">
                    <span className="pointer-events-none absolute -top-5 z-10 whitespace-nowrap rounded bg-black px-1.5 py-1 text-[9px] text-white opacity-0 group-hover:opacity-100">{formatValue(point.predicted_power_kw, 2)} kW</span>
                    <div className={`w-full rounded-t-sm ${point.is_peak ? "bg-amber-500" : "bg-blue-500"}`} style={{ height: `${Math.max((point.predicted_power_kw / maxForecastPower) * 100, 3)}%` }} title={`${index + 1}h: ${formatValue(point.predicted_power_kw, 2)} kW`} />
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[9px] text-[var(--text-muted)]">Trained on {insights.training_samples} hourly examples from {insights.historical_hours} collected hours.</p>
            </>
          ) : (
            <p className="rounded-md border border-[var(--border-color)] p-3 text-xs text-[var(--text-secondary)]">
              {insightsError || insights?.forecast_message || "Loading collected meter history…"}
            </p>
          )}
        </div>

        <div className="space-y-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-primary)]">Consumption checks & recommendations</h4>
              <p className="text-[10px] text-[var(--text-muted)]">Compared with this meter&apos;s recent usage</p>
            </div>
            <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${insights?.anomaly_status === "anomaly" ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"}`}>
              {insights?.anomaly_status === "anomaly" ? "Anomaly" : insights?.anomaly_status === "normal" ? "Normal" : "Warming up"}
            </span>
          </div>
          {insightsError && <p className="text-xs text-amber-700 dark:text-amber-300" role="status">{insightsError}</p>}
          {visibleAnomalies.map((anomaly) => (
            <div key={anomaly.reading_id} className="rounded-md border border-amber-500/30 bg-amber-50 p-2.5 text-xs dark:bg-amber-950/20">
              <p className="font-semibold text-[var(--text-primary)]">{anomaly.kind.replaceAll("_", " ")} · {formatValue(anomaly.observed_power_kw, 2)} kW</p>
              <p className="text-[10px] text-[var(--text-secondary)]">Recent baseline {formatValue(anomaly.baseline_power_kw, 2)} kW · {new Date(anomaly.timestamp).toLocaleTimeString()}</p>
            </div>
          ))}
          {insights?.recommendations?.length ? insights.recommendations.slice(0, 3).map((item) => (
            <div key={item.code} className="rounded-md border border-[var(--border-color)] p-2.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">{item.title}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-[var(--text-secondary)]">{item.message}</p>
            </div>
          )) : !visibleAnomalies.length && (
            <p className="text-xs text-[var(--text-muted)]">{insights?.anomaly_status === "insufficient_data" ? "More meter samples are needed for anomaly checks." : "No recommendations are available yet."}</p>
          )}
        </div>
      </div>
    </section>
  );
}
