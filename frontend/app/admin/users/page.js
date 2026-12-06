"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { useAuth } from "../../../context/AuthContext";
import { Users, Search, Trash2, Shield, UserPlus } from "lucide-react";

const EMPTY_FORM = { full_name: "", email: "", password: "", role: "USER" };

export default function AdminUsersPage() {
  const { API_URL, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (path, options = {}) => {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.detail || `Request failed (${response.status})`);
    }
    return response.status === 204 ? null : response.json();
  }, [API_URL]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await request("/users/admin");
      setUsers(Array.isArray(data) ? data : []);
    } catch (loadError) {
      setError(loadError.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    const timer = setTimeout(() => loadUsers(), 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const createUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await request("/users/admin", { method: "POST", body: JSON.stringify(form) });
      setForm(EMPTY_FORM);
      setNotice(`${form.role === "ADMIN" ? "Admin" : "User"} account created. They must verify their email before signing in.`);
      await loadUsers();
    } catch (createError) {
      setError(createError.message || "Could not create the user.");
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (target) => {
    if (!window.confirm(`Delete the account for ${target.full_name} (${target.email})? This also deletes their GridAI account data.`)) return;
    setError("");
    setNotice("");
    try {
      await request(`/users/admin/${target.id}`, { method: "DELETE" });
      setUsers((current) => current.filter((account) => account.id !== target.id));
      setNotice(`Deleted ${target.email}.`);
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete the user.");
    }
  };

  const filtered = useMemo(() => users.filter((account) =>
    account.full_name.toLowerCase().includes(search.toLowerCase())
    || account.email.toLowerCase().includes(search.toLowerCase())
  ), [users, search]);

  const stats = [
    { label: "Total Accounts", value: users.length, color: "text-blue-600" },
    { label: "Active", value: users.filter((account) => account.is_active).length, color: "text-emerald-600" },
    { label: "Email Pending", value: users.filter((account) => !account.is_verified).length, color: "text-amber-600" },
    { label: "Admins", value: users.filter((account) => account.role === "ADMIN").length, color: "text-violet-600" },
  ];

  return (
    <DashboardLayout title="User Management" adminOnly>
      <div className="space-y-6 fade-in">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="card p-4">
              <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
              <p className={`mt-1 text-2xl font-bold ${stat.color}`}>{loading ? "…" : stat.value}</p>
            </div>
          ))}
        </div>

        {(error || notice) && (
          <div className={`rounded-lg border px-3 py-2 text-sm ${error ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"}`} role={error ? "alert" : "status"}>
            {error || notice}
          </div>
        )}

        <form onSubmit={createUser} className="card space-y-4 p-5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-blue-600" />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Add a user</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {user?.is_master_admin
                  ? "As Master Admin, you can create standard users or designate new administrators."
                  : "You can create standard users. Only the designated Master Admin can create new administrators."}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input aria-label="Full name" autoComplete="name" required maxLength={150} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} placeholder="Full name" className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]" />
            <input aria-label="Email" autoComplete="email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email address" className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]" />
            <input aria-label="Temporary password" autoComplete="new-password" type="password" required minLength={6} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Temporary password (min 6)" className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]" />
            <select aria-label="Account role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] sm:col-span-3">
              <option value="USER">Standard user</option>
              <option value="ADMIN" disabled={!user?.is_master_admin}>
                Administrator {user?.is_master_admin ? "(Permitted)" : "(Restricted to Master Admin)"}
              </option>
            </select>
          </div>
          <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            {saving ? "Creating account…" : "Create user account"}
          </button>
        </form>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users by name or email…" className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] py-2 pl-9 pr-4 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-[var(--border-color)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Users className="h-4 w-4 text-blue-600" /> Accounts ({filtered.length})
            </h3>
          </div>
          {loading ? (
            <p className="p-6 text-center text-sm text-[var(--text-muted)]">Loading user accounts…</p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-[var(--text-muted)]">No user accounts found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--bg-secondary)]">
                    <th className="px-4 py-2.5 text-left font-medium text-[var(--text-muted)]">User</th>
                    <th className="px-4 py-2.5 text-left font-medium text-[var(--text-muted)]">Role</th>
                    <th className="px-4 py-2.5 text-left font-medium text-[var(--text-muted)]">Account status</th>
                    <th className="px-4 py-2.5 text-right font-medium text-[var(--text-muted)]">Joined</th>
                    <th className="px-4 py-2.5 text-right font-medium text-[var(--text-muted)]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-light)]">
                  {filtered.map((account) => (
                    <tr key={account.id} className="hover:bg-[var(--bg-secondary)]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">{account.full_name}</p>
                        <p className="text-[var(--text-muted)]">{account.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                          {account.role === "ADMIN" ? <Shield className="h-3 w-3" /> : null}{account.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {!account.is_active ? "Disabled" : account.is_verified ? "Verified" : "Email verification pending"}
                      </td>
                      <td className="px-4 py-3 text-right text-[var(--text-muted)]">{account.created_at ? new Date(account.created_at).toLocaleDateString() : "—"}</td>
                      <td className="px-4 py-3 text-right">
                        {account.role === "USER" && account.id !== user?.id && (
                          <button type="button" onClick={() => deleteUser(account)} title="Delete user account" className="rounded p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
