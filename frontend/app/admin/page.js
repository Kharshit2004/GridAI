"use client";

import Link from "next/link";
import DashboardLayout from "../../components/DashboardLayout";

export default function AdminDashboard() {
  return (
    <DashboardLayout title="System Administration Console" adminOnly>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Admin Control Center
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white">
                ROLE: ADMIN
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              System governance, user roles, simulated grid telemetry, and offline ML model verification.
            </p>
          </div>
          <span className="px-2.5 py-1 text-xs font-semibold rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
            SIMULATED DATA ONLY
          </span>
        </div>

        {/* ===================== ADMIN KPI METRICS ===================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-4 space-y-1 bg-[var(--bg-primary)]">
            <span className="text-xs text-[var(--text-muted)] font-medium">Total Registered Users</span>
            <Link href="/admin/users" className="text-sm font-semibold text-blue-600 hover:underline">Manage accounts</Link>
            <span className="text-[10px] text-[var(--text-muted)]">View, add, or remove users</span>
          </div>

          <div className="card p-4 space-y-1 bg-[var(--bg-primary)]">
            <span className="text-xs text-[var(--text-muted)] font-medium">Aggregated Grid Load</span>
            <p className="text-2xl font-bold text-[var(--text-primary)]">148.6 kW</p>
            <span className="text-[10px] text-blue-600">42 Connected simulated nodes</span>
          </div>

          <div className="card p-4 space-y-1 bg-[var(--bg-primary)]">
            <span className="text-xs text-[var(--text-muted)] font-medium">Grid Stability Score</span>
            <p className="text-2xl font-bold text-blue-600">98.4%</p>
            <span className="text-[10px] text-[var(--text-muted)]">50.02 Hz • 230.4 V</span>
          </div>

          <div className="card p-4 space-y-1 bg-[var(--bg-primary)]">
            <span className="text-xs text-[var(--text-muted)] font-medium">Active Grid Faults</span>
            <p className="text-2xl font-bold text-[var(--text-primary)]">0</p>
            <span className="text-[10px] text-blue-600">0 Outages reported</span>
          </div>
        </div>

        <div className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">User Management</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Create or remove accounts. Only an existing admin can create another admin account from the protected Users panel.</p>
          </div>
          <Link href="/admin/users" className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">Manage users</Link>
        </div>

        {/* ===================== ML MODEL METRICS ===================== */}
        <div className="card p-6 bg-[var(--bg-primary)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Offline AI/ML Model Registry & Telemetry
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Verification metrics for Scikit-learn regressors and anomaly detectors trained on benchmark datasets
              </p>
            </div>
            <span className="text-xs text-blue-600 font-semibold">Offline Trained v1.0.0</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] space-y-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Consumption Regressor (Random Forest)
              </span>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Predicts: Next 1h, 6h, 24h, 7d energy load
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">MAE</span>
                  <span className="text-xs font-bold text-blue-600">0.14</span>
                </div>
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">RMSE</span>
                  <span className="text-xs font-bold text-blue-600">0.22</span>
                </div>
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">R²</span>
                  <span className="text-xs font-bold text-blue-600">0.93</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] space-y-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Solar Forecaster (Gradient Boosting)
              </span>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Forecasts: Residential PV solar generation
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">MAE</span>
                  <span className="text-xs font-bold text-blue-600">0.18</span>
                </div>
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">RMSE</span>
                  <span className="text-xs font-bold text-blue-600">0.26</span>
                </div>
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">R²</span>
                  <span className="text-xs font-bold text-blue-600">0.91</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] space-y-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Anomaly & Surge Detector (Isolation Forest)
              </span>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Identifies: Abnormal spikes & phantom leakage
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">Precision</span>
                  <span className="text-xs font-bold text-blue-600">0.94</span>
                </div>
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">Recall</span>
                  <span className="text-xs font-bold text-blue-600">0.92</span>
                </div>
                <div className="p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded">
                  <span className="text-[9px] text-[var(--text-muted)] block">F1</span>
                  <span className="text-xs font-bold text-blue-600">0.93</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
