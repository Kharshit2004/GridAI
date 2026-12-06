import Link from "next/link";
import { Zap, Shield, Cpu, Activity } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Column */}
          <div className="md:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <Zap className="w-4 h-4 fill-current" />
              </div>
              <span className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                Grid<span className="text-blue-600">AI</span>
              </span>
            </Link>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              AI-powered smart energy management system designed for consumption forecasting, peak demand shaving, renewable utilization, and simulated smart grid telemetry.
            </p>

          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              Navigation
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:text-blue-600 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-blue-600 transition-colors">
                  About GridAI
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-blue-600 transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-blue-600 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-blue-600 transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Core Modules */}
          <div>
            <h3 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              Modules
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/dashboard" className="hover:text-blue-600 transition-colors">
                  Consumer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-blue-600 transition-colors">
                  AI Energy Predictions
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-blue-600 transition-colors">
                  Smart Grid Simulator
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-blue-600 transition-colors">
                  Load Optimization
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-blue-600 transition-colors">
                  Admin Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Standards & Compliance */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider">
              Simulation Notice
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              All live grid telemetry data streams are generated via our calibrated simulation engine. GridAI does not control physical grid switches or claim utility provider affiliation.
            </p>
            <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 pt-2">
              <Shield className="w-3.5 h-3.5 text-blue-600" />
              <span>Role-Based Access Control (RBAC)</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-6 border-t border-[var(--border-color)] flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--text-muted)] gap-4">
          <p>© {new Date().getFullYear()} GridAI Systems. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-600" />
              Currency: INR (₹)
            </span>
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-600" />
              AI Engine v1.0.0
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
