"use client";

import { useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { User, Mail, Phone, MapPin, Shield, Key, Save, Edit2, Camera } from "lucide-react";

export default function ProfilePage() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || "Harshit Singh",
    email: user?.email || "abcd@example.com",
    phone: "+91 98765 43210",
    location: "New Delhi, India",
    role: user?.role || "USER",
  });

  const handleSave = () => setEditing(false);

  return (
    <DashboardLayout title="My Profile">
      <div className="space-y-6 max-w-3xl mx-auto fade-in">
        {/* Profile Header Card */}
        <div className="card p-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-3xl font-bold shadow-md">
              {form.name.charAt(0).toUpperCase()}
            </div>
            <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-blue-600 border-2 border-white dark:border-slate-900 flex items-center justify-center text-white hover:bg-blue-700 transition-colors">
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">{form.name}</h2>
            <p className="text-sm text-[var(--text-secondary)]">{form.email}</p>
            <span className="inline-block mt-2 px-2.5 py-0.5 rounded text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300">
              {form.role === "ADMIN" ? "⚙ Administrator" : "⚡ Consumer"}
            </span>
          </div>
          <button
            onClick={() => setEditing(!editing)}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Edit2 className="w-4 h-4" />
            {editing ? "Cancel" : "Edit Profile"}
          </button>
        </div>

        {/* Profile Details */}
        <div className="card p-6 space-y-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" /> Personal Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: "Full Name", key: "name", icon: User },
              { label: "Email Address", key: "email", icon: Mail },
              { label: "Phone Number", key: "phone", icon: Phone },
              { label: "Location", key: "location", icon: MapPin },
            ].map(({ label, key, icon: Icon }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">{label}</label>
                {editing ? (
                  <input
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  />
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <Icon className="w-4 h-4 text-blue-600 flex-shrink-0" />
                    <span className="text-sm text-[var(--text-primary)]">{form[key]}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          {editing && (
            <button onClick={handleSave} className="btn-primary flex items-center gap-2 text-sm">
              <Save className="w-4 h-4" /> Save Changes
            </button>
          )}
        </div>

        {/* Security */}
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600" /> Security
          </h3>
          <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            <div className="flex items-center gap-3">
              <Key className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Password</p>
                <p className="text-xs text-[var(--text-muted)]">Last changed 30 days ago</p>
              </div>
            </div>
            <button className="btn-secondary text-xs py-1.5 px-3">Change</button>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            <div className="flex items-center gap-3">
              <Shield className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Two-Factor Authentication</p>
                <p className="text-xs text-[var(--text-muted)]">Not enabled</p>
              </div>
            </div>
            <button className="btn-primary text-xs py-1.5 px-3">Enable</button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
