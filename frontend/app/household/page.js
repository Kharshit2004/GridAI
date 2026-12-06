"use client";

import { useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { Home, Plus, Trash2, Zap, Thermometer, Tv, Refrigerator, Wind, Lightbulb, Save } from "lucide-react";

const APPLIANCE_ICONS = {
  "Air Conditioner": Wind,
  "Refrigerator": Refrigerator,
  "Television": Tv,
  "Lighting": Lightbulb,
  "Water Heater": Thermometer,
  "Other": Zap,
};

const DEFAULT_APPLIANCES = [
  { id: 1, name: "Air Conditioner", wattage: 1500, hoursPerDay: 6, quantity: 1 },
  { id: 2, name: "Refrigerator", wattage: 150, hoursPerDay: 24, quantity: 1 },
  { id: 3, name: "Television", wattage: 100, hoursPerDay: 4, quantity: 2 },
  { id: 4, name: "Lighting", wattage: 60, hoursPerDay: 8, quantity: 10 },
  { id: 5, name: "Water Heater", wattage: 2000, hoursPerDay: 1, quantity: 1 },
];

export default function HouseholdPage() {
  const [appliances, setAppliances] = useState(DEFAULT_APPLIANCES);
  const [showForm, setShowForm] = useState(false);
  const [newAppliance, setNewAppliance] = useState({ name: "Other", wattage: "", hoursPerDay: "", quantity: 1 });

  const totalDailyKwh = appliances.reduce(
    (sum, a) => sum + (a.wattage * a.hoursPerDay * a.quantity) / 1000,
    0
  );
  const monthlyCost = (totalDailyKwh * 30 * 5.5).toFixed(0);

  const addAppliance = () => {
    if (!newAppliance.wattage || !newAppliance.hoursPerDay) return;
    setAppliances([...appliances, { ...newAppliance, id: Date.now(), wattage: +newAppliance.wattage, hoursPerDay: +newAppliance.hoursPerDay, quantity: +newAppliance.quantity }]);
    setNewAppliance({ name: "Other", wattage: "", hoursPerDay: "", quantity: 1 });
    setShowForm(false);
  };

  const removeAppliance = (id) => setAppliances(appliances.filter((a) => a.id !== id));

  return (
    <DashboardLayout title="Household Setup">
      <div className="space-y-6 max-w-4xl mx-auto fade-in">

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total Appliances", value: appliances.reduce((s, a) => s + a.quantity, 0), unit: "units", color: "text-blue-600" },
            { label: "Daily Consumption", value: totalDailyKwh.toFixed(2), unit: "kWh/day", color: "text-emerald-600" },
            { label: "Est. Monthly Cost", value: `₹${monthlyCost}`, unit: "@ ₹5.50/kWh", color: "text-amber-600" },
          ].map((k) => (
            <div key={k.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)] font-medium">{k.label}</p>
              <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{k.unit}</p>
            </div>
          ))}
        </div>

        {/* Appliance List */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Home className="w-4 h-4 text-blue-600" /> Appliances
            </h3>
            <button onClick={() => setShowForm(!showForm)} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Appliance
            </button>
          </div>

          {/* Add Form */}
          {showForm && (
            <div className="p-4 bg-[var(--bg-secondary)] border-b border-[var(--border-color)] grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">Type</label>
                <select
                  value={newAppliance.name}
                  onChange={(e) => setNewAppliance({ ...newAppliance, name: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.keys(APPLIANCE_ICONS).map((k) => <option key={k}>{k}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">Wattage (W)</label>
                <input type="number" placeholder="e.g. 1500" value={newAppliance.wattage}
                  onChange={(e) => setNewAppliance({ ...newAppliance, wattage: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">Hrs/Day</label>
                <input type="number" placeholder="e.g. 6" value={newAppliance.hoursPerDay}
                  onChange={(e) => setNewAppliance({ ...newAppliance, hoursPerDay: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs text-[var(--text-muted)] mb-1 block">Qty</label>
                <input type="number" min="1" value={newAppliance.quantity}
                  onChange={(e) => setNewAppliance({ ...newAppliance, quantity: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="col-span-2 sm:col-span-4 flex gap-2">
                <button onClick={addAppliance} className="btn-primary text-xs py-1.5 px-4 flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" /> Save
                </button>
                <button onClick={() => setShowForm(false)} className="btn-secondary text-xs py-1.5 px-4">Cancel</button>
              </div>
            </div>
          )}

          <div className="divide-y divide-[var(--border-light)]">
            {appliances.map((a) => {
              const Icon = APPLIANCE_ICONS[a.name] || Zap;
              const dailyKwh = ((a.wattage * a.hoursPerDay * a.quantity) / 1000).toFixed(2);
              return (
                <div key={a.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{a.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{a.quantity}× · {a.wattage}W · {a.hoursPerDay}h/day</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-blue-600">{dailyKwh} kWh</p>
                    <p className="text-xs text-[var(--text-muted)]">per day</p>
                  </div>
                  <button onClick={() => removeAppliance(a.id)} className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
