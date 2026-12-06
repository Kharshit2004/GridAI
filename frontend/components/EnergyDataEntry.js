"use client";

import { useState } from "react";

function localDateTimeValue() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export default function EnergyDataEntry({ source, apiUrl, onSaved }) {
  const [timestamp, setTimestamp] = useState(localDateTimeValue);
  const [energy, setEnergy] = useState("");
  const [power, setPower] = useState("");
  const [voltage, setVoltage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submitManual = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("Please sign in again to save a reading.");
      const response = await fetch(`${apiUrl}/energy/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          timestamp: new Date(timestamp).toISOString(),
          energy_kwh: Number(energy),
          power_kw: power === "" ? null : Number(power),
          voltage: voltage === "" ? null : Number(voltage),
          frequency: frequency === "" ? null : Number(frequency),
          source: "MANUAL",
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || `Save failed (${response.status}).`);
      setMessage("Reading saved.");
      setEnergy("");
      setPower("");
      setVoltage("");
      setFrequency("");
      onSaved();
    } catch (submitError) {
      setError(submitError.message || "Could not save the reading.");
    } finally {
      setBusy(false);
    }
  };

  const submitCsv = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (!file) throw new Error("Choose a CSV file to upload.");
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("Please sign in again to upload readings.");
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(`${apiUrl}/energy/ingest/batch`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || `Upload failed (${response.status}).`);
      setMessage(result.message || `Imported ${result.imported} readings.`);
      setFile(null);
      formElement.reset();
      onSaved();
    } catch (submitError) {
      setError(submitError.message || "Could not upload the CSV.");
    } finally {
      setBusy(false);
    }
  };

  const fieldClass = "w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-600";
  const labelClass = "space-y-1 text-xs text-[var(--text-secondary)]";

  return (
    <section className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-4" aria-label={source === "CSV Data Ingestion" ? "CSV batch upload" : "Manual energy log entry"}>
      {source === "CSV Data Ingestion" ? (
        <form onSubmit={submitCsv} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className={`${labelClass} flex-1`}>
            CSV readings
            <input className={fieldClass} type="file" accept=".csv,text/csv" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          </label>
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50" disabled={busy}>
            {busy ? "Uploading…" : "Upload CSV"}
          </button>
          <p className="text-[11px] text-[var(--text-muted)] sm:max-w-xs">Required headers: timestamp, energy_kwh. Optional: power_kw, voltage, frequency. ISO 8601 timestamps; up to 5,000 rows.</p>
        </form>
      ) : (
        <form onSubmit={submitManual} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className={`${labelClass} col-span-2 sm:col-span-1`}>Date and time<input required className={fieldClass} type="datetime-local" value={timestamp} onChange={(event) => setTimestamp(event.target.value)} /></label>
          <label className={labelClass}>Energy (kWh)<input required min="0" step="any" className={fieldClass} type="number" value={energy} onChange={(event) => setEnergy(event.target.value)} /></label>
          <label className={labelClass}>Power (kW)<input min="0" step="any" className={fieldClass} type="number" value={power} onChange={(event) => setPower(event.target.value)} /></label>
          <label className={labelClass}>Voltage (V)<input min="0" step="any" className={fieldClass} type="number" value={voltage} onChange={(event) => setVoltage(event.target.value)} /></label>
          <label className={labelClass}>Frequency (Hz)<input min="0" step="any" className={fieldClass} type="number" value={frequency} onChange={(event) => setFrequency(event.target.value)} /></label>
          <button className="self-end rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50" disabled={busy}>{busy ? "Saving…" : "Save reading"}</button>
        </form>
      )}
      {message && <p className="mt-3 text-xs text-emerald-600" role="status">{message}</p>}
      {error && <p className="mt-3 text-xs text-red-500" role="alert">{error}</p>}
    </section>
  );
}
