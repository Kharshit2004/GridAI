import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { Zap, Shield, Cpu, Database, Activity, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        {/* Header */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            About The System
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
            About Grid<span className="text-blue-600">AI</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            An advanced, modular full-stack smart-energy management system created for academic research, residential demand-response analysis, and renewable grid optimization.
          </p>
        </div>

        {/* Mission Card */}
        <div className="card p-8 space-y-4 bg-[var(--bg-primary)]">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Our Core Objective
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            The transition toward distributed energy resources requires intelligent monitoring and dynamic demand management. GridAI provides a complete end-to-end framework enabling users to visualize electrical load profiles, predict future peaks using machine learning algorithms, schedule flexible appliances, and interact with simulated microgrids without dependence on proprietary utility hardware.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Independent of utility vendor lock-in</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Transparent simulated telemetry</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Role-Based Access Control (Consumer & Admin)</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Fixed Indian Rupee (₹) tariff configuration</span>
            </div>
          </div>
        </div>

        {/* Technical Architecture */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-[var(--text-primary)] text-center">
            System Architecture
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card p-6 space-y-3 bg-[var(--bg-primary)]">
              <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Frontend Layer</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Next.js App Router, React 19, Tailwind CSS, and strict 3-color design palette (Black, Blue, White). Provides fast client rendering and responsive UX.
              </p>
            </div>

            <div className="card p-6 space-y-3 bg-[var(--bg-primary)]">
              <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">FastAPI Backend</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                High-performance asynchronous Python REST APIs with JWT authentication, role verification, smart-meter simulation engine, and rule-based assistant.
              </p>
            </div>

            <div className="card p-6 space-y-3 bg-[var(--bg-primary)]">
              <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                <Database className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Data & ML Engine</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                MySQL database with SQLAlchemy ORM. Offline-trained Scikit-learn regression & anomaly detection models for accurate local inference.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="card p-8 text-center space-y-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Explore the Application
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            Ready to test household configuration, view predictions, or examine simulated smart-grid conditions?
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              Get Started
            </Link>
            <Link
              href="/dashboard"
              className="px-5 py-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] text-xs font-semibold hover:bg-[var(--bg-hover)] transition-colors"
            >
              View Dashboard Skeleton
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
