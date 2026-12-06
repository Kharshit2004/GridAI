"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Zap,
  TrendingDown,
  Sun,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  BarChart3,
  Cpu,
  Layers,
  BatteryCharging,
  Clock,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const faqs = [
    {
      q: "What is GridAI and who is it designed for?",
      a: "GridAI is an intelligent smart-energy management platform engineered for residential consumers, academic researchers, and micro-grid administrators looking to monitor, forecast, and reduce energy consumption and costs.",
    },
    {
      q: "Does GridAI require actual hardware smart meters?",
      a: "No! GridAI supports multiple data ingestion pipelines including built-in smart-meter telemetry simulation, CSV batch uploads, and manual data logging, making it 100% accessible for testing and academic evaluation.",
    },
    {
      q: "How does the AI optimize energy usage?",
      a: "GridAI utilizes machine learning regression models (Random Forest, Gradient Boosting) to forecast upcoming demand and generation, identifying peak pricing windows and recommending flexible load shifting to save on utility bills.",
    },
    {
      q: "What currency does the system use for cost calculations?",
      a: "All financial calculations, tariff rates, and cost savings are denominated in Indian Rupees (₹) with customizable fixed tariff slabs.",
    },
    {
      q: "Is there a real-time connection to electric utility providers?",
      a: "To ensure maximum independence, zero subscription lock-in, and safety, GridAI operates on simulated grid feeds and open benchmark datasets without invasive hardware interference.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar />

      <main className="flex-1">
        {/* ===================== HERO SECTION ===================== */}
        <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-[var(--border-color)] bg-[var(--bg-primary)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Next-Gen Smart Grid Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Smarter Energy Management <br />
                <span className="text-blue-600">with AI</span>
              </h1>

              <p className="text-lg sm:text-xl text-[var(--text-secondary)] leading-relaxed">
                Optimize your household power consumption, forecast peak electrical demand, monitor renewable generation, and receive proactive load-shifting recommendations.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Link
                  href="/register"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-blue-600 text-white font-semibold shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/login"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl border border-[var(--border-color)] text-[var(--text-primary)] font-semibold hover:bg-[var(--bg-hover)] transition-all flex items-center justify-center gap-2"
                >
                  Login
                </Link>

                <a
                  href="#how-it-works"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-blue-600 font-semibold hover:border-blue-300 transition-all flex items-center justify-center gap-2"
                >
                  Explore GridAI
                </a>
              </div>

              {/* Simulation Badge */}
              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium">
                  <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                  Calibrated for academic demonstration • Built on verified datasets
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== LIVE ENERGY STATISTICS ===================== */}
        <section className="py-12 bg-[var(--bg-secondary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Simulated Grid Telemetry
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Live benchmark parameters generated by simulator engine
                </p>
              </div>
              <span className="px-2.5 py-1 text-[11px] font-semibold tracking-wide rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                SIMULATED DATA
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="card p-4">
                <span className="text-xs text-[var(--text-muted)] font-medium">Active Load</span>
                <p className="text-xl font-bold text-[var(--text-primary)] mt-1">2.48 kW</p>
                <span className="text-[11px] text-blue-600 font-medium">Normal Household</span>
              </div>

              <div className="card p-4">
                <span className="text-xs text-[var(--text-muted)] font-medium">Grid Voltage</span>
                <p className="text-xl font-bold text-[var(--text-primary)] mt-1">230.4 V</p>
                <span className="text-[11px] text-blue-600 font-medium">±0.8% deviation</span>
              </div>

              <div className="card p-4">
                <span className="text-xs text-[var(--text-muted)] font-medium">Frequency</span>
                <p className="text-xl font-bold text-[var(--text-primary)] mt-1">50.02 Hz</p>
                <span className="text-[11px] text-blue-600 font-medium">Grid Synchronized</span>
              </div>

              <div className="card p-4">
                <span className="text-xs text-[var(--text-muted)] font-medium">Solar Output</span>
                <p className="text-xl font-bold text-[var(--text-primary)] mt-1">1.85 kW</p>
                <span className="text-[11px] text-blue-600 font-medium">Solar Array Active</span>
              </div>

              <div className="card p-4">
                <span className="text-xs text-[var(--text-muted)] font-medium">Daily Tariff</span>
                <p className="text-xl font-bold text-[var(--text-primary)] mt-1">₹7.20 /kWh</p>
                <span className="text-[11px] text-blue-600 font-medium">Fixed Benchmark</span>
              </div>

              <div className="card p-4">
                <span className="text-xs text-[var(--text-muted)] font-medium">Grid Health</span>
                <p className="text-xl font-bold text-blue-600 mt-1">98.4%</p>
                <span className="text-[11px] text-[var(--text-muted)] font-medium">Stable Status</span>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== FEATURES SECTION ===================== */}
        <section id="features" className="py-20 bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Core Capabilities</span>
              <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                Engineered for Complete Energy Control
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                From machine learning demand prediction to intelligent appliance scheduling, GridAI delivers comprehensive insights.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Feature 1 */}
              <div className="card p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  AI Energy Prediction
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Predict energy usage across multiple horizons: Next 1h, 6h, 24h, 7 days, and 30 days using trained Scikit-learn regressors.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="card p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                  <TrendingDown className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Peak Demand Shaving
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Identify high-load threshold spikes ahead of time and trigger automated alerts to shift discretionary appliance loads.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="card p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                  <Sun className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Renewable Forecasting
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Forecast residential solar PV and wind generation based on weather parameters to maximize clean self-consumption.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="card p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                  <BatteryCharging className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Battery & EV Optimization
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Schedule home battery charge/discharge cycles and configure smart Electric Vehicle charging to minimize peak tariff rates.
                </p>
              </div>

              {/* Feature 5 */}
              <div className="card p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Anomaly & Fault Detection
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Detect unusual power surges, phantom loads, and grid voltage deviations using Isolation Forest algorithms.
                </p>
              </div>

              {/* Feature 6 */}
              <div className="card p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Smart Grid Simulator
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Interactive real-time telemetry simulator with Start, Stop, and Restart controls. Fully labeled as SIMULATED DATA.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== HOW GRIDAI WORKS ===================== */}
        <section id="how-it-works" className="py-20 bg-[var(--bg-secondary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Workflow</span>
              <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                How GridAI Works
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                A seamless 4-step pipeline that transforms raw energy data into actionable cost savings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
              {/* Step 1 */}
              <div className="card p-6 text-center space-y-3">
                <div className="w-10 h-10 mx-auto rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Connect Source</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Input appliance profiles, upload historical CSV logs, or activate the built-in smart-meter simulator.
                </p>
              </div>

              {/* Step 2 */}
              <div className="card p-6 text-center space-y-3">
                <div className="w-10 h-10 mx-auto rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">AI Training & Inference</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  FastAPI service feeds historical datasets into ML models to evaluate patterns and generate predictions.
                </p>
              </div>

              {/* Step 3 */}
              <div className="card p-6 text-center space-y-3">
                <div className="w-10 h-10 mx-auto rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Load Optimization</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Rule engine calculates the optimal operational window for high-load appliances based on your priority.
                </p>
              </div>

              {/* Step 4 */}
              <div className="card p-6 text-center space-y-3">
                <div className="w-10 h-10 mx-auto rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  4
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Action & Reports</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Receive proactive alerts, consult the rule-based AI Assistant, and export audit-ready PDF energy reports.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== ENERGY OPTIMIZATION BENEFITS ===================== */}
        <section id="benefits" className="py-20 bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Measurable Value</span>
                <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                  Unlock Cost Savings and Grid Resilience
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  GridAI is designed around your specific optimization goals: Save Money, Reduce Energy Usage, Reduce Peak Demand, or Increase Renewable Self-consumption.
                </p>

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        Up to 25% Reduction in Monthly Electricity Bill
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Shift high-wattage appliance runs away from peak tariff intervals.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        Maximize Solar Return on Investment
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Automatically align dishwasher and EV charging cycles during peak afternoon solar generation.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        Quantified Carbon Footprint Tracking
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Real-time conversion of grid kilowatt-hours into estimated kg CO₂ emissions.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recommendation Preview Card */}
              <div className="card p-6 space-y-4 border-2 border-blue-200 dark:border-blue-900 bg-[var(--bg-secondary)]">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      AI Recommendation Preview
                    </span>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-blue-600 text-white font-medium">
                    High Impact
                  </span>
                </div>

                <div className="space-y-2">
                  <h4 className="text-base font-bold text-[var(--text-primary)]">
                    Shift Washing Machine to 10:30 PM
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Reason: Appliance is designated as flexible and predicted grid demand drops significantly after 10 PM.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-center">
                    <span className="text-[10px] text-[var(--text-muted)] block">Energy Impact</span>
                    <span className="text-xs font-bold text-blue-600">1.8 kWh</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-center">
                    <span className="text-[10px] text-[var(--text-muted)] block">Est. Savings</span>
                    <span className="text-xs font-bold text-blue-600">₹14.50</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-center">
                    <span className="text-[10px] text-[var(--text-muted)] block">Carbon Cut</span>
                    <span className="text-xs font-bold text-blue-600">1.4 kg CO₂</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button className="px-3 py-1.5 text-xs font-medium border border-[var(--border-color)] rounded-md text-[var(--text-secondary)]">
                    Why?
                  </button>
                  <button className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md">
                    Accept Recommendation
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== RENEWABLE ENERGY SECTION ===================== */}
        <section id="renewable" className="py-20 bg-[var(--bg-secondary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Clean Energy</span>
              <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                Renewable Energy Monitoring
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Track solar panel arrays, wind turbine output, and battery storage round-trip efficiency in real time.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card p-6 space-y-3">
                <Sun className="w-8 h-8 text-blue-600" />
                <h3 className="text-base font-bold text-[var(--text-primary)]">Solar PV Integration</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Monitor capacity factors, irradiance correlation, and day-ahead solar output forecasts to plan usage.
                </p>
              </div>

              <div className="card p-6 space-y-3">
                <BatteryCharging className="w-8 h-8 text-blue-600" />
                <h3 className="text-base font-bold text-[var(--text-primary)]">Storage Dispatch</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Maintain ideal battery State of Charge (SoC). Charge from excess renewables and discharge during peak tariff hours.
                </p>
              </div>

              <div className="card p-6 space-y-3">
                <Zap className="w-8 h-8 text-blue-600" />
                <h3 className="text-base font-bold text-[var(--text-primary)]">EV Smart Sync</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Coordinate electric vehicle charging sessions to match solar generation peaks, lowering household grid draw.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== ENERGY SAVING TIPS ===================== */}
        <section className="py-20 bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Actionable Knowledge</span>
              <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                Expert Energy-Saving Tips
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Practical techniques to reduce unnecessary residential electricity consumption immediately.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="card p-5 space-y-2">
                <span className="text-xs font-bold text-blue-600">01. Phantom Loads</span>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">Eliminate Standby Power</h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Devices in standby draw 5-10% of household energy. Use smart power strips or switch off idle electronics.
                </p>
              </div>

              <div className="card p-5 space-y-2">
                <span className="text-xs font-bold text-blue-600">02. HVAC Tuning</span>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">Set AC to 24°C</h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Every 1°C increase on your air conditioner thermostat yields approximately 6% energy savings.
                </p>
              </div>

              <div className="card p-5 space-y-2">
                <span className="text-xs font-bold text-blue-600">03. Time-of-Use</span>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">Run Pumps at Night</h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Schedule water pumps and washing machines between 11 PM and 6 AM when grid strain and tariffs are lowest.
                </p>
              </div>

              <div className="card p-5 space-y-2">
                <span className="text-xs font-bold text-blue-600">04. Regular Maintenance</span>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">Clean Refrigerator Coils</h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Dusty condenser coils force compressors to work 25% harder to maintain internal temperatures.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== TESTIMONIALS ===================== */}
        <section className="py-20 bg-[var(--bg-secondary)] border-b border-[var(--border-color)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Validation</span>
              <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                Trusted by Researchers & Consumers
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card p-6 space-y-4">
                <p className="text-xs text-[var(--text-secondary)] italic leading-relaxed">
                  "GridAI provides the exact modular architecture needed for smart microgrid research. The separation of simulated telemetry and ML inference makes it perfect for academic benchmarking."
                </p>
                <div className="pt-2 border-t border-[var(--border-color)]">
                  <p className="text-xs font-bold text-[var(--text-primary)]">Dr. A. Sharma</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Professor of Electrical Engineering</p>
                </div>
              </div>

              <div className="card p-6 space-y-4">
                <p className="text-xs text-[var(--text-secondary)] italic leading-relaxed">
                  "The load-shifting recommendations alone helped our household shift heavy laundry and water pumping cycles. We noticed an immediate ₹950 drop on our monthly electricity bill."
                </p>
                <div className="pt-2 border-t border-[var(--border-color)]">
                  <p className="text-xs font-bold text-[var(--text-primary)]">Rohan Mehta</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Solar Rooftop Homeowner</p>
                </div>
              </div>

              <div className="card p-6 space-y-4">
                <p className="text-xs text-[var(--text-secondary)] italic leading-relaxed">
                  "Clean design, zero visual clutter, and strictly focused metrics. Having the rule-based AI Assistant explain why my consumption spiked makes the data easy to interpret."
                </p>
                <div className="pt-2 border-t border-[var(--border-color)]">
                  <p className="text-xs font-bold text-[var(--text-primary)]">Priya Verma</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Energy Systems Analyst</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== FAQ ACCORDION ===================== */}
        <section id="faq" className="py-20 bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Questions & Answers</span>
              <h2 className="text-3xl font-extrabold text-[var(--text-primary)]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, index) => {
                const isOpen = activeFaq === index;
                return (
                  <div
                    key={index}
                    className="card border border-[var(--border-color)] overflow-hidden"
                  >
                    <button
                      onClick={() => toggleFaq(index)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-blue-600 transition-transform duration-200 ${
                          isOpen ? "transform rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-color)] bg-[var(--bg-secondary)] pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================== CALL TO ACTION ===================== */}
        <section className="py-20 bg-[var(--bg-secondary)]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)]">
              Ready to Optimize Your Smart Energy Future?
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-xl mx-auto">
              Join GridAI today. Configure your household appliances, run live telemetry simulations, and take charge of your energy costs.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-md inline-flex items-center justify-center gap-2"
              >
                Create Free Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto px-8 py-3.5 border border-[var(--border-color)] text-[var(--text-primary)] font-semibold rounded-xl hover:bg-[var(--bg-hover)] transition-all inline-flex items-center justify-center gap-2"
              >
                Sign In to Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
