"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Home,
  Activity,
  TrendingUp,
  Sliders,
  Network,
  Sun,
  Bell,
  FileText,
  Bot,
  User,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  Zap,
  Users,
  AlertTriangle,
  Cpu,
} from "lucide-react";

export default function Sidebar({ mobileOpen, setMobileOpen }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const consumerNavItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Household Setup", href: "/household", icon: Home },
    { label: "Energy Monitoring", href: "/monitoring", icon: Activity },
    { label: "AI Predictions", href: "/predictions", icon: TrendingUp },
    { label: "Optimization", href: "/optimization", icon: Sliders },
    { label: "Smart Grid", href: "/grid", icon: Network },
    { label: "Renewable Energy", href: "/renewable", icon: Sun },
    { label: "Alerts", href: "/alerts", icon: Bell },
    { label: "Reports", href: "/reports", icon: FileText },
    { label: "AI Assistant", href: "/assistant", icon: Bot },
    { label: "Profile", href: "/profile", icon: User },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  const adminNavItems = [
    { label: "Admin Console", href: "/admin", icon: Shield },
    { label: "User Management", href: "/admin/users", icon: Users },
    { label: "Grid Telemetry", href: "/admin/grid", icon: Network },
    { label: "Alerts & Faults", href: "/admin/alerts", icon: AlertTriangle },
    { label: "ML Model Metrics", href: "/admin/ml", icon: Cpu },
  ];

  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 md:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] flex flex-col transition-all duration-300 ${
          collapsed ? "w-18" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        {/* Brand / Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border-color)]">
          <Link href="/" className="flex items-center gap-2 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white flex-shrink-0">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  Grid<span className="text-blue-600">AI</span>
                </span>
                <span className="text-[9px] uppercase tracking-wider text-[var(--text-secondary)] font-medium">
                  Energy System
                </span>
              </div>
            )}
          </Link>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:flex p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {/* Consumer Section */}
          <div className="space-y-1">
            {!collapsed && (
              <h3 className="px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Consumer Workspace
              </h3>
            )}
            {consumerNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-xs font-semibold"
                      : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-[var(--bg-hover)]"
                  }`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : ""}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          {/* Admin Section */}
          <div className="space-y-1 pt-2 border-t border-[var(--border-color)]">
            {!collapsed && (
              <h3 className="px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Administrator
              </h3>
            )}
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-xs font-semibold"
                      : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-[var(--bg-hover)]"
                  }`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : ""}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Mode Indicator */}
        <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-primary)]">
          {!collapsed ? (
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span className="font-medium">Data Pipeline</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300">
                SIMULATED
              </span>
            </div>
          ) : (
            <div className="flex justify-center" title="Telemetry Mode: SIMULATED DATA">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
