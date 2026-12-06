"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Sun, Moon, Bell, User, LogOut, Settings } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

export default function DashboardNavbar({ onMenuClick, title = "Dashboard" }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const notifications = [
    { id: 1, title: "Peak Demand Alert", desc: "Predicted spike at 19:30 today (4.8 kW)", time: "10m ago" },
    { id: 2, title: "Optimization Active", desc: "Washing machine run recommended after 10 PM", time: "1h ago" },
    { id: 3, title: "Telemetry Stream", desc: "Smart-meter simulator active", time: "2h ago" },
  ];

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[var(--bg-primary)] border-b border-[var(--border-color)] px-4 sm:px-6 flex items-center justify-between transition-colors duration-200">
      {/* Left: Mobile Toggle + Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] md:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          <span className="hidden sm:inline-block text-[11px] text-[var(--text-muted)]">
            GridAI Smart Energy Platform
          </span>
        </div>
      </div>

      {/* Right: Telemetry Tag, Theme Toggle, Notifications, Profile */}
      <div className="flex items-center gap-3">
        {/* Transparent Simulated Label */}
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold tracking-wider bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
          SIMULATED DATA
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle Theme"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-blue-400" />
          ) : (
            <Moon className="w-4 h-4 text-blue-600" />
          )}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-2 rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] relative transition-colors"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600"></span>
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-lg py-2 z-50 animate-in fade-in duration-150">
              <div className="px-4 py-2 border-b border-[var(--border-color)] flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-primary)]">Notifications</span>
                <span className="text-[10px] text-blue-600 font-medium">3 unread</span>
              </div>
              <div className="divide-y divide-[var(--border-color)]">
                {notifications.map((item) => (
                  <div key={item.id} className="p-3 hover:bg-[var(--bg-hover)] transition-colors">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{item.title}</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
                    <span className="text-[9px] text-[var(--text-muted)] mt-1 block">{item.time}</span>
                  </div>
                ))}
              </div>
              <div className="p-2 text-center border-t border-[var(--border-color)]">
                <Link
                  href="/alerts"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-[11px] text-blue-600 font-semibold hover:underline"
                >
                  View All Alerts
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-hover)] transition-colors"
            aria-label="User Profile Menu"
          >
            <div className="w-7 h-7 rounded-md bg-blue-600 text-white flex items-center justify-center font-bold text-xs uppercase">
              {user ? user.full_name.charAt(0) : "U"}
            </div>
            <span className="hidden sm:inline-block text-xs font-medium text-[var(--text-primary)]">
              {user ? user.full_name.split(" ")[0] : "Loading..."}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-lg py-1 z-50">
              <div className="px-4 py-2 border-b border-[var(--border-color)] truncate">
                <p className="text-xs font-bold text-[var(--text-primary)] truncate">{user ? user.full_name : ""}</p>
                <p className="text-[10px] text-[var(--text-muted)] truncate">{user ? user.email : ""}</p>
              </div>
              <Link
                href="/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-blue-600 hover:bg-[var(--bg-hover)]"
              >
                <User className="w-3.5 h-3.5" />
                Profile
              </Link>
              <Link
                href="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-blue-600 hover:bg-[var(--bg-hover)]"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </Link>
              <div className="border-t border-[var(--border-color)] my-1"></div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-blue-600 hover:bg-[var(--bg-hover)] text-left"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
